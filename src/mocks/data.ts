import { now, year } from "../utils/core";
export function demo() {
  const transactions = [];
  const providers = [
    "Tauron",
    "Orange Polska",
    "Veolia",
    "UPC Polska",
    "Netflix",
    "PGNiG",
    "MPWiK",
  ];
  const categories = [
    "electricity",
    "mobile",
    "housing",
    "internet",
    "subscriptions",
    "gas",
    "water",
  ];
  for (let m = 0; m < 12 * (year - 2025); m++) {
    const scale = [
      1.02, 0.87, 1.18, 0.79, 1.03, 1.29, 0.94, 1.12, 0.86, 1.21, 1.04, 1.35,
    ][m % 12];
    for (let i = 0; i < 14 + (m % 5); i++) {
      const bolt = i >= 7,
        day = ((i * 9 + m * 7) % 28) + 1;
      const date = [
        2026 + Math.floor(m / 12),
        String((m % 12) + 1).padStart(2, "0"),
        String(day).padStart(2, "0"),
      ].join("-");
      if (date > now) continue;
      transactions.push({
        date,
        id: m + "-" + i,
        type: bolt ? "bolt" : "invoice",
        provider: bolt ? "Bolt" : providers[i],
        category: bolt ? "bolt" : categories[i],
        amount: +(
          (bolt
            ? 20 + ((i * m + 11) % 37)
            : [245, 65, 620, 74, 49, 135, 90][i]) * scale
        ).toFixed(2),
        distanceKm: bolt ? ((i * 3 + m) % 15) + 2.5 : null,
        reference: bolt ? i + ":20" : "FV/" + m + "/" + i,
      });
    }
  }
  return { currency: "PLN", transactions };
}
