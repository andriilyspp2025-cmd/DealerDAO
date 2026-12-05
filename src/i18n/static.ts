/**
 * Static-content i18n engine (EN → UA).
 *
 * Сайт рендериться англійською (EN — мова за замовчуванням). Коли гравець обирає
 * українську (localStorage `dealerdao_lang` = 'uk'), цей модуль перекладає
 * статичний контент: текстові вузли, placeholder, aria-label, alt, title,
 * <title> та meta description. Відсутній ключ = текст залишається англійською
 * (fallback на EN). Контейнери з data-i18n-ignore (юридичні документи)
 * пропускаються.
 *
 * Цей файл є словником — єдине місце поза langStore, де дозволена кирилиця.
 */


type TextMap = Record<string, string>;

export const EN_UK: TextMap = {
  "The live table,": "Гра наживо.",
  "in full view.": "Усе прозоро.",
  "DealerDAO live studio": "Студія DealerDAO",
  "DealerDAO Studio": "Студія DealerDAO",
  "Live games with verifiable deals,": "Прямі трансляції та перевірка роздач.",
  "dealer-funded tables and tools": "Столи з власним банкролом дилерів",
  "to plan your bankroll.": "і калькулятор резерву.",
  "Demo": "Демо",
  "Back to top": "На початок",
  "Launch a room": "Запустити кімнату",
  "Studio preview": "Прев’ю студії",
  "Copy hash": "Скопіювати хеш",
  "Hash copied to clipboard": "Хеш скопійовано до буфера обміну",
  "Could not copy the hash": "Не вдалося скопіювати хеш",
  "Explore the studio": "Подивитися студію",
  "Oval green-felt table under a warm studio light": "Овальний стіл із зеленим сукном під теплим студійним світлом",
  "How verification works": "Як працює перевірка",
  "Built for": "Основа",
  "trust.": "довіри.",
  "Photo gallery": "Фотогалерея",
  "Inside the": "Всередині",
  "studio.": "студії.",
  "The studio table": "Студійний стіл",
  "The deal": "Роздача",
  "The roulette wheel": "Колесо рулетки",
  "Chips on felt": "Фішки на сукні",
  "The cards": "Гральні карти",
  "The poker table": "Покерний стіл",
  "AI-generated studio imagery.": "Зображення студії згенеровано за допомогою ШІ.",
  "At the": "За",
  "table.": "столом.",
  "Demo feedback": "Демонстраційні відгуки",
  "Illustrative feedback based on six product-use scenarios.": "Приклади відгуків за шістьма сценаріями використання.",
  "Previous review": "Попередній відгук",
  "Next review": "Наступний відгук",
  "The health indicator gives me a quick way to compare rooms. I can also see the exact table limits before I open the stream.":
    "За індикатором резерву я швидко порівнюю кімнати. Ліміти столу видно ще до відкриття трансляції.",
  "I can change the risk profile in the calculator and see what happens to the recommended reserve before planning a table.":
    "Перед відкриттям столу я можу змінити профіль ризику в калькуляторі й побачити, як зміниться рекомендований резерв.",
  "The room filters are more useful than a long list. I can search by dealer name or narrow the list down to one game.":
    "З фільтрами швидше знаходжу потрібний стіл. Можу шукати за іменем дилера або вибрати одну гру.",
  "The gallery gives me a sense of the planned studio. The captions help me tell the different tables and setups apart.":
    "Галерея показує, якою задумали студію. За підписами легко розрізнити столи й обладнання.",
  "I prefer the paper theme in daylight. The calculator still has clear labels, and the theme stays the same when I open the room catalogue.":
    "Удень мені зручніша світла тема. Підписи в калькуляторі добре видно, а вибір теми зберігається, коли я відкриваю каталог кімнат.",
  "The calculator separates the recommended bankroll from the risk estimate. I can compare figures without losing track of my inputs.":
    "Калькулятор показує рекомендований банкрол та оцінку ризику окремо. Можу порівнювати результати, а введені значення лишаються перед очима.",
  "Room browsing": "Огляд кімнат",
  "Bankroll planning": "Планування банкролу",
  "Finding a table": "Пошук столу",
  "Exploring the studio": "Огляд студії",
  "Using the light theme": "Світла тема",
  "Comparing estimates": "Порівняння розрахунків",
  "Player scenario": "Сценарій гравця",
  "Dealer scenario": "Сценарій дилера",
  "Visitor scenario": "Сценарій відвідувача",
  "Mobile scenario": "Сценарій на телефоні",
  "How Provably Fair Works": "Як працює перевірка Provably Fair",
  "Validate your details here, then send your message from your email app.": "Перевірте дані у формі, потім надішліть повідомлення через поштову програму.",
  "Open email draft": "Відкрити чернетку листа",
  "Skip to content": "Перейти до вмісту",
  'DealerDAO is a student project exploring live game interfaces, verifiable game results, and tools for estimating a dealer’s bankroll.':
    'DealerDAO — студентський проєкт про інтерфейси ігор наживо, перевірку результатів і розрахунок банкролу дилера.',
  'Learn about the project': 'Детальніше про проєкт',
  'Example poker broadcast': 'Приклад покерної трансляції',
  'PokerStars footage from EPT Barcelona 2026.': 'Відео PokerStars з EPT Barcelona 2026.',
  'PokerStars tournament highlights player': 'Плеєр найкращих моментів турніру PokerStars',
  'Load the video player': 'Завантажити відеоплеєр',
  'Watch on YouTube': 'Дивитися на YouTube',
  'University campus': 'Університетський кампус',
  'Lviv Polytechnic National University, 12 Stepan Bandera Street, Lviv.':
    'Національний університет «Львівська політехніка», вул. Степана Бандери, 12, Львів.',
  'Map of the Lviv Polytechnic campus': 'Карта кампусу Львівської політехніки',
  'Load the campus map': 'Завантажити карту кампусу',
  'Open in Google Maps': 'Відкрити в Google Maps',
  'Contact DealerDAO': 'Зв’язатися з DealerDAO',
  'USD to EUR reference rate': 'Довідковий курс USD до EUR',
  'The reference rate is informational.': 'Курс подано для довідки.',
  'Loading the latest available rate…': 'Завантажуємо останній доступний курс…',
  'The exchange-rate service is currently unavailable.': 'Сервіс валютних курсів зараз недоступний.',
  'Frankfurter data source': 'Джерело даних Frankfurter',
  'DealerDAO design gallery': 'Галерея дизайну DealerDAO',
  'Explore the artwork and icons used in the project.': 'Перегляньте графіку й іконки, використані у проєкті.',
  'Hero artwork': 'Графіка головного блоку',
  'DealerDAO mark': 'Логотип DealerDAO',
  'Computer vision icon': 'Іконка комп’ютерного зору',
  'Fiat on-ramp icon': 'Іконка поповнення фіатною валютою',
  'Bankroll analytics icon': 'Іконка аналітики банкролу',
  'MPC vault icon': 'Іконка сховища MPC',
  'Previous image': 'Попереднє зображення',
  'Next image': 'Наступне зображення',
  'Pause autoplay': 'Призупинити автопрокрутку',
  'Start autoplay': 'Запустити автопрокрутку',
  "Minimum crypto withdrawal: $0.05 USDT. Use increments of $0.01.": "Мінімальне криптовиведення: $0.05 USDT. Крок суми — $0.01.",
  "Bet must be at least 0.01 USDT with at most two decimal places": "Мінімальна ставка — 0.01 USDT, не більше двох знаків після коми",
  "Enter a bet of at least 0.01 USDT with at most two decimal places.": "Введіть ставку від 0.01 USDT з точністю до двох знаків після коми.",
  "Provide a valid Polygon address, amount of at least 0.05 USDT (two decimals), and requestId": "Вкажіть правильну адресу Polygon, суму від 0.05 USDT (два знаки після коми) та requestId",

  "Completed": "Завершено",
  "Processing": "Обробляється",
  "Pending": "Очікується",
  "Failed": "Не вдалося",
  "Status": "Статус",

  "Insufficient playable balance": "Недостатньо ігрового балансу",
  "Insufficient active balance": "Недостатньо коштів на активному балансі",
  "Insufficient payout liquidity": "Недостатньо ліквідності для виплати",
  "Daily KYC withdrawal limit exceeded": "Перевищено добовий ліміт виведення KYC",
  "Vault USDT liquidity or POL gas unavailable; funds refunded.": "Недостатньо USDT або газу POL для переказу; кошти повернено.",
  "Withdrawal is already processing; retry later": "Виведення вже обробляється; повторіть пізніше",
  "Polygon Mainnet required": "Потрібна основна мережа Polygon",
  "Vault configuration mismatch": "Конфігурація гаманця не відповідає налаштуванням",
  "Deposit wallet setup is incomplete": "Налаштування депозитного гаманця не завершене",
  "Request ID already used": "Ідентифікатор запиту вже використано",
  "Use an external Polygon address for withdrawals": "Для виведення використайте зовнішню адресу Polygon",
  "Withdrawal unavailable; please retry later.": "Виведення недоступне; спробуйте пізніше.",
  "Withdrawal reserved. Retry this request to check settlement; do not create a new request.": "Кошти зарезервовано для виведення. Повторіть цей запит для перевірки розрахунку; не створюйте новий.",
  "Withdrawal failed and was refunded. Start a new request.": "Виведення не вдалося, кошти повернено. Створіть новий запит.",
  "Transaction reverted; USDT refunded.": "Транзакцію відхилено в мережі; USDT повернено.",
  "Invalid transaction hash or recipient": "Неправильний хеш транзакції або адреса одержувача",
  "Transaction not confirmed successfully": "Успішну транзакцію ще не підтверджено",
  "Waiting for 12 Polygon confirmations": "Очікуємо 12 підтверджень Polygon",
  "Invalid transfer value": "Неправильна сума переказу",
  "Mixed-token transaction requires review": "Транзакція з різними токенами потребує перевірки",
  "No supported transfer of at least 0.01 found for your wallet": "Не знайдено підтримуваного переказу від 0.01 на ваш гаманець",
  "Polygon RPC unavailable": "RPC Polygon недоступний",
  "Polygon RPC failed": "Помилка RPC Polygon",
  "Unable to verify deposit. Please retry later.": "Не вдалося перевірити депозит. Спробуйте пізніше.",
  "Your deposit wallet is not ready yet": "Ваш депозитний гаманець ще не готовий",
  "Authentication required": "Потрібно увійти в обліковий запис",
  "Invalid session": "Сесія недійсна",
  "Sign in to verify a deposit.": "Увійдіть для перевірки депозиту.",
  "Deposit verification failed.": "Перевірка депозиту не вдалася.",
  "Invalid wager or seed": "Неправильна ставка або зерно",
  "Sign in to play": "Увійдіть для гри",
  "Sign in to register": "Увійдіть для реєстрації",
  "Registration closed": "Реєстрацію закрито",
  "Tournament full": "Турнір заповнений",
  "Commitment changed; refresh": "Зобов’язання змінилося; оновіть дані",
  "Play live rooms to score; claim after the race ends": "Грайте в ігрових кімнатах для отримання балів; заберіть приз після завершення гонки",
  "Waiting for more players before starting": "Очікуємо більше гравців перед початком",
  "You are eliminated; claim when the event ends": "Ви вибули; заберіть приз після завершення події",
  "Other players remain; finish the event before claiming": "Залишилися інші гравці; дочекайтеся завершення події",
  "Prize reserve exhausted": "Резерв призів вичерпано",
  "Live service is not configured": "Сервіс ігор наживо не налаштовано",
  "Room is not active": "Кімната неактивна",
  "Room bankroll cannot cover this wager": "Банкрол кімнати не покриває цю ставку",
  "Wager outside room limits": "Ставка поза лімітами кімнати",
  "Invalid strategy": "Неправильна стратегія",
  "Invalid bet choice": "Неправильний вибір ставки",
  "Failed to fetch": "Не вдалося з’єднатися із сервером",
  "Champion": "Чемпіон",
  "Tier 0: Unverified": "Рівень 0: Без верифікації",
  "Tier 1: 2FA & Whitelist": "Рівень 1: 2FA та дозволені адреси",
  "Tier 2: Full Verified (VIP)": "Рівень 2: Повна верифікація (VIP)",
  "Make a Deposit": "Зробити депозит",
  "Instant top-up with no hidden fees": "Миттєве поповнення без прихованих комісій",
  "Confirm Payment": "Підтвердити оплату",
  "Load Wallet": "Завантажити гаманець",
  "Copied!": "Скопійовано!",
  "MAX": "МАКС",
  "Amount (USD)": "Сума (USD)",
  "Cancel": "Скасувати",
  "Card": "Картка",
  "Confirm Sandbox Payment": "Підтвердити тестову оплату",
  "Crypto (USDT)": "Крипто (USDT)",
  "Current Balance": "Поточний баланс",
  "Deposit": "Депозит",
  "Enter amount": "Введіть суму",
  "Fiat / Card": "Фіат / Картка",
  "Google Pay": "Google Pay",
  "Minimum: $10": "Мінімум: $10",
  "No real payment will be processed.": "Реальної оплати не буде.",
  "Payment Method": "Спосіб оплати",
  "Please sign in to view your deposit address": "Увійдіть, щоб переглянути адресу депозиту",
  "Recent Transactions": "Останні транзакції",
  "Sandbox Mode": "Тестовий режим",
  "Sign In / Register": "Увійти / Зареєструватися",
  "This will create a test deposit of": "Буде створено тестовий депозит на",
  "Wallet": "Гаманець",
  "0x\u2026": "0x…",
  "USDT": "USDT",
  "USDT.": "USDT.",
  "Deposit {amount}": "Депозит {amount}",
  "Deposit verified! ${amount} credited.": "Депозит перевірено! Зараховано ${amount}.",
  "Unable to complete request. Check your balance and history before retrying.": "Не вдалося виконати запит. Перевірте баланс та історію перед повтором.",

  "- No real payment. Click Deposit to test.": "— Без реальної оплати. Натисніть «Депозит» для перевірки.",
  "1st: 45% · 2nd: 27% · 3rd: 18% · 4th–5th: 5% each": "1 місце: 45% · 2: 27% · 3: 18% · 4–5: по 5%",
  "Available withdrawal balance:": "Доступний баланс для виведення:",
  "CV Confidence: 99.4% · Simulated recognition telemetry": "Впевненість CV: 99.4% · Симуляція розпізнавання",
  "CV Vision HUD": "Панель комп’ютерного зору CV",
  "Card payouts execute through the Onramper off-ramp provider flow and require merchant approval. No tokens are sent automatically to the provider by this widget. Follow its payout instructions; your withdrawal remains subject to the same balance and KYC limits.": "Виплати на картку проводить провайдер Onramper після схвалення мерчанта. Віджет не надсилає токени автоматично. Дотримуйтеся інструкцій провайдера; діють ті самі обмеження балансу та KYC.",
  "Client seed": "Клієнтське зерно",
  "Client seed:": "Клієнтське зерно:",
  "Commitment:": "Зобов’язання:",
  "Custom wager (USDT)": "Власна ставка (USDT)",
  "Daily withdrawal usage": "Використано добовий ліміт виведення",
  "Dealer bankroll:": "Банкрол дилера:",
  "Deposit address QR code": "QR-код адреси депозиту",
  "Destination Polygon Address": "Адреса одержувача в Polygon",
  "Fiat / Card (Off-Ramp)": "Фіат / Картка (виведення)",
  "Finish / Claim Prize": "Завершити / Отримати приз",
  "Funds are credited after 12 network confirmations.": "Кошти зараховуються після 12 підтверджень мережі.",
  "Knockout / Elimination Bracket": "Нокаут / Турнір на вибування",
  "Knockout bounties track eliminations; separate cash bounties are not funded in this event.": "Баунті враховують вибування; окремі грошові нагороди за них у цій події не фінансуються.",
  "Live Elimination Leaderboard": "Таблиця турніру на вибування",
  "Live Rooms Leaderboard Race": "Гонка лідерів ігрових кімнат",
  "Live table terminal": "Ігровий термінал",
  "Loading your Polygon USDT wallet...": "Завантаження вашого гаманця Polygon USDT…",
  "Network:": "Мережа:",
  "Off-ramp is not yet enabled on this merchant API key. Crypto withdrawals remain available.": "Виведення на картку ще не активоване для API-ключа мерчанта. Криптовиведення доступне.",
  "Onramper card payout checkout": "Виплата на картку через Onramper",
  "Open broadcast on YouTube": "Відкрити трансляцію на YouTube",
  "Open card payout checkout": "Відкрити виплату на картку",
  "Open in secure popup": "Відкрити у захищеному вікні",
  "Paste Polygon TX Hash to credit instantly": "Вставте хеш транзакції Polygon для перевірки депозиту",
  "Pocket": "Сектор",
  "Processing…": "Обробка…",
  "Round History Feed": "Історія раундів",
  "Round:": "Раунд:",
  "SHA-256 round proof": "Доказ раунду SHA-256",
  "Secure Onramper checkout": "Захищена оплата Onramper",
  "Send Polygon USDT or native USDC to this address. Funds credited after 12 confirmations.": "Надсилайте USDT у Polygon або нативний USDC на цю адресу. Зарахування після 12 підтверджень.",
  "Server seed:": "Серверне зерно:",
  "Sign in to withdraw.": "Увійдіть для виведення коштів.",
  "Strategy:": "Стратегія:",
  "Tournament SHA-256 proof ·": "Доказ турніру SHA-256 ·",
  "Tournament arena": "Турнірна арена",
  "USDT Deposit Address (": "Адреса депозиту USDT (",
  "USDT · Limits: $": "USDT · Ліміти: $",
  "USDT · rolling 24 hours": "USDT · за останні 24 години",
  "Use connected MetaMask address": "Використати підключену адресу MetaMask",
  "View transaction on Polygonscan": "Переглянути транзакцію на Polygonscan",
  "Waiting for your payment and Polygon confirmation.": "Очікуємо оплату та підтвердження Polygon.",
  "Wallet mode": "Режим гаманця",
  "Wallet setup is incomplete. Do not send funds until your deposit wallet is ready.": "Налаштування гаманця не завершене. Зачекайте готовності депозитної адреси, перш ніж надсилати кошти.",
  "Withdraw": "Виведення",
  "Withdraw Amount (USDT)": "Сума виведення (USDT)",
  "Withdraw funds": "Вивести кошти",
  "YouTube video player": "Відеопрогравач YouTube",
  "Your HD wallet is not ready yet. Withdrawals become available after wallet setup.": "Ваш HD-гаманець ще не готовий. Виведення стане доступним після налаштування.",
  "Your balance: $": "Ваш баланс: $",
  "Your completed rounds will appear here.": "Тут з’являться завершені раунди.",
  "· Nonce:": "· Номер раунду:",
  "· Starting stack: 250,000": "· Початковий стек: 250 000",
  "× · Payout $": "× · Виплата $",
  "$8K NLH Main Event Showcase / High-Roller Knockout Arena": "Демонстрація головної події NLH $8K / Нокаут-арена хайролерів",
  "A withdrawal request is pending. Check its status before starting another.": "Є незавершений запит на виведення. Перевірте його статус, перш ніж створювати новий.",
  "AT RISK": "ПІД ЗАГРОЗОЮ",
  "Awaiting table setup": "Очікування налаштування столу",
  "CHIP LEADER": "ЛІДЕР ЗА ФІШКАМИ",
  "Card payouts are not yet enabled on this merchant account. Use Crypto (USDT) instead.": "Виплати на картку ще не активовані для мерчанта. Скористайтеся криптовиведенням (USDT).",
  "Check withdrawal status": "Перевірити статус виведення",
  "Checkout initialization failed": "Не вдалося розпочати оплату",
  "Chip Stack / Points": "Стек фішок / Бали",
  "Commitment verified": "Зобов’язання перевірено",
  "Could not confirm hand; refresh standings.": "Не вдалося підтвердити роздачу; оновіть таблицю.",
  "Could not connect MetaMask.": "Не вдалося підключити MetaMask.",
  "Could not restore the previous request.": "Не вдалося відновити попередній запит.",
  "Crypto Deposit": "Криптодепозит",
  "Crypto Withdrawal": "Криптовиведення",
  "Dealer / Banker": "Дилер / Банкір",
  "Demo champion! Virtual showcase payout only.": "Чемпіон демо! Виплата лише віртуальна.",
  "Demo elimination — no real funds lost": "Вибування в демо — реальні кошти не втрачені",
  "Demo knockout won": "Нокаут у демо виграно",
  "Demo race points added. Funded race points come only from settled live-room wins.": "Демо-бали додано. У фінансованій гонці бали нараховуються лише за розраховані перемоги в ігрових кімнатах.",
  "Demo stack eliminated. Register to restart.": "Демо-стек вибув. Зареєструйтеся для нової гри.",
  "Deposit completed! Your balance has been updated.": "Депозит зараховано! Баланс оновлено.",
  "Failed to initialize your wallet. Please try again.": "Не вдалося налаштувати гаманець. Спробуйте ще раз.",
  "Failed to initiate deposit. Please try again.": "Не вдалося розпочати депозит. Спробуйте ще раз.",
  "Failed to load your wallet. Please try again.": "Не вдалося завантажити гаманець. Спробуйте ще раз.",
  "Game Loss": "Програш у грі",
  "Game Push": "Нічия у грі",
  "Game Win": "Виграш у грі",
  "IN PLAY": "У ГРІ",
  "Live Rooms Multiplier Race": "Гонка множників ігрових кімнат",
  "Live table data is unavailable. Please try later.": "Дані столу недоступні. Спробуйте пізніше.",
  "Live table setup is not yet available.": "Налаштування столу ще недоступне.",
  "Local demo standings · virtual chips and prizes · no wallet debit or credit": "Локальна демо-таблиця · віртуальні фішки та призи · баланс гаманця не змінюється",
  "MetaMask is not available in this browser.": "MetaMask недоступний у цьому браузері.",
  "Payment failed. Please try again.": "Оплата не вдалася. Спробуйте ще раз.",
  "Place Bet & Deal": "Поставити та роздати",
  "Projected Payout": "Очікувана виплата",
  "Proof verification failed — inspect round": "Перевірка доказу не вдалася — перегляньте раунд",
  "Rank #": "Місце №",
  "Register in the demo first.": "Спочатку зареєструйтеся в демо.",
  "Registered in local demo — no USDT charged.": "Зареєстровано в локальному демо — USDT не списано.",
  "Registration confirmed.": "Реєстрацію підтверджено.",
  "Registration failed": "Реєстрація не вдалася",
  "SHA-256 proof verified": "Доказ SHA-256 перевірено",
  "Sandbox deposit completed. Balance refresh is delayed; reopen this window to refresh.": "Тестовий депозит зараховано. Баланс оновлюється із затримкою; відкрийте вікно повторно.",
  "Sandbox deposit failed. Please try again.": "Тестовий депозит не вдався. Спробуйте ще раз.",
  "Send USDT securely on Polygon": "Безпечно надсилайте USDT у Polygon",
  "This transfer has already been credited.": "Цей переказ уже зараховано.",
  "Tournament Buy-In": "Турнірний бай-ін",
  "Tournament Prize": "Турнірний приз",
  "Unable to confirm round. Check history before retrying.": "Не вдалося підтвердити раунд. Перевірте історію перед повтором.",
  "Unable to confirm withdrawal. Check status before retrying.": "Не вдалося підтвердити виведення. Перевірте статус перед повтором.",
  "Unable to verify deposit.": "Не вдалося перевірити депозит.",
  "Verification failed": "Перевірка не вдалася",
  "Verify On-Chain Deposit": "Перевірити ончейн-депозит",
  "Waiting for the next deal": "Очікування наступної роздачі",
  "Wallet not found. Please try again.": "Гаманець не знайдено. Спробуйте ще раз.",
  "Withdraw USDT (Polygon)": "Вивести USDT (Polygon)",
  "Withdrawal completed.": "Виведення завершено.",
  "Withdrawal failed": "Виведення не вдалося",
  "Withdrawal limits unavailable. Please reopen this tab.": "Ліміти виведення недоступні. Відкрийте вкладку повторно.",
  "Withdrawal processing. Check status to continue.": "Виведення обробляється. Перевірте статус для продовження.",
  "You (Demo)": "Ви (демо)",
  "Processing...": "Обробка…",
  "Loading...": "Завантаження…",
  "Verifying…": "Перевірка…",
  "Dealing…": "Роздача…",
  "ELIMINATED": "ВИБУВ",
  "CASHED": "ВИПЛАЧЕНО",
  "Bounties": "Баунті",
  "Player": "Гравець",
  "Dealer": "Дилер",
  "Board": "Спільні карти",
  "virtual": "віртуально",
  "blackjack": "Блекджек",
  "roulette": "Рулетка",
  "baccarat": "Баккара",
  "holdem": "Холдем",
  "red": "червоний",
  "black": "чорний",
  "green": "зелений",
  "Main Hand (2x / BJ 2.5x)": "Основна рука (2× / блекджек 2.5×)",
  "Red (2x)": "Червоне (2×)",
  "Black (2x)": "Чорне (2×)",
  "Even (2x)": "Парне (2×)",
  "Odd (2x)": "Непарне (2×)",
  "Green Zero (36x)": "Зелений нуль (36×)",
  "Player (2x)": "Гравець (2×)",
  "Banker (1.95x)": "Банкір (1.95×)",
  "Tie (9x)": "Нічия (9×)",
  "Play Hand vs. Dealer (2x)": "Грати проти дилера (2×)",
  "Player wins showdown": "Гравець виграв розкриття",
  "Dealer wins showdown": "Дилер виграв розкриття",
  "Split pot": "Поділ банку",
  "Race finished": "Гонку завершено",
  "Your stack was eliminated": "Ваш стек вибув",
  "Knockout won": "Нокаут виграно",
  "Event finished": "Подію завершено",
  "Prize already claimed": "Приз уже отримано",
  "Wallet loading…": "Гаманець завантажується…",
  "Copy wallet address": "Копіювати адресу гаманця",
  "Balance:": "Баланс:",
  "Security setup is not available yet. No verification status has changed.": "Налаштування безпеки ще недоступне. Статус верифікації не змінено.",
  "Check both email addresses to confirm this change.": "Перевірте обидві електронні адреси, щоб підтвердити зміну.",
  "Unable to update email. Please try again.": "Не вдалося змінити електронну адресу. Спробуйте ще раз.",
  // ── Хедер / футер / навігація ─────────────────────────────────────
  'Close window': 'Закрити вікно',
  'Menu': 'Меню',
  'Close menu': 'Закрити меню',
  'Clear search': 'Очистити пошук',
  '+ Deposit': '+ Депозит',
  'Legal information': 'Правова інформація',
  'Fair live gaming with a transparent bankroll, protected MPC vaults and no crypto barriers.':
    'Ігри наживо з прозорим банкролом та захищеними MPC-сховищами.',
  'Platform': 'Платформа',
  'Home': 'Головна',
  'Live rooms': 'Ігрові кімнати',
  'Tournaments': 'Турніри',
  'Live Tables': 'Столи наживо',
  'Live events': 'Події наживо',
  'Position Payout Structure': 'Розподіл призових за місцями',
  'Register / Buy-In': 'Реєстрація / Бай-ін',
  'Play Tournament Hand': 'Зіграти турнірну роздачу',
  'For dealers': 'Дилерам',
  'Dealer application': 'Заявка дилера',
  'Company': 'Компанія',
  'About us': 'Про нас',
  'Security': 'Безпека',
  'How it works': 'Як це працює',
  'FAQ': 'Часті питання',
  'Contact': 'Контакти',
  'Resources': 'Ресурси',
  'Provably Fair': 'Доказова чесність',
  'Deposit calculator': 'Калькулятор депозиту',
  'AML check': 'AML-перевірка',
  'Computer Vision': "Комп'ютерний зір",
  'Legal & Trust': 'Правова інформація',
  'Terms of Service': 'Умови використання',
  'Privacy Policy': 'Політика конфіденційності',
  'AML / KYC Policy': 'Політика AML / KYC',
  'Responsible Gaming': 'Відповідальна гра',
  'Dealer Agreement': 'Угода дилера',
  'Cookie Policy': 'Політика щодо файлів cookie',
  '© 2026 DealerDAO. All rights reserved.': '© 2026 DealerDAO. Усі права захищені.',

  // ── Головна: хіро ─────────────────────────────────────────────────
  'Provably fair live gaming with your own bankroll and': 'Ігри наживо з власним банкролом і перевіркою результатів',
  'gaming without crypto barriers': 'грою без складнощів із криптовалютою',
  'DealerDAO combines direct video streams of live deals with neural-network card control (Computer Vision) and isolated MPC vaults. Launch your own streaming rooms or place bets with instant top-ups by card or Apple Pay.':
    'DealerDAO поєднує пряму відеотрансляцію роздач із нейромережевим контролем карт (Computer Vision) та ізольованими MPC-сховищами. Створюйте авторські стрім-кімнати або робіть ставки з миттєвим поповненням карткою чи Apple Pay.',
  'Calculate deposit': 'Розрахувати депозит',
  'Choose a live room': 'Обрати кімнату',

  // ── Головна: live rooms ───────────────────────────────────────────
  'Verified rooms streaming live': 'Перевірені кімнати наживо',
  'Every room is funded by the dealer\u2019s own USDT bankroll and verified by Computer Vision.':
    'Кожна кімната фінансується власним банкролом дилера в USDT та перевіряється Computer Vision.',
  '4 rooms live now': '4 кімнати у прямому ефірі',
  'View all rooms →': 'Переглянути всі кімнати →',

  // ── Головна: security ─────────────────────────────────────────────
  'Trust built into every deal and spin': 'Довіра, закладена в кожну роздачу та спін',
  'Every deal is transparent, every deposit is isolated.': 'Кожна роздача прозора, кожен депозит ізольований.',
  'Isolated MPC vaults': 'Ізольовані MPC-сховища',
  'Each room has its own vault smart contract. Dealer funds are never mixed with the platform’s capital.':
    'Сховищем кожної кімнати керує окремий смартконтракт. Кошти дилера зберігаються окремо від капіталу платформи.',
  'Computer Vision & Provably Fair': 'Computer Vision та Provably Fair',
  'A neural network reads the cards right on the table felt with a confidence score above 98%, and every deal result is recorded on-chain.':
    'Нейромережа розпізнає карти на столі з упевненістю понад 98 %. Результат роздачі записується в блокчейн.',
  'AML screening & fiat gateway': 'AML-скринінг та фіатний шлюз',
  'Continuous on-chain monitoring protects the vaults from dirty funds, while the fiat gateway lets you play without crypto barriers.':
    'Перевірка переказів у блокчейні захищає сховища від незаконних коштів. Баланс можна поповнити карткою.',
  'Room': 'Кімната',
  'Vault contract': 'Контракт сховища',
  'Segregated': 'Ізольовано',
  'Platform Capital': 'Капітал платформи',
  'Separate balance': 'Окремий баланс',
  'Detected card': 'Розпізнана карта',
  'A♠ · 98.7% conf': 'A♠ · 98,7% впевненості',
  'on-chain hash:': 'Хеш у блокчейні:',
  'AML Check': 'Перевірка AML',
  'Passed': 'Пройдено',
  'Low Risk': 'Низький ризик',
  'Illustrative verification data.': 'Демонстраційні дані перевірки.',

  // ── Головна: how it works ─────────────────────────────────────────
  'From calculator to': 'Від калькулятора до',
  'live room.': 'ігрової кімнати.',
  'Choose a role': 'Оберіть роль',
  'Step · Calculator': 'Крок · Калькулятор',
  'On-chain · MPC': 'Блокчейн · MPC',
  'AI · 98% CV': 'ШІ · 98% CV',
  'Status · Live': 'Статус · Ефір',
  'Filter · Live': 'Фільтр · Ефір',
  'Instant · Fiat/USDT': 'Миттєво · Фіат/USDT',
  'Verify · On-chain': 'Перевірка · Блокчейн',
  'Calculate your bankroll': 'Розрахуйте банкрол',
  'The calculator estimates the recommended deposit, risk buffer and break-even point for your room.':
    'Калькулятор порахує рекомендований депозит, буфер ризику та точку беззбитковості вашої кімнати.',
  'Deposit into the vault': 'Внесіть депозит у сховище',
  'Funds are locked in an isolated MPC vault by smart contract — only the room can access them.':
    'Кошти блокуються в ізольованому MPC-сховищі смарт-контрактом — доступ має лише кімната.',
  'Get verified': 'Пройдіть перевірку',
  'Connect your stream and table: Computer Vision calibrates to your felt and starts recording every deal.':
    'Підключіть трансляцію зі столу. Комп’ютерний зір налаштується на зображення й почне фіксувати роздачі.',
  'Launch the room': 'Запустіть кімнату',
  'Your room appears in the catalogue and you earn from every verified hand.':
    'Кімната з’явиться в каталозі, і ви отримуватимете дохід із кожної перевіреної роздачі.',
  'Pick a room': 'Оберіть кімнату',
  'Bankroll health': 'Стан банкролу',
  'Filter by game, bet limits and the dealer’s bankroll health.':
    'Відфільтруйте кімнати за грою, розміром ставок і станом банкролу дилера.',
  'Top up your balance': 'Поповніть баланс',
  'By card, Apple Pay or USDT — deposits land instantly, with no crypto barriers.':
    'Карткою, Apple Pay або USDT — депозит зараховується миттєво, без складнощів із криптовалютою.',
  'Play & verify': 'Грайте та перевіряйте',
  'Bet during the stream and verify any hand with its hash and CV log.':
    'Робіть ставки під час трансляції та перевіряйте роздачі за хешем і записом комп’ютерного зору.',

  // ── Головна: відгуки ──────────────────────────────────────────────
  'Testimonials': 'Відгуки',
  'Trusted by dealers and players': 'Нам довіряють дилери й гравці',
  'Dealers and players already on the platform.': 'Дилери та гравці, які вже працюють на платформі.',
  'For the first time I can prove to players that the deals are fair — the Computer Vision log removes all doubts. The room turned a profit within three weeks.':
    'Вперше можу довести гравцям, що роздачі чесні, — лог Computer Vision знімає усі питання. Кімната вийшла на прибуток за три тижні.',
  'I top up by card, play in USDT and can verify every hand with its hash. This is the only live casino I trust with my balance.':
    'Поповнюю карткою, граю у USDT, кожну роздачу можу перевірити хешем. Це єдиний live-casino, якому я довіряю баланс.',
  'The MPC vaults and AML screening passed our internal audit with no findings. The stream integration took one evening.':
    'MPC-сховища і AML-скринінг пройшли наш внутрішній аудит без зауважень. Інтеграція стріму зайняла один вечір.',
  'Dealer, Blackjack High Stakes': 'Дилер, Blackjack High Stakes',
  'Player, VIP tier': 'Гравець рівня VIP',
  'Dealer, Speed Roulette': 'Дилер, Speed Roulette',

  // ── Головна: CTA-панелі ───────────────────────────────────────────
  'Become a DealerDAO dealer': 'Станьте дилером DealerDAO',
  'Calculate your deposit, fund the vault and launch your own signature room today.':
    'Розрахуйте й внесіть депозит, щоб відкрити власну кімнату.',
  'Play in verified rooms': 'Грайте в перевірених кімнатах',
  'Pick a live room, top up by card and verify every deal independently.':
    'Оберіть кімнату, поповніть баланс карткою й самостійно перевіряйте роздачі.',
  'Browse rooms': 'Переглянути кімнати',

  // ── Калькулятор (заголовок секції) ────────────────────────────────
  'Interactive estimate': 'Інтерактивний розрахунок',
  'Streamer deposit calculator': 'Калькулятор депозиту для стрімерів',
  'Learn the exact recommended bankroll, risk buffer and break-even point for your room.':
    'Оцініть рекомендований банкрол, резерв на випадок втрат і точку беззбитковості кімнати.',

  // ── Ігрові кімнати (каталог) ────────────────────────────────────────
  'Choose a room by bankroll, bet limits and bankroll health status. Every deal is verified by Computer Vision in real time.':
    'Обирайте кімнату за банкролом, станом коштів і розміром ставок. Комп’ютерний зір перевіряє кожну роздачу в реальному часі.',

  // ── Сторінка кімнати ──────────────────────────────────────────────
  'Watch stream': 'Дивитися трансляцію',
  'Verify a deal': 'Перевірити роздачу',
  'Room bankroll': 'Банкрол кімнати',
  'Bet limits': 'Ліміти ставок',
  'CV accuracy': 'Точність CV',
  'Live table': 'Живий стіл',
  'The table, streaming live': 'Стіл у прямому ефірі',
  'A video stream with Computer Vision card recognition — every deal is recorded with a cryptographic hash.':
    'Відеопотік із розпізнаванням карт Computer Vision — кожна роздача фіксується з криптографічним хешем.',
  'Last verified hand': 'Остання верифікована роздача',
  'Cards on table': 'Карти на столі',
  'Result': 'Результат',
  'Player wins ×2': 'Перемога гравця ×2',
  'CV confidence': 'Впевненість CV',
  'Recorded': 'Зафіксовано',
  '12 seconds ago': '12 секунд тому',
  'Hand hash (SHA-256)': 'Хеш роздачі (SHA-256)',
  'Verify this hand': 'Перевірити цю роздачу',
  'Provably Fair: the server seed is embedded in the hand hash and published once the hand completes.':
    'Provably Fair: server seed зашитий у хеш роздачі та публікується після її завершення.',
  'Why this room can be trusted': 'Чому цій роздачі можна довіряти',
  'Three independent layers of verification for every room.': 'Три незалежні рівні перевірки для кожної кімнати.',
  'Real-time Computer Vision': 'Computer Vision у реальному часі',
  'The neural network recognises the cards directly from the table felt and cross-checks the result reported by the dealer.':
    'Нейромережа розпізнає карти безпосередньо з сукні столу та порівнює результат із заявленим дилером.',
  'Every hand verifiable': 'Перевірка кожної роздачі',
  'The hand hash, server seed and CV log are available to the player immediately after the round ends.':
    'Хеш роздачі, server seed та лог CV доступні гравцю одразу після завершення раунду.',
  'Isolated bankroll': 'Ізольований банкрол',
  'Room funds are locked in a separate MPC vault — the platform cannot move or swap them.':
    'Кошти кімнати зберігаються в окремому MPC-сховищі. Платформа не може їх перемістити чи обміняти.',
  'About this room': 'Питання щодо кімнати',
  'Common questions about this room': 'Часті питання про цю кімнату',
  'What do the Healthy / Watch / Low bankroll statuses mean?': 'Що означає статус банкролу Healthy / Watch / Low?',
  'It is a health indicator of the room’s bankroll. Healthy — the buffer covers more than 80% of a possible drawdown, Watch — 40–80%, Low — below 40%. Rooms with the Low status receive a liquidity credit or get suspended.':
    'Це індикатор здоровʼя банку кімнати. Healthy — буфер покриває понад 80% можливої просадки, Watch — 40–80%, Low — менше 40%. Кімнати зі статусом Low отримують кредит ліквідності або призупиняються.',
  'How do I verify the fairness of a specific hand?': 'Як перевірити чесність конкретної роздачі?',
  'Click “Verify this hand” — you will receive the hand hash, server seed and the card recognition log. You can compute the hash yourself and compare it with the result.':
    'Натисніть «Перевірити цю роздачу» — ви отримаєте хеш роздачі, server seed та лог розпізнавання карт. Хеш можна порахувати самостійно й порівняти з результатом.',
  'How fast are winnings paid out?': 'Як швидко виплачуються виграші?',
  'Winnings are credited to your balance right after Computer Vision verifies the hand — usually within 5 seconds of the round ending.':
    'Виграш зараховується на ваш баланс одразу після верифікації роздачі Computer Vision — зазвичай до 5 секунд після завершення раунду.',
  '← All live rooms': '← Усі ігрові кімнати',

  // ── Про нас ───────────────────────────────────────────────────────
  'About us | DealerDAO': 'Про нас | DealerDAO',
  'The DealerDAO mission: decentralized gaming, an open bankroll and the removal of crypto barriers.':
    'Місія DealerDAO — децентралізовані ігри з прозорим банкролом і простим поповненням балансу.',
  'About DealerDAO': 'Про DealerDAO',
  'Why we are building': 'Чому ми створюємо',
  'In traditional live gaming, players doubt the fairness of deals and face payout delays, while dealers depend on corporations. We are building a decentralized P2P ecosystem where smart contracts and computer vision act as the guarantor.':
    'У традиційних іграх наживо гравці можуть сумніватися в чесності роздач і довго чекати на виплати, а дилери залежать від операторів. Ми будуємо децентралізовану P2P-платформу зі смартконтрактами й перевіркою роздач за допомогою комп’ютерного зору.',
  'Provably Fair deals': 'Provably Fair роздач',
  'Capital commingling': 'Змішування капіталу',
  'CV control speed': 'Швидкість CV контролю',
  'Transparent live tables': 'Прозорі ігри наживо',
  'Predictable bankroll': 'Прогнозований банкрол',
  'The starting deposit calculator helps dealers choose a risk profile (Conservative, Balanced, Aggressive) and estimate the reserve and limits in advance.':
    'Калькулятор стартового депозиту допомагає дилерам обрати профіль ризику (Conservative, Balanced, Aggressive) та заздалегідь оцінити резерв і ліміти.',
  'Barrier-free gaming': "Безбар'єрна гра",
  'Players top up their balance in their usual USD currency with a bank card or Apple Pay — no hassle with gas fees or private keys.':
    'Поповнюйте баланс у доларах карткою або через Apple Pay. Комісії блокчейну й приватні ключі не потрібні.',
  'Every card verified': 'Перевірка кожної карти',
  'The neural network highlights the cards over the video stream, and the "Verify this hand" button instantly checks the deal result against the immutable on-chain hash.':
    'Нейромережа підсвічує карти поверх відеопотоку, а кнопка «Verify this hand» миттєво звіряє результат роздачі з незмінним on-chain хешем.',

  // ── Контакти ──────────────────────────────────────────────────────
  'Contact | DealerDAO': 'Контакти | DealerDAO',
  'Contact the DealerDAO team about partnerships, room launches or technical support.':
    "Зв'яжіться з командою DealerDAO щодо партнерства, запуску кімнат або технічної підтримки.",
  'Support & contact': "Підтримка та зв'язок",
  'Get in touch with DealerDAO': "Зв'яжіться з DealerDAO",
  'Have a question about integration, launching a game room, or need help? Write to us.':
    'Маєте запитання щодо інтеграції, запуску ігрової кімнати чи потребуєте допомоги? Напишіть нам.',
  'Your name': "Ваше ім'я",
  'Oleksandr': 'Олександр',
  'Reason for contact': 'Причина звернення',
  'Choose a category...': 'Оберіть категорію...',
  'Dealer application & opening a room': 'Заявка дилера та відкриття кімнати',
  'Technical support / Deposits': 'Технічна підтримка / Депозити',
  'Partnership & integration': 'Партнерство та інтеграція',
  'Legal questions / AML compliance': 'Юридичні питання / AML комплаєнс',
  'Message': 'Повідомлення',
  'Describe your question in detail...': 'Опишіть ваше запитання детально...',
  'Validate form': 'Перевірити форму',
  'Demo form. Use email or Telegram below to contact the team.':
    'Демонстраційна форма. Для зв’язку з командою скористайтеся поштою або Telegram нижче.',
  'Enable JavaScript to try the demo form.': 'Увімкніть JavaScript, щоб спробувати демонстраційну форму.',
  'Phone number': 'Номер телефону',
  'Example: +380501234567': 'Приклад: +380501234567',
  'I agree to the privacy policy.': 'Я погоджуюся з політикою конфіденційності.',
  'Read the privacy policy': 'Прочитати політику конфіденційності',
  'Enter at least 2 characters.': 'Введіть щонайменше 2 символи.',
  'Use +380 followed by 9 digits.': 'Після +380 введіть 9 цифр.',
  'Enter at least 10 characters.': 'Введіть щонайменше 10 символів.',
  'Confirm that you agree to the privacy policy.': 'Підтвердьте згоду з політикою конфіденційності.',
  'Form validation passed': 'Форма пройшла перевірку',
  'Close confirmation': 'Закрити підтвердження',
  'This demo validates your entries locally. No message was sent.':
    'Демонстраційна форма перевіряє введені дані локально. Повідомлення не надіслано.',

  // ── Дилерам ───────────────────────────────────────────────────────
  'For dealers & streamers | DealerDAO': 'Дилерам та стрімерам | DealerDAO',
  'Launch your own live gaming room with your own bankroll and earn up to 90% of the revenue.':
    'Відкрийте ігрову кімнату з власним банкролом і отримуйте до 90 % доходу.',
  "For streamers & dealers": "Для стрімерів та круп'є",
  'Launch your own live room on': 'Відкрийте ігрову кімнату на',
  'Run games live on your own bankroll, earn up to 90% of the room\u2019s GGR and attract a worldwide audience with no middlemen.':
    'Проводьте ігри у прямому ефірі на власний банкрол, отримуйте до 90% від GGR кімнати та залучайте аудиторію з усього світу без посередників.',
  'Submit the dealer application →': 'Подати анкету дилера →',
  'Review the Dealer Agreement': 'Ознайомитися з угодою дилера',
  'Registration & application': 'Реєстрація та анкета',
  "Complete the dealer application form and confirm basic experience or a willingness to stream.":
    "Заповніть анкету круп'є та підтвердіть базовий досвід або бажання стрімити.",
  'Camera calibration': 'Калібрування камери',
  'A 2-minute test: the neural network checks 1080p camera clarity and card lighting.':
    '2-хвилинний тест: нейромережа перевіряє чіткість камери 1080p та освітлення карт.',
  'Bankroll deposit': 'Внесення банкролу',
  'Fund your personal isolated MPC vault to cover the insurance on bets.':
    'Поповніть особисте сховище MPC, щоб створити резерв для виплат за ставками.',
  'Stream & payouts': 'Стрім та виплати',
  'Choose Blackjack, Roulette or Poker and go live. The smart contract settles every round.':
    'Оберіть Blackjack, Roulette або Poker і почніть ефір. Смарт-контракт розраховує кожен раунд.',

  // ── Калькулятор доходу дилера ─────────────────────────────────────
  'Dealer income potential calculator': 'Калькулятор потенційного доходу дилера',
  'Configure your future room and see estimated payouts.': 'Налаштуйте параметри своєї майбутньої кімнати та перегляньте орієнтовні виплати.',
  'Streaming hours per day:': 'Тривалість стріму на день:',
  'h': 'год.',
  '1 h': '1 год',
  '6 h': '6 год',
  '12 h': '12 год',
  'Average number of players at the table:': 'Середня кількість гравців за столом:',
  'players': 'гравців',
  '1 player': '1 гравець',
  '4 players': '4 гравці',
  '7 players (Full Ring)': '7 гравців (Full Ring)',
  'Average bet per round:': 'Середня ставка за раунд:',
  'Projected dealer income': 'Прогнозований дохід дилера',
  'USDT / month': 'USDT / міс',
  'Approximately': 'Орієнтовно',
  'USDT per shift': 'USDT за зміну',
  'Daily table turnover:': 'Денний оборот столу:',
  'Dealer share:': 'Частка дилера:',
  '90% of the table GGR': '90% від GGR столу',

  // ── Анкета дилера ─────────────────────────────────────────────────
  'Qualification & experience': 'Кваліфікація та досвід',
  'Technical readiness': 'Технічна готовність',
  'Fairness & trust': 'Чесність та довіра',
  'Legal consent': 'Юридична згода',
  '1. Qualification and game-running experience': '1. Кваліфікація та досвід проведення ігор',
  'Your name or nickname': "Ваше ім'я або нікнейм",
  'Contact email': 'Контактний Email',
  'Do you have experience working as a dealer (online/offline)?': 'Чи маєте досвід роботи дилером (онлайн/офлайн)?',
  'Yes, I have experience': 'Так, маю досвід',
  'Beginner (I will take the training)': 'Початківець (пройду навчання)',
  'Which games can you run?': 'Які ігри вмієте проводити?',
  'English language proficiency': 'Рівень володіння англійською мовою',
  'Basic (understanding bets)': 'Basic (Базовий / розуміння ставок)',
  'Intermediate (confident table communication)': 'Intermediate (Впевнена комунікація за столом)',
  'Fluent / Native': 'Fluent / Native (Вільний)',
  '2. Technical readiness and equipment': '2. Технічна готовність та обладнання',
  'Planned game-running format': 'Планований формат проведення гри',
  'Low-latency video stream (WebRTC / OBS Studio)': 'Відеострім низької затримки (WebRTC / OBS Studio)',
  'Twitch / YouTube RTMP source': 'Twitch / YouTube RTMP джерело',
  'Audio room + interactive 2D/3D canvas': 'Аудіо-кімната + інтерактивне 2D/3D полотно',
  'Fast text/chat dealer (Dice, Crash)': 'Швидкий текстовий/чат-дилер (Dice, Crash)',
  'Internet upload speed': "Швидкість інтернет-з'єднання (Upload)",
  '50+ Mbps (optimal for Full HD 60fps)': '50+ Mbps (Оптимально для Full HD 60fps)',
  '20-50 Mbps (stable for 1080p)': '20-50 Mbps (Стабільно для 1080p)',
  '10-20 Mbps (minimum acceptable)': '10-20 Mbps (Мінімальний допуск)',
  '< 10 Mbps (not recommended for video)': '< 10 Mbps (Не рекомендується для відео)',
  'Peripherals check': 'Перевірка наявності перифірії',
  'Webcam (at least 1080p 30fps)': 'Веб-камера (мінімум 1080p 30fps)',
  'A quality microphone with noise cancellation': 'Якісний мікрофон із шумопоглинанням',
  '3. Fairness, Provably Fair and arbitration': '3. Чесність, Provably Fair та арбітраж',
  'Key fairness standards of the DealerDAO platform:': 'Ключові стандарти чесності платформи DealerDAO:',
  'The platform provides cryptographic verification of results (Provably Fair). The Dealer agrees to keep the deck or wheel in constant camera view.':
    'Платформа забезпечує криптографічну перевірку результатів (Provably Fair). Дилер зобов\'язується тримати колоду або колесо в постійному полі зору камери.',
  'I understand the Provably Fair mechanism and agree that the seed hash is generated by the blockchain and cannot be tampered with.':
    'Я розумію механізм Provably Fair і згоден, що посівний хеш генерується блокчейном і не підлягає підміні.',
  'I agree to automatic CV analysis of card recognition and dealer movements to prevent fraud.':
    'Я погоджуюся на автоматичний CV-аналіз розпізнавання карт та рухів дилера для запобігання шахрайству.',
  'I agree to the video recording of all rounds and storing the logs in IPFS/Arweave for the arbitration of disputed bets.':
    'Я згоден на відеозапис усіх раундів та збереження логів в IPFS/Arweave для арбітражу спірних ставок.',
  '4. Legal consent and responsibility': '4. Юридична згода та відповідальність',
  '* All items are mandatory': '* Усі пункти обов\'язкові',
  'Please note: no item is selected by default. You must personally review the documents and provide explicit consent.':
    'Зверніть увагу: жоден пункт не вибраний за замовчуванням. Ви повинні особисто ознайомитися з документами та надати явну згоду.',
  'I accept the': 'Я приймаю',
  ', the rake distribution terms (80-90%) and the market-maker obligations.': ', умови розподілу рейку (80-90%) та обов\'язки маркетмейкера.',
  'I agree to the general': 'Я погоджуюся із загальними',
  'Terms of Use (Terms & Conditions)': 'Умовами використання (Terms & Conditions)',
  'of the DealerDAO platform.': 'платформи DealerDAO.',
  'I have read the': 'Я ознайомлений з',
  'AML/KYC Policy': 'Політикою AML/KYC',
  'and understand that suspicious transactions are forwarded to compliance.': 'і розумію, що підозрілі транзакції передаються в комплаєнс.',
  'I acknowledge the decisions of the DealerDAO Arbitration as final in case of disputed settlements or connection failure during a round.':
    'Я визнаю рішення Арбітражу DealerDAO як остаточне у разі спірних розрахунків або збою зв\'язку під час раунду.',
  'I confirm that I am of legal age (18+ or 21+ according to the legislation of my jurisdiction) and am not under sanctions.':
    'Я підтверджую, що досяг повноліття (18+ або 21+ згідно із законодавством моєї юрисдикції) і не знаходжусь під санкціями.',
  '← Back': '← Назад',
  'Next →': 'Далі →',
  'Submit the dealer application ✓': 'Подати заявку дилера ✓',
  'Please provide your name and email.': "Будь ласка, вкажіть ваше ім'я та email.",
  'All 5 legal items in Section 4 are mandatory.': 'Усі 5 юридичних пунктів у Розділі 4 є обов\'язковими для погодження.',

  // ── Депозит ───────────────────────────────────────────────────────
  'Make a deposit': 'Внести депозит',
  'Instant top-up of your gaming balance with no hidden fees': 'Миттєве поповнення ігрового балансу без прихованих комісій',
  'Card / Fiat': 'Картка / Фіат',
  'USDT / Crypto': 'USDT / Крипто',
  'Top-up amount (USD)': 'Сума поповнення (USD)',
  'Pay with Visa / Mastercard / Apple Pay': 'Оплатити карткою Visa / Mastercard / Apple Pay',
  'Minimum deposit:': 'Мінімальний депозит:',
  '10 USDT. Conversion happens automatically with no network fees.': '10 USDT. Конвертація відбувається автоматично без комісій мережі.',
  'USDT deposit address (Arbitrum One):': 'USDT адреса депозиту (Arbitrum One):',
  'Copy': 'Копіювати',
  'AML & custodial balance protection': 'AML та Кастодіальний захист балансу',
  'Funds are credited to your protected internal platform balance after 12 network confirmations. All incoming transactions undergo automatic AML screening.':
    'Кошти зараховуються на ваш захищений внутрішній баланс платформи після 12 підтверджень мережі. Усі вхідні транзакції проходять автоматичний AML-скринінг.',

  // ── FAQ ───────────────────────────────────────────────────────────
  'FAQ | DealerDAO': 'Часті питання (FAQ) | DealerDAO',
  'Answers about live games, MPC vaults, Provably Fair and withdrawals.':
    'Відповіді на запитання про ігри наживо, сховища MPC, перевірку Provably Fair та виведення коштів.',
  'Help center': 'Довідковий центр',
  'Frequently asked questions (FAQ)': 'Часті питання (FAQ)',
  'Learn everything about decentralized live gaming, isolated MPC vaults and the rules of playing without crypto barriers.':
    'Дізнайтеся, як працюють децентралізовані ігри наживо, ізольовані MPC-сховища та поповнення балансу.',
  'Search questions or keywords...': 'Пошук за питаннями або ключовими словами...',
  'Nothing found for your query. Try changing the keywords.': 'Нічого не знайдено за вашим запитом. Спробуйте змінити ключові слова.',
  'All questions': 'Усі запитання',
  'For players': 'Гравцям',
  'Security & CV': 'Безпека та CV',
  'Payments & AML': 'Платежі та AML',
  'Do I need a crypto wallet or Web3 knowledge to play?': 'Чи потрібен мені криптогаманець або знання Web3 для гри?',
  'No, a crypto wallet is not required. You can top up your balance with a Visa / Mastercard bank card or via Apple Pay and Google Pay. Automatic conversion to your internal USDT balance happens in the background — no gas fees or seed phrases needed.':
    'Ні, криптогаманець не потрібен. Поповніть баланс карткою Visa чи Mastercard, через Apple Pay або Google Pay. Кошти автоматично зараховуються в USDT без комісії мережі та без фрази відновлення.',
  'How can I verify the fairness of a card deal (Provably Fair)?': 'Як перевірити чесність роздачі карт (Provably Fair)?',
  'Every room stream has a "Verify this hand" action. Clicking it gives you the cryptographic hash of the round and a link to the immutable on-chain record. The Computer Vision system captures every card pulled from the shoe and compares it with the generated deck hash.':
    'У трансляції кожної кімнати є дія «Перевірити роздачу» (Verify this hand). Натиснувши її, ви отримуєте криптографічний хеш раунду та посилання на незмінний on-chain запис. Система Computer Vision фіксує кожну витягнуту з шуза карту та звіряє її зі згенерованим хешем колоди.',
  'What is the Bankroll Health indicator and why do I need it?': 'Що таке індикатор Bankroll Health і навіщо він потрібен?',
  'The indicator shows the financial state and liquidity of the room vault in real time. Green (Healthy) means full solvency, yellow (Warning) warns that the limit is approaching, and red (Low) automatically blocks high bets to protect payouts.':
    'Індикатор показує фінансовий стан та ліквідність сховища кімнати у реальному часі. Зелений колір (Healthy) означає повну платоспроможність, жовтий (Warning) попереджає про наближення до ліміту, а червоний (Low) автоматично блокує прийом високих ставок для захисту виплат.',
  'How can a dealer start running games on the DealerDAO platform?': 'Як дилеру почати проводити ігри на платформі DealerDAO?',
  'Just fill in the dealer application form, pass identity verification (Level 2 KYC), deposit the insurance bankroll into a personal MPC vault and set up the camera with table lighting for the neural network to recognise the cards.':
    'Заповніть анкету дилера, підтвердьте особу (KYC другого рівня) і внесіть страховий банкрол в особисте сховище MPC. Потім налаштуйте камеру й освітлення столу, щоб нейромережа розпізнавала карти.',
  'What are isolated MPC vaults and why are they safer?': 'Що таке ізольовані MPC-сховища і чим вони безпечніші?',
  'An MPC (Multi-Party Computation) vault is a cryptographically protected store whose keys are split between participants. The funds of each room are isolated: they are never mixed with the capital of other dealers or of the platform itself.':
    'MPC (Multi-Party Computation) сховище — це криптографічно захищене сховище, ключі до якого розділені між учасниками. Кошти кожної кімнати ізольовані: вони ніколи не змішуються з капіталом інших дилерів або самої платформи.',
  'What are the withdrawal limits without KYC?': 'Які діють ліміти на виведення коштів без проходження KYC?',
  'Under the progressive onboarding system, newcomers (Tier 0) can withdraw up to $100 / day with no documents. After activating 2FA and whitelisting, the limit rises to $2,000 / day. The full VIP limit of $50,000+ becomes available after the Sumsub ID check.':
    'За системою прогресивного онбордингу, новачки (Tier 0) можуть виводити до $100 / добу без документів. Після активації 2FA та вайтлістингу ліміт зростає до $2,000 / добу. Повноцінний VIP-ліміт від $50,000+ стає доступним саме після проходження перевірки ID в Sumsub.',
  'Why can a payment or crypto transaction be rejected by AML?': 'Чому платіж або криптовалютна транзакція можуть бути відхилені AML?',
  'AML screening through Chainalysis automatically blocks deposits from sanctioned addresses, darknet marketplaces or crypto mixers (Tornado Cash). See our AML/KYC Policy for details.':
    'AML-скринінг через Chainalysis автоматично блокує депозити з підсанкційних адрес, Darknet-майданчиків або крипто-міксерів (Tornado Cash). Детальніше дивіться у нашій Політиці AML/KYC.',

  // ── Акаунт: швидкий старт ─────────────────────────────────────────
  'Quick start at DealerDAO': 'Швидкий старт у DealerDAO',
  'P2P live games with no mandatory KYC. Start in 30 seconds.': 'Ігри P2P наживо без обов’язкової перевірки особи. Почніть за 30 секунд.',
  'Web3 wallet': 'Web3-гаманець',
  'Autonomous MPC vault': 'Автономне MPC-сховище',
  'or enter your details manually': 'або вкажіть дані вручну',
  'Table nickname': 'Нікнейм за столом',
  'Available ✓': 'Вільний ✓',
  'e.g. CryptoKnight': 'Наприклад: CryptoKnight',
  'Generate a random nickname': 'Згенерувати випадковий нікнейм',
  'Country of residence': 'Країна проживання',
  'Choose a country from the list...': 'Оберіть країну зі списку...',
  'US state': 'Штат США',
  'iGaming regulation': 'Регулювання iGaming',
  'Choose your state...': 'Оберіть ваш штат...',
  'Allowed jurisdictions (Legal & Regulated)': 'Дозволені юрисдикції (Legal & Regulated)',
  'Strictly restricted states (Restricted)': 'Штати з суворою забороною (Restricted)',
  'Region confirmed: P2P games are allowed in your state.': 'Регіон підтверджено: P2P-ігри дозволені у вашому штаті.',
  'State law prohibits online gaming: registration is blocked for state residents.':
    'Законодавство штату забороняє онлайн-ігри: реєстрація для резидентів штату заблокована.',
  'Recovery email': 'Email для відновлення доступу',
  'Recommended': 'Рекомендовано',
  'Balance protection:': 'Захист балансу:',
  'guarantees account recovery. 0% fee on your first withdrawal!': 'гарантує відновлення акаунта. 0% комісії на перше виведення коштів!',
  'I am': 'Мені виповнилося',
  '18+ years old': '18+ років',
  'I agree to the': 'Я погоджуюся з',
  'Initial limit:': 'Початковий ліміт:',
  'withdrawals up to $100/day with no documents. Activate 2FA or KYC to raise the limits.':
    'виведення до $100/день без документів. Для збільшення лімітів активуйте 2FA або KYC.',
  'Please fill in all required fields and confirm you are 18+.': "Будь ласка, заповніть усі обов'язкові поля та підтвердьте вік 18+.",
  'The law of the selected state prohibits online gaming.': 'Законодавство обраного штату забороняє участь в онлайн-іграх.',
  'Create account & enter the tables': 'Створити акаунт і перейти до столів',
  'Ukraine (UKR)': 'Україна (UKR)',
  'Poland (POL)': 'Польща (POL)',
  'Germany (DEU)': 'Німеччина (DEU)',
  'United Kingdom (GBR)': 'Велика Британія (GBR)',
  'USA — state selection required': 'США (USA) — Потрібен вибір штату',
  'Canada (CAN)': 'Канада (CAN)',
  'Other jurisdiction': 'Інша юрисдикція',
  'Nevada — Allowed ✓': 'Невада (Nevada / NV) — Дозволено ✓',
  'New Jersey — Allowed ✓': 'Нью-Джерсі (New Jersey / NJ) — Дозволено ✓',
  'Pennsylvania — Allowed ✓': 'Пенсильванія (Pennsylvania / PA) — Дозволено ✓',
  'Michigan — Allowed ✓': 'Мічиган (Michigan / MI) — Дозволено ✓',
  'California — Allowed ✓': 'Каліфорнія (California / CA) — Дозволено ✓',
  'Florida — Allowed ✓': 'Флорида (Florida / FL) — Дозволено ✓',
  'Texas — Allowed ✓': 'Техас (Texas / TX) — Дозволено ✓',
  'New York — Allowed ✓': 'Нью-Йорк (New York / NY) — Дозволено ✓',
  'Other state without a direct ban — Allowed ✓': 'Інший штат без прямої заборони — Дозволено ✓',
  'Washington — Restricted': 'Вашингтон (Washington / WA) — Заборонено',
  'Utah — Restricted': 'Юта (Utah / UT) — Заборонено',
  'Idaho — Restricted': 'Айдахо (Idaho / ID) — Заборонено',
  'Hawaii — Restricted': 'Гаваї (Hawaii / HI) — Заборонено',

  // ── Акаунт: Центр безпеки ─────────────────────────────────────────
  'Security & limits center': 'Центр безпеки та лімітів',
  'Progressive withdrawal levels': 'Прогресивні рівні виведення коштів',
  'Used today:': 'Використано сьогодні:',
  '(VIP Unlimited)': '(VIP Безліміт)',
  'Backup email:': 'Резервний Email:',
  '✓ Linked · 0% fee active': "✓ Прив'язано · 0% fee активний",
  'Add an email to protect your account': 'Додайте Email для захисту акаунта',
  'Not linked': "Не прив'язано",
  'You skipped the email step during registration. Add it now to enable account recovery and a 0% fee on your first withdrawal!':
    'Ви пропустили вказання email під час реєстрації. Додайте його зараз для відновлення доступу та активації 0% комісії на перше виведення!',
  'Save email': 'Зберегти Email',
  'Enter a valid email address.': 'Введіть дійсну адресу електронної пошти.',
  'Stage 1: Start': 'Етап 1: Старт',
  'Active · $100/d': 'Активно · $100/д',
  'Stage 2: Security': 'Етап 2: Захист',
  'Stage 3: KYC': 'Етап 3: KYC',
  'Stage 2: 2FA & whitelisting': 'Етап 2: 2FA та Whitelisting',
  'Raises the withdrawal limit to $2,000/day': 'Підвищує ліміт виведення до $2,000/добу',
  '2FA active ✓': '2FA Активно ✓',
  'Activate 2FA': 'Активувати 2FA',
  '2FA activated! Limit raised to $2,000/day.': '2FA активовано! Ліміт збільшено до $2,000/добу.',
  'Enter a 6-digit numeric code.': 'Введіть 6-значний числовий код.',
  'Stage 3: Raising the limit to $50,000+ / day (KYC)': 'Етап 3: Збільшення ліміту до $50,000+ / добу (KYC)',
  'The limit increase to $50,000+ USDT/day (VIP) happens ONLY after identity verification via the Sumsub SDK.':
    'Збільшення ліміту до $50,000+ USDT/добу (VIP) відбувається САМЕ ПІСЛЯ підтвердження особи через Sumsub SDK.',
  'Identity verified (Sumsub ID approved)!': 'Особу верифіковано (Sumsub ID Approved)!',
  'The daily limit has been raised after KYC to $50,000+ / day. All VIP tables are available.':
    'Добовий ліміт успішно збільшено саме після KYC до $50,000+ / добу. Доступні всі VIP-столи.',
  'Run Sumsub verification (raise the limit to $50,000+)': 'Пройти перевірку Sumsub (Збільшити ліміт до $50,000+)',
  'Sumsub document check…': 'Перевірка документів Sumsub...',

  // ── Юридичний центр ───────────────────────────────────────────────
  'Legal center & Compliance': 'Правила та документи',
  'Legal center & Compliance | DealerDAO': 'Правила та документи | DealerDAO',
  'Terms of Service, Privacy Policy, AML/KYC, Responsible Gaming and the Dealer Agreement.':
    'Умови використання, політика конфіденційності, правила AML / KYC, відповідальна гра та угода дилера.',
  'Legal documents': 'Документи DealerDAO',
  'Transparency, accountability and the protection of player and dealer rights in decentralized live gaming.':
    'Правила роботи платформи та захисту прав гравців і дилерів.',
  'Platform rules and payment guarantees.': 'Правила платформи та гарантії виплат.',
  'How your data is collected and protected.': 'Як збираються та захищаються ваші дані.',
  'Anti-money-laundering and KYC rules.': 'Правила протидії відмиванню коштів та KYC.',
  'Tools and limits for safe play.': 'Інструменти та ліміти для безпечної гри.',
  'The terms of independent dealers.': 'Умови роботи незалежних дилерів.',
  'How cookies and local storage are used.': 'Використання cookie та локального сховища.',
  'Read the document →': 'Читати документ →',

  // ── Заголовки сторінок ────────────────────────────────────────────
  'DealerDAO — decentralized live gaming platform': 'DealerDAO — децентралізована платформа ігор наживо',
  'Fair live games with your own bankroll, Computer Vision card control and gaming without crypto barriers.':
    'Ігри наживо з власним банкролом, перевіркою карт за допомогою комп’ютерного зору й простим поповненням балансу.',
  'DealerDAO — decentralized live-gaming platform': 'DealerDAO — децентралізована платформа ігор наживо',
  'Live rooms — DealerDAO': 'Ігрові кімнати — DealerDAO',
  'Tournaments — DealerDAO': 'Турніри — DealerDAO',
  'Tournament broadcasts, knockout stacks, leaderboard races and transparent position payouts.':
    'Трансляції турнірів, таблиці лідерів і прозорі виплати за підсумкові місця.',
  'Dealer application | DealerDAO': 'Анкета кандидата в дилери | DealerDAO',
  'Submit an official application to open a live room on the DealerDAO platform.':
    'Подайте заявку на відкриття ігрової кімнати на платформі DealerDAO.',
  'Official application': 'Офіційна заявка',
  'Dealer application form': 'Анкета дилера платформи',
  'Complete 4 sections: experience, technical requirements, Provably Fair standards and legal consent. Review takes up to 24 hours.':
    'Заповніть 4 розділи: досвід, технічні вимоги, стандарти Provably Fair та юридичну згоду. Розгляд триває до 24 годин.',
  'Terms of Service | DealerDAO': 'Умови використання | DealerDAO',
  'Privacy Policy | DealerDAO': 'Політика конфіденційності | DealerDAO',
  'AML / KYC Policy | DealerDAO': 'Політика AML / KYC | DealerDAO',
  'Responsible Gambling | DealerDAO': 'Відповідальна гра | DealerDAO',
  'Dealer Agreement | DealerDAO': 'Угода дилера | DealerDAO',
  'Cookie Policy | DealerDAO': 'Політика щодо файлів cookie | DealerDAO',
  'Legal center': 'Юридичний центр',
  'US states availability | DealerDAO': 'Доступність у штатах США | DealerDAO',
  'Online casino availability by US state': 'Доступність онлайн-казино по штатах США',
  'Real-money online casino availability by US state, as of 2026.':
    'Доступність онлайн-казино на реальні гроші по штатах США станом на 2026 рік.',
  'US state availability': 'Доступність у штатах США'
};

// ── Машинерія перекладу ─────────────────────────────────────────────

const originalTexts = new WeakMap<Text, string>();
const originalAttrs = new WeakMap<Element, Record<string, string>>();

let currentLang: 'uk' | 'en' = 'en';
let observer: MutationObserver | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

const TRANSLATABLE_ATTRS = ['placeholder', 'aria-label', 'alt', 'title'];

function translateNode(raw: string, map: TextMap | null): string {
  const key = raw.trim();
  if (!key) return raw;
  if (map) {
    const replacement = map[key];
    if (replacement !== undefined && replacement !== key) {
      return raw.replace(key, replacement);
    }
    return raw;
  }
  return raw;
}

function walkTextNodes(root: Node, map: TextMap | null) {
  const children = Array.from(root.childNodes);
  for (const child of children) {
    if (child.nodeType === Node.TEXT_NODE) {
      const textNode = child as Text;
      const raw = textNode.textContent ?? '';
      if (map) {
        const translated = translateNode(raw, map);
        if (translated !== raw) {
          originalTexts.set(textNode, raw);
          textNode.textContent = translated;
        }
      } else {
        const original = originalTexts.get(textNode);
        if (original !== undefined && original !== raw) {
          textNode.textContent = original;
        }
      }
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as Element;
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE') continue;
      if (el.matches('[data-i18n-ignore], [translate="no"]')) continue;
      walkTextNodes(el, map);
    }
  }
}

function walkAttributes(map: TextMap | null) {
  const elements = document.querySelectorAll<HTMLElement>('body *');
  elements.forEach((el) => {
    if (el.closest('[data-i18n-ignore], [translate="no"]')) return;
    TRANSLATABLE_ATTRS.forEach((attr) => {
      const value = el.getAttribute(attr);
      if (!value || !value.trim()) return;
      if (map) {
        const translated = translateNode(value, map);
        if (translated !== value) {
          if (!originalAttrs.has(el)) originalAttrs.set(el, {});
          const store = originalAttrs.get(el)!;
          if (!(attr in store)) store[attr] = value;
          el.setAttribute(attr, translated);
        }
      } else {
        const store = originalAttrs.get(el);
        const original = store?.[attr];
        if (original !== undefined) el.setAttribute(attr, original);
      }
    });
  });
}

function apply(lang: 'uk' | 'en') {
  currentLang = lang;
  document.documentElement.lang = lang;
  const map = lang === 'uk' ? EN_UK : null;
  walkTextNodes(document.body, map);
  walkAttributes(map);

  // Page and social metadata use the same labels as the visible content.
  const titleEl = document.querySelector('title');
  if (titleEl) walkTextNodes(titleEl, map);
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="description"], meta[property="og:title"], meta[property="og:description"]')) {
    const original = originalAttrs.get(meta)?.content ?? meta.content;
    const value = map ? translateNode(original, map) : original;
    if (value !== meta.content) {
      originalAttrs.set(meta, { content: original });
      meta.content = value;
    }
  }
}

/** Зовнішній API для сценаріїв, які не можуть покладатися на DOM-walker (напр. alert). */
export function translateToUa(text: string): string {
  const key = text.trim();
  return text.replace(key, EN_UK[key] ?? key);
}

export function initStaticI18n(signal: AbortSignal) {
  if (typeof window === 'undefined' || observer) return;

  const saved: 'uk' | 'en' = localStorage.getItem('dealerdao_lang') === 'uk' ? 'uk' : 'en';
  currentLang = saved;
  document.documentElement.lang = saved;
  if (saved === 'uk') apply(saved);

  window.addEventListener('dealerdao:langchange', (event) => {
    apply((event as CustomEvent<'uk' | 'en'>).detail === 'uk' ? 'uk' : 'en');
  }, { signal });

  // Динамічний контент (модалки, Svelte-остріви, фільтри) — підхоплюємо після змін DOM
  observer = new MutationObserver(() => {
    if (currentLang !== 'uk') return;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      apply('uk');
    }, 120);
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  signal.addEventListener('abort', () => {
    observer?.disconnect();
    observer = null;
    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = null;
  }, { once: true });
}
