// Files WordPress kept at /wp-content/uploads/ are now at /uploads/. Emails, PDFs and other sites still link to the old
// addresses.
export const prerender = false;

// Replaced documents. An old link gets the current one.
const REPLACED = {
  '/uploads/2026/04/260407_EMG-Gas-Emergency-Procedure_Web.pdf': '/uploads/2026/05/260505_EMG-Gas-Emergency-Procedure_Web.pdf',
};

export function GET({ url }) {
  const file = url.pathname.replace('/wp-content', '');
  return new Response(null, { status: 301, headers: { location: REPLACED[file] ?? file } });
}
