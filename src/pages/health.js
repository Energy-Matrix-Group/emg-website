// GET /health, for the host's health check. The site is up whatever the spot market sources are doing.
export const prerender = false;
export const GET = () => Response.json({ ok: true }, { headers: { 'cache-control': 'no-store' } });
