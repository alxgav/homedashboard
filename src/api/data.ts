import { get, set } from "idb-keyval";
import { schema } from "../utils/core";
import { demo } from "../mocks/data";
export const mock = import.meta.env.VITE_DATA_SOURCE !== "api";
const key = "homefinance-v1";
export async function read() {
  try {
    const raw = mock
      ? demo()
      : await fetch("/webhook/homefinance/v1/transactions", {
          signal: AbortSignal.timeout(35000),
          cache: "no-store",
        }).then((r) => {
          if (!r.ok) throw Error();
          return r.json();
        });
    const rows = schema.parse(raw).transactions;
    const time = Date.now();
    if (!mock) await set(key, { raw, time }).catch(() => {});
    return { rows, time, offline: false };
  } catch (e) {
    const cache = await get(key);
    if (!cache) throw e;
    return {
      rows: schema.parse(cache.raw).transactions,
      time: cache.time,
      offline: true,
    };
  }
}
