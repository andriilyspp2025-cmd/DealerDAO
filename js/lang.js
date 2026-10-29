(() => {
  const translations = {
    en: {
      pageTitle: "DealerDAO — Decentralized Live Streaming Gaming Platform",
      metaDesc: "Provably fair live games with Computer Vision card tracking and credit card deposits. Launch your USDT room or join tables on DealerDAO now!",
      metaKeywords: "Web3 games, live online games, blockchain gaming, live dealer games, USDT crypto games, stream gaming platform, decentralized live gaming, gaming streams with betting, Web3 games credit card deposit, create stream game room, deposit calculator for streamer, USDT bankroll calculation, provably fair card verification, computer vision live games, Apple Pay crypto streaming games",
      skipLink: "Skip to main content",
      navLogoAria: "DealerDAO home",
      mainNavAria: "Main navigation",
      navLiveRooms: "Live rooms",
      navHowItWorks: "How it works",
      navSecurity: "Security & Trust",
      navAbout: "About us",
      navForDealers: "For dealers",
      navSignIn: "Sign in / Register",
      navCalculate: "Calculate deposit",
      navDeposit: "Deposit",
      menuOpenAria: "Open menu",
      menuCloseAria: "Close menu",
      langSwitchAria: "Language selection",
      langEnAria: "English",
      langUkAria: "Ukrainian",

      // Hero
      heroBadge: "Provably Fair",
      heroTitle: "Provably fair live gaming with your own bankroll and zero crypto barriers",
      heroDesc: "DealerDAO combines real-time computer vision card tracking and blockchain transparency with a seamless USD gaming experience. Create custom stream rooms with predictable USDT risk or place bets using card deposits and public bankroll health indicators.",
      heroCtaPrimary: "Calculate deposit & create room",
      heroCtaSecondary: "Choose a live room",

      // Live rooms
      roomsTitle: "Verified live games running right now",
      roomsDesc: "Catalog of custom live rooms funded by dealers in USDT and verified by real-time computer vision.",
      badgeLive: "Live",
      badgeVerified: "CV-Verified",
      room1Game: "Blackjack",
      room1Tag: "High stakes",
      room1Dealer: "Dealer Marcus",
      room2Game: "Roulette",
      room2Tag: "European",
      room2Dealer: "Dealer Elena",
      room3Game: "Baccarat",
      room3Tag: "Squeeze",
      room3Dealer: "Dealer Tom",
      room4Game: "Poker",
      room4Tag: "Texas Hold'em",
      room4Dealer: "Dealer Alex",
      statBankrollHealth: "Bankroll health",
      statHealthy: "Healthy",
      statWarning: "Warning",
      statLow: "Low",
      statBankroll: "Bankroll",
      roomBetLimits: "Bet limits",
      roomWatchStream: "Watch live stream",

      // Calculator
      calcTitle: "Deposit calculator for streamers",
      calcDesc: "Pick your game and limits. See minimum deposit, theoretical maximum loss, reserve, and break-even point instantly.",
      calcGameLabel: "Game type",
      gameBlackjack: "Blackjack",
      gameRoulette: "Roulette",
      gameBaccarat: "Baccarat",
      gamePoker: "Poker",
      calcMinBetLabel: "Min bet (USDT)",
      calcMaxBetLabel: "Max bet (USDT)",
      calcRiskLegend: "Risk profile",
      riskConservative: "Conservative",
      riskBalanced: "Balanced",
      riskAggressive: "Aggressive",
      calcButton: "Calculate",
      calcResultHeader: "CALCULATOR RESULT",
      calcResultBankrollLabel: "Recommended bankroll",
      calcResultBufferLabel: "Risk buffer",
      calcResultCta: "Calculate deposit & launch room",

      // Security
      secTitle: "Provably Fair trust built into every hand and spin",
      secDesc: "Your bankroll stays in an isolated MPC vault. Viewers independently verify every round via Computer Vision and immutable logs.",
      secVaultsTitle: "Isolated MPC vaults",
      secVaultsDesc: "Each room gets its own vault created automatically. Funds never mix with platform assets or other dealers.",
      secCvTitle: "Computer Vision & Provably Fair",
      secCvDesc: "Cameras track every card with real-time confidence scores. Viewers verify cryptographic hashes on-chain instantly.",
      secAmlTitle: "AML screening & fiat gateway",
      secAmlDesc: "Deposit by card, Apple Pay, or Google Pay with zero crypto knowledge, backed by real-time AML screening and background conversion.",

      // How it works
      hiwTitle: "From calculator to live room",
      hiwDesc: "Two clear paths: launching a room for dealers, and seamless play for players.",
      hiwDealersTitle: "For dealers",
      hiwDealersStep1: "Calculate your minimum deposit in the live calculator.",
      hiwDealersStep2: "Fund your auto-created isolated MPC vault.",
      hiwDealersStep3: "Complete fast AML dealer application.",
      hiwDealersStep4: "Launch your custom live stream room with CV verification.",
      hiwPlayersTitle: "For players",
      hiwPlayersStep1: "Deposit USD with credit card or Apple Pay.",
      hiwPlayersStep2: "Choose a CV-Verified room with public Bankroll Health.",
      hiwPlayersStep3: "Play live and verify any hand via Provably Fair log.",

      // About us
      aboutBadge: "About DealerDAO",
      aboutDesc: "In live gaming, players fear insolvencies and rigged decks, while streamers struggle with complex crypto management and bankroll exhaustion. DealerDAO eliminates these barriers, combining blockchain transparency with intuitive Web2 onboarding.",
      aboutStat1Val: "100%",
      aboutStat1Label: "Provably fair deals",
      aboutStat2Val: "0%",
      aboutStat2Label: "Capital mixing",
      aboutStat3Val: "< 1s",
      aboutStat3Label: "CV verification speed",
      aboutStat4Val: "24/7",
      aboutStat4Label: "Live transparent tables",
      aboutPillar1Title: "Predictable launch for streamers",
      aboutPillar1Desc: "The deposit calculator allows streamers to select a risk profile (Conservative, Balanced, Aggressive) and calculate required USDT bankroll, reserve, theoretical max loss, and break-even point in advance. Every room gets an isolated MPC vault.",
      aboutPillar2Title: "Play without crypto barriers",
      aboutPillar2Desc: "Players deposit USD via credit card, Apple Pay, or Google Pay — background conversion into USDT happens automatically with zero seed phrases or gas fees.",
      aboutPillar3Title: "Verification of every deal",
      aboutPillar3Desc: "Computer vision tracks cards on top of the live video stream, and the 'Verify this hand' action reconciles rounds against the immutable blockchain log (Provably Fair). Bankroll Health and AML screening maintain open solvency.",
      aboutStatsAria: "Key metrics",

      // CTA
      ctaAria: "Get started",
      ctaButton: "Calculate deposit & create room",

      // Contact page
      contactPageTitle: "Contact Us | DealerDAO",
      contactMetaDesc: "Get in touch with the DealerDAO team for live room launches, developer inquiries, technical support, and partnership opportunities.",
      contactBackHome: "Back to home",
      contactBadge: "Support & Inquiries",
      contactTitle: "Contact DealerDAO",
      contactSubtitle: "Have questions about launching a stream room, integrating Provably Fair verification, or need assistance? Fill out the form below or reach us via our official channels.",
      contactFieldName: "Name",
      contactNamePlaceholder: "Enter your name",
      contactFieldEmail: "Email",
      contactEmailPlaceholder: "name@example.com",
      contactFieldReason: "Reason for contact",
      contactReasonSelect: "Select a reason...",
      contactReasonDealer: "Dealer application & stream room setup",
      contactReasonGeneral: "General inquiry",
      contactReasonSupport: "Technical support & AML screening",
      contactReasonPartnership: "Partnership & business integrations",
      contactReasonSecurity: "Computer Vision & Provably Fair audit",
      contactReasonOther: "Other",
      contactFieldMessage: "Message",
      contactMessagePlaceholder: "Describe your question or proposal...",
      contactSubmitBtn: "Send message",
      contactDirectChannels: "Official Channels",
      contactDirectDesc: "For instant support, dealer coordination, and community updates, reach out directly.",
      contactResponseTime: "Average response time: < 24h",
      contactEmailBannerTitle: "Prefer direct email?",
      contactEmailBannerDesc: "If you prefer writing directly from your mail client — reach us at the official team inbox.",
      breadcrumbAria: "Breadcrumb navigation",

      // Footer
      footerTagline: "Provably fair live gaming with your own bankroll.",
      footerNavAria: "Footer navigation",
      footerColPlatform: "Platform",
      footerHome: "Home",
      footerForDealers: "For dealers",
      footerDealerApp: "Dealer application",
      footerLiveRooms: "Live rooms",
      footerColCompany: "Company",
      footerAbout: "About us",
      footerSecurity: "Security & Trust",
      footerHowItWorks: "How it works",
      footerFaq: "FAQ",
      footerContact: "Contact",
      footerColResources: "Resources",
      footerProvablyFair: "Provably fair",
      footerCalculator: "Deposit calculator",
      footerAml: "AML screening",
      footerCv: "Computer vision",
      footerCopyright: "© 2026 DealerDAO. All rights reserved.",
      footerLegal: "Privacy policy · Terms of service · Responsible gaming",
      footerCommunityAria: "Community links",

      // Modals
      modalCloseAria: "Close dialog",
      modalEyebrow: "Error",
      modal1Title: "Payment declined",
      modal1Desc: "Your bank declined the card payment of 100 USD. No money was taken and your balance has not changed.",
      modal1Btn1: "Try another card",
      modal1Btn2: "Pay with Apple Pay",
      modal2Title: "Bet exceeds the room limit",
      modal2Desc: "This table accepts bets from 50 to 500 USDT. Your bet of 750 USDT is above the maximum. Lower the bet to keep playing.",
      modal2Btn1: "Set bet to 500 USDT",
      modal2Btn2: "Back to the table",
      modal3Title: "AML check failed",
      modal3Desc: "We could not complete the AML check for this application, so no deposit was created. Contact support or edit your details and submit again.",
      modal3Btn1: "Edit application",
      modal3Btn2: "Contact support"
    },
    uk: {
      pageTitle: "DealerDAO — платформа децентралізованого стрімінг-геймінгу",
      metaDesc: "Чесні live-ігри у прямому ефірі з контролем карт Computer Vision та оплатою карткою. Створюйте USDT-кімнати або приєднуйтесь до гри на DealerDAO вже зараз!",
      metaKeywords: "Web3 ігри, live ігри онлайн, блокчейн ігри, ігри з живим дилером, крипто ігри USDT, платформа стрімінг-геймінгу, децентралізований live геймінг, ігрові стріми зі ставками, Web3 ігри з поповненням карткою, створити ігрову стрім-кімнату, калькулятор стартового депозиту для стрімера, розрахунок USDT банкролу для ігрової кімнати, перевірка чесності роздачі карт Provably Fair, live ігри з контролем карт Computer Vision, крипто стрімінг ігри з оплатою Apple Pay",
      skipLink: "Перейти до основного вмісту",
      navLogoAria: "Головна сторінка DealerDAO",
      mainNavAria: "Головна навігація",
      navLiveRooms: "Лайв-кімнати",
      navHowItWorks: "Як це працює",
      navSecurity: "Безпека",
      faqCtaDesc: "Couldn't find the answer to your question or need help with a custom integration or partnership? Contact our support team.",
      faqCtaContactBtn: "Contact our team",
      faqCtaTelegramBtn: "Message on Telegram",

      // Footer
      footerTagline: "Provably fair live gaming with your own bankroll.",
      footerNavAria: "Footer navigation",
      footerColPlatform: "Platform",
      footerHome: "Home",
      footerForDealers: "For dealers",
      footerDealerApp: "Dealer application",
      footerLiveRooms: "Live rooms",
      footerColCompany: "Company",
      footerAbout: "About us",
      footerSecurity: "Security & Trust",
      footerHowItWorks: "How it works",
      footerFaq: "FAQ",
      footerContact: "Contact",
      footerColResources: "Resources",
      footerProvablyFair: "Provably fair",
      footerCalculator: "Deposit calculator",
      footerAml: "AML screening",
      footerCv: "Computer vision",
      footerCopyright: "© 2026 DealerDAO. All rights reserved.",
      footerLegal: "Privacy policy · Terms of service · Responsible gaming",
      footerCommunityAria: "Community links",

      // Modals
      modalCloseAria: "Close dialog",
      modalEyebrow: "Error",
      modal1Title: "Payment declined",
      modal1Desc: "Your bank declined the card payment of 100 USD. No money was taken and your balance has not changed.",
      modal1Btn1: "Try another card",
      modal1Btn2: "Pay with Apple Pay",
      modal2Title: "Bet exceeds the room limit",
      modal2Desc: "This table accepts bets from 50 to 500 USDT. Your bet of 750 USDT is above the maximum. Lower the bet to keep playing.",
      modal2Btn1: "Set bet to 500 USDT",
      modal2Btn2: "Back to the table",
      modal3Title: "AML check failed",
      modal3Desc: "We could not complete the AML check for this application, so no deposit was created. Contact support or edit your details and submit again.",
      modal3Btn1: "Edit application",
      hiwDealersTitle: "Дилерам",
      hiwDealersStep1: "Розрахуйте ваш мінімальний депозит.",
      hiwDealersStep2: "Поповніть ізольоване сховище.",
      hiwDealersStep3: "Подайте заявку дилера.",
      aboutCtaRoomsBtn: "Explore live rooms",
      aboutCtaCalcBtn: "Calculate streamer deposit",
      aboutCtaContactBtn: "Contact the team",

      // Footer
      footerTagline: "Provably fair live gaming with your own bankroll.",
      footerNavAria: "Footer navigation",
      footerColPlatform: "Platform",
      footerHome: "Home",
      footerForDealers: "For dealers",
      footerDealerApp: "Dealer application",
      footerLiveRooms: "Live rooms",
      footerColCompany: "Company",
      footerAbout: "About us",
      footerSecurity: "Security & Trust",
      footerHowItWorks: "How it works",
      footerFaq: "FAQ",
      footerContact: "Contact",
      footerColResources: "Resources",
      footerProvablyFair: "Provably fair",
      footerCalculator: "Deposit calculator",
      footerAml: "AML screening",
      footerCv: "Computer vision",
      footerCopyright: "© 2026 DealerDAO. All rights reserved.",
      footerLegal: "Privacy policy · Terms of service · Responsible gaming",
      footerCommunityAria: "Community links",

      // Modals
      modalCloseAria: "Close dialog",
      modalEyebrow: "Error",
      modal1Title: "Payment declined",
      footerNavAria: "Навігація у підвалі",
      footerColPlatform: "Платформа",
      footerHome: "Головна",
      footerForDealers: "Дилерам",
      modal2Desc: "This table accepts bets from 50 to 500 USDT. Your bet of 750 USDT is above the maximum. Lower the bet to keep playing.",
      modal2Btn1: "Set bet to 500 USDT",
      modal2Btn2: "Back to the table",
      modal3Title: "AML check failed",
      modal3Desc: "We could not complete the AML check for this application, so no deposit was created. Contact support or edit your details and submit again.",
      modal3Btn1: "Edit application",
      modal3Btn2: "Contact support"
    },
    uk: {
      pageTitle: "DealerDAO — платформа децентралізованого стрімінг-геймінгу",
      depositModalSubtitle: "Choose a payment method to instantly fund your DealerDAO bankroll",
      depositTabFiat: "Card / Fiat",
      depositTabCrypto: "USDT / Crypto",
      depositAmountLabel: "Deposit amount (USDT)",
      depositMethodLabel: "Payment method",
      depositFiatNotice: "Minimum deposit: 10 USDT · Gateway fee: 0%",
      depositAmlBadge: "AML verified · Segregated MPC vault",
      depositSubmitBtn: "Deposit 100 USDT",
      depositCryptoNetworkLabel: "Select network",
      depositCryptoAddressLabel: "Your USDT deposit address:",
      depositCopyBtn: "Copy",
      depositCopiedBtn: "Copied!",
      depositCryptoNotice: "Automatically credited after 12 network confirmations.",
      depositSuccessMsg: "Payment initiated! Secure gateway is processing your deposit..."
    },
    uk: {
      pageTitle: "DealerDAO — платформа децентралізованого стрімінг-геймінгу",
      metaDesc: "Чесні live-ігри у прямому ефірі з контролем карт Computer Vision та оплатою карткою. Створюйте USDT-кімнати або приєднуйтесь до гри на DealerDAO вже зараз!",
      metaKeywords: "Web3 ігри, live ігри онлайн, блокчейн ігри, ігри з живим дилером, крипто ігри USDT, платформа стрімінг-геймінгу, децентралізований live геймінг, ігрові стріми зі ставками, Web3 ігри з поповненням карткою, створити ігрову стрім-кімнату, калькулятор стартового депозиту для стрімера, розрахунок USDT банкролу для ігрової кімнати, перевірка чесності роздачі карт Provably Fair, live ігри з контролем карт Computer Vision, крипто стрімінг ігри з оплатою Apple Pay",
      skipLink: "Перейти до основного вмісту",
      navLogoAria: "Головна сторінка DealerDAO",
      mainNavAria: "Головна навігація",
      navLiveRooms: "Лайв-кімнати",
      navHowItWorks: "Як це працює",
      navSecurity: "Безпека",
      navAbout: "Про нас",
      navForDealers: "Дилерам",
      navSignIn: "Увійти",
      navCalculate: "Розрахувати депозит",
      navDeposit: "Внести депозит",
      menuOpenAria: "Відкрити меню",
      menuCloseAria: "Закрити меню",
      langSwitchAria: "Вибір мови",
      langEnAria: "Англійська",
      langUkAria: "Українська",

      // Hero
      heroBadge: "Provably Fair",
      heroTitle: "Чесний live-геймінг із прозорим банкролом і грою без криптобар’єрів",
      heroDesc: "DealerDAO поєднує візуальний контроль роздачі карт у прямому ефірі та прозорість блокчейну зі зручним досвідом гри у звичній валюті USD. Створюйте авторські стрім-кімнати з прогнозованим ризиком у USDT або робіть ставки з поповненням банківською карткою та відкритим індикатором платоспроможності кімнати.",
      heroCtaPrimary: "Розрахувати депозит і створити кімнату",
      statBankrollHealth: "Здоров'я банкролу",
      statHealthy: "Відмінно",
      statWarning: "Увага",
      statLow: "Низьке",
      statBankroll: "Банкрол",
      roomBetLimits: "Ліміти ставок",
      roomWatchStream: "Дивитися трансляцію",

      // Calculator
      calcTitle: "Калькулятор стартового депозиту для стрімера",
      calcDesc: "Розрахунок USDT-банкролу для ігрової кімнати: оберіть ліміти та профіль ризику, щоб миттєво дізнатися мінімальний депозит, максимальний збиток та точку беззбитковості.",
      calcGameLabel: "Тип гри",
      gameBlackjack: "Блекджек",
      gameRoulette: "Рулетка",
      gameBaccarat: "Баккара",
      footerLiveRooms: "Лайв-кімнати",
      footerColCompany: "Компанія",
      footerAbout: "Про нас",
      footerSecurity: "Безпека",
      footerHowItWorks: "Як це працює",
      footerFaq: "Часті питання",
      footerContact: "Контакти",
      footerColResources: "Ресурси",
      footerProvablyFair: "Доказова чесність",
      footerCalculator: "Калькулятор депозиту",
      footerAml: "AML-перевірка",
      footerCv: "Комп'ютерний зір",
      footerCopyright: "© 2026 DealerDAO. Всі права захищені.",
      footerLegal: "Політика конфіденційності · Умови використання · Відповідальна гра",
      dealerFaqA2: "A standard computer or laptop, an HD webcam (1080p, 60fps recommended), a well-lit table without surface glare, a contrasting felt mat, and a standard 52-card deck with sharp indices. No expensive broadcast hardware is needed.",
      dealerFaqQ3: "What happens if a player or dealer disconnects during a round?",
      dealerFaqA3: "If a player loses connection, they get a 30-second reconnection window; if they don't return, their hand plays by basic strategy (e.g. stand in Blackjack). If the dealer loses internet, the round is frozen for 2 minutes, after which all pending bets are refunded to players by smart contract.",
      dealerFaqQ4: "How does the bankroll collateral protect me from losing all funds?",
      dealerFaqA4: "Your bankroll sits in an isolated multi-party computation (MPC) vault that nobody else can access. Table max bets are mathematically capped at 2-5% of total bankroll per hand, preventing high-variance wipeouts and ensuring solvent operation.",
      dealerFaqQ5: "Do I need a special casino license or formal certifications?",
      dealerFaqA5: "No traditional gambling license is required for hosts because DealerDAO operates as an open decentralized peer-to-peer protocol. However, you must adhere to clean dealing standards and pass the initial Computer Vision tracking test.",
      dealerFaqQ6: "How does Computer Vision protect dealers against cheating accusations?",
      dealerFaqA6: "The AI neural network reads suits and values in real time with 99.8% precision, hashing card positions and outcomes on-chain. This Provably Fair proof indisputably confirms that no deck manipulation or miscalculations occurred.",
      dealerFaqQ7: "How fast can I withdraw my earnings and remaining bankroll?",
      dealerFaqA7: "Instantly and without hold periods (24/7). You can withdraw accumulated profit and collateral anytime to your Web3 wallet in USDT/USDC or directly to your bank card via our integrated fiat payment gateway.",

      dealerCtaTitle: "Ready to Launch Your Live Table on DealerDAO?",
      dealerCtaSubtitle: "Join hundreds of decentralized dealers. Set your hours, host live games, and earn automated crypto revenue with zero middlemen.",
      dealerCtaApply: "Submit Dealer Application",
      dealerCtaDeposit: "Fund Bankroll"
    },
    uk: {
      pageTitle: "DealerDAO — платформа децентралізованого стрімінг-геймінгу",
      metaDesc: "Чесні live-ігри у прямому ефірі з контролем карт Computer Vision та оплатою карткою. Створюйте USDT-кімнати або приєднуйтесь до гри на DealerDAO вже зараз!",
      dealerAppBadge: "Dealer Onboarding Questionnaire",
      dealerAppHeading: "Dealer Application Questionnaire",
      dealerAppSub: "Focus on qualifications, technical setup, Provably Fair compliance, and platform trust. Review takes up to 24 hours.",
      dealerAppBack: "Back to Dealer Hub"
    },
    uk: {
      pageTitle: "DealerDAO — платформа децентралізованого стрімінг-геймінгу",
      metaDesc: "Чесні live-ігри у прямому ефірі з контролем карт Computer Vision та оплатою карткою. Створюйте USDT-кімнати або приєднуйтесь до гри на DealerDAO вже зараз!",
      metaKeywords: "Web3 ігри, live ігри онлайн, блокчейн ігри, ігри з живим дилером, крипто ігри USDT, платформа стрімінг-геймінгу, децентралізований live геймінг, ігрові стріми зі ставками, Web3 ігри з поповненням карткою, створити ігрову стрім-кімнату, калькулятор стартового депозиту для стрімера, розрахунок USDT банкролу для ігрової кімнати, перевірка чесності роздачі карт Provably Fair, live ігри з контролем карт Computer Vision, крипто стрімінг ігри з оплатою Apple Pay",
      skipLink: "Перейти до основного вмісту",
      navLogoAria: "Головна сторінка DealerDAO",
      mainNavAria: "Головна навігація",
      navLiveRooms: "Лайв-кімнати",
      navHowItWorks: "Як це працює",
      navSecurity: "Безпека",
      navAbout: "Про нас",
      navForDealers: "Дилерам",
      navSignIn: "Увійти / Реєстрація",
      navCalculate: "Розрахувати депозит",
      navDeposit: "Внести депозит",
      menuOpenAria: "Відкрити меню",
      menuCloseAria: "Закрити меню",
      langSwitchAria: "Вибір мови",
      langEnAria: "Англійська",
      langUkAria: "Українська",

      // Hero
      heroBadge: "Provably Fair",
      heroTitle: "Чесний live-геймінг із прозорим банкролом і грою без криптобар’єрів",
      heroDesc: "DealerDAO поєднує візуальний контроль роздачі карт у прямому ефірі та прозорість блокчейну зі зручним досвідом гри у звичній валюті USD. Створюйте авторські стрім-кімнати з прогнозованим ризиком у USDT або робіть ставки з поповненням банківською карткою та відкритим індикатором платоспроможності кімнати.",
      heroCtaPrimary: "Розрахувати депозит і створити кімнату",
      heroCtaSecondary: "Обрати live-кімнату для гри",

      // Live rooms
      roomsTitle: "Верифіковані live-ігри онлайн з живим дилером",
      roomsDesc: "Каталог авторських стрімів: кожна кімната фінансується дилером у USDT та контролюється Computer Vision.",
      badgeLive: "Наживо",
      badgeVerified: "CV-Верифіковано",
      room1Game: "Блекджек",
      room1Tag: "Високі ставки",
      room1Dealer: "Дилер Marcus",
      room2Game: "Рулетка",
      room2Tag: "Європейська",
      room2Dealer: "Дилер Elena",
      room3Game: "Баккара",
      room3Tag: "Сквіз",
      room3Dealer: "Дилер Tom",
      room4Game: "Покер",
      room4Tag: "Техаський холдем",
      room4Dealer: "Дилер Alex",
      statBankrollHealth: "Здоров'я банкролу",
      statHealthy: "Відмінно",
      statWarning: "Увага",
      statLow: "Низьке",
      statBankroll: "Банкрол",
      roomBetLimits: "Ліміти ставок",
      roomWatchStream: "Дивитися трансляцію",

      // Calculator
      calcTitle: "Калькулятор стартового депозиту для стрімера",
      calcDesc: "Розрахунок USDT-банкролу для ігрової кімнати: оберіть ліміти та профіль ризику, щоб миттєво дізнатися мінімальний депозит, максимальний збиток та точку беззбитковості.",
      calcGameLabel: "Тип гри",
      gameBlackjack: "Блекджек",
      gameRoulette: "Рулетка",
      gameBaccarat: "Баккара",
      gamePoker: "Покер",
      calcMinBetLabel: "Мін. ставка (USDT)",
      calcMaxBetLabel: "Макс. ставка (USDT)",
      calcRiskLegend: "Профіль ризику",
      riskConservative: "Консервативний",
      riskBalanced: "Збалансований",
      riskAggressive: "Агресивний",
      calcButton: "Розрахувати",
      calcResultHeader: "РЕЗУЛЬТАТ РОЗРАХУНКУ",
      calcResultBankrollLabel: "Рекомендований банкрол",
      calcResultBufferLabel: "Буфер ризику",
      calcResultCta: "Розрахувати депозит і перейти до створення кімнати",

      // Security
      secTitle: "Перевірка чесності роздачі карт Provably Fair",
      secDesc: "Live-ігри з контролем карт Computer Vision та ізольованими MPC-ваултами: глядачі перевіряють результат кожної роздачі самостійно.",
      secVaultsTitle: "Ізольовані MPC-ваулти",
      secVaultsDesc: "Гаманець створюється автоматично для кожної кімнати. Кошти дилера ніколи не змішуються з капіталом платформи.",
      secCvTitle: "Computer Vision та Provably Fair",
      secCvDesc: "Камери розпізнають карти поверх відеопотоку з confidence score, а результат кожної роздачі фіксується у незмінному on-chain лозі.",
      secAmlTitle: "AML-скринінг і фіатний шлюз",
      secAmlDesc: "Депозити карткою, Apple Pay чи Google Pay без seed-фраз і gas fee, із фоновою конвертацією в USDT та AML-контролем.",

      // How it works
      hiwTitle: "Як працює децентралізований live-геймінг",
      hiwDesc: "Два прозорих шляхи: запуск стрім-кімнати для дилерів та гра без криптобар'єрів для гравців.",
      hiwDealersTitle: "Для дилерів",
      hiwDealersStep1: "Розрахуйте стартовий депозит у калькуляторі.",
      hiwDealersStep2: "Поповніть автоматичний ізольований MPC-ваулт.",
      hiwDealersStep3: "Подайте швидку заявку дилера з AML-перевіркою.",
      hiwDealersStep4: "Запустіть авторську live-кімнату з CV-контролем.",
      hiwPlayersTitle: "Для гравців",
      hiwPlayersStep1: "Поповніть баланс у USD карткою чи Apple Pay.",
      hiwPlayersStep2: "Оберіть live-кімнату з бейджем CV-Verified та індикатором Bankroll Health.",
      hiwPlayersStep3: "Грайте в прямому ефірі та перевіряйте будь-яку руку (Verify this hand).",

      // About us
      aboutBadge: "Про нас",
      aboutTitle: "Чому DealerDAO",
      aboutDesc: "У live-геймінгу гравці бояться невиплат і сумніваються в чесності роздач, а стрімери стикаються зі складним крипто-адмініструванням і ризиком нестачі банкролу. DealerDAO прибирає ці бар’єри, поєднуючи прозорість блокчейну зі звичним Web2-досвідом.",
      aboutStat1Val: "100%",
      aboutStat1Label: "Provably Fair роздач",
      aboutStat2Val: "0%",
      aboutStat2Label: "Змішування капіталу",
      aboutStat3Val: "< 1s",
      aboutStat3Label: "Швидкість CV-верифікації",
      aboutStat4Val: "24/7",
      aboutStat4Label: "Live прозорі столи",
      aboutPillar1Title: "Прогнозований старт для стрімерів",
      aboutPillar1Desc: "Калькулятор стартового депозиту допомагає обрати профіль ризику (Conservative, Balanced або Aggressive) і заздалегідь розрахувати USDT-банкрол, резерв, теоретичний максимальний збиток та точку беззбитковості. Кожна кімната має окремий ізольований MPC-ваулт.",
      aboutPillar2Title: "Гра без криптобар’єрів"
      ,
      aboutPillar2Desc: "Гравці поповнюють баланс у USD карткою, Apple Pay чи Google Pay — конвертація в USDT відбувається у фоні, без seed-фраз і gas fee.",
      aboutPillar3Title: "Перевірка кожної роздачі",
      aboutPillar3Desc: "Computer Vision підсвічує карти поверх відеопотоку, а кнопка «Verify this hand» звіряє результат руки з незмінним блокчейн-логом (Provably Fair). Індикатор Bankroll Health та AML-скринінг відкрито показують стан кімнати.",
      aboutStatsAria: "Ключові показники",

      // CTA
      ctaAria: "Почати роботу",
      ctaButton: "Розрахувати депозит і створити кімнату",
      aboutLearnMore: "Детальніше про нас",

      // Contact page
      contactPageTitle: "Контакти | DealerDAO",
      contactMetaDesc: "Зв'яжіться з командою DealerDAO щодо запуску live-кімнат, партнерства, технічної підтримки та Provably Fair верифікації.",
      contactBackHome: "Повернутися на головну",
      contactBadge: "Підтримка та запити",
      contactTitle: "Зв'яжіться з DealerDAO",
      contactSubtitle: "Маєте запитання щодо запуску ігрової кімнати, інтеграції Provably Fair верифікації або потребуєте підтримки? Заповніть форму нижче або звертайтеся через офіційні канали.",
      contactFieldName: "Ім'я",
      contactNamePlaceholder: "Введіть ваше ім'я",
      contactFieldEmail: "Електронна пошта",
      contactEmailPlaceholder: "name@example.com",
      contactFieldReason: "Причина звернення",
      contactReasonSelect: "Оберіть причину звернення...",
      contactReasonDealer: "Заявка дилера та запуск live-кімнати",
      metaKeywords.setAttribute("content", dict.metaKeywords);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && pageTitle) {
      ogTitle.setAttribute("content", pageTitle);
    }
    const twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc && metaDescription) {
      twDesc.setAttribute("content", metaDescription);
    }
      contactSubtitle: "Маєте запитання щодо запуску ігрової кімнати, інтеграції Provably Fair верифікації або потребуєте підтримки? Заповніть форму нижче або звертайтеся через офіційні канали.",
      contactFieldName: "Ім'я",
      contactNamePlaceholder: "Введіть ваше ім'я",
      contactFieldEmail: "Електронна пошта",
      contactEmailPlaceholder: "name@example.com",
      contactFieldReason: "Причина звернення",
      contactReasonSelect: "Оберіть причину звернення...",
      contactReasonDealer: "Заявка дилера та запуск live-кімнати",
      contactReasonGeneral: "Загальне питання",
      contactReasonSupport: "Технічна підтримка та AML-перевірка",
      contactReasonPartnership: "Партнерство та бізнес-інтеграції",
      contactReasonSecurity: "Аудит Computer Vision та Provably Fair",
      contactReasonOther: "Інше",
      contactFieldMessage: "Повідомлення",
      contactMessagePlaceholder: "Опишіть ваше питання або пропозицію...",
      contactSubmitBtn: "Надіслати повідомлення",
      contactDirectChannels: "Офіційні канали",
      contactDirectDesc: "Для оперативної підтримки, координації дилерів та новин спільноти пишіть нам напряму.",
      contactResponseTime: "Середній час відповіді: < 24 год",
      contactEmailBannerTitle: "Більше подобається пошта?",
      contactEmailBannerDesc: "Якщо вам зручніше написати напряму з вашого поштового клієнта — надішліть нам листа на офіційну скриньку команди.",
      breadcrumbAria: "Навігаційний ланцюжок",

      // FAQ page
      faqPageTitle: "Часті питання (FAQ) | DealerDAO",
      faqMetaDesc: "Відповіді на часті питання про DealerDAO: Provably Fair, калькулятор депозиту, запуск live-кімнат для стрімерів, Computer Vision та оплату карткою.",
      faqBadge: "FAQ та Довідковий центр",
      faqTitle: "Часті питання",
      faqSubtitle: "Дізнайтеся все про децентралізований live-геймінг, роботу ізольованих MPC-ваултів, перевірку чесності роздач та початок гри без криптобар’єрів.",
      faqSearchPlaceholder: "Пошук за питаннями або ключовими словами...",
      faqSearchClear: "Очистити пошук",
      faqCatAll: "Всі питання",
      faqCatPlayers: "Гравцям",
      faqCatDealers: "Дилерам і стрімерам",
      faqCatSecurity: "Чесність і Безпека",
      faqCatPayments: "Платежі та AML",
      faqGroupPlayersTitle: "Питання від гравців",
      faqGroupDealersTitle: "Питання для дилерів та стрімерів",
      faqGroupSecurityTitle: "Чесність, Computer Vision та Безпека",
  };

  const langButtons = document.querySelectorAll(".lang-btn");
  if (!langButtons.length) {
    return;
  }

  const setLanguage = (lang) => {
    const current = translations[lang] ? lang : "uk";
    const dict = translations[current];
      modal1Btn2: "Оплатити через Apple Pay",
      modal2Title: "Ставка перевищує ліміт кімнати",
      modal2Desc: "Цей стіл приймає ставки від 50 до 500 USDT. Ваша ставка 750 USDT перевищує максимум. Зменшіть ставку, щоб продовжити гру.",
      modal2Btn1: "Встановити 500 USDT",
      modal2Btn2: "Повернутися до столу",
      modal3Title: "Перевірка AML не пройдена",
      modal3Desc: "Не вдалося завершити перевірку AML для цієї заявки, тому депозит не було створено. Зверніться до підтримки або змініть дані та надішліть знову.",
      modal3Btn1: "Редагувати заявку",
      modal3Btn2: "Звернутися до підтримки"
    }
  };

  const langButtons = document.querySelectorAll(".lang-btn");
  if (!langButtons.length) {
    return;
  }

  const setLanguage = (lang) => {
    const current = translations[lang] ? lang : "uk";
    const dict = translations[current];
      depositSubmitBtn: "Внести депозит 100 USDT",
      depositCryptoNetworkLabel: "Оберіть мережу",
      depositCryptoAddressLabel: "Ваша адреса для поповнення USDT:",
      depositCopyBtn: "Скопіювати",
      depositCopiedBtn: "Скопійовано!",
      depositCryptoNotice: "Зарахування після 12 підтверджень мережі.",
      depositSuccessMsg: "Платіж ініційовано! Захищений шлюз обробляє ваше поповнення..."
    }
  };

  const langButtons = document.querySelectorAll(".lang-btn");
  if (!langButtons.length) {
    return;
  }

  const setLanguage = (lang) => {
    const current = translations[lang] ? lang : "uk";
    const dict = translations[current];

    // Оновлення атрибута lang на html
    document.documentElement.lang = current;

    const isContactPage = document.body && document.body.dataset.page === "contact";
    const isFaqPage = document.body && document.body.dataset.page === "faq";
    const isAboutPage = document.body && document.body.dataset.page === "about";

    // Заголовок сторінки та мета-опис
    let pageTitle = dict.pageTitle;
    let metaDescription = dict.metaDesc;
    if (isContactPage) {
      aboutCtaContactBtn: "Зв'язатися з командою",

      // Footer
      footerTagline: "Чесний live-геймінг із прозорим банкролом і грою без криптобар’єрів.",
      footerNavAria: "Навігація у підвалі",
      footerColPlatform: "Платформа",
      footerHome: "Головна",
      footerForDealers: "Дилерам",
      footerDealerApp: "Заявка дилера",
      footerLiveRooms: "Лайв-кімнати",
      footerColCompany: "Компанія",
      footerAbout: "Про нас",
      footerSecurity: "Безпека",
      footerHowItWorks: "Як це працює",
      footerFaq: "Часті питання",
      footerContact: "Контакти",
      footerColResources: "Ресурси",
      footerProvablyFair: "Доказова чесність",
      footerCalculator: "Калькулятор депозиту",
      footerAml: "AML-перевірка",
      footerCv: "Комп'ютерний зір",
      footerCopyright: "© 2026 DealerDAO. Всі права захищені.",
      footerLegal: "Політика конфіденційності · Умови використання · Відповідальна гра",
      footerCommunityAria: "Посилання на спільноту",

      // Modals
      modalCloseAria: "Закрити діалогове вікно",
      modalEyebrow: "Помилка",
      modal1Title: "Платіж відхилено",
      modal1Desc: "Ваш банк відхилив оплату карткою на 100 USD. Кошти не списано, ваш баланс не змінився.",
      footerSecurity: "Безпека",
      footerHowItWorks: "Як це працює",
      footerFaq: "Часті питання",
      footerContact: "Контакти",
      footerColResources: "Ресурси",
      footerProvablyFair: "Доказова чесність",
      footerCalculator: "Калькулятор депозиту",
      footerAml: "AML-перевірка",
      footerCv: "Комп'ютерний зір",
      footerCopyright: "© 2026 DealerDAO. Всі права захищені.",
      footerLegal: "Політика конфіденційності · Умови використання · Відповідальна гра",
      footerCommunityAria: "Посилання на спільноту",

      // Modals
      modalCloseAria: "Закрити діалогове вікно",
      modalEyebrow: "Помилка",
      modal1Title: "Платіж відхилено",
      modal1Desc: "Ваш банк відхилив оплату карткою на 100 USD. Кошти не списано, ваш баланс не змінився.",
      modal1Btn1: "Спробувати іншу картку",
      modal1Btn2: "Оплатити через Apple Pay",
      modal2Title: "Ставка перевищує ліміт кімнати",

  const langButtons = document.querySelectorAll(".lang-btn");
  if (!langButtons.length) {
    return;
  }

  const setLanguage = (lang) => {
    const current = translations[lang] ? lang : "uk";
    const dict = translations[current];

    // Оновлення атрибута lang на html
    document.documentElement.lang = current;

    const isContactPage = document.body && document.body.dataset.page === "contact";
    const isFaqPage = document.body && document.body.dataset.page === "faq";
    const isAboutPage = document.body && document.body.dataset.page === "about";

    // Заголовок сторінки та мета-опис
    let pageTitle = dict.pageTitle;
    let metaDescription = dict.metaDesc;
    if (isContactPage) {
      pageTitle = dict.contactPageTitle || dict.pageTitle;
      metaDescription = dict.contactMetaDesc || dict.metaDesc;
    } else if (isFaqPage) {
      pageTitle = dict.faqPageTitle || dict.pageTitle;
      metaDescription = dict.faqMetaDesc || dict.metaDesc;
    } else if (isAboutPage) {
      pageTitle = dict.aboutPageTitle || dict.pageTitle;
      metaDescription = dict.aboutMetaDesc || dict.metaDesc;
    }

    if (pageTitle) {
      document.title = pageTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
      depositSubmitBtn: "Внести депозит 100 USDT",
      depositCryptoNetworkLabel: "Оберіть мережу",
      depositCryptoAddressLabel: "Ваша адреса для поповнення USDT:",
      depositCopyBtn: "Скопіювати",
      depositCopiedBtn: "Скопійовано!",
      depositCryptoNotice: "Зарахування після 12 підтверджень мережі.",
      depositSuccessMsg: "Платіж ініційовано! Захищений шлюз обробляє ваше поповнення...",

      // Dealer Page (Українська)
      dealerPageTitle: "Для дилерів: Як почати, створити кімнату та заробляти | DealerDAO",
      dealerMetaDesc: "Повний гайд для дилерів DealerDAO: 4 кроки для старту, як налаштувати власну кімнату та ліміти, Computer Vision контроль і часті питання.",
      dealerBadge: "Дилерський хаб · До 95% комісійних",
      dealerHeroTitle: "Як стати дилером DealerDAO: від реєстрації до власної live-кімнати",
      dealerHeroSubtitle: "Запускайте власні гральні столи (Blackjack, Baccarat, Poker), керуйте банкролом через безпечні MPC-ваулти, верифікуйте карти нейромережею та отримуйте миттєві виплати в USDT.",
      dealerCtaSteps: "Покроковий старт (4 кроки)",
      dealerCtaRoom: "Як створити кімнату",
      dealerStat1Val: "85 - 95%",
      dealerStat1Label: "Частка комісій дилера",
      dealerStat2Val: "100%",
      dealerStat2Label: "AI Computer Vision контроль",
      dealerStat3Val: "0 сек",
      dealerStat3Label: "Миттєве нарахування у ваулт",
      dealerStat4Val: "24/7",
      dealerStat4Label: "Вільний графік без босів",

      dealerStepsTitle: "Як почати працювати дилером: 4 прості кроки",
      dealerStepsSubtitle: "Прозорий шлях від створення профілю до першої роздачі в прямому ефірі на платформі.",
      dealerStep1Title: "Крок 1: Реєстрація та підключення гаманця",
      dealerStep1Desc: "Створіть обліковий запис дилера або підключіть Web3-гаманець (MetaMask, Rabby) в один клік. Подайте базову заявку на активацію дилерського кабінету.",
      dealerFaqA7: "Миттєво та без жодних періодів очікування (24/7). Ви можете вивести накопичений прибуток та залишок депозиту в будь-яку мить у криптовалюті USDT або на банківську картку через інтегрований платіжний шлюз.",

      dealerCtaTitle: "Готові запустити свій стіл у DealerDAO?",
      dealerCtaSubtitle: "Приєднуйтесь до децентралізованих дилерів. Обирайте власний графік, ведіть live-ігри та отримуйте гарантований дохід без посередників.",
      dealerCtaApply: "Подати заявку дилера",
      dealerCtaDeposit: "Внести банкрол"
    }
  };

  const langButtons = document.querySelectorAll(".lang-btn");
  if (!langButtons.length) {
    return;
  }

  const setLanguage = (lang) => {
    const current = translations[lang] ? lang : "uk";
    const dict = translations[current];

    // Оновлення атрибута lang на html
    document.documentElement.lang = current;

    const isContactPage = document.body && document.body.dataset.page === "contact";
    const isFaqPage = document.body && document.body.dataset.page === "faq";
    const isAboutPage = document.body && document.body.dataset.page === "about";
    const isDealerPage = document.body && document.body.dataset.page === "dealer";

    // Заголовок сторінки та мета-опис
    let pageTitle = dict.pageTitle;
    let metaDescription = dict.metaDesc;
    if (isContactPage) {
      pageTitle = dict.contactPageTitle || dict.pageTitle;
      metaDescription = dict.contactMetaDesc || dict.metaDesc;
    } else if (isFaqPage) {
      pageTitle = dict.faqPageTitle || dict.pageTitle;
      metaDescription = dict.faqMetaDesc || dict.metaDesc;
    } else if (isAboutPage) {
      pageTitle = dict.aboutPageTitle || dict.pageTitle;
      metaDescription = dict.aboutMetaDesc || dict.metaDesc;
    } else if (isDealerPage) {
      pageTitle = dict.dealerPageTitle || dict.pageTitle;
      metaDescription = dict.dealerMetaDesc || dict.metaDesc;
    }

    if (pageTitle) {
      document.title = pageTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && metaDescription) {
      metaDesc.setAttribute("content", metaDescription);
    }
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords && dict.metaKeywords) {
      metaKeywords.setAttribute("content", dict.metaKeywords);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && pageTitle) {
      ogTitle.setAttribute("content", pageTitle);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && metaDescription) {
      ogDesc.setAttribute("content", metaDescription);
    }
    const twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle && pageTitle) {
      twTitle.setAttribute("content", pageTitle);
    }
    const twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc && metaDescription) {
      twDesc.setAttribute("content", metaDescription);
    }
    const ogLocale = document.querySelector('meta[property="og:locale"]');
    if (ogLocale) {
      ogLocale.setAttribute("content", current === "uk" ? "uk_UA" : "en_US");
    }

    // Текстові елементи
    const isDealerPage = document.body && document.body.dataset.page === "dealer";
    const isDealerAppPage = document.body && document.body.dataset.page === "dealer-application";

    // Заголовок сторінки та мета-опис
    let pageTitle = dict.pageTitle;
    let metaDescription = dict.metaDesc;
    if (isContactPage) {
      pageTitle = dict.contactPageTitle || dict.pageTitle;
      metaDescription = dict.contactMetaDesc || dict.metaDesc;
    } else if (isFaqPage) {
      pageTitle = dict.faqPageTitle || dict.pageTitle;
      metaDescription = dict.faqMetaDesc || dict.metaDesc;
    } else if (isAboutPage) {
      pageTitle = dict.aboutPageTitle || dict.pageTitle;
      metaDescription = dict.aboutMetaDesc || dict.metaDesc;
    } else if (isDealerPage) {
      pageTitle = dict.dealerPageTitle || dict.pageTitle;
      metaDescription = dict.dealerMetaDesc || dict.metaDesc;
    } else if (isDealerAppPage) {
      pageTitle = dict.dealerAppPageTitle || dict.pageTitle;
      metaDescription = dict.dealerAppMetaDesc || dict.metaDesc;
    }

    if (pageTitle) {
      document.title = pageTitle;
    }
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && metaDescription) {
      metaDesc.setAttribute("content", metaDescription);
    }
    const metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords && dict.metaKeywords) {
      metaKeywords.setAttribute("content", dict.metaKeywords);
    }
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle && pageTitle) {
      ogTitle.setAttribute("content", pageTitle);
    }
    const ogDesc = document.querySelector('meta[property="og:description"]');
    if (ogDesc && metaDescription) {
      ogDesc.setAttribute("content", metaDescription);
    }
    const twTitle = document.querySelector('meta[name="twitter:title"]');
    if (twTitle && pageTitle) {
      twTitle.setAttribute("content", pageTitle);
    }
    const twDesc = document.querySelector('meta[name="twitter:description"]');
    if (twDesc && metaDescription) {
      twDesc.setAttribute("content", metaDescription);
    }
    const ogLocale = document.querySelector('meta[property="og:locale"]');
    if (ogLocale) {
      ogLocale.setAttribute("content", current === "uk" ? "uk_UA" : "en_US");
    }

    // Текстові елементи
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    // Плейсхолдери полів вводу
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (dict[key] !== undefined) {
        el.setAttribute("placeholder", dict[key]);
      }
    });

    // Атрибути aria-label
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (dict[key] !== undefined) {
        el.setAttribute("aria-label", dict[key]);
      }
    });

    // Оновлення стану кнопок перемикача
    langButtons.forEach((btn) => {
      const btnLang = btn.getAttribute("data-lang");
      const isActive = btnLang === current;
      btn.classList.toggle("is-active", isActive);
      btn.setAttribute("aria-pressed", String(isActive));
    });

    // Збереження вибору в localStorage
    try {
      localStorage.setItem("dealerdao_lang", current);
    } catch (_) {
      // localStorage може бути недоступний у приватних режимах
    }

    // Сповіщення інших модулів
    window.dispatchEvent(new CustomEvent("languagechange", { detail: { lang: current } }));
  };

  langButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const lang = btn.getAttribute("data-lang");
      setLanguage(lang);
    });
  });

  // Ініціалізація збереженої або дефолтної мови (дефолт uk згідно з ТЗ та останніми оновленнями)
  let initialLang = "uk";
  try {
    const saved = localStorage.getItem("dealerdao_lang");
    if (saved === "uk" || saved === "en") {
      initialLang = saved;
    }
  } catch (_) {}

  setLanguage(initialLang);
})();
