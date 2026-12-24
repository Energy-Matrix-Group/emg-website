// The enquiry forms on /contact/ and /getintouch/: checks what was sent, checks hCaptcha, and emails it to EMG.
const TOPICS = ['Supply review', 'Procurement', 'Transport and storage', 'Project advice', 'Other'];
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

// label is what the email calls each field. The mobile phone is required on /contact/ only, as on the page.
const FIELDS = {
  first_name: { label: 'First name', max: 100, required: true },
  last_name: { label: 'Last name', max: 100, required: true },
  mobile: { label: 'Mobile phone', max: 40, required: (form) => form === 'contact' },
  email: { label: 'Email address', max: 254, required: true, valid: (v) => EMAIL.test(v) },
  company: { label: 'Company name', max: 200, required: true },
  topic: { label: 'How can we support your business?', max: 60, required: (form) => form === 'getintouch', valid: (v) => TOPICS.includes(v) },
  message: { label: 'Message', max: 5000 },
};

// { values, errors }: errors is [{ field, type }], where type is 'required' or 'validation'.
export function checkEnquiry(body) {
  const form = body?.form === 'getintouch' ? 'getintouch' : 'contact';
  const values = { form };
  const errors = [];
  for (const [field, rule] of Object.entries(FIELDS)) {
    const value = typeof body?.[field] === 'string' ? body[field].trim() : '';
    const required = typeof rule.required === 'function' ? rule.required(form) : rule.required;
    if (!value) {
      if (required) errors.push({ field, type: 'required' });
    } else if (value.length > rule.max || (rule.valid && !rule.valid(value))) errors.push({ field, type: 'validation' });
    values[field] = value;
  }
  return { values, errors };
}

export const enquiriesAreSet = (env) => ['HCAPTCHA_SECRET', 'SMTP_HOST', 'MAIL_FROM', 'ENQUIRY_TO'].every((name) => env[name]?.trim());

export async function passesCaptcha(token, env, { fetchImpl = fetch } = {}) {
  if (typeof token !== 'string' || !token) return false;
  const response = await fetchImpl('https://api.hcaptcha.com/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: env.HCAPTCHA_SECRET, response: token }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`hCaptcha answered ${response.status}`);
  return (await response.json()).success === true;
}

export function enquiryEmail(values, env) {
  const oneLine = (s) => s.replace(/\s+/g, ' ');
  const lines = Object.entries(FIELDS).filter(([field]) => values[field]).map(([field, { label }]) => `${label}: ${values[field]}`);
  return {
    from: env.MAIL_FROM,
    to: env.ENQUIRY_TO,
    replyTo: { name: oneLine(`${values.first_name} ${values.last_name}`), address: values.email },
    subject: oneLine(`Website enquiry from ${values.first_name} ${values.last_name}, ${values.company}`),
    text: `${lines.join('\n')}\n\nSent from the ${values.form === 'getintouch' ? 'Get in touch' : 'Contact'} page of the website.\n`,
  };
}

export async function sendEnquiry(values, env) {
  const { default: nodemailer } = await import('nodemailer');
  const port = Number(env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } } : {}),
    connectionTimeout: 15_000,
  });
  await transport.sendMail(enquiryEmail(values, env));
}
