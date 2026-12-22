// 서치 콘솔 코드 시험: 가짜 열쇠와 가짜 응답만 써요(인터넷 연결 없음)
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { parseKey, makeJwt, collect, merge } from './gsc.mjs';

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
const key = parseKey(JSON.stringify({ type: 'service_account', client_email: 'test@example.iam.gserviceaccount.com', private_key: privateKey }));
assert.throws(() => parseKey('붙여넣기 실패'), /JSON 형식/);
assert.throws(() => parseKey('{"type":"authorized_user"}'), /다른 JSON/);

const [h, c, s] = makeJwt(key, 1000).split('.');
assert.ok(createVerify('RSA-SHA256').update(`${h}.${c}`).verify(publicKey, s, 'base64url'));
const claim = JSON.parse(Buffer.from(c, 'base64url'));
assert.equal(claim.exp - claim.iat, 3600);
assert.match(claim.scope, /readonly$/);

const real = globalThis.fetch; let forbid = false; let prop = 'https://www.jikgugak.com/';
globalThis.fetch = async (url, opt) => {
  const ok = (j, status = 200) => new Response(JSON.stringify(j), { status });
  if (url.includes('oauth2')) return ok({ access_token: 'x' });
  if (url.endsWith('/sites')) return ok(prop ? { siteEntry: [{ siteUrl: prop, permissionLevel: 'siteRestrictedUser' }] } : {});
  const b = JSON.parse(opt.body);
  if (url.includes('searchAnalytics')) {
    assert.ok(url.includes(encodeURIComponent(prop)));
    if (b.dimensions[0] === 'date') return ok({ rows: [{ keys: ['2026-12-20'], clicks: 1, impressions: 5, position: 3 }, { keys: ['2026-12-13'], clicks: 0, impressions: 7, position: 3 }] });
    return ok({});
  }
  if (forbid) return ok({ error: { message: '권한 없음' } }, 403);
  return ok({ inspectionResult: { indexStatusResult: b.inspectionUrl.endsWith('/a') ? { verdict: 'PASS', coverageState: '제출되고 색인이 생성되었습니다', lastCrawlTime: '2026-12-01T00:00:00Z' } : { verdict: 'NEUTRAL', coverageState: '크롤링됨' } } });
};
const urls = ['https://www.jikgugak.com/a', 'https://www.jikgugak.com/b'];
const day = new Date('2026-12-22T00:00:00Z');
const r = await collect(key, urls, day);
assert.equal(r.index.indexed, 1); assert.equal(r.index.checked, 2);
assert.equal(r.search.weeks.length, 8);
assert.deepEqual([r.search.weeks.at(-1).impressions, r.search.weeks.at(-2).impressions], [5, 7]);
const m = merge({ history: [{ day: '2026-12-21', indexed: 10, unknown: 0 }] }, r);
assert.match(m.alert, /10 → 1/); assert.equal(m.history.length, 2);
assert.equal(merge(m, r).history.length, 2); // 같은 날 다시 돌아도 한 줄
prop = 'sc-domain:jikgugak.com'; assert.equal((await collect(key, urls, day)).site, prop);
prop = ''; await assert.rejects(collect(key, urls, day), /속성이 없어요/); prop = 'https://www.jikgugak.com/';
forbid = true; await assert.rejects(collect(key, urls, day), (e) => e.status === 403);
globalThis.fetch = real;
console.log('서치 콘솔 코드 시험 통과');
