// The enquiry forms on /contact/ and /getintouch/: checks what was sent, checks hCaptcha, and emails it to EMG
// through Microsoft Graph, as EMG's other apps send mail: an app registration with the application permission Mail.Send.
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

const SETTINGS = ['HCAPTCHA_SECRET', 'WEBSITE_MAIL_TENANT_ID', 'WEBSITE_MAIL_CLIENT_ID', 'WEBSITE_MAIL_CLIENT_SECRET', 'WEBSITE_MAIL_FROM', 'ENQUIRY_TO'];
export const missingSettings = (env) => SETTINGS.filter((name) => !env[name]?.trim());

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

// The message as Graph's sendMail takes it. ENQUIRY_TO may name several addresses, separated by commas.
export function enquiryEmail(values, env) {
  const oneLine = (s) => s.replace(/\s+/g, ' ');
  const lines = Object.entries(FIELDS).filter(([field]) => values[field]).map(([field, { label }]) => `${label}: ${values[field]}`);
  return {
    message: {
      subject: oneLine(`Website enquiry from ${values.first_name} ${values.last_name}, ${values.company}`),
      body: { contentType: 'Text', content: `${lines.join('\n')}\n\nSent from the ${values.form === 'getintouch' ? 'Get in touch' : 'Contact'} page of the website.\n` },
      toRecipients: env.ENQUIRY_TO.split(',').map((a) => a.trim()).filter(Boolean).map((address) => ({ emailAddress: { address } })),
      replyTo: [{ emailAddress: { name: oneLine(`${values.first_name} ${values.last_name}`), address: values.email } }],
    },
    saveToSentItems: true,
  };
}

export async function sendEnquiry(values, env, { fetchImpl = fetch } = {}) {
  const signal = AbortSignal.timeout(20_000);
  const signIn = await fetchImpl(`https://login.microsoftonline.com/${encodeURIComponent(env.WEBSITE_MAIL_TENANT_ID.trim())}/oauth2/v2.0/token`, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env.WEBSITE_MAIL_CLIENT_ID.trim(),
      client_secret: env.WEBSITE_MAIL_CLIENT_SECRET.trim(),
      scope: 'https://graph.microsoft.com/.default',
      grant_type: 'client_credentials',
    }),
    signal,
  });
  if (!signIn.ok) throw new Error(`Microsoft sign-in answered ${signIn.status}`);
  const { access_token: token } = await signIn.json();
  const sent = await fetchImpl(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(env.WEBSITE_MAIL_FROM.trim())}/sendMail`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(enquiryEmail(values, env)),
    signal,
  });
  if (!sent.ok) throw new Error(`Microsoft Graph answered ${sent.status}`);
}
