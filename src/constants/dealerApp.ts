export const DEALER_APP_TEXT = {
  progress: {
    stepOf: (current: number, total: number) => `Крок ${current} з ${total}`,
    stepTitles: [
      "Кваліфікація та досвід",
      "Технічна готовність",
      "Чесність та довіра",
      "Юридична згода"
    ]
  },
  step1: {
    title: "1. Кваліфікація та досвід проведення ігор",
    nameLabel: "Ваше ім'я або нікнейм",
    namePlaceholder: "Marcus",
    emailLabel: "Контактний Email",
    emailPlaceholder: "dealer@example.com",
    experienceQuestion: "Чи маєте досвід роботи ділером (онлайн/офлайн)?",
    expOptionYes: "Так, маю досвід",
    expOptionNo: "Початківець (пройду навчання)",
    gamesQuestion: "Які ігри вмієте проводити?",
    games: {
      blackjack: "Blackjack",
      roulette: "Roulette",
      baccarat: "Baccarat",
      poker: "Poker"
    },
    englishLabel: "Рівень володіння англійською мовою",
    englishOptions: [
      { value: "basic", label: "Basic (Базовий / розуміння ставок)" },
      { value: "intermediate", label: "Intermediate (Впевнена комунікація за столом)" },
      { value: "fluent", label: "Fluent / Native (Вільний)" }
    ]
  },
  step2: {
    title: "2. Технічна готовність та обладнання",
    streamFormatLabel: "Планований формат проведення гри",
    streamFormats: [
      { value: "webrtc", label: "Відеострім низької затримки (WebRTC / OBS Studio)" },
      { value: "twitch", label: "Twitch / YouTube RTMP джерело" },
      { value: "voice", label: "Аудіо-кімната + інтерактивне 2D/3D полотно" },
      { value: "chat", label: "Швидкий текстовий/чат-дилер (Dice, Crash)" }
    ],
    internetSpeedLabel: "Швидкість інтернет-з'єднання (Upload)",
    internetSpeeds: [
      { value: "50+", label: "50+ Mbps (Оптимально для Full HD 60fps)" },
      { value: "20-50", label: "20-50 Mbps (Стабільно для 1080p)" },
      { value: "10-20", label: "10-20 Mbps (Мінімальний допуск)" },
      { value: "below10", label: "< 10 Mbps (Не рекомендується для відео)" }
    ],
    peripheralsLabel: "Перевірка наявності перифірії",
    cameraLabel: "Веб-камера (мінімум 1080p 30fps)",
    micLabel: "Якісний мікрофон із шумопоглинанням"
  },
  step3: {
    title: "3. Чесність, Provably Fair та арбітраж",
    bannerTitle: "Ключові стандарти чесності платформи DealerDAO:",
    bannerDesc: "Платформа забезпечує криптографічну перевірку результатів (Provably Fair). Ділер зобов'язується тримати колоду або колесо в постійному полі зору камери.",
    check1: "Я розумію механізм Provably Fair і згоден, що посівний хеш генерується блокчейном і не підлягає підміні.",
    check2: "Я погоджуюся на автоматичний CV-аналіз розпізнавання карт та рухів ділера для запобігання шахрайству.",
    check3: "Я згоден на відеозапис усіх раундів та збереження логів в IPFS/Arweave для арбітражу спірних ставок."
  },
  step4: {
    title: "4. Юридична згода та відповідальність",
    requiredNote: "* Усі пункти обов'язкові",
    warningNotice: "Зверніть увагу: жоден пункт не вибраний за замовчуванням. Ви повинні особисто ознайомитися з документами та надати явну згоду.",
    checkDealer: {
      before: "Я приймаю ",
      link: "Угоду Ділера (Dealer Agreement)",
      after: ", умови розподілу рейку (80-90%) та обов'язки маркетмейкера."
    },
    checkTerms: {
      before: "Я погоджуюся із загальними ",
      link: "Умовами використання (Terms & Conditions)",
      after: " платформи DealerDAO."
    },
    checkAml: {
      before: "Я ознайомлений з ",
      link: "Політикою AML/KYC",
      after: " і розумію, що підозрілі транзакції передаються в комплаєнс."
    },
    checkArbitrage: "Я визнаю рішення Арбітражу DealerDAO як остаточне у разі спірних розрахунків або збою зв'язку під час раунду.",
    checkAge: "Я підтверджую, що досяг повноліття (18+ або 21+ згідно із законодавством моєї юрисдикції) і не знаходжусь під санкціями."
  },
  navigation: {
    prev: "← Назад",
    next: "Далі →",
    submit: "Подати заявку ділера ✓"
  },
  success: {
    title: "Заявку успішно надіслано!",
    description: (name: string, email: string) => `Дякуємо, ${name}! Комплаєнс-офіцер платформи розгляне вашу анкету та результати тесту протягом 24 годин. Сповіщення надійде на ${email}.`,
    homeButton: "Повернутися на головну"
  },
  errors: {
    requiredFields: "Будь ласка, вкажіть ваше ім'я та email.",
    requiredLegal: "Усі 5 юридичних пунктів у Розділі 4 є обов'язковими для погодження."
  }
} as const;
