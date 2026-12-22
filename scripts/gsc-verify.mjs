// 한 번만 쓰는 도구: 읽기용 서비스 계정이 직구각 사이트 소유 확인을 받아요(12/22 운영자 "소유자로 해").
// token = 사이트에 넣을 확인용 글자 받기 · verify = 확인 요청 뒤 서치 콘솔 목록에 추가. 읽는 작업은 gsc.mjs가 해요.
import { parseKey, makeJwt, call } from './gsc.mjs';
const SITE = 'https://www.jikgugak.com/';
const mode = process.argv[2];
const site = { type: 'SITE', identifier: SITE };
const scope = 'https://www.googleapis.com/auth/siteverification.verify_only' + (mode === 'verify' ? ' https://www.googleapis.com/auth/webmasters' : '');
try {
  const t = await call('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: makeJwt(parseKey(process.env.GSC_SERVICE_ACCOUNT || ''), undefined, scope) }) }, '구글 로그인');
  const h = { authorization: `Bearer ${t.access_token}`, 'content-type': 'application/json' };
  if (mode === 'token') {
    const r = await call('https://www.googleapis.com/siteVerification/v1/token', { method: 'POST', headers: h, body: JSON.stringify({ site, verificationMethod: 'META' }) }, '확인용 글자');
    console.log('확인용 글자:', (r.token.match(/content="([^"]+)"/) || [, r.token])[1]);
  } else if (mode === 'verify') {
    await call('https://www.googleapis.com/siteVerification/v1/webResource?verificationMethod=META', { method: 'POST', headers: h, body: JSON.stringify({ site }) }, '소유 확인');
    console.log('소유 확인됨');
    await call(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}`, { method: 'PUT', headers: h }, '서치 콘솔 추가');
    console.log('서치 콘솔 목록에 추가됨');
  } else throw new Error('token 또는 verify를 적어 주세요.');
} catch (e) { console.error(e.message); process.exit(1); }
