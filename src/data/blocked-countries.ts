/**
 * Країни, реєстрація з яких заблокована (високий ризик / під санкціями).
 *
 * ⚠️ Це КОНФІГУРОВАНИЙ список, який НЕОБХІДНО переглянути з юристом
 * (див. DEPLOY.md). Він не є юридичною порадою.
 */
export const BLOCKED_COUNTRIES: string[] = [
  // Санкційні списки (OFAC / EU / UN) — приклад, перевірити перед деплоєм.
  'CU', // Cuba
  'IR', // Iran
  'KP', // North Korea
  'SY', // Syria
  // Високий ризик (AML/CFT) — приклад, перевірити перед деплоєм.
  'RU', // Russia
  'BY', // Belarus
  'MM', // Myanmar
  'AF', // Afghanistan
  'IQ', // Iraq
  'LY', // Libya
  'SD', // Sudan
  'SO', // Somalia
  'YE', // Yemen
  'VE' // Venezuela
];

export function isCountryBlocked(code: string): boolean {
  return BLOCKED_COUNTRIES.includes(code.toUpperCase());
}
