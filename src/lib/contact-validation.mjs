const emailPattern = /^[A-Z0-9.!#$%&'*+/=?^_\x60{|}~-]+@[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]*[A-Z0-9])?)+$/i;
const phonePattern = /^\+380[0-9]{9}$/;

/** @param {FormData} data */
export function getInvalidContactFields(data) {
  const name = String(data.get('name') ?? '').trim();
  const email = String(data.get('email') ?? '').trim();
  const phone = String(data.get('phone') ?? '').trim();
  const message = String(data.get('message') ?? '').trim();

  return Object.entries({
    name: [...name].length < 2,
    email: !emailPattern.test(email),
    phone: !phonePattern.test(phone),
    message: [...message].length < 10,
    consent: data.get('consent') !== 'on',
  }).filter(([, invalid]) => invalid).map(([name]) => name);
}
