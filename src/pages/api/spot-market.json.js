// GET /api/spot-market.json: every month's prices and volumes, and every auction. Public, as the page is.
import { summarise } from '../../lib/spot/figures.js';
import { spotStore } from '../../lib/spot/store.js';

export const prerender = false;

export async function GET() {
  const { figures, from, readAt, failed } = await spotStore.get();
  return Response.json({ ...summarise(figures), from, readAt, failed }, { headers: { 'cache-control': 'public, max-age=300' } });
}
