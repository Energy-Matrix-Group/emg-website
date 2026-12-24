// POST /api/enquiry, as JSON from src/scripts/enquiry-form.js.
import { checkEnquiry, missingSettings, passesCaptcha, sendEnquiry } from '../../lib/enquiry.js';

export const prerender = false;

const MAX_BYTES = 20_000;
const TRY_EMAIL = 'We could not send your enquiry. Please email enquiries@energymatrix.com.au or call us.';
const answer = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export async function POST({ request }) {
  // Another site's page cannot send JSON here without asking first, and this never says yes.
  if (!request.headers.get('content-type')?.startsWith('application/json')) return answer(415, { message: TRY_EMAIL });
  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_BYTES) return answer(413, { message: 'Your message is too long.' });
    body = JSON.parse(text);
  } catch {
    return answer(400, { message: TRY_EMAIL });
  }
  const { values, errors } = checkEnquiry(body);
  if (errors.length) return answer(422, { message: 'Please fix the errors to proceed', errors });
  const missing = missingSettings(process.env);
  if (missing.length) {
    console.error(`Enquiry not sent: set ${missing.join(', ')}.`);
    return answer(503, { message: TRY_EMAIL });
  }
  try {
    if (!(await passesCaptcha(body.captcha, process.env))) return answer(422, { message: 'Please tick the box to show you are human.' });
    await sendEnquiry(values, process.env);
  } catch (error) {
    console.error(`Enquiry not sent: ${error?.message ?? error}`);
    return answer(502, { message: TRY_EMAIL });
  }
  return answer(200, { message: 'Thanks for getting in touch. We have your enquiry.' });
}
