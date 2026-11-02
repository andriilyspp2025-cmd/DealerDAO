/**
 * US-state availability для онлайн-казино на реальні гроші (станом на 2026).
 *
 * allowed: 7 штатів із повністю легалізованим і регульованим ринком.
 * not_allowed: всі інші штати та Округ Колумбія.
 *
 * name_ua / note_ua — єдині дозволені місця з кирилицею поза словниками i18n.
 */

export type UsStateStatus = 'allowed' | 'not_allowed';

export interface UsState {
  code: string;
  name_en: string;
  name_ua: string;
  status: UsStateStatus;
  note_en?: string;
  note_ua?: string;
}

export const US_STATES_LAST_VERIFIED = '2026-10-30';

export const US_STATES: UsState[] = [
  { code: 'AL', name_en: 'Alabama', name_ua: 'Алабама', status: 'not_allowed' },
  { code: 'AK', name_en: 'Alaska', name_ua: 'Аляска', status: 'not_allowed' },
  { code: 'AZ', name_en: 'Arizona', name_ua: 'Аризона', status: 'not_allowed' },
  { code: 'AR', name_en: 'Arkansas', name_ua: 'Арканзас', status: 'not_allowed' },
  { code: 'CA', name_en: 'California', name_ua: 'Каліфорнія', status: 'not_allowed' },
  { code: 'CO', name_en: 'Colorado', name_ua: 'Колорадо', status: 'not_allowed' },
  {
    code: 'CT',
    name_en: 'Connecticut',
    name_ua: 'Коннектикут',
    status: 'allowed',
    note_en: 'Legal, but limited to two operators (DraftKings and FanDuel) in partnership with local tribes.',
    note_ua: 'Ринок легальний, але обмежений лише двома операторами (DraftKings та FanDuel) у партнерстві з місцевими індіанськими племенами.'
  },
  {
    code: 'DE',
    name_en: 'Delaware',
    name_ua: 'Делавер',
    status: 'allowed',
    note_en: 'Legal under a state monopoly (state lottery, via Rush Street Interactive / BetRivers).',
    note_ua: 'Інтернет-ігри повністю легальні, але діє державна монополія (через Rush Street Interactive / BetRivers).'
  },
  { code: 'FL', name_en: 'Florida', name_ua: 'Флорида', status: 'not_allowed' },
  { code: 'GA', name_en: 'Georgia', name_ua: 'Джорджія', status: 'not_allowed' },
  { code: 'HI', name_en: 'Hawaii', name_ua: 'Гаваї', status: 'not_allowed' },
  { code: 'ID', name_en: 'Idaho', name_ua: 'Айдахо', status: 'not_allowed' },
  { code: 'IL', name_en: 'Illinois', name_ua: 'Іллінойс', status: 'not_allowed' },
  { code: 'IN', name_en: 'Indiana', name_ua: 'Індіана', status: 'not_allowed' },
  { code: 'IA', name_en: 'Iowa', name_ua: 'Айова', status: 'not_allowed' },
  { code: 'KS', name_en: 'Kansas', name_ua: 'Канзас', status: 'not_allowed' },
  { code: 'KY', name_en: 'Kentucky', name_ua: 'Кентуккі', status: 'not_allowed' },
  { code: 'LA', name_en: 'Louisiana', name_ua: 'Луїзіана', status: 'not_allowed' },
  { code: 'ME', name_en: 'Maine', name_ua: 'Мен', status: 'not_allowed' },
  { code: 'MD', name_en: 'Maryland', name_ua: 'Меріленд', status: 'not_allowed' },
  { code: 'MA', name_en: 'Massachusetts', name_ua: 'Массачусетс', status: 'not_allowed' },
  {
    code: 'MI',
    name_en: 'Michigan',
    name_ua: 'Мічиган',
    status: 'allowed',
    note_en: 'One of the top states by online casino and poker revenue.',
    note_ua: 'Один із найуспішніших штатів за обсягами доходів від онлайн-казино та покеру.'
  },
  { code: 'MN', name_en: 'Minnesota', name_ua: 'Міннесота', status: 'not_allowed' },
  { code: 'MS', name_en: 'Mississippi', name_ua: 'Міссісіпі', status: 'not_allowed' },
  { code: 'MO', name_en: 'Missouri', name_ua: 'Міссурі', status: 'not_allowed' },
  { code: 'MT', name_en: 'Montana', name_ua: 'Монтана', status: 'not_allowed' },
  { code: 'NE', name_en: 'Nebraska', name_ua: 'Небраска', status: 'not_allowed' },
  { code: 'NV', name_en: 'Nevada', name_ua: 'Невада', status: 'not_allowed' },
  { code: 'NH', name_en: 'New Hampshire', name_ua: 'Нью-Гемпшир', status: 'not_allowed' },
  {
    code: 'NJ',
    name_en: 'New Jersey',
    name_ua: 'Нью-Джерсі',
    status: 'allowed',
    note_en: 'The oldest and largest market, with dozens of licensed operators and a full range of games.',
    note_ua: 'Найстаріший і найпотужніший ринок, де представлені всі види онлайн-ігор та десятки ліцензованих операторів.'
  },
  { code: 'NM', name_en: 'New Mexico', name_ua: 'Нью-Мексико', status: 'not_allowed' },
  { code: 'NY', name_en: 'New York', name_ua: 'Нью-Йорк', status: 'not_allowed' },
  { code: 'NC', name_en: 'North Carolina', name_ua: 'Північна Кароліна', status: 'not_allowed' },
  { code: 'ND', name_en: 'North Dakota', name_ua: 'Північна Дакота', status: 'not_allowed' },
  { code: 'OH', name_en: 'Ohio', name_ua: 'Огайо', status: 'not_allowed' },
  { code: 'OK', name_en: 'Oklahoma', name_ua: 'Оклахома', status: 'not_allowed' },
  { code: 'OR', name_en: 'Oregon', name_ua: 'Орегон', status: 'not_allowed' },
  {
    code: 'PA',
    name_en: 'Pennsylvania',
    name_ua: 'Пенсильванія',
    status: 'allowed',
    note_en: 'A large, strictly regulated market with a full range of table games and slots.',
    note_ua: 'Величезний ринок із суворим регулюванням, де доступний повний спектр настільних ігор і слотів.'
  },
  {
    code: 'RI',
    name_en: 'Rhode Island',
    name_ua: 'Род-Айленд',
    status: 'allowed',
    note_en: "Legal as a monopoly of Bally's (live dealer games and slots).",
    note_ua: "Онлайн-казино працює як монополія компанії Bally's (ігри з живими дилерами та слоти)."
  },
  { code: 'SC', name_en: 'South Carolina', name_ua: 'Південна Кароліна', status: 'not_allowed' },
  { code: 'SD', name_en: 'South Dakota', name_ua: 'Південна Дакота', status: 'not_allowed' },
  { code: 'TN', name_en: 'Tennessee', name_ua: 'Теннессі', status: 'not_allowed' },
  { code: 'TX', name_en: 'Texas', name_ua: 'Техас', status: 'not_allowed' },
  { code: 'UT', name_en: 'Utah', name_ua: 'Юта', status: 'not_allowed' },
  { code: 'VT', name_en: 'Vermont', name_ua: 'Вермонт', status: 'not_allowed' },
  { code: 'VA', name_en: 'Virginia', name_ua: 'Вірджинія', status: 'not_allowed' },
  { code: 'WA', name_en: 'Washington', name_ua: 'Вашингтон', status: 'not_allowed' },
  {
    code: 'WV',
    name_en: 'West Virginia',
    name_ua: 'Західна Вірджинія',
    status: 'allowed',
    note_en: 'Fully legal — blackjack and slots apps.',
    note_ua: 'Повністю легальні всі додатки з блекджеком та слотами.'
  },
  { code: 'WI', name_en: 'Wisconsin', name_ua: 'Вісконсин', status: 'not_allowed' },
  { code: 'WY', name_en: 'Wyoming', name_ua: 'Вайомінг', status: 'not_allowed' },
  { code: 'DC', name_en: 'District of Columbia', name_ua: 'Округ Колумбія', status: 'not_allowed' }
];

export const ALLOWED_STATES = US_STATES.filter((s) => s.status === 'allowed');
export const NOT_ALLOWED_STATES = US_STATES.filter((s) => s.status === 'not_allowed');

export function getUsStateByCode(code: string): UsState | undefined {
  return US_STATES.find((s) => s.code === code);
}
