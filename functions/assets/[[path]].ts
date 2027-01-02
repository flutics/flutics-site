// Cloudflare Pages Function: a missing /assets file is a 404, never the SPA fallback page. During a deploy
// an edge can lack the new files, and the one-year cache of /assets/* would keep that page under the script's URL.
export async function onRequest({ next }: { next: () => Promise<Response> }): Promise<Response> {
  const res = await next();
  if (!res.headers.get('Content-Type')?.startsWith('text/html')) return res;
  return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store' } });
}
