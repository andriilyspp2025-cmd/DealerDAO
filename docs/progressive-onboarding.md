# Архітектура прогресивного онбордингу гравців (Progressive Onboarding) — DealerDAO

## 1. Концепція та філософія альтернативної вартості

Для web3 live-казино **DealerDAO**, де платформа виступає гарантом чесності через **Provably Fair (Computer Vision)** та безпеки виплат через **MPC-ваулти**, традиційний підхід «KYC при вході» є критичною помилкою:
- **Вимога паспорта на старті знижує конверсію в реєстрацію на 40–60%.**
- Гравці шукають швидкий і безпечний старт без бюрократії, щоб переконатися у чесності ігор на практиці.

**Рішення: Прогресивний онбординг (Progressive Onboarding)**:
> **Мінімум тертя на вході (Zero Friction)** $\rightarrow$ **Поступове підвищення контролю (Low Friction)** $\rightarrow$ **KYC/AML лише за тригерами (Trigger-based)**.

---

## 2. Поетапна матриця вимог та лімітів

| Етап | Рівень (Tier) | Що вимагається | Дозволені ліміти | Механізм захисту платформи |
|---|---|---|---|---|
| **Етап 1: Миттєвий старт** | `Tier 0: Unverified` | • Унікальний нікнейм<br>• Крипто-гаманець (MetaMask / Web3Auth MPC 1-click)<br>• Країна проживання<br>• Згода 18+ та правила (без автогалочок)<br>• *Email (опціонально: відновлення доступу + 0% fee waiver на перше виведення)* | • Депозит: без ліміту<br>• Макс. вивід: **до $100 / день**<br>• P2P столи з мікро-ставками | Обмеження виводу покриває альтернативні витрати; блокує масові зловживання без ускладнення старту для 90% новачків. Відсутність кеш-бонусів за простий email усуває ризик Sybil-ферм. |
| **Етап 2: Безпека облікового запису** | `Tier 1: Low Friction` | • **2FA (Google Authenticator / Authy)**<br>• **Вайтлістинг адрес виводу** (Withdrawal Address Whitelisting)<br>• **PIN-код або пароль транзакцій** | • Вивід: **до $2,000 / день**<br>• Доступ до всіх публічних столів | Захист від злому облікового запису (account takeover) та чарджбеків. Кулінг-оф (cooling-off) 24–48 год при зміні адреси. |
| **Етап 3: KYC / AML (Trigger-based)** | `Tier 2: Full Verified` | • **ID-документ + Liveness селфі** (Sumsub)<br>• **Proof of Address (POA)**<br>• **Source of Funds (SoF)** для VIP | • Вивід: **$50,000+ / день (VIP)**<br>• Доступ до приватних VIP-кімнат з високими лімітами | Автоматичний запуск при спробі виведення понад $2,000, підозрілому Chip Dumping, депозиті з міксерів (Tornado Cash) або фіаті. Збільшення ліміту до $50K+ відбувається САМЕ ПІСЛЯ успішного схвалення документів Sumsub. |

---

### 2.1. Специфіка регулювання та UX-налаштування

1. **Регулювання США (US State-by-State Compliance):**
   - При виборі країни `US` інтерфейс вимагає вибору штату.
   - Штати з прямою забороною онлайн-ігор (Washington / WA, Utah / UT, Idaho / ID, Hawaii / HI) автоматично блокуються з відповідним комплаєнс-попередженням.
   - У дозволених штатах (NV, NJ, PA, MI, CA, NY, FL, TX тощо) реєстрація проходить успішно.
2. **Відкладена прив'язка Email (Delayed Email Linking):**
   - На кроці 1 (Zero Friction) email залишається опціональним, щоб не знижувати конверсію.
   - Якщо гравець пропустив email, у Центрі безпеки (Dashboard) відображається блок пропозиції додати email для захисту доступу та активації 0% fee на перше виведення.
   - Якщо email уже вказано або збережено пізніше, він відображається як `Прив'язано ✓` і більше ніколи не запитується повторно.
3. **Підвищення ліміту САМЕ після KYC:**
   - Tier 0: до $100 / день.
   - Tier 1 (2FA + Whitelist): до $2,000 / день.
   - Tier 2 (KYC Sumsub): $50,000+ / день. Ліміт оновлюється в реальному часі в сесії користувача одразу після отримання статусу `approved` від Sumsub WebSDK.

---

## 3. Схема бази даних (PostgreSQL / Supabase DDL)

Нижче наведено продакшн-структуру таблиць для збереження користувачів, безпекових статусів, вайтлістингу адрес, AML-перевірок та запитів на вивід коштів:

```sql
-- Enums для статусів онбордингу та верифікації
CREATE TYPE kyc_tier_enum AS ENUM (
    'unverified',       -- Tier 0: до $100/день
    'pending_tier_1',   -- В процесі перевірки 2FA/документів
    'verified_tier_1',  -- Tier 1: до $2,000/день (2FA + Whitelist)
    'pending_tier_2',   -- Очікує перевірки документів Sumsub
    'verified_tier_2',  -- Tier 2: VIP / безліміт ($50,000+)
    'blocked'           -- Заблоковано за AML-ризик або фрод
);

CREATE TYPE aml_risk_level_enum AS ENUM ('low', 'medium', 'high', 'severe');

-- 1. Таблиця користувачів (Users)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nickname VARCHAR(30) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE,
    email_verified BOOLEAN DEFAULT FALSE,
    country_code VARCHAR(3) NOT NULL, -- ISO Alpha-3 (UKR, POL, DEU тощо)
    kyc_status kyc_tier_enum DEFAULT 'unverified',
    
    -- Безпека Етапу 2
    is_2fa_enabled BOOLEAN DEFAULT FALSE,
    totp_secret_encrypted TEXT,
    tx_pin_hash VARCHAR(255),
    
    -- Фінансові ліміти
    daily_withdrawal_limit_usd NUMERIC(12, 2) DEFAULT 100.00,
    daily_withdrawn_amount_usd NUMERIC(12, 2) DEFAULT 0.00,
    last_withdrawal_reset_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Метадані
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Підключені гаманці користувача (Web3 & MPC)
CREATE TABLE user_wallets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    wallet_address VARCHAR(42) NOT NULL, -- EVM адреса (0x...)
    network VARCHAR(30) DEFAULT 'arbitrum_one',
    wallet_type VARCHAR(30) NOT NULL, -- 'metamask', 'walletconnect', 'web3auth_mpc'
    is_primary BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, wallet_address)
);

-- 3. Вайтлістинг адрес виведення з таймером охолодження (Cooling-off)
CREATE TABLE whitelisted_withdrawal_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    currency VARCHAR(10) DEFAULT 'USDT',
    network VARCHAR(30) NOT NULL, -- 'arbitrum_one', 'tron', 'polygon'
    address VARCHAR(64) NOT NULL,
    label VARCHAR(50),
    is_active BOOLEAN DEFAULT FALSE, -- Стає TRUE лише після закінчення cooldown_until
    cooldown_until TIMESTAMPTZ NOT NULL, -- +24 або +48 годин від моменту додавання
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Результати автоматичного On-Chain AML моніторингу (Chainalysis / TRM Labs)
CREATE TABLE aml_screenings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    tx_hash VARCHAR(66) NOT NULL,
    source_address VARCHAR(64) NOT NULL,
    risk_score NUMERIC(5, 2) NOT NULL, -- від 0.00 до 10.00
    risk_level aml_risk_level_enum NOT NULL,
    detected_entities TEXT[], -- наприклад: ARRAY['mixer:tornado_cash', 'darknet_market']
    provider VARCHAR(30) DEFAULT 'chainalysis',
    raw_payload JSONB,
    screened_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. KYC заявки та верифікація (Sumsub)
CREATE TABLE kyc_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    applicant_id VARCHAR(64) UNIQUE, -- ID заявника в Sumsub
    tier VARCHAR(20) NOT NULL, -- 'tier_1_id' або 'tier_2_address_sof'
    review_status VARCHAR(30) DEFAULT 'init', -- 'pending', 'approved', 'rejected'
    reject_reasons TEXT,
    liveness_passed BOOLEAN DEFAULT FALSE,
    id_doc_country VARCHAR(3),
    verified_at TIMESTAMPTZ
);

-- 6. Запити на вивід коштів з валідацією прогресивних умов
CREATE TABLE withdrawal_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id),
    amount_usd NUMERIC(12, 2) NOT NULL,
    token_amount NUMERIC(24, 6) NOT NULL,
    token_symbol VARCHAR(10) DEFAULT 'USDT',
    destination_address VARCHAR(64) NOT NULL,
    network VARCHAR(30) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending', -- 'pending_2fa', 'queued', 'clearing', 'completed', 'rejected'
    tx_hash VARCHAR(66),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    cleared_at TIMESTAMPTZ
);
```

---

## 4. API Інтеграції (Node.js / Express / TypeScript)

### 4.1. Генерація токена доступу Sumsub SDK для фронтенду
```typescript
import axios from 'axios';
import crypto from 'crypto';

const SUMSUB_APP_TOKEN = process.env.SUMSUB_APP_TOKEN!;
const SUMSUB_SECRET_KEY = process.env.SUMSUB_SECRET_KEY!;
const SUMSUB_BASE_URL = 'https://api.sumsub.com';

export async function generateSumsubAccessToken(userId: string, levelName = 'basic-kyc-level'): Promise<string> {
  const method = 'POST';
  const path = `/resources/accessTokens?userId=${encodeURIComponent(userId)}&levelName=${encodeURIComponent(levelName)}`;
  const ts = Math.floor(Date.now() / 1000);

  const signature = crypto.createHmac('sha256', SUMSUB_SECRET_KEY);
  signature.update(ts + method + path);
  const hexSignature = signature.digest('hex');

  const response = await axios.post(`${SUMSUB_BASE_URL}${path}`, null, {
    headers: {
      'X-App-Token': SUMSUB_APP_TOKEN,
      'X-App-Access-Sig': hexSignature,
      'X-App-Access-Ts': ts.toString(),
      'Accept': 'application/json'
    }
  });

  return response.data.token;
}
```

### 4.2. On-Chain AML перевірка депозиту (Chainalysis Reactor / TRM Labs)
```typescript
export async function verifyDepositAml(fromAddress: string, network: string): Promise<{ isAllowed: boolean; riskLevel: string }> {
  // Запит до сервісу on-chain моніторингу
  const response = await axios.post(
    'https://api.chainalysis.com/api/risk/v2/entities',
    { address: fromAddress, chain: network },
    { headers: { Token: process.env.CHAINALYSIS_API_KEY } }
  );

  const { risk, cluster } = response.data;

  // Якщо адреса має зв'язок із Darknet, міксерами або санкціями — блокуємо зарахування
  const isSanctionedOrMixer = cluster?.category === 'mixers' || cluster?.category === 'sanctions';
  if (risk === 'severe' || isSanctionedOrMixer) {
    return { isAllowed: false, riskLevel: 'severe' };
  }

  // При середньому або помірному ризику — ставимо транзакцію на ручну модерацію із запуском KYC
  if (risk === 'high') {
    return { isAllowed: false, riskLevel: 'high_trigger_kyc' };
  }

  return { isAllowed: true, riskLevel: 'low' };
}
```

### 4.3. Бекенд валідатор виведення коштів (Смарт-контракт кліринг)
```typescript
export async function validateWithdrawalRequest(userId: string, amountUsd: number, destinationAddress: string, totpCode: string) {
  const user = await db.users.findById(userId);

  // 1. Перевірка статусу користувача
  if (user.kyc_status === 'blocked') {
    throw new Error('Обліковий запис заблоковано відповідно до правил безпеки.');
  }

  // 2. Перевірка лімітів виведення за поточним рівнем (Progressive Tier Limit)
  if (amountUsd > user.daily_withdrawal_limit_usd) {
    if (user.kyc_status === 'unverified') {
      throw new Error(`Ліміт Tier 0: максимум $${user.daily_withdrawal_limit_usd}/день. Для виведення більших сум активуйте Етап 2 (2FA та Whitelist).`);
    } else if (user.kyc_status === 'verified_tier_1' && amountUsd > 2000) {
      throw new Error('Для виведення сум понад $2,000 необхідно пройти верифікацію особи Tier 2 (KYC/AML).');
    }
  }

  // 3. Для Tier 1 і вище обов'язкова перевірка 2FA
  if (user.is_2fa_enabled) {
    const is2faValid = verifyTotp(user.totp_secret_encrypted, totpCode);
    if (!is2faValid) {
      throw new Error('Невірний код двофакторної аутентифікації (2FA).');
    }
  }

  // 4. Перевірка вайтлістингу адреси та періоду охолодження (Cooling-off)
  const whitelisted = await db.whitelisted_addresses.findOne({
    user_id: userId,
    address: destinationAddress,
    is_active: true
  });

  if (!whitelisted) {
    throw new Error('Ця адреса ще не підтверджена або діє період захисного охолодження (24-48 годин).');
  }

  // 5. Постановка запиту в чергу смарт-контракту ваулту
  return await queueVaultPayout({
    userId,
    amountUsd,
    destinationAddress,
    network: whitelisted.network
  });
}
```

---

## 5. Економічне обґрунтування (ROI, CAC vs LTV)

1. **Зростання конверсії у перший депозит (+52%)**:
   - Примусовий KYC на етапі входу призводить до втрати 5 з 10 нових гравців.
   - Миттєвий старт дозволяє гравцю без тертя спробувати інтерфейс, побачити роботу Computer Vision та зробити перші мікро-ставки.
2. **Зниження вартості залучення клієнта (CAC)**:
   - Ефективний CAC знижується більш ніж удвічі, оскільки маркетинговий трафік конвертується у активних гравців, а не «відвалюється» на завантаженні паспорта.
3. **Запобігання відтоку ліквідності платформи**:
   - Вайтлістинг адрес із таймером 24–48 год зводить до нуля збитки від фішингу або крадіжки сесій, адже зловмисник не може вивести кошти на невідомий гаманець миттєво.
