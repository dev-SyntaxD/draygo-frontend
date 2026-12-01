// draygo.net's server-side API ("site API"): lets visitors use the quote and tracking pages without
// a Draygo login, the same way DrayageRate does (drayagerate-service apps/api draygo-client +
// verification modules):
//
// - Signs in to the Draygo API with a service account (DRAYGO_API_EMAIL / DRAYGO_API_PASSWORD,
//   server .env only), keeps the session in memory, refreshes it before expiry and retries a
//   request once on 401.
// - Forwards ONLY the read-only endpoints the public pages need (allow-list below), rate limited
//   per IP, and strips personal / customer data (drivers, jobs, customer containers).
// - Instant quotes need a verified phone, as on DrayageRate: Twilio Verify sends and checks a
//   6-digit code, then we issue a signed 24 h token sent back in `x-verification-token`.
//
// No dependencies (Node 22: http + fetch). Runs under pm2 on 127.0.0.1:3022; nginx forwards
// https://draygo.net/svc/* to it. Paths mirror the Draygo API: /svc/terminal -> /terminal.
import { createServer } from 'node:http';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/* ------------------------------------------------------------------ config */

// .env next to this file (KEY=value lines, optional quotes). Real env vars win.
const envFile = join(dirname(fileURLToPath(import.meta.url)), '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m || process.env[m[1]] !== undefined) continue;
    process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
}

const PORT = Number(process.env.SITE_API_PORT || 3022);
const HOST = process.env.SITE_API_HOST || '127.0.0.1';
const PREFIX = '/svc';
const UPSTREAM = (process.env.DRAYGO_API_URL || 'https://api.draygo.io/api/v1').replace(/\/+$/, '');
const EMAIL = process.env.DRAYGO_API_EMAIL || '';
const PASSWORD = process.env.DRAYGO_API_PASSWORD || '';
const TOKEN_SECRET = process.env.SITE_API_TOKEN_SECRET || '';
const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID || '';
const TWILIO_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
const TWILIO_VERIFY_SID = process.env.TWILIO_VERIFY_SID || '';
/** Extra origins allowed to call (local development); draygo.net itself is same-origin. */
const DEV_ORIGINS = (process.env.SITE_API_DEV_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
const PHONE_TOKEN_TTL_SEC = 24 * 60 * 60;
const TIMEOUT_MS = 60_000;

const log = (...a) => console.log(new Date().toISOString(), ...a);
if (!EMAIL || !PASSWORD) log('WARN: DRAYGO_API_EMAIL / DRAYGO_API_PASSWORD not set: upstream calls will fail');
if (TOKEN_SECRET.length < 32) log('WARN: SITE_API_TOKEN_SECRET missing or short: quotes will be refused');
if (!TWILIO_SID || !TWILIO_TOKEN || !TWILIO_VERIFY_SID) log('WARN: Twilio Verify not configured: phone verification disabled');

/* ------------------------------------------------------------------ Draygo session */

let session = null; // { accessToken, refreshToken, expiresAt }
let signingIn = null;

async function authCall(path, body) {
  const res = await fetch(`${UPSTREAM}/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Draygo ${path} failed (${res.status})`);
  return json.data ?? json;
}

const toSession = (d) => ({
  accessToken: d.accessToken,
  refreshToken: d.refreshToken,
  expiresAt: Date.now() + (Number(d.expiresIn) || 900) * 1000,
});

async function login() {
  const d = await authCall('auth/login', { email: EMAIL, password: PASSWORD, deviceName: 'draygo-site-api' });
  if (d.mfaRequired || !d.accessToken) throw new Error('Service account needs 2FA: use an account without it');
  log('signed in to Draygo as the service account');
  return toSession(d);
}

async function getSession() {
  if (session && session.expiresAt - Date.now() > 60_000) return session;
  signingIn ??= (session
    ? authCall('auth/refresh', { refreshToken: session.refreshToken, deviceName: 'draygo-site-api' })
        .then(toSession)
        .catch(() => login())
    : login()
  ).then((s) => (session = s)).finally(() => (signingIn = null));
  return signingIn;
}

/** Calls the Draygo API as the service account; one fresh sign-in + retry on 401. */
async function upstream(method, path, { body, retry = true } = {}) {
  const s = await getSession();
  const res = await fetch(`${UPSTREAM}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${s.accessToken}`,
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 401 && retry) {
    session = null;
    return upstream(method, path, { body, retry: false });
  }
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

/* ------------------------------------------------------------------ phone verification */

const sign = (payload) => createHmac('sha256', TOKEN_SECRET).update(`phone.${payload}`).digest('base64url');

function issuePhoneToken(phone) {
  const payload = Buffer.from(JSON.stringify({ p: phone, exp: Math.floor(Date.now() / 1000) + PHONE_TOKEN_TTL_SEC })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function verifyPhoneToken(token) {
  if (!token || token.length > 512 || TOKEN_SECRET.length < 32) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const a = Buffer.from(sign(payload));
  const b = Buffer.from(sig);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/** US mobile numbers only (the site is US-only): +1 and 10 digits. */
function toE164(raw) {
  const d = String(raw || '').replace(/\D/g, '');
  const ten = d.length === 11 && d.startsWith('1') ? d.slice(1) : d;
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(ten) ? `+1${ten}` : null;
}

async function twilio(path, form) {
  const res = await fetch(`https://verify.twilio.com/v2/Services/${TWILIO_VERIFY_SID}/${path}`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${TWILIO_SID}:${TWILIO_TOKEN}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams(form),
    signal: AbortSignal.timeout(20_000),
  });
  return { status: res.status, json: await res.json().catch(() => ({})) };
}

/* ------------------------------------------------------------------ rate limits (per IP) */

const hits = new Map();
function limited(ip, bucket, limit, windowMs) {
  const key = `${bucket}|${ip}`;
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length > limit;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, list] of hits) if (!list.some((t) => now - t < 3_600_000)) hits.delete(k);
}, 600_000).unref();

/* ------------------------------------------------------------------ redaction */

const stripVesselJobs = (v) => (v && typeof v === 'object' ? { ...v, jobs: [], openJobs: 0 } : v);
const stripWatch = (w) => (w && typeof w === 'object' ? { ...w, job: null } : w);
function mapData(json, fn) {
  if (!json || typeof json !== 'object' || json.data === undefined) return json;
  return { ...json, data: Array.isArray(json.data) ? json.data.map(fn) : fn(json.data) };
}

/* ------------------------------------------------------------------ routes (allow-list) */

const pick = (q, keys) => {
  const out = new URLSearchParams();
  for (const k of keys) if (q.get(k) !== null && q.get(k) !== '') out.set(k, q.get(k).slice(0, 120));
  const s = out.toString();
  return s ? `?${s}` : '';
};
const ID = '(\\d{1,19})';

/** [method, pattern, rate { bucket, limit, windowMs }, handler(match, query, body, req)] */
const ROUTES = [
  ['GET', '/terminal-type', { b: 'ref', n: 120 }, (m, q) => upstream('GET', `/terminal-type${pick(q, ['limit', 'cursor', 'search'])}`)],
  ['GET', '/container-type', { b: 'ref', n: 120 }, (m, q) => upstream('GET', `/container-type${pick(q, ['limit', 'cursor', 'search'])}`)],
  ['GET', '/terminal', { b: 'ref', n: 120 }, (m, q) =>
    upstream('GET', `/terminal${pick(q, ['limit', 'cursor', 'search', 'sortBy', 'sortOrder', 'terminalTypeId'])}`)],
  ['GET', `/terminal/${ID}`, { b: 'ref', n: 120 }, (m) => upstream('GET', `/terminal/${m[1]}`)],
  ['GET', `/terminal/${ID}/geofence`, { b: 'ref', n: 60 }, (m) => upstream('GET', `/terminal/${m[1]}/geofence`)],
  ['GET', `/terminal/${ID}/live`, { b: 'live', n: 30 }, async (m) => {
    const r = await upstream('GET', `/terminal/${m[1]}/live`);
    // Terminal facts, KPIs and vessels at berth only: no trucks / drivers / customer containers.
    return { ...r, json: mapData(r.json, (d) => ({ ...d, trucks: [], appointments: [], containers: [] })) };
  }],
  ['GET', '/vessel-tracking/status', { b: 'ref', n: 60 }, () => upstream('GET', '/vessel-tracking/status')],
  ['GET', '/vessel-tracking/vessels', { b: 'ref', n: 60 }, async (m, q) => {
    const r = await upstream('GET', `/vessel-tracking/vessels${pick(q, ['search'])}`);
    return { ...r, json: mapData(r.json, stripVesselJobs) };
  }],
  ['GET', `/vessel-tracking/vessels/${ID}`, { b: 'ref', n: 60 }, async (m, q) => {
    const r = await upstream('GET', `/vessel-tracking/vessels/${m[1]}${pick(q, ['hours'])}`);
    return { ...r, json: mapData(r.json, stripVesselJobs) };
  }],
  ['POST', '/container-tracking', { b: 'track', n: 10 }, async (m, q, body) => {
    const containerNumber = String(body?.containerNumber || '').slice(0, 20);
    let r = await upstream('POST', '/container-tracking', { body: { containerNumber } });
    if (r.status === 409) {
      // The service account's list is full: drop its oldest lookups and try again.
      const list = await upstream('GET', '/container-tracking');
      const watches = Array.isArray(list.json?.data) ? list.json.data : [];
      for (const w of watches.slice(-20)) await upstream('DELETE', `/container-tracking/${w.id}`);
      r = await upstream('POST', '/container-tracking', { body: { containerNumber } });
    }
    return { ...r, json: mapData(r.json, stripWatch) };
  }],
  ['GET', `/container-tracking/${ID}`, { b: 'ref', n: 60 }, async (m) => {
    const r = await upstream('GET', `/container-tracking/${m[1]}`);
    return { ...r, json: mapData(r.json, stripWatch) };
  }],
  ['POST', `/container-tracking/${ID}/refresh`, { b: 'track', n: 10 }, async (m) => {
    const r = await upstream('POST', `/container-tracking/${m[1]}/refresh`, { body: {} });
    return { ...r, json: mapData(r.json, stripWatch) };
  }],
  ['GET', '/geo/autocomplete', { b: 'geo', n: 60 }, (m, q) => upstream('GET', `/geo/autocomplete${pick(q, ['text', 'limit'])}`)],
  ['POST', '/verification/send', { b: 'otp-send', n: 3, w: 600_000 }, async (m, q, body) => {
    const to = toE164(body?.phone);
    if (!to) return { status: 400, json: { message: 'Enter a valid US mobile number.' } };
    if (!TWILIO_VERIFY_SID) return { status: 503, json: { message: 'Phone verification is not available right now.' } };
    const r = await twilio('Verifications', { To: to, Channel: 'sms' });
    if (r.status >= 400) {
      log('twilio send failed', r.status, r.json?.code);
      return { status: r.status === 429 ? 429 : 400, json: { message: r.status === 429 ? 'Too many codes sent. Try again later.' : 'Could not send a code to that number.' } };
    }
    return { status: 200, json: { message: 'Code sent', data: { to: `+1 ••• ••• ${to.slice(-4)}` } } };
  }],
  ['POST', '/verification/check', { b: 'otp-check', n: 10, w: 600_000 }, async (m, q, body) => {
    const to = toE164(body?.phone);
    const code = String(body?.code || '').replace(/\D/g, '');
    if (!to || code.length < 4 || code.length > 10) return { status: 400, json: { message: 'Enter the code we texted you.' } };
    const r = await twilio('VerificationCheck', { To: to, Code: code });
    if (r.status >= 400 || r.json?.status !== 'approved')
      return { status: 400, json: { message: 'That code is not right or has expired.' } };
    return { status: 200, json: { message: 'Phone verified', data: { token: issuePhoneToken(to), expiresIn: PHONE_TOKEN_TTL_SEC } } };
  }],
  ['POST', '/quote-calculator/calculate-quote', { b: 'quote', n: 6 }, async (m, q, body, req) => {
    // Each quote runs paid routing + toll lookups: a verified phone is required (as on DrayageRate).
    if (!verifyPhoneToken(req.headers['x-verification-token']))
      return { status: 401, json: { code: 'PHONE_VERIFICATION_REQUIRED', message: 'Verify your phone number to see live rates.' } };
    return upstream('POST', '/quote-calculator/calculate-quote', { body });
  }],
].map(([method, pattern, rate, handler]) => ({ method, re: new RegExp(`^${pattern}$`), rate, handler }));

/* ------------------------------------------------------------------ server */

const MAX_BODY = 64 * 1024;

function send(res, status, json, origin) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
  if (origin) Object.assign(headers, { 'Access-Control-Allow-Origin': origin, Vary: 'Origin' });
  res.writeHead(status, headers);
  res.end(JSON.stringify(json));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error('too large'));
        req.destroy();
      } else chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve(undefined);
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString()));
      } catch {
        reject(new Error('bad json'));
      }
    });
    req.on('error', reject);
  });
}

const server = createServer(async (req, res) => {
  const origin = DEV_ORIGINS.includes(req.headers.origin) ? req.headers.origin : null;
  if (req.method === 'OPTIONS') {
    res.writeHead(204, origin ? {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST',
      'Access-Control-Allow-Headers': 'Content-Type, x-verification-token',
      'Access-Control-Max-Age': '600',
    } : {});
    return res.end();
  }
  const url = new URL(req.url || '/', 'http://local');
  if (url.pathname === `${PREFIX}/health`) return send(res, 200, { ok: true }, origin);
  if (!url.pathname.startsWith(PREFIX + '/')) return send(res, 404, { message: 'Not found' }, origin);
  const path = url.pathname.slice(PREFIX.length).replace(/\/+$/, '') || '/';
  const route = ROUTES.find((r) => r.method === req.method && r.re.test(path));
  if (!route) return send(res, 404, { message: 'Not found' }, origin);

  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  if (limited(ip, route.rate.b, route.rate.n, route.rate.w || 60_000))
    return send(res, 429, { message: 'Too many requests. Please wait a minute.' }, origin);

  try {
    const body = req.method === 'POST' ? await readBody(req) : undefined;
    const r = await route.handler(path.match(route.re), url.searchParams, body, req);
    send(res, r.status, r.json, origin);
  } catch (e) {
    log('error', req.method, path, e instanceof Error ? e.message : e);
    send(res, 502, { message: 'The Draygo service is not reachable right now.' }, origin);
  }
});

server.listen(PORT, HOST, () => log(`draygo site API on http://${HOST}:${PORT}${PREFIX}`));
