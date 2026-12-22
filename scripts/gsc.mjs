// 구글 서치 콘솔 숫자(색인·노출·클릭)를 공식 API로 읽어 content/_insights/gsc.json에 적어요. 읽기만 해요.
// 열쇠는 GitHub Secrets GSC_SERVICE_ACCOUNT(서비스 계정 JSON 전체)에만. 저장소·로그에 남기지 않아요.
// 12/22 운영자 "연결하자". 문서: https://developers.google.com/webmaster-tools
import fs from 'node:fs';
import path from 'node:path';
import { createSign } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://www.jikgugak.com/';
const PROPS = [SITE, 'sc-domain:jikgugak.com']; // 서치 콘솔 속성: 주소 속성 먼저, 없으면 도메인 속성
const OUT = path.join(ROOT, 'content', '_insights', 'gsc.json');
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const b64 = (v) => Buffer.from(typeof v === 'string' ? v : JSON.stringify(v)).toString('base64url');
const iso = (d) => d.toISOString().slice(0, 10);

export function parseKey(raw) {
  let k;
  try { k = JSON.parse(raw); } catch { throw new Error('GSC_SERVICE_ACCOUNT가 JSON 형식이 아니에요. 내려받은 파일 내용을 { 부터 } 까지 전부 붙여 넣었는지 확인하세요.'); }
  if (k.type !== 'service_account' || !k.client_email || !k.private_key) throw new Error('GSC_SERVICE_ACCOUNT에 서비스 계정 열쇠가 아닌 다른 JSON이 들어 있어요.');
  return k;
}

export function makeJwt(key, now = Math.floor(Date.now() / 1000), scope = 'https://www.googleapis.com/auth/webmasters.readonly') {
  const head = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: key.client_email, scope, aud: TOKEN_URL, iat: now, exp: now + 3600 })}`;
  return `${head}.${createSign('RSA-SHA256').update(head).sign(key.private_key, 'base64url')}`;
}

export async function call(url, opt, what) {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { ...opt, signal: AbortSignal.timeout(30000) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) return j;
    if ((r.status === 429 || r.status >= 500) && i < 2) { await new Promise((ok) => setTimeout(ok, 3000 * (i + 1))); continue; }
    const e = new Error(`${what} 실패 ${r.status}: ${String(j.error_description || j.error?.message || j.error || '').slice(0, 200)}`);
    e.status = r.status; throw e;
  }
}

export async function collect(key, urls, today = new Date()) {
  const t = await call(TOKEN_URL, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: makeJwt(key) }) }, '구글 로그인');
  const h = { authorization: `Bearer ${t.access_token}`, 'content-type': 'application/json' };
  const seen = (await call('https://www.googleapis.com/webmasters/v3/sites', { headers: h }, '속성 목록')).siteEntry || [];
  const prop = PROPS.find((p) => seen.some((s) => s.siteUrl === p && s.permissionLevel !== 'siteUnverifiedUser'));
  if (!prop) { const e = new Error(`이 계정이 볼 수 있는 직구각 속성이 없어요(보이는 속성 ${seen.length}개).`); e.status = 403; throw e; }
  const end = iso(new Date(today - 2 * 864e5)); // 구글 숫자는 이틀쯤 늦게 채워져요
  const start = iso(new Date(today - 57 * 864e5)); // 8주
  const from28 = iso(new Date(today - 29 * 864e5));
  const q = (body) => call(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(prop)}/searchAnalytics/query`, { method: 'POST', headers: h, body: JSON.stringify(body) }, '검색 숫자');
  const row = (r) => ({ key: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: Math.round(r.position * 10) / 10 });
  const [days, queries, pages] = await Promise.all([
    q({ startDate: start, endDate: end, dimensions: ['date'] }),
    q({ startDate: from28, endDate: end, dimensions: ['query'], rowLimit: 20 }),
    q({ startDate: from28, endDate: end, dimensions: ['page'], rowLimit: 30 })
  ]);
  const byDay = Object.fromEntries((days.rows || []).map((r) => [r.keys[0], r]));
  const weeks = [];
  for (let w = 7; w >= 0; w--) {
    const s = { from: iso(new Date(Date.parse(end) - (w * 7 + 6) * 864e5)), to: iso(new Date(Date.parse(end) - w * 7 * 864e5)), clicks: 0, impressions: 0 };
    for (let d = Date.parse(s.from); d <= Date.parse(s.to); d += 864e5) { const r = byDay[iso(new Date(d))]; if (r) { s.clicks += r.clicks; s.impressions += r.impressions; } }
    weeks.push(s);
  }
  // 페이지마다 구글에 실렸는지(하루 한도 2,000번, 우리는 약 130번)
  const list = []; const todo = [...urls]; let fatal = null;
  await Promise.all(Array.from({ length: 12 }, async () => {
    while (todo.length && !fatal) {
      const u = todo.shift();
      try {
        const r = (await call('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { method: 'POST', headers: h, body: JSON.stringify({ inspectionUrl: u, siteUrl: prop, languageCode: 'ko-KR' }) }, '색인 확인')).inspectionResult?.indexStatusResult || {};
        list.push({ path: u.replace(SITE, '/'), indexed: r.verdict === 'PASS', state: r.coverageState || r.verdict || '모름', lastCrawl: (r.lastCrawlTime || '').slice(0, 10) });
      } catch (e) {
        if (e.status === 401 || e.status === 403) fatal = e; else list.push({ path: u.replace(SITE, '/'), indexed: null, state: e.message.slice(0, 120), lastCrawl: '' });
      }
    }
  }));
  if (fatal) throw fatal;
  list.sort((a, b) => a.path.localeCompare(b.path));
  const states = {};
  for (const x of list) states[x.state] = (states[x.state] || 0) + 1;
  return { at: today.toISOString(), site: prop, index: { checked: list.length, indexed: list.filter((x) => x.indexed).length, unknown: list.filter((x) => x.indexed === null).length, states, pages: list }, search: { through: end, weeks, queries28: (queries.rows || []).map(row), pages28: (pages.rows || []).map(row) } };
}

// 어제 기록과 이어 붙이고, 실린 쪽이 크게 줄면 alert를 남겨요
export function merge(prev, now) {
  const last = now.search.weeks.at(-1);
  const day = iso(new Date(Date.parse(now.at) + 9 * 3600e3));
  const history = [...(prev?.history || []).filter((x) => x.day !== day), { day, indexed: now.index.indexed, unknown: now.index.unknown, checked: now.index.checked, impressions7: last.impressions, clicks7: last.clicks }].slice(-400);
  const before = history.at(-2);
  const drop = before && !now.index.unknown && !before.unknown ? before.indexed - now.index.indexed : 0;
  return { ...now, alert: drop >= 5 || (before && drop > 0 && drop >= before.indexed * 0.3) ? `구글에 실린 쪽이 ${before.indexed} → ${now.index.indexed}으로 줄었어요(${day}).` : '', history };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raw = process.env.GSC_SERVICE_ACCOUNT;
  if (!raw) { console.log('GSC_SERVICE_ACCOUNT가 아직 없어요. 운영자가 연결하면 돌아요.'); process.exit(0); }
  try {
    const xml = await (await fetch(SITE + 'sitemap.xml', { signal: AbortSignal.timeout(30000) })).text();
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&')).filter((u) => u.startsWith(SITE)).slice(0, 1000);
    if (!urls.length) throw new Error('사이트맵에서 주소를 못 읽었어요.');
    const prev = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : null;
    const r = merge(prev, await collect(parseKey(raw), urls));
    fs.writeFileSync(OUT, JSON.stringify(r, null, 1) + '\n');
    console.log(`구글에 실린 쪽 ${r.index.indexed}/${r.index.checked} · 최근 7일 노출 ${r.history.at(-1).impressions7} · 클릭 ${r.history.at(-1).clicks7}${r.alert ? ' · ' + r.alert : ''}`);
  } catch (e) {
    console.error(e.message);
    if (e.status === 403) console.error('→ 서치 콘솔 "사용자 및 권한"에 서비스 계정 이메일이 추가됐는지, Google Cloud에서 Search Console API가 켜졌는지 확인하세요.');
    process.exit(1);
  }
}
