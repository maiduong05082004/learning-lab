// After a deploy: checks the live API (and the web build at /learn/) end to end, with one throwaway guest that it
// deletes again. No dependencies (Node 18+).
//   node deploy/cpanel/smoke.mjs https://<domain>            API + web
//   node deploy/cpanel/smoke.mjs http://127.0.0.1:8000 --no-web   local API only
const args = process.argv.slice(2);
const base = (args.find((a) => !a.startsWith('--')) ?? '').replace(/\/+$/, '');
const local = /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(base);
if (!/^https:\/\//.test(base) && !local) {
  console.error('usage: node deploy/cpanel/smoke.mjs https://<domain> [--no-web]');
  process.exit(2);
}
let token = null;
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` (${detail})` : ''}`);
};
async function api(path, init = {}) {
  const headers = { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) };
  const res = await fetch(`${base}/api${path}`, { ...init, headers, signal: AbortSignal.timeout(15000) });
  return { status: res.status, body: await res.json().catch(() => null) };
}

try {
  const health = await api('/health');
  check('GET /api/health', health.status === 200 && health.body?.status === 'ok', `HTTP ${health.status}`);
  const guest = await api('/auth/guest', { method: 'POST' });
  token = guest.body?.access_token ?? null;
  check('POST /api/auth/guest', guest.status === 200 && token !== null, `HTTP ${guest.status}`);
  const me = await api('/auth/me');
  check('a new guest starts in the first-run guide (P12)', me.body?.onboarded === false, `onboarded=${me.body?.onboarded}`);
  const packs = await api('/packs');
  check('the question library has 24 packs (P11 + P15 + P16 + VinUni)', packs.body?.items?.length === 24, `${packs.body?.items?.length} packs`);
  const queue = await api('/study/queue?mode=all&limit=20');
  const answers = (queue.body?.items ?? []).map((q) => q.correct_index);
  check('starter answers are not all option A (P11)', answers.length >= 6 && new Set(answers).size > 1, `correct_index ${answers.join('')}`);
  if (!args.includes('--no-web')) {
    const web = await fetch(`${base}/learn/`, { signal: AbortSignal.timeout(15000) });
    const html = await web.text();
    check('the web app is served at /learn/', web.status === 200 && html.includes('/learn/assets/'), `HTTP ${web.status}`);
  }
} catch (err) {
  check('no request failed', false, err instanceof Error ? err.message : String(err));
} finally {
  if (token) {
    const del = await api('/auth/me', { method: 'DELETE', body: '{}' });
    check('the throwaway guest is deleted', del.status === 200, `HTTP ${del.status}`);
  }
}
process.exit(failed ? 1 : 0);
