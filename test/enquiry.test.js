import test from 'node:test';
import assert from 'node:assert/strict';
import { checkEnquiry, enquiryEmail, missingSettings, passesCaptcha, sendEnquiry } from '../src/lib/enquiry.js';

const good = { form: 'contact', first_name: ' Sam ', last_name: 'Lee', mobile: '0400 000 000', email: 'sam@example.com', company: 'Example', message: 'Hello' };

test('a complete enquiry passes, trimmed', () => {
  const { values, errors } = checkEnquiry(good);
  assert.deepEqual(errors, []);
  assert.equal(values.first_name, 'Sam');
});

test('each form asks for its own fields', () => {
  assert.deepEqual(checkEnquiry({ ...good, mobile: '' }).errors, [{ field: 'mobile', type: 'required' }]);
  const other = { ...good, form: 'getintouch', mobile: '' };
  assert.deepEqual(checkEnquiry(other).errors, [{ field: 'topic', type: 'required' }]);
  assert.deepEqual(checkEnquiry({ ...other, topic: 'Procurement' }).errors, []);
  assert.deepEqual(checkEnquiry({ ...other, topic: 'Made up' }).errors, [{ field: 'topic', type: 'validation' }]);
});

test('odd input is refused, not crashed on', () => {
  assert.equal(checkEnquiry(null).errors.length, 5);
  assert.deepEqual(checkEnquiry({ ...good, email: 'sam@example' }).errors, [{ field: 'email', type: 'validation' }]);
  assert.deepEqual(checkEnquiry({ ...good, message: 'x'.repeat(5001) }).errors, [{ field: 'message', type: 'validation' }]);
  assert.deepEqual(checkEnquiry({ ...good, company: { a: 1 } }).errors, [{ field: 'company', type: 'required' }]);
});

const env = {
  HCAPTCHA_SECRET: 's', WEBSITE_MAIL_TENANT_ID: 'tenant', WEBSITE_MAIL_CLIENT_ID: 'app', WEBSITE_MAIL_CLIENT_SECRET: 'key',
  WEBSITE_MAIL_FROM: 'web@example.com', ENQUIRY_TO: 'team@example.com, desk@example.com',
};

test('the email replies to the visitor, and a line break stays out of the subject', () => {
  const { values } = checkEnquiry({ ...good, company: 'Example\r\nBcc: x@example.com' });
  const { message } = enquiryEmail(values, env);
  assert.equal(message.subject, 'Website enquiry from Sam Lee, Example Bcc: x@example.com');
  assert.deepEqual(message.replyTo, [{ emailAddress: { name: 'Sam Lee', address: 'sam@example.com' } }]);
  assert.deepEqual(message.toRecipients.map((r) => r.emailAddress.address), ['team@example.com', 'desk@example.com']);
  assert.match(message.body.content, /^First name: Sam\nLast name: Lee\n/);
});

test('sending signs in, then sends as the website mailbox', async () => {
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    return calls.length === 1 ? Response.json({ access_token: 'T' }) : new Response(null, { status: 202 });
  };
  await sendEnquiry(checkEnquiry(good).values, env, { fetchImpl });
  assert.equal(calls[0].url, 'https://login.microsoftonline.com/tenant/oauth2/v2.0/token');
  assert.equal(calls[1].url, 'https://graph.microsoft.com/v1.0/users/web%40example.com/sendMail');
  assert.equal(calls[1].options.headers.authorization, 'Bearer T');
  await assert.rejects(sendEnquiry(checkEnquiry(good).values, env, { fetchImpl: async () => new Response('', { status: 401 }) }), /sign-in answered 401/);
});

test('missing settings are named, and hCaptcha must say yes', async () => {
  assert.deepEqual(missingSettings(env), []);
  assert.deepEqual(missingSettings({ ...env, HCAPTCHA_SECRET: ' ' }), ['HCAPTCHA_SECRET']);
  const say = (success) => ({ fetchImpl: async () => Response.json({ success }) });
  assert.equal(await passesCaptcha('token', env, say(true)), true);
  assert.equal(await passesCaptcha('token', env, say(false)), false);
  assert.equal(await passesCaptcha('', env, say(true)), false);
  await assert.rejects(passesCaptcha('t', env, { fetchImpl: async () => new Response('', { status: 500 }) }), /500/);
});
