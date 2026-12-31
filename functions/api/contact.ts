// Cloudflare Pages Function: POST /api/contact emails an enquiry through Cloudflare Email Sending.
// Settings (Pages project > Variables and secrets): CLOUDFLARE_ACCOUNT_ID, EMAIL_API_TOKEN (secret),
// and optionally CONTACT_TO and CONTACT_FROM.
// shortcut: 5 posts per IP per 10 minutes, counted per Cloudflare location and not atomic; add a WAF rule if spam gets through.
export type Env = {
  CLOUDFLARE_ACCOUNT_ID?: string;
  EMAIL_API_TOKEN?: string;
  CONTACT_TO?: string;
  CONTACT_FROM?: string;
};

const EMAIL = /^[^@\s<>,;]+@[^@\s<>,;]+\.[^@\s<>,;]+$/;
const LIMITS = { name: 100, email: 200, company: 150, topic: 80, message: 4000 };
const RATE_MAX = 5;
const RATE_WINDOW_SEC = 600;

const reply = (status: number, error?: string, extra?: Record<string, string>) =>
  new Response(JSON.stringify(error ? { error } : { ok: true }), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  });

/** Counts this request against its IP; returns a 429 when over the limit, or null to proceed. */
async function rateLimit(request: Request): Promise<Response | null> {
  try {
    const cache = (caches as CacheStorage & { default: Cache }).default;
    const ip = new TextEncoder().encode(request.headers.get('CF-Connecting-IP') ?? 'shared');
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', ip))].map((b) => b.toString(16).padStart(2, '0')).join('');
    const key = new URL(`/api/contact/rate/${hash}`, request.url).href;
    const now = Math.floor(Date.now() / 1000);
    const cached = (await (await cache.match(key))?.json()) as { count: number; expires: number } | undefined;
    const { count, expires } = cached && cached.expires > now ? cached : { count: 0, expires: now + RATE_WINDOW_SEC };
    if (count >= RATE_MAX) {
      return reply(429, 'Too many messages, try again later', { 'Retry-After': String(expires - now) });
    }
    await cache.put(key, Response.json({ count: count + 1, expires }, { headers: { 'Cache-Control': `max-age=${expires - now}` } }));
  } catch (e) {
    console.warn('contact: rate limit skipped', e instanceof Error ? e.name : 'unknown');
  }
  return null;
}

export async function onRequest({ request, env }: { request: Request; env: Env }): Promise<Response> {
  if (request.method !== 'POST') return reply(405, 'Use POST');
  // A JSON content type forces a CORS preflight, so other sites' forms cannot post here.
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return reply(415, 'Expected JSON');
  const limited = await rateLimit(request);
  if (limited) return limited;

  const raw = await request.text();
  if (raw.length > 10_000) return reply(413, 'Message is too long');
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, 'Expected JSON');
  }
  if (!body || typeof body !== 'object') return reply(400, 'Expected JSON');
  // Honeypot: people never see this field. The name is meaningless so autofill leaves it alone.
  if (body.hp_check) {
    console.warn('contact: dropped by honeypot');
    return reply(200);
  }

  const field = (key: keyof typeof LIMITS) => (typeof body[key] === 'string' ? (body[key] as string).trim() : '');
  const [name, email, company, topic, message] = (Object.keys(LIMITS) as (keyof typeof LIMITS)[]).map(field);
  if ((Object.keys(LIMITS) as (keyof typeof LIMITS)[]).some((k) => field(k).length > LIMITS[k])) {
    return reply(400, 'A field is too long');
  }
  if (!name || !message || !EMAIL.test(email)) return reply(400, 'Name, email and message are required');

  if (!env.CLOUDFLARE_ACCOUNT_ID || !env.EMAIL_API_TOKEN) return reply(503, 'Sending is not set up');
  const to = env.CONTACT_TO || 'hello@flutics.com';
  const oneLine = (s: string) => s.replace(/\s+/g, ' ');

  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/email/sending/send`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(15_000),
        headers: { Authorization: `Bearer ${env.EMAIL_API_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.CONTACT_FROM || 'website@flutics.com',
          to: [to],
          reply_to: email,
          subject: oneLine(`Website enquiry: ${topic || 'General'} (${name})`),
          text: `Name: ${oneLine(name)}\nEmail: ${email}\nCompany: ${oneLine(company) || '-'}\nTopic: ${oneLine(topic) || '-'}\n\n${message}`,
        }),
      },
    );
    const data = (await res.json()) as { success?: boolean; errors?: { code?: number }[]; result?: { permanent_bounces?: string[] } };
    // The API can answer 200 for a bounced recipient, so check the body too.
    if (res.ok && data.success && !data.result?.permanent_bounces?.length) return reply(200);
    console.error('contact: send failed', res.status, data.errors?.map((e) => e.code));
  } catch (e) {
    console.error('contact: send failed', e instanceof Error ? e.name : 'unknown');
  }
  return reply(502, 'The message could not be sent');
}
