import { derived } from "svelte/store";
import { currentLang, type Language } from "../stores/langStore";
import { EN_UK } from "./static";

// Values are interpolated without touching wallet addresses, seeds or nicknames.
export const PLAYER_TEMPLATES: [RegExp, (...values: string[]) => string][] = [
  [/^Deposit \$(.+)$/, (amount) => `Депозит $${amount}`],
  [
    /^Deposit verified! \$(.+) credited\.$/,
    (amount) => `Депозит перевірено! Зараховано $${amount}.`,
  ],
  [
    /^Sandbox deposit completed! \$(.+) USDT credited\. New balance: \$(.+)$/,
    (amount, balance) =>
      `Тестовий депозит зараховано! $${amount} USDT. Новий баланс: $${balance}`,
  ],
  [
    /^Funded tournament · buy-in \$(.+) USDT$/,
    (amount) => `Фінансований турнір · бай-ін $${amount} USDT`,
  ],
  [
    /^Player (\d+) \/ Dealer (\d+)$/,
    (player, dealer) => `Гравець ${player} / Дилер ${dealer}`,
  ],
  [
    /^Player (\d+) \/ Banker (\d+)$/,
    (player, banker) => `Гравець ${player} / Банкір ${banker}`,
  ],
  [
    /^Pocket (\d+) (red|black|green)$/,
    (pocket, color) => `Сектор ${pocket} ${EN_UK[color]}`,
  ],
];

export function translatePlayerText(value: unknown, lang: Language): string {
  const raw = String(value ?? "");
  if (lang === "en") return raw;
  const key = raw.trim().replace(/\s+/g, " ");
  let translated = EN_UK[key];
  if (!translated) {
    for (const [pattern, format] of PLAYER_TEMPLATES) {
      const match = pattern.exec(key);
      if (match) {
        translated = format(...match.slice(1));
        break;
      }
    }
  }
  // Server tournament summaries can append both a position and a prize.
  if (!translated && key.includes(" · Prize $")) {
    const [summary, amount] = key.split(" · Prize $");
    translated = translatePlayerText(summary, lang) + " · Приз $" + amount;
  }
  if (!translated && / \/ position \d+$/.test(key)) {
    const [summary, position] = key.split(" / position ");
    translated = translatePlayerText(summary, lang) + " / місце " + position;
  }
  if (!translated) return raw;
  return raw.replace(raw.trim(), translated);
}
export const playerText = derived(
  currentLang,
  (lang) => (value: unknown) => translatePlayerText(value, lang),
);

/** Known public errors remain actionable; transport/SQL diagnostics stay private. */
export function playerErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  return EN_UK[message]
    ? message
    : "Unable to complete request. Check your balance and history before retrying.";
}
