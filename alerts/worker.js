// Cloudflare Worker for the 8 AM alerts. Phones register here with their timezone;
// every 15 minutes it pings the phones where it has just turned 8 AM.
const HOUR = 8;
const MAX_PHONES = 30;
const PUSH_HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;

const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const text64 = (value) => b64(new TextEncoder().encode(JSON.stringify(value)));

// An empty Web Push message, signed with our VAPID key.
export async function ping(endpoint, env) {
  const jwk = JSON.parse(env.VAPID_PRIVATE_JWK);
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const body = `${text64({ typ: 'JWT', alg: 'ES256' })}.${text64({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 3600, sub: env.SITE_URL })}`;
  const signature = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(body));
  return fetch(endpoint, {
    method: 'POST',
    headers: { Authorization: `vapid t=${body}.${b64(signature)}, k=${env.VAPID_PUBLIC_KEY}`, TTL: '14400', Urgency: 'high' },
  });
}

export function localTime(timezone, now) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(now).map((p) => [p.type, p.value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) };
}

const idOf = async (endpoint) => `phone:${b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(endpoint)))}`;

function allowed(endpoint) {
  try {
    const url = new URL(endpoint);
    return url.protocol === 'https:' && !url.port && PUSH_HOSTS.test(url.hostname);
  } catch {
    return false;
  }
}

export async function sendDue(env, now = new Date()) {
  const { keys } = await env.PHONES.list({ prefix: 'phone:' });
  for (const { name } of keys) {
    try {
      const phone = await env.PHONES.get(name, 'json');
      if (!phone) continue;
      const { date, hour } = localTime(phone.timezone, now);
      if (hour !== HOUR || phone.sent === date) continue;
      const response = await ping(phone.endpoint, env);
      if (response.status === 404 || response.status === 410) await env.PHONES.delete(name); // alerts were turned off on the phone
      else if (response.ok) await env.PHONES.put(name, JSON.stringify({ ...phone, sent: date }));
      else console.warn(`Push failed: ${response.status}`); // retried in 15 minutes
    } catch (error) {
      console.warn(`Push failed: ${error.message}`);
    }
  }
}

// GitHub's own schedule skips most hours, so the news refresh is started from here,
// at quarter to each hour so it has finished before an 8 AM alert goes out.
export async function refreshNews(env, now) {
  if (!env.GITHUB_TOKEN || now.getUTCMinutes() !== 45) return;
  try {
    const response = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/actions/workflows/news.yml/dispatches`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': 'dvc-news-alerts' },
      body: JSON.stringify({ ref: 'main' }),
    });
    if (!response.ok) console.error(`News refresh failed: GitHub ${response.status}`);
  } catch (error) {
    console.error(`News refresh failed: ${error.message}`);
  }
}

export default {
  async fetch(request, env) {
    const origin = new URL(env.SITE_URL).origin;
    const headers = { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST' };
    const reply = (status) => new Response(null, { status, headers });
    if (request.method === 'OPTIONS') return reply(204);
    if (request.method !== 'POST' || request.headers.get('Origin') !== origin) return reply(403);
    let body;
    try {
      body = await request.json();
      localTime(body.timezone, new Date()); // throws on an unknown timezone
    } catch {
      return reply(400);
    }
    if (typeof body.timezone !== 'string' || !allowed(body.endpoint)) return reply(400);
    const name = await idOf(body.endpoint);
    const known = await env.PHONES.get(name, 'json');
    if (!known && (await env.PHONES.list({ prefix: 'phone:' })).keys.length >= MAX_PHONES) return reply(429);
    // Re-sent each time the app opens, so travelling to another timezone is picked up.
    if (known?.timezone !== body.timezone) await env.PHONES.put(name, JSON.stringify({ ...known, endpoint: body.endpoint, timezone: body.timezone }));
    return reply(204);
  },
  scheduled(event, env, ctx) {
    const now = new Date(event.scheduledTime);
    ctx.waitUntil(Promise.all([sendDue(env, now), refreshNews(env, now)]));
  },
};
