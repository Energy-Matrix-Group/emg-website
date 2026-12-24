// Files WordPress kept at /wp-content/uploads/ are now at /uploads/. Emails, PDFs and other sites still link to the old
// addresses.
export const prerender = false;
export const GET = ({ url }) => new Response(null, { status: 301, headers: { location: url.pathname.replace('/wp-content', '') } });
