import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { homedir } from "node:os";
const bot = JSON.parse(
  fs.readFileSync(
    homedir() + "/myprojects/home_bot/workflows/Telegram Home Bot.json",
  ),
);
const sheets = bot.nodes
  .filter((n) => ["Get Faktury", "Get Bolt"].includes(n.name))
  .map((n, i) => ({
    name: n.name,
    id: randomUUID(),
    type: n.type,
    typeVersion: n.typeVersion,
    position: [300, i * 200],
    alwaysOutputData: true,
    parameters: n.parameters,
    credentials: n.credentials,
  }));
if (sheets.length !== 2) throw Error("Missing Sheets nodes");
const node = (name, type, typeVersion, x, parameters) => ({
  name,
  type: "n8n-nodes-base." + type,
  typeVersion,
  id: randomUUID(),
  position: [x, 100],
  parameters,
});
const trigger = node("HomeFinance", "webhook", 2, 0, {
  httpMethod: "GET",
  path: "homefinance/v1/transactions",
  authentication: "headerAuth",
  responseMode: "lastNode",
  responseData: "firstEntryJson",
  options: {},
});
trigger.webhookId = randomUUID();
const merge = node("Append", "merge", 3.2, 600, { mode: "append" });
const code = node("Transactions", "code", 2, 900, {
  jsCode: fs.readFileSync(new URL("normalize.js", import.meta.url), "utf8"),
});
const edge = (n, index = 0) => ({ node: n.name, type: "main", index });
const connections = {
  HomeFinance: { main: [sheets.map((n) => edge(n))] },
  Append: { main: [[edge(code)]] },
};
sheets.forEach((s, i) => (connections[s.name] = { main: [[edge(merge, i)]] }));
fs.writeFileSync(
  new URL("HomeFinance.json", import.meta.url),
  JSON.stringify(
    {
      name: "HomeFinance API",
      active: false,
      nodes: [trigger, ...sheets, merge, code],
      connections,
      settings: {
        executionOrder: "v1",
        saveDataSuccessExecution: "none",
        saveDataErrorExecution: "none",
      },
    },
    null,
    2,
  ),
  { mode: 0o600 },
);
