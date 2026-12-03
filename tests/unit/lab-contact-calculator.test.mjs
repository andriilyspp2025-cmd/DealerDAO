import assert from 'node:assert/strict';
import test from 'node:test';
import { getInvalidContactFields } from '../../src/lib/contact-validation.mjs';
import { calculateBankroll } from '../../src/lib/bankroll-calculator.mjs';

const validContact = {
  name: "Ірина О’Браєн",
  email: 'name+lab@example.com',
  phone: '+380501234567',
  message: 'Питання про платформу.',
  consent: 'on',
};

function formData(fields) {
  const data = new FormData();
  for (const [field, value] of Object.entries(fields)) {
    if (value !== undefined) data.append(field, value);
  }
  return data;
}

test('contact accepts a valid Ukrainian phone and multilingual input', () => {
  assert.deepEqual(getInvalidContactFields(formData(validContact)), []);
});

for (const [label, field, value] of [
  ['whitespace', 'name', '     '],
  ['one-character name', 'name', 'Я'],
  ['undotted email domain', 'email', 'name@example'],
  ['malformed email domain', 'email', 'name@example-.com'],
  ['missing country code', 'phone', '0501234567'],
  ['phone with an extra digit', 'phone', '+3805012345678'],
  ['phone with letters', 'phone', '+3805a1234567'],
  ['short trimmed message', 'message', '  Short  '],
  ['missing consent', 'consent', undefined],
]) {
  test(`contact rejects ${label}`, () => {
    assert.deepEqual(getInvalidContactFields(formData({ ...validContact, [field]: value })), [field]);
  });
}

test('calculator preserves the 6000-USDT default and responds to all estimate inputs', () => {
  assert.deepEqual(calculateBankroll('blackjack', 10, 100, 'balanced'), {
    errors: { minBet: null, maxBet: null },
    result: { recommendedBankroll: 6000, riskBuffer: 1500, maxDrawdown: 2500, breakEvenRounds: 3000 },
  });
  assert.equal(calculateBankroll('blackjack', 10, 200, 'balanced').result.recommendedBankroll, 12000);
  assert.equal(calculateBankroll('roulette', 10, 100, 'balanced').result.recommendedBankroll, 8000);
  assert.equal(calculateBankroll('blackjack', 10, 100, 'conservative').result.recommendedBankroll, 9000);
  assert.equal(calculateBankroll('blackjack', 10, 10, 'balanced').result.recommendedBankroll, 600);
});

for (const [label, min, max, field, reason] of [
  ['empty maximum', 10, undefined, 'maxBet', 'required'],
  ['cleared browser maximum', 10, null, 'maxBet', 'required'],
  ['zero maximum', 10, 0, 'maxBet', 'range'],
  ['negative maximum', 10, -10, 'maxBet', 'range'],
  ['excessive maximum', 10, 2010, 'maxBet', 'range'],
  ['reversed interval', 90, 10, 'maxBet', 'order'],
  ['fractional maximum', 10, 10.5, 'maxBet', 'step'],
  ['infinite maximum', 10, Infinity, 'maxBet', 'range'],
  ['NaN maximum', 10, NaN, 'maxBet', 'range'],
  ['empty minimum', undefined, 100, 'minBet', 'required'],
  ['fractional minimum', 1.5, 100, 'minBet', 'step'],
]) {
  test(`calculator suppresses its estimates for ${label}`, () => {
    const { errors, result } = calculateBankroll('blackjack', min, max, 'balanced');
    assert.equal(errors[field], reason);
    assert.equal(result, null);
  });
}
