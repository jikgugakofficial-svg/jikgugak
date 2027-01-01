// 직구각 사이트 빌드: data/*.json을 읽어 dist/에 정적 HTML을 만듭니다.
// 실행: npm run build  (외부 패키지 없이 Node만 있으면 됩니다)
import fs from 'node:fs';
import { md as mdToHtml, frontMatter } from './lib/md.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORIES, CART_STORES, landedCost, judge, breakevenUsd, dutyFreeLimit, formatKrw } from '../src/calc.js';
import { loadRates } from './fx.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(root, 'data', f), 'utf8'));

const site = readJson('settings.json');
const products = readJson('products.json');
const events = readJson('events.json').sort((a, b) => a.date.localeCompare(b.date));
// 환율: 관세 계산은 관세청 과세환율(FX), 달러 결제 금액은 매매기준율(PAYFX). 빌드 때 최신값을 받아와요.
const RATES = await loadRates(site);
site.fx = RATES.customs;
const FX = RATES.customs.usdKrw;
const PAYFX = (RATES.pay && RATES.pay.usdKrw) || FX;
const FX_LABEL = [RATES.customs.label, RATES.pay ? RATES.pay.label : ''].filter(Boolean).join(' · ');
const RULE = site.rule;
// 홈·사이드 환율판(매매기준율, 한국수출입은행). API가 안 되면 저장된 달러 값만 보여 줘요.
const FXB = RATES.pay && RATES.pay.board ? RATES.pay.board : (RATES.pay ? { date: RATES.pay.date, items: { usd: { v: RATES.pay.usdKrw, chg: null } } } : null);
const FX_NAMES = { usd: ['달러', '1달러'], cny: ['위안', '1위안'], jpy: ['엔', '100엔'] };
const fxNum = (v) => v.toLocaleString('ko-KR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fxChg = (c) => (c == null ? '' : c === 0 ? '<i class="fx-c">0.00</i>' : `<i class="fx-c ${c > 0 ? 'up' : 'down'}">${c > 0 ? '▲' : '▼'} ${fxNum(Math.abs(c))}</i>`);
const fxDate = () => (FXB && FXB.date ? FXB.date.slice(5).replace('-', '.') : '');

// 인기 검색어(최근 7일, /api/trending). 데이터가 모일 때까지는 추천 검색어를 보여 줘요(제목도 '추천'으로)
function trendBlock(cls = '') {
  const list = (site.trendFallback || []).slice(0, 5);
  return `<div class="trend ${cls}" data-trending><div class="trend-head"><b data-trend-title>추천 검색어</b><span class="muted" data-trend-sub>직구각에서 비교해 보세요</span></div><ol class="trend-list" data-trend-list>${list.map((q, i) => `<li><a href="/search?q=${encodeURIComponent(q)}"><i>${i + 1}</i>${esc(q)}</a></li>`).join('')}</ol></div>`;
}
function fxRail() {
  if (!FXB) return '';
  const cards = Object.entries(FXB.items).map(([k, it]) => `<div class="fx-card"><span class="fx-k">오늘 원/${FX_NAMES[k][0]} 환율</span><b class="fx-v">${fxNum(it.v)}<small>원</small></b><span class="fx-u">${FX_NAMES[k][1]} 기준 ${fxChg(it.chg)}</span></div>`).join('');
  const customs = RATES.customs && RATES.customs.usdKrw ? `<br>관세 계산은 과세환율 ${fxNum(RATES.customs.usdKrw)}원${RATES.customs.period ? `(${esc(RATES.customs.period)})` : ''}` : '';
  return `<aside class="rail rail-l" aria-label="인기 검색어와 오늘 환율">${trendBlock('in-rail')}${cards}<p class="fx-trust">직구각은 매일 고시되는 공식 환율에 자동 연동해 가격을 비교해요.</p><p class="fx-src">${fxDate()} 매매기준율 · 한국수출입은행${customs}</p><a class="fx-cta" href="/calculator">이 환율로 관세 계산 →</a></aside>`;
}
function fxStrip() {
  if (!FXB) return '';
  const items = Object.entries(FXB.items).map(([k, it]) => `<span class="fx-i">${FX_NAMES[k][1]} <b>${fxNum(it.v)}원</b> ${fxChg(it.chg)}</span>`).join('');
  return `<section class="fx-strip" aria-label="오늘 환율"><span class="ticker-pill">오늘 환율</span>${items}<span class="fx-i muted">${fxDate()} 매매기준율 · 공식 환율 자동 연동</span></section>`;
}
function adRail() {
  const a = site.sideAd;
  if (!a || !a.src) return '';
  return `<aside class="rail rail-r" aria-label="광고"><span class="ad-label">광고${a.label ? ' · ' + esc(a.label) : ''}</span><iframe class="ad-frame" src="${esc(a.src)}" width="${a.width || 160}" height="${a.height || 600}" frameborder="0" scrolling="no" referrerpolicy="unsafe-url" loading="lazy" title="광고"></iframe></aside>`;
}
const BUILT = new Date();

const STORES = {
  amazon: { name: '아마존', cta: '아마존에서 현재가 보기' },
  iherb: { name: '아이허브' },
  aliexpress: { name: '알리익스프레스' },
  coupang: { name: '쿠팡' }
};

// ---------- 작은 도우미 ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const krw = formatKrw;
const usd = (n) => '$' + Number(n).toFixed(2);
const absUrl = (p) => site.siteUrl.replace(/\/$/, '') + p;
const kstToday = () => new Date(BUILT.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const daysUntil = (iso) => Math.round((Date.parse(iso) - Date.parse(kstToday())) / 864e5);
const ddayText = (iso) => { const d = daysUntil(iso); return d > 0 ? 'D-' + d : d === 0 ? 'D-DAY' : '종료'; };
const md = (iso) => { const [, m, d] = iso.split('-'); return `${Number(m)}.${Number(d)}`; };
const weekday = (iso) => ['일', '월', '화', '수', '목', '금', '토'][new Date(iso + 'T00:00:00Z').getUTCDay()];

const icon = {
  search: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  menu: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
  calc: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/></svg>',
  cal: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  home: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9H3z"/></svg>',
  guide: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7M8 11h5"/></svg>',
  check: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
  dash: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
  house: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11l9-7 9 7v9H3z"/></svg>',
  lens: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  image: '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#9AA0AB" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>',
  share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  warn: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8A5A00" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.5"/></svg>',
  logo: '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><rect x="4" y="17" width="10" height="10" rx="2" fill="#1F2E57"/><path d="M4 5H25V26" fill="none" stroke="#D23A10" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

const CAT_ICONS = {
  supplement: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.6 8.6L14.4 15.4"/>',
  it: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19h20"/>',
  audio: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  toy: '<rect x="3" y="10" width="18" height="10" rx="1.5"/><rect x="6" y="6.5" width="4" height="3.5" rx="1"/><rect x="14" y="6.5" width="4" height="3.5" rx="1"/>',
  food: '<path d="M8 3h8v3l2 3v11a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V9l2-3z"/><path d="M6 12h12"/>',
  home: '<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3v3M11 3v3"/>',
  apparel: '<path d="M8 3l-5 4 3 3 2-1v12h8V9l2 1 3-3-5-4a4 4 0 0 1-8 0z"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7"/>'
};
const catIcon = (k) => `<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#D23A10" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CAT_ICONS[k] || CAT_ICONS.home}</svg>`;

// ---------- 상품 판정 ----------
// 원화로 파는 쇼핑몰(아이허브 한국 등)은 priceKrw·shipKrw를 넣으면 달러로 바꿔 면세 한도를 판단해요
function normalize(p) {
  const amzTag = site.affiliateIds && site.affiliateIds.amazon;
  if (p.store === 'amazon' && amzTag && p.buyUrl && !/[?&]tag=/.test(p.buyUrl)) p = { ...p, buyUrl: p.buyUrl + (p.buyUrl.includes('?') ? '&' : '?') + 'tag=' + encodeURIComponent(amzTag) };
  // 묶음 상품: 국내가를 구성 상품들의 국내가 합으로 자동 계산(구성 상품 가격이 바뀌면 같이 바뀌게)
  if (Array.isArray(p.domesticFrom) && p.domesticFrom.length) {
    const parts = p.domesticFrom.map((slug) => products.find((x) => x.slug === slug));
    if (parts.every((x) => x && x.domesticKrw)) p = { ...p, domesticKrw: parts.reduce((a, x) => a + x.domesticKrw, 0) };
  }
  if (p.priceKrw == null) return p;
  return { ...p, priceUsd: p.priceKrw / FX, shipUsd: (p.shipKrw || 0) / FX, krwPriced: true };
}

function evaluate(p) {
  const ctx = { origin: p.origin, method: p.method, category: p.category, fx: FX, payFx: PAYFX };
  const limit = dutyFreeLimit(ctx);
  if (p.priceUsd == null) {
    const be = breakevenUsd({ ...ctx, domesticKrw: p.domesticKrw, shipUsd: p.shipUsd }, RULE);
    return be == null
      ? { kind: 'nobreak', verdict: 'bad', limit, note: '배송비가 차액보다 커요' }
      : { kind: 'break', verdict: 'check', limit, breakeven: be, note: '아마존에서 현재가 확인', underFreeShip: /\$49/.test(p.shipNote || '') && be < 49 };
  }
  const cost = landedCost({ ...ctx, priceUsd: p.priceUsd, shipUsd: p.shipUsd });
  if (p.krwPriced) {
    // 원화 결제는 낸 금액 그대로를 과세가격으로 써서 영수증 합계가 1원도 어긋나지 않게
    const cif = p.priceKrw + (p.shipKrw || 0);
    cost.goodsKrw = p.priceKrw; cost.shipKrw = p.shipKrw || 0;
    cost.duty = cost.dutyFree ? 0 : Math.floor(cif * cost.rate);
    cost.vat = cost.dutyFree ? 0 : Math.floor((cif + cost.duty) * 0.1);
    cost.total = cif + cost.duty + cost.vat;
  }
  const j = judge(p.domesticKrw, cost.total, RULE);
  const pctNum = Math.round(Math.abs(j.pct) * 100);
  const pct = j.diff > 0 ? '-' + pctNum + '%' : '+' + pctNum + '%';
  const note = j.verdict === 'good' ? `₩${krw(j.diff)} 아껴요`
    : j.verdict === 'meh' ? `차액 ₩${krw(j.diff)}, 배송 기간 감안`
    : `국내가 ₩${krw(-j.diff)} 더 싸요`;
  const be = breakevenUsd({ ...ctx, domesticKrw: p.domesticKrw, shipUsd: p.shipUsd }, RULE);
  // 원화 결제 상품은 손익분기도 원화로: 목표 체감가 − 배송비 (면세 한도 안일 때만, 아니면 달러 값을 환산)
  let beKrw = null;
  if (p.krwPriced) {
    const target = Math.min(p.domesticKrw * (1 - RULE.minSavePct), p.domesticKrw - RULE.minSaveKrw);
    // 아이허브는 4만 원 아래로 내려가면 배송비가 다시 붙어서, "이하면 직구각"이 늘 맞도록 배송비를 빼 둬요(12/24)
    const st = CART_STORES[p.store] || {};
    const shipAt = st.freeShipKrw ? (target < st.freeShipKrw + st.shipKrw ? st.shipKrw : 0) : p.shipKrw || 0;
    const free = Math.floor((target - shipAt) / 10) * 10;
    beKrw = free <= 0 ? null : free / FX <= limit ? free : (be == null ? null : Math.floor(be * FX / 10) * 10);
  }
  return { kind: 'priced', verdict: j.verdict, limit, cost, diff: j.diff, pct, pctNum, note, breakeven: be, beKrw };
}
const DEALS = fs.existsSync('data/deals.json') ? JSON.parse(fs.readFileSync('data/deals.json', 'utf8')).pages || [] : [];
const items = products.filter((p) => !p.hidden).map(normalize).map((p) => ({ ...p, ev: evaluate(p), storeName: (STORES[p.store] || { name: p.store }).name }));
// 방문자가 좋은 거래부터 보게: 직구각(아끼는 금액 큰 순) → 애매 → 현재가 확인(아마존) → 국내가 나음
// 같은 판정 안에서는 제휴 승인 전 쇼핑몰(settings.json affiliatePending, 지금은 아이허브)을 뒤로(2027-01-01). 승인되면 목록에서 빼면 원래 순서로 돌아와요.
// 링크 칸 유무로는 못 가려요: 아이허브 상품도 buyUrl(일반 주소)과 domesticUrl(쿠팡 제휴)이 모두 있어요.
const V_ORDER = { good: 0, meh: 1, check: 2, bad: 3 };
const noAffiliate = (p) => Number((site.affiliatePending || []).includes(p.store));
const ordered = [...items].sort((a, b) => (V_ORDER[a.ev.verdict] ?? 9) - (V_ORDER[b.ev.verdict] ?? 9) || noAffiliate(a) - noAffiliate(b) || ((b.ev.diff || 0) - (a.ev.diff || 0)));

const VERDICT = {
  good: { label: '직구각', cls: 'v-good', icon: icon.check },
  meh: { label: '애매', cls: 'v-meh', icon: icon.dash },
  bad: { label: '국내가 나음', cls: 'v-bad', icon: icon.house },
  check: { label: '현재가 확인', cls: 'v-check', icon: icon.lens }
};

// ---------- 공통 틀 ----------
const NAV = [
  { href: '/', label: '오늘의 직구각' },
  { href: '/calendar', label: '세일 캘린더' },
  { href: '/calculator', label: '관세 계산기' },
  { href: '/guide', label: '직구 가이드' }
];

// 구조화 데이터(JSON-LD): 검색엔진·AI 답변이 페이지 내용을 정확히 읽게 해요. 화면에 보이는 내용과 같은 것만 넣어요(10/28~).
const ldTags = (list) => (list || []).filter(Boolean).map((o) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`).join('\n');
const isoDate = (c) => { const m = String(c || '').match(/(\d{4})\.(\d{1,2})\.(\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : kstToday(); };
const crumbLd = (list) => ({ '@type': 'BreadcrumbList', itemListElement: list.map(([name, url], i) => ({ '@type': 'ListItem', position: i + 1, name, item: absUrl(url) })) });
const faqLd = (qa) => (qa.length ? { '@type': 'FAQPage', mainEntity: qa.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) } : null);

function layout({ title, description, urlPath, body, scripts = [], current = '', noindex = false, image = '', ld = [] }) {
  const ogImage = image || absUrl('/og.png') + '?v=20261026b';
  const fullTitle = title ? `${title} | ${site.siteName}` : `${site.siteName} | ${site.tagline}`;
  const desc = description || site.description;
  const nav = NAV.map((n) => `<a href="${n.href}" class="navlink${current === n.href ? ' is-current' : ''}"${current === n.href ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  const bf = events.find((e) => e.id === site.featuredEvent);
  // GA4로는 utm_* 만 남긴 주소를 보내요. 계산기 입력값(?price=)·검색어(?q=)가 주소·이전 페이지 주소·검색 뒤 바뀐 제목으로 새지 않게 셋 다 고정해요.
  const ga = site.ga4Id ? `<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(site.ga4Id)}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());(function(){var q=new URLSearchParams(),r=document.referrer;new URLSearchParams(location.search).forEach(function(v,k){if(k.indexOf('utm_')===0)q.append(k,v)});q=q.toString();if(r.indexOf(location.origin+'/')===0)r=r.split(/[?#]/)[0];gtag('config','${esc(site.ga4Id)}',{page_location:location.origin+location.pathname+(q?'?'+q:''),page_referrer:r,page_title:document.title})})();</script>` : '';
  const verify = [
    [].concat(site.googleVerification || []).map((v) => `<meta name="google-site-verification" content="${esc(v)}">`).join(''),
    [].concat(site.naverVerification || []).map((v) => `<meta name="naver-site-verification" content="${esc(v)}">`).join(''),
    site.impactVerification ? `<meta name="impact-site-verification" value="${esc(site.impactVerification)}">` : ''
  ].join('');
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<link rel="canonical" href="${esc(absUrl(urlPath))}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(site.siteName)}">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(absUrl(urlPath))}">
<meta property="og:locale" content="ko_KR">
<meta property="og:image" content="${esc(ogImage)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#D23A10">
<meta name="jg-fx" content="${FX}">
<meta name="jg-payfx" content="${PAYFX}">
<meta name="jg-fxsrc" content="${esc(((RATES.customs && RATES.customs.source) || 'settings') + '/' + ((RATES.pay && RATES.pay.source) || 'settings'))}">
<link rel="icon" href="/icon.svg?v=2" type="image/svg+xml">
<link rel="manifest" href="/manifest.webmanifest?v=2">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2">
${verify}
${ldTags(ld)}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="/assets/site.css">
${ga}
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script><script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
<a class="skip" href="#main">본문으로 건너뛰기</a>
<div class="disclose-bar">직구각의 링크로 구매하면 제휴 수수료를 받을 수 있어요. 구매 가격은 똑같아요. <a href="/disclosure">자세히</a><span class="beta-note"> · <b>베타 서비스</b>예요 <a href="#" data-feedback>의견 보내기</a></span></div>
<header class="site-header">
  <div class="wrap header-row">
    <a href="/" class="logo" aria-label="${esc(site.siteName)} 홈">${icon.logo}<span class="logo-word">${esc(site.siteName)}</span><span class="logo-tag">직구할 각인지<br>3초 판정</span></a>
    <form class="search" role="search" action="/search" method="get">
      <label for="q" class="sr-only">상품 검색</label>
      <input id="q" name="q" type="search" placeholder="상품명이나 쇼핑몰 링크로 직구각 판정" autocomplete="off">
      <button type="submit" aria-label="검색">${icon.search}</button>
    </form>
  </div>
  <nav class="wrap main-nav" aria-label="주요 메뉴">
    ${nav}
    ${upcomingMajor[0] ? `<a href="/sale" class="navlink hot${current === '/sale' ? ' is-current' : ''}" data-next-sale><span data-ns-name>${esc(upcomingMajor[0].name)}</span><span class="pill-hot" data-ns-dday>${evDday(upcomingMajor[0])}</span></a>` : ''}
  </nav>
</header>
<div class="shell">
${fxRail()}
<main id="main" class="wrap main">
${body}
</main>
${adRail()}
</div>
<footer class="site-footer" id="disclosure-footer">
  <div class="wrap footer-in">
    <div class="footer-links"><a href="#" data-install hidden>홈 화면에 앱 추가</a><a href="#" data-feedback>의견 보내기</a><a href="/disclosure">광고·제휴 고지</a><a href="/privacy">개인정보처리방침</a><a href="/guide">직구 가이드</a><a href="mailto:${esc(site.contactEmail)}">문의하기</a></div>
    <p>직구각은 쿠팡 파트너스, 아마존 어소시에이트, 알리익스프레스${(site.affiliatePending || []).includes('iherb') ? '' : ', 아이허브'} 제휴 프로그램에 참여하고 있으며, 링크를 통한 구매 시 수수료를 받을 수 있습니다.</p>
    <p>이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>
    <p lang="en">As an Amazon Associate I earn from qualifying purchases.</p>
    <p>표시된 관부가세와 체감가는 예상치이며, 최종 세액은 세관 고지를 따릅니다. ${esc(FX_LABEL)}.</p>
    <p class="muted">© ${BUILT.getFullYear()} ${esc(site.businessName || site.siteName)} · 운영자 ${esc(site.operator)}</p>
  </div>
</footer>
<nav class="tabbar" aria-label="하단 메뉴">
  <a href="/"${current === '/' ? ' aria-current="page"' : ''}>${icon.home}홈</a>
  <a href="/calculator"${current === '/calculator' ? ' aria-current="page"' : ''}>${icon.calc}계산기</a>
  <a href="/calendar"${current === '/calendar' ? ' aria-current="page"' : ''}>${icon.cal}세일 캘린더</a>
  <a href="/guide"${current === '/guide' ? ' aria-current="page"' : ''}>${icon.guide}가이드</a>
</nav>
<div class="toast" role="status" aria-live="polite" hidden></div>
<script type="application/json" id="jg-sales">${JSON.stringify(upcomingMajor.map((e) => ({ n: e.name, d: e.date, e: e.end || '', s: shortStores(e), k: e.scope }))).replace(/</g, '\\u003c')}</script>
<script type="module" src="/assets/app.js"></script>
${scripts.map((s) => `<script type="module" src="${s}"></script>`).join('\n')}
</body>
</html>
`;
}

// ---------- 조각 ----------
function verdictBar(ev) {
  const v = VERDICT[ev.verdict];
  const label = ev.verdict === 'check' ? '' : v.label + ' · ';
  return `<div class="vbar ${v.cls}">${v.icon}${esc(label + ev.note)}</div>`;
}

// 상품 사진: 제휴 프로그램(쿠팡 파트너스·알리 제휴 API)이 제공하는 상품 이미지. 없으면 회색 자리표시
const productImages = (p) => (p.image ? [p.image] : (p.parts || []).map((x) => x.image).filter(Boolean)).slice(0, 4);
function imgBlock(p, eager = false) {
  const imgs = productImages(p);
  if (!imgs.length) return `${icon.image}<span>상품 이미지</span>`;
  const attrs = `alt="" referrerpolicy="no-referrer" decoding="async"${eager ? '' : ' loading="lazy"'}`;
  if (imgs.length === 1) return `<img class="p-photo" src="${esc(imgs[0])}" ${attrs}>`;
  return `<div class="p-photos n${imgs.length}">${imgs.map((u) => `<img src="${esc(u)}" ${attrs}>`).join('')}</div>`;
}

function card(p) {
  const ev = p.ev;
  let price = '';
  if (ev.kind === 'priced') {
    price = `<div class="card-price"><span class="${ev.diff > 0 ? 'pct-down' : 'pct-up'}">${ev.pct}</span><b>₩${krw(ev.cost.total)}</b></div><div class="card-sub">관부가세·배송비 포함 체감가</div>`;
  } else if (ev.kind === 'break') {
    price = `<div class="break-box">${esc(p.storeName)}가 <b>$${ev.breakeven} 이하</b>면 직구각<br><span>${p.unavailable ? esc(p.unavailable) : ev.underFreeShip ? '$49 이상 합배송 기준 · 단품은 배송비 별도' : `현재가는 ${esc(p.storeName)}에서 확인하세요`}</span></div>`;
  }
  return `<a class="card" href="/p/${esc(p.slug)}" data-verdict="${ev.verdict}" data-cat="${esc(p.category)}" data-name="${esc(p.name)}">
  <div class="card-img"><span class="store-chip">${esc(p.storeName)}</span>${p.sample ? '<span class="sample-chip">예시</span>' : ''}${imgBlock(p)}</div>
  <div class="card-name">${esc(p.name)}</div>
  <div class="card-dom">국내 최저가 ₩${krw(p.domesticKrw)}</div>
  ${price}
  ${verdictBar(ev)}
</a>`;
}

// 검색 결과 맨 위 비교 카드: 등록 상품의 국내·해외 가격을 한 줄씩 나란히(API가 열리면 같은 칸에 실시간 가격을 채워요)
function compareCard(p) {
  const ev = p.ev; const v = VERDICT[ev.verdict];
  const keys = [p.name, p.slug.replace(/-/g, ' '), p.storeName, p.domesticStore || '', (p.keywords || []).join(' ')].join(' ');
  const out = (url, label) => (url ? `<a href="${esc(url)}" class="btn btn-line small" data-out rel="sponsored nofollow noopener" target="_blank">${esc(label)}</a>` : '');
  const overseasCell = ev.kind === 'priced'
    ? `<b>₩${krw(ev.cost.total)}</b><small>관부가세·배송비 포함 최종가</small>`
    : ev.kind === 'break'
      ? `<b>$${ev.breakeven} 이하면 직구각</b><small>${p.unavailable ? esc(p.unavailable) : `현재가는 ${esc(p.storeName)}에서 확인`}</small>`
      : '<b>-</b>';
  const diff = ev.kind === 'priced' ? `<span class="${ev.diff > 0 ? 'pct-down' : 'pct-up'}">${ev.diff > 0 ? '직구가' : '국내가'} ₩${krw(Math.abs(ev.diff))} 저렴</span>` : '';
  return `<article class="cmp-card" data-s-item data-name="${esc(keys)}" data-urls="${esc([p.domesticCheckUrl, p.overseasCheckUrl].filter(Boolean).join(' '))}">
  <a class="cmp-head" href="/p/${esc(p.slug)}"><div class="card-img cmp-thumb">${imgBlock(p)}</div><div><span class="cmp-name">${esc(p.name)}</span><span class="cmp-verdict ${v.cls}">${esc(v.label)}</span> ${diff}</div></a>
  <div class="cmp-rows">
    <div class="cmp-row"><span class="cmp-store">${esc(p.domesticStore || '국내 최저가')}</span><span class="cmp-val"><b>₩${krw(p.domesticKrw)}</b><small>국내 최저가</small></span>${out(p.domesticUrl, '쿠팡에서 보기')}</div>
    <div class="cmp-row"><span class="cmp-store">${esc(p.storeName)}</span><span class="cmp-val">${overseasCell}</span>${p.unavailable ? '' : out(p.buyUrl, p.storeName + '에서 보기')}</div>
  </div>
  <div class="cmp-foot"><span class="muted small">${esc(p.checkedAt || '')} 확인 가격 · 하루 두 번 다시 확인해요</span><a href="/p/${esc(p.slug)}" class="small">판정 자세히 →</a></div>
</article>`;
}

const sampleNote = items.some((p) => p.sample) ? " · '예시' 표시 상품은 가격 확인 전이에요" : '';

// ---------- 페이지: 홈 ----------
// 국내 세일이 진행 중이면(확정된 일정만) "직구 판정 전에 국내 할인가 한 번 더" 안내 띠를 보여 줘요. 매일 빌드 때 바뀌어요.
function domesticSaleNotice() {
  const today = kstToday();
  const on = events.filter((e) => e.scope === 'domestic' && e.status === 'confirmed' && e.date <= today && (e.end || e.date) >= today);
  if (!on.length) return '';
  const names = on.map((e) => `<b>${esc(e.name)}</b>(~${esc((e.end || e.date).slice(5).replace('-', '/'))})`).join(', ');
  return `<p class="dom-sale-notice"><span class="dom-sale-pill">국내 세일 중</span>${names} 기간이에요. 국내가가 내려갔을 수 있으니 직구 판정 전에 국내 할인가를 한 번 더 확인하세요. <a href="/calendar">세일 캘린더</a></p>`;
}

// 진행 중이거나 다가오는 세일의 딜 모음 페이지로 가는 띠 (홈·세일·캘린더)
function dealPromo() {
  const today = kstToday();
  const d = DEALS.find((x) => { const e = events.find((ev) => ev.id === x.event); return dealLive(x) && (!e || (e.end || e.date) >= today); });
  if (!d) return '';
  const e = events.find((ev) => ev.id === d.event);
  return `<a class="deal-promo" href="/deals/${esc(d.slug)}"><span class="deal-promo-pill">${e ? esc(e.name) + ' ' + evDday(e) : '세일 딜'}</span><b>${esc(d.h1)}</b><span class="deal-promo-go">알리 인기 상품 최종가 보기 →</span></a>`;
}

// 홈 맨 위 계산기(12/22 운영자 결정). settings.json homeCalcFrom 날짜부터 자동으로 켜져요(매일 11:30 Vercel Cron 빌드).
// 미리 보려면 HOME_CALC=1 npm run build, 되돌리려면 homeCalcFrom을 지워요.
const homeCalcLive = () => process.env.HOME_CALC === '1' || (!!site.homeCalcFrom && site.homeCalcFrom <= kstToday());
function homeCalcHero() {
  const nx = upcomingMajor[0];
  const cats = Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}">${esc(c.label)}</option>`).join('');
  return `<section class="hc2" aria-labelledby="hc2-title">
  <div class="hc2-copy">
    <h1 id="hc2-title">직구, 관세까지 <br>더하면 얼마일까요?</h1>
    <p>해외 가격만 넣으면 세금과 최종가가 바로 나와요.</p>
  </div>
  <form class="hc2-form" data-home-calc>
    <fieldset class="hc2-f hc2-from"><legend>어디서 와요?</legend><div class="seg">
      <button type="button" data-hc-origin="other" aria-pressed="true">중국·일본 등</button>
      <button type="button" data-hc-origin="us" aria-pressed="false">미국 (특송)</button>
    </div></fieldset>
    <div class="hc2-f hc2-price"><label for="hc2-price">해외 가격</label><div class="hc2-join"><select id="hc2-cur" aria-label="돈 단위"><option value="krw">원</option><option value="usd">달러</option></select><input id="hc2-price" type="number" inputmode="decimal" min="0" step="any" placeholder="예: 159000" autocomplete="off"></div></div>
    <div class="hc2-f"><label for="hc2-ship">국제 배송비</label><input id="hc2-ship" type="number" inputmode="decimal" min="0" step="any" placeholder="무료면 0" autocomplete="off"></div>
    <div class="hc2-f"><label for="hc2-cat">종류</label><select id="hc2-cat">${cats}</select></div>
    <div class="hc2-f"><label for="hc2-dom">국내 최저가 <small>(원, 선택)</small></label><input id="hc2-dom" type="number" inputmode="numeric" min="0" step="any" placeholder="쿠팡 등 같은 모델" autocomplete="off"></div>
  </form>
  <div class="hc2-out" aria-live="polite" data-hc-out><p class="hc2-empty">가격을 넣으면 여기에 최종가가 나와요.</p></div>
  <p class="hc2-more"><a href="/calculator">자세히 계산하기</a><a href="/calculator#cart">여러 개 한 번에 계산</a></p>
</section>
${nx ? `<a class="hc2-sale" href="/calendar" data-next-sale><b data-ns-dday>${evDday(nx)}</b><span data-ns-name>${esc(nx.name)}</span><span class="hc2-sale-date" data-ns-date>${daysUntil(nx.date) <= 0 && nx.end ? `${md(nx.end)}까지` : weekdayLong(nx.date)}</span><span class="hc2-sale-go">세일 캘린더</span></a>` : ''}`;
}

function pageHome() {
  const bf = events.find((e) => e.id === site.featuredEvent) || events[0];
  const upcomingAll = upcoming;
  const majors = upcomingMajor;
  // 앞쪽 12개 안에서만 제휴 승인 전 쇼핑몰을 뒤로 보내고 6개를 보여 줘요(나머지 순서는 그대로)
  const ticker = items.slice(0, 12).sort((a, b) => noAffiliate(a) - noAffiliate(b)).slice(0, 6).map((p) => {
    const v = VERDICT[p.ev.verdict];
    const t = p.ev.kind === 'break' ? `${p.storeName}가 $${p.ev.breakeven} 이하면 직구각` : p.ev.kind === 'priced' ? `${v.label} ${p.ev.pct}` : v.label;
    return `<a href="/p/${esc(p.slug)}" class="tick">${esc(p.name)} <b class="${v.cls}-text">${esc(t)}</b></a>`;
  }).join('<span class="tick-sep" aria-hidden="true">|</span>');
  const usedCats = [...new Set(items.map((p) => p.category))];
  const chips = usedCats.map((k) => `<button type="button" class="cat" data-cat-filter="${k}" aria-pressed="false"><span class="cat-ico">${catIcon(k)}</span>${esc(CATEGORIES[k].label)}</button>`).join('');
  const body = `
${homeCalcLive() ? homeCalcHero() : `<section class="hero">
  <div class="hero-main">
    <div class="hero-top">
      <div class="hero-copy">
        <span class="hero-pill">다가오는 세일 ${upcomingAll.length}개</span>
        <h1>세일할 땐,<br>직구각인 것만<br>골라 드려요</h1>
        <p>관세·배송비까지 더한 최종 체감가로<br>국내 최저가와 바로 비교해요.</p>
        <div class="hero-btns"><a href="/sale" class="btn btn-point">세일 직구각 모음</a><a href="/calendar" class="btn btn-ghost">세일 캘린더</a></div>
      </div>
      ${nextSaleCircle()}
    </div>
    <div class="hero-events">${majors.slice(0, 4).map((e) => `<span><b>${e.end ? md(e.date) + '~' + md(e.end) : md(e.date)}</b> ${esc(e.name)}</span>`).join('')}</div>
  </div>
  <a href="/calculator" class="hero-calc">
    <span class="hc-title">${icon.calc}<b>3초 관세 계산</b></span>
    <span class="hc-desc">상품가만 넣으면 면세 한도, 관부가세,<br>국내 최저가 대비 차액까지 계산해요.</span>
    <span class="hc-row"><span>구매처</span><b>미국 · 특송</b></span>
    <span class="hc-row"><span>상품가</span><b>$ 119.00</b></span>
    <span class="hc-row"><span>국내 최저가</span><b>₩ 219,000</b></span>
    <span class="hc-ok"><i></i>면세 한도 안 · 예상 세금 ₩0</span>
    <span class="btn btn-ink">계산기 열기</span>
  </a>
</section>`}

${pasteBar()}

${domesticSaleNotice()}
${dealPromo()}
<div class="ticks"><section class="ticker" aria-label="최근 판정"><span class="ticker-pill">최근 판정</span>${ticker}</section>${fxStrip()}</div>

<section aria-labelledby="cat-title" class="block">
  <h2 id="cat-title" class="h2">카테고리별 직구각</h2>
  <div class="cats">${chips}</div>
</section>

<section id="today" aria-labelledby="today-title" class="block">
  <div class="block-head">
    <div><h2 id="today-title" class="h2 big">오늘의 직구각</h2><span class="muted small">관세·배송비 포함 체감가 기준${sampleNote}</span></div>
    <div class="filters" role="group" aria-label="판정으로 거르기">
      <button type="button" data-filter="all" aria-pressed="true">전체</button>
      <button type="button" data-filter="good" aria-pressed="false">직구각만</button>
      <button type="button" data-filter="meh" aria-pressed="false">애매</button>
      <button type="button" data-filter="bad" aria-pressed="false">국내가 나음</button>
    </div>
  </div>
  <p class="search-note" hidden></p>
  <div class="grid">${ordered.map(card).join('\n')}</div>
  <p class="empty" hidden>조건에 맞는 상품이 없어요. 다른 필터를 눌러 보세요.</p>
</section>

<section id="guide" aria-labelledby="guide-title" class="guide-strip">
  <h2 id="guide-title" class="h2">직구 처음이세요? 결제 전 3가지만 챙기세요</h2>
  <p class="muted">해외 쇼핑몰에 도착하기 전에 여기서 준비를 끝내요.</p>
  <div class="steps">
    <a href="/guide#address" class="step"><span class="num">1</span><b>영문 주소 변환</b><span>도로명주소를 영문으로 바꾸고 쇼핑몰 입력칸에 맞게 넣는 법.</span></a>
    <a href="/guide#pccc" class="step"><span class="num">2</span><b>통관부호 3초 점검</b><span>유효기간, 등록 이메일, 배송지 우편번호. 결제 전에 세 줄만 확인해요.</span></a>
    <a href="/calculator#cart" class="step"><span class="num">3</span><b>면세 신호등</b><span>미국 특송 $200, 그 외 $150. 장바구니가 한도를 넘는지 바로 알려줘요.</span></a>
  </div>
</section>
${GUIDES.length ? `
<section class="block guide-qs" aria-labelledby="gq-title"><h2 id="gq-title" class="h2">관세·면세 한도, 질문별로 바로 답해요</h2><ul class="guide-list">${GUIDES.map((g) => `<li><a href="/guide/${esc(g.slug)}">${esc(guideTokens(g.question || g.title))}</a></li>`).join('')}</ul></section>` : ''}`;
  return layout({ title: '', urlPath: '/', body, current: '/', scripts: homeCalcLive() ? ['/assets/home.js', '/assets/home-calc.js'] : ['/assets/home.js'], ld: [{ '@type': 'WebSite', name: site.siteName, url: site.siteUrl, inLanguage: 'ko-KR', description: site.description }, { '@type': 'Organization', name: site.siteName, url: site.siteUrl, logo: absUrl('/icon-512.png'), email: site.contactEmail }] });
}

// ---------- 페이지: 판정 상세 ----------
// 요약 문장이 말하는 판정: "○○ 이하면 직구각" 같은 조건 문장은 판정 주장이 아니라서 빼요.
const FIXED_SUMMARIES = [];
function verdictClaim(s) {
  const t = s.replace(/직구각\s*기준/g, '').replace(/[^.。!?]*(이하|아래|떨어지|내려가|때만|일 때|되면|라면|넘길|넘으면)[^.。!?]*직구각[^.。!?]*/g, '');
  if (/애매/.test(t)) return 'meh';
  if (/국내가\s*(훨씬\s*|더\s*|조금\s*)?(나음|나아요|나은|싸|유리)|국내 구매가\s*(더\s*)?(나아|싸|유리)/.test(t)) return 'bad';
  if (/직구각/.test(t)) return 'good';
  return null;
}

// 같은 제품 확인 근거(products.json의 match)를 상품 페이지에 한 줄로 보여 줘요.
function matchLine(p) {
  const m = p.match;
  if (!m) return '';
  const when = m.checkedAt ? ` · ${esc(m.checkedAt)} 확인` : '';
  const txt = m.method === 'barcode'
    ? `같은 제품 확인: 국내·해외 바코드 일치 (${esc(String(m.domestic))})`
    : m.method === 'variant'
      ? `같은 제품 확인: 내용물 같음, ${esc(m.note)}`
      : `같은 제품 확인: 모델·옵션 일치 (${esc(m.model || '')})${m.note ? ' · ' + esc(m.note) : ''}`;
  return `<p class="match-line">${icon.check || ''}${txt}${when}</p>`;
}

// 영수증 줄마다 근거(12/2 운영자 "판결대로 해", 법정 ⑦ ㉠): 한도·세금 줄이 어느 관세청 안내에서 나온 건지 영수증 안에 펼쳐 보여 줘요.
// 주소 셋은 매니저가 12/2 원문을 열어 확인: FAQ 463(목록통관 150달러·미국발 200달러), FAQ 501(건강기능식품은 물품가격 + 운송료 150달러), 예상세액 조회(넘으면 공제 없이 총과세가격에 과세).
const SRC = {
  limit: 'https://www.customs.go.kr/call/ad/crmcc/selectFaqViewPage.do?mi=6822&cnslKnwlSrno=463',
  supp: 'https://www.customs.go.kr/call/ad/crmcc/selectFaqViewPage.do?mi=6822&cnslKnwlSrno=501',
  tax: 'https://www.customs.go.kr/kcs/ad/tax/BuyTaxCalculation.do',
};
const srcLink = (k, label) => '<a href="' + esc(SRC[k]) + '" target="_blank" rel="noopener">' + label + '</a>';
// o가 있으면 상품 페이지용(그 상품의 한도·품목·세율로), 없으면 계산기용(일반 설명)
function receiptSources(o) {
  const li = [];
  if (o) {
    li.push('<li><b>상품가·배송비</b> ' + esc(o.priceNote) + '</li>');
    li.push(o.listClearance
      ? '<li><b>면세 한도 $' + o.limit + '</b> 물품가격이 150달러(미국에서 특송으로 오면 200달러) 이하면 관세·부가세가 없어요. 일반 물품은 국제 배송비를 빼고 물품가격만 봐요. ' + srcLink('limit', '관세청 안내: 목록통관의 범위') + '</li>'
      : '<li><b>면세 한도 $' + o.limit + '</b> ' + esc(o.catLabel) + '은 어디서 와도 150달러 기준이고, 물품가격에 배송비를 합친 금액으로 봐요. ' + srcLink('supp', '관세청 안내: 건강기능식품 통관') + '</li>');
    li.push('<li><b>관세 ' + o.ratePct + '%</b> ' + esc(o.catLabel) + '에 쓰는 기본세율 예시예요. 품목 분류에 따라 실제 세율은 다를 수 있어요. ' + srcLink('tax', '관세청 해외직구물품 예상세액 조회') + '</li>');
  } else {
    li.push('<li><b>면세 한도</b> 물품가격이 150달러(미국에서 특송으로 오면 200달러) 이하면 관세·부가세가 없어요. 일반 물품은 국제 배송비를 빼고 물품가격만 봐요. ' + srcLink('limit', '관세청 안내: 목록통관의 범위') + '</li>');
    li.push('<li><b>건강기능식품·식품</b> 어디서 와도 150달러 기준이고, 물품가격에 배송비를 합친 금액으로 봐요. ' + srcLink('supp', '관세청 안내: 건강기능식품 통관') + '</li>');
    li.push('<li><b>관세</b> 종류마다 쓰는 기본세율 예시예요. 품목 분류에 따라 실제 세율은 다를 수 있어요. ' + srcLink('tax', '관세청 해외직구물품 예상세액 조회') + '</li>');
  }
  li.push('<li><b>부가세 10%</b> 한도를 넘으면 공제 없이 물품가격과 배송비를 합친 전체에 관세가 붙고, 거기에 관세를 더한 금액의 10%가 부가세예요. ' + srcLink('tax', '관세청 면세 기준 안내') + '</li>');
  li.push('<li><b>환율</b> ' + esc(site.fx.label) + '. 한도와 세금은 이 환율로 계산해요.</li>');
  return '<details class="r-src"><summary>줄마다 근거 보기</summary><ul>' + li.join('') + '</ul></details>';
}

// 가격 변동 기록(12/1 운영자 "응, 만들어"): products.json의 priceLog를 날짜별로 줄여 그래프와 표로 보여 줘요.
// 같은 날 여러 번 바뀐 값은 그날 마지막 값만 쓰고, 결국 그대로면 뺍니다(다른 판매자 값이 잠깐 섞인 기록).
// 아마존 쪽 가격은 싣지 않아요(절대 규칙 2). 색은 색각 이상 구분 검사를 통과한 두 색(#3558A8 · #D23A10)이에요.
function priceHistory(p) {
  const DAY = 86400000;
  const ts = (s) => { const [y, m, d] = s.split('.').map(Number); return Date.UTC(y, m - 1, d); };
  const md = (s) => s.slice(5);
  const today = kstToday().replace(/-/g, '.');
  const defs = [['domesticKrw', '국내 최저가', '#3558A8', 'c']];
  if (p.store !== 'amazon') defs.push(['priceKrw', p.storeName + ' 상품가', '#D23A10', 's']);
  const series = [];
  for (const [field, label, color, shape] of defs) {
    const log = (p.priceLog || [])
      .filter((e) => e.field === field && typeof e.from === 'number' && typeof e.to === 'number' && /^\d{4}\.\d\d\.\d\d$/.test(e.at || ''))
      .map((e, i) => ({ ...e, i })).sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.i - b.i));
    if (!log.length || log[log.length - 1].to !== p[field]) continue; // 지금 값과 안 이어지는 기록은 보여 주지 않아요
    const byDay = new Map();
    log.forEach((e) => byDay.set(e.at, e.to));
    const start = log[0].from; let prev = start; const pts = [];
    for (const [at, to] of byDay) { if (to !== prev) { pts.push({ at, from: prev, to }); prev = to; } }
    if (!pts.length) continue;
    const vals = [{ at: null, v: start }, ...pts.map((x) => ({ at: x.at, v: x.to }))];
    const lo = vals.reduce((a, b) => (b.v < a.v ? b : a)); const hi = vals.reduce((a, b) => (b.v > a.v ? b : a));
    series.push({ field, label, color, shape, start, pts, now: prev, lo, hi });
  }
  if (!series.length) return '';
  const firstAt = series.flatMap((s) => s.pts.map((x) => x.at)).sort()[0];
  const t1 = Math.max(ts(today), ts(firstAt) + DAY); const t0 = ts(firstAt) - Math.max(2 * DAY, (t1 - ts(firstAt)) * 0.08);
  const all = series.flatMap((s) => [s.start, ...s.pts.map((x) => x.to)]);
  let lo = Math.min(...all), hi = Math.max(...all); const pad = Math.max((hi - lo) * 0.12, hi * 0.01); lo -= pad; hi += pad;
  const W = 360, H = 190, L = 56, R = 10, T = 12, B = 24;
  const x = (t) => +(L + ((t - t0) / (t1 - t0)) * (W - L - R)).toFixed(1);
  const y = (v) => +(T + (1 - (v - lo) / (hi - lo)) * (H - T - B)).toFixed(1);
  const ticks = [lo + pad, (lo + hi) / 2, hi - pad];
  const grid = ticks.map((v) => '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E6E8EC" stroke-width="1"/><text x="' + (L - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end" font-size="11" fill="#6B7280">₩' + krw(Math.round(v / 100) * 100) + '</text>').join('');
  const lines = series.map((s) => {
    let d = 'M' + x(t0) + ' ' + y(s.start);
    s.pts.forEach((q) => { d += 'H' + x(ts(q.at)) + 'V' + y(q.to); });
    d += 'H' + x(t1);
    const marks = s.pts.map((q) => {
      const cx = x(ts(q.at)), cy = y(q.to); const tip = '<title>' + esc(md(q.at) + ' ' + s.label + ' ₩' + krw(q.to)) + '</title>';
      return s.shape === 'c'
        ? '<circle cx="' + cx + '" cy="' + cy + '" r="4" fill="' + s.color + '" stroke="#fff" stroke-width="2">' + tip + '</circle>'
        : '<rect x="' + (cx - 4) + '" y="' + (cy - 4) + '" width="8" height="8" rx="1" fill="' + s.color + '" stroke="#fff" stroke-width="2">' + tip + '</rect>';
    }).join('');
    return '<path d="' + d + '" fill="none" stroke="' + s.color + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' + marks;
  }).join('');
  const when = (o) => (o.at ? md(o.at) : '기록 시작 때') + '의 ' + krw(o.v) + '원';
  const sentence = series.map((s) => {
    const tail = s.now === s.lo.v ? ' 지금 값이 기록된 값 가운데 가장 낮아요.' : s.now === s.hi.v ? ' 지금 값이 기록된 값 가운데 가장 높아요.' : '';
    return s.label + '는 ' + s.pts.length + '번 바뀌었어요. 가장 낮았을 때는 ' + when(s.lo) + ', 가장 높았을 때는 ' + when(s.hi) + '이에요.' + tail;
  }).join(' ');
  const rows = series.flatMap((s) => s.pts.map((q) => ({ ...q, label: s.label, color: s.color, shape: s.shape }))).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  const shown = rows.slice(0, 10);
  const sw = (s) => '<i class="ph-sw' + (s.shape === 's' ? ' is-sq' : '') + '" style="background:' + s.color + '"></i>';
  const legend = series.map((s) => '<span>' + sw(s) + esc(s.label) + ' <b>₩' + krw(s.now) + '</b></span>').join('');
  const table = '<table class="ph-table"><thead><tr><th scope="col">날짜</th><th scope="col">구분</th><th scope="col">바뀐 가격</th><th scope="col">변화</th></tr></thead><tbody>'
    + shown.map((r) => '<tr><td>' + esc(md(r.at)) + '</td><td>' + sw(r) + esc(r.label) + '</td><td>₩' + krw(r.to) + '</td><td>' + (r.to > r.from ? '+' : '−') + '₩' + krw(Math.abs(r.to - r.from)) + '</td></tr>').join('')
    + '</tbody></table>';
  const aria = p.name + ' 가격 변동 그래프. ' + sentence;
  return '<section class="block ph" aria-labelledby="ph-title"><h2 class="h2" id="ph-title">가격 변동 기록</h2>'
    + '<p class="ph-sum">' + esc(md(firstAt)) + '부터 ' + esc(md(today)) + '까지 직구각이 기록한 변화예요. ' + esc(sentence) + '</p>'
    + '<div class="ph-legend">' + legend + '</div>'
    + '<svg class="ph-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(aria) + '">' + grid
    + '<text x="' + x(ts(firstAt)) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="11" fill="#6B7280">' + esc(md(firstAt)) + '</text>'
    + '<text x="' + (W - R) + '" y="' + (H - 6) + '" text-anchor="end" font-size="11" fill="#6B7280">' + esc(md(today)) + '</text>'
    + lines + '</svg>'
    + table
    + (rows.length > shown.length ? '<p class="muted small">표에는 최근 ' + shown.length + '건만 있어요. 그 전 ' + (rows.length - shown.length) + '건은 그래프에 있어요.</p>' : '')
    + '<p class="muted small">제휴 프로그램 공식 API와 화면 확인으로 기록한 값이에요. 모든 상품을 매시간 다시 보지는 않아서, 그 사이의 변화는 빠질 수 있어요.'
    + (p.store === 'amazon' ? ' 아마존 쪽 가격은 기록에 싣지 않아요.' : ' 상품가는 배송비·세금을 더하기 전 값이에요.') + (/배송비/.test(p.domesticSource || '') ? ' 국내 최저가는 따로 붙는 배송비를 더한 값이에요.' : '') + '</p></section>';
}

function pageProduct(p) {
  const ev = p.ev;
  const v = VERDICT[ev.verdict];
  const cat = CATEGORIES[p.category];
  // 구매 버튼: 직구가 손해면 국내(쿠팡 등) 링크를 먼저, 아니면 해외 링크를 먼저 보여줘요
  const domesticFirst = ev.verdict === 'bad';
  const overseasLabel = p.store === 'amazon' ? STORES.amazon.cta : ev.kind === 'priced' ? `${p.storeName}에서 ₩${krw(ev.cost.total)}에 사기` : `${p.storeName}에서 보기`;
  const domesticLabel = `국내 최저가 ₩${krw(p.domesticKrw)}에 사기${p.domesticStore ? ` (${p.domesticStore})` : ''}`;
  const linkBtn = (url, label, primary) => `<a href="${esc(url)}" class="btn ${primary ? 'btn-buy' : 'btn-line'}" data-out rel="sponsored nofollow noopener" target="_blank">${esc(label)}</a>`;
  const btns = [];
  const overseas = p.buyUrl && !p.unavailable ? { url: p.buyUrl, label: overseasLabel } : null;
  const partsHtml = (p.parts || []).length ? `<div class="parts" id="parts"><b>${esc(p.storeName)}에서 하나씩 담기</b>${p.parts.map((x) => `<a href="${esc(x.url)}" data-out rel="sponsored nofollow noopener" target="_blank">${esc(x.name)}<span>₩${krw(x.priceKrw)}</span></a>`).join('')}</div>` : '';
  const domestic = p.domesticUrl ? { url: p.domesticUrl, label: domesticLabel } : null;
  // 판정이 추천하는 쪽이 첫 번째(빨간) 버튼. 그 링크가 아직 없으면 '준비 중'으로 두고, 다른 쪽은 보조 버튼으로
  const preferred = domesticFirst ? domestic : overseas;
  const other = domesticFirst ? overseas : domestic;
  if (preferred) btns.push(linkBtn(preferred.url, preferred.label, true));
  else if (!domesticFirst && partsHtml) btns.push(`<a href="#parts" class="btn btn-buy">${esc(p.storeName)}에서 ${p.parts.length}개 담기 · ₩${krw(ev.cost.total)}</a>`);
  else btns.push(`<span class="btn btn-buy is-disabled" aria-disabled="true">${esc(p.unavailable && !domesticFirst ? `${p.storeName} 지금 한국 배송 불가` : domesticFirst ? '국내 구매 링크 준비 중' : `${p.storeName} 구매 링크 준비 중`)}</span>`);
  if (other) btns.push(linkBtn(other.url, other.label, false));
  const out = btns.join('\n      ') + partsHtml;
  let hero, money;
  if (ev.kind === 'priced') {
    const c = ev.cost;
    const headline = ev.verdict === 'good' ? `국내 최저가보다 ${ev.pctNum}% 저렴해요`
      : ev.verdict === 'meh' ? `₩${krw(ev.diff)} 싸지만 차액이 작아요` : `국내가 ₩${krw(-ev.diff)} 더 싸요`;
    const sub = ev.verdict === 'good' ? `관세·배송비 다 넣고도 ₩${krw(ev.diff)} 아껴요`
      : ev.verdict === 'meh' ? '배송 기간과 반품 부담을 생각하면 급하지 않을 때만 추천해요' : '지금은 국내에서 사는 편이 나아요';
    hero = `<div class="vhero ${v.cls}"><span class="vword">${v.label}</span><div><b>${esc(headline)}</b><span>${esc(sub)}</span></div></div>`;
    const sig = c.signal === 'red' ? ['', '', 'on-red'] : c.signal === 'yellow' ? ['', 'on-yellow', ''] : ['on-green', '', ''];
    const sigText = c.dutyFree
      ? `<b>면세 한도 안</b> · 한도 $${c.limit} 중 ${usd(c.price)}${cat.listClearance ? '' : ` (${esc(cat.label)}은 미국발도 $150 기준)`}`
      : `<b>면세 한도 초과</b> · 한도 $${c.limit}을 넘어 배송비 포함 전체에 과세돼요`;
    money = `
<div class="compare">
  <div class="cmp"><span>국내 최저가</span><b>₩${krw(p.domesticKrw)}</b><small>${esc(p.domesticSource)} 기준</small></div>
  <div class="cmp is-main"><span>해외 최종 체감가</span><b>₩${krw(c.total)}</b><small>${esc(p.storeName)} · 관부가세·배송비 포함</small></div>
</div>
${matchLine(p)}
<div class="receipt">
  <b class="r-title">체감가 영수증</b>
  <div class="r-row"><span>${p.krwPriced ? `상품가 (원화 결제, ${usd(c.price)} 상당)` : `상품가 ${usd(c.price)}`}</span><span>₩${krw(p.krwPriced ? p.priceKrw : c.goodsKrw)}</span></div>
  <div class="r-row"><span>${p.krwPriced ? (p.shipKrw ? '국제 배송비' : `국제 배송비${p.shipNote ? ' · ' + esc(p.shipNote) : ''}`) : `국제 배송비 ${usd(c.ship)}`}</span><span>₩${krw(p.krwPriced ? (p.shipKrw || 0) : c.shipKrw)}</span></div>
  <div class="r-row"><span>관세 ${Math.round(c.rate * 100)}%</span><span${c.dutyFree ? ' class="ok"' : ''}>₩${krw(c.duty)}${c.dutyFree ? ' · 면세' : ''}</span></div>
  <div class="r-row"><span>부가세 10%</span><span${c.dutyFree ? ' class="ok"' : ''}>₩${krw(c.vat)}${c.dutyFree ? ' · 면세' : ''}</span></div>
  <div class="r-total"><span>합계</span><span>₩${krw(c.total)}</span></div>
  <small>${esc(site.fx.label)} · 최종 세액은 세관 고지를 따라요</small>
  ${receiptSources({ limit: c.limit, listClearance: cat.listClearance, catLabel: cat.label, ratePct: Math.round(c.rate * 100), priceNote: p.store === 'aliexpress' ? '알리익스프레스 제휴 프로그램 공식 API로 받은 일반가예요(신규 회원가·쿠폰 적용 전).' : p.storeName + ' 상품 화면에서 확인한 값이에요.' })}
</div>
<div class="signal"><div class="lights" aria-hidden="true"><i class="${sig[0]}"></i><i class="${sig[1]}"></i><i class="${sig[2]}"></i></div><span>${sigText}</span></div>
${ev.verdict !== 'good' && (p.krwPriced ? ev.beKrw != null : ev.breakeven != null) ? `<p class="muted small">이 상품은 ${esc(p.storeName)} 가격이 <b>${p.krwPriced ? '₩' + krw(ev.beKrw) : '$' + ev.breakeven} 이하</b>로 내려가면 직구각이에요.</p>` : ''}`;
  } else {
    const limit = ev.limit;
    hero = ev.kind === 'break'
      ? `<div class="vhero v-check"><span class="vword">$${ev.breakeven} 이하</span><div><b>${esc(p.storeName)} 가격이 이 가격 이하면 직구각</b><span>국내 최저가 ₩${krw(p.domesticKrw)}, 배송비 ${p.shipNote ? esc(p.shipNote) : '$' + p.shipUsd}, 면세 한도 $${limit} 기준</span>${ev.underFreeShip ? `<span class="warn-line">이 기준은 다른 상품과 함께 $49 이상 담아 배송비가 0원일 때예요. 이것만 사면 배송비만큼 기준이 더 낮아져요.</span>` : ''}${p.unavailable ? `<span class="warn-line">${esc(p.unavailable)}</span>` : ''}</div></div>`
      : `<div class="vhero v-bad"><span class="vword">국내가 나음</span><div><b>배송비가 가격 차이보다 커요</b><span>국내 최저가 ₩${krw(p.domesticKrw)} · 배송비 $${p.shipUsd} 기준</span></div></div>`;
    money = `
<div class="compare">
  <div class="cmp"><span>국내 최저가</span><b>₩${krw(p.domesticKrw)}</b><small>${esc(p.domesticSource)} 기준</small></div>
  <div class="cmp is-main"><span>직구각 기준 가격</span><b>${ev.kind === 'break' ? '$' + ev.breakeven + ' 이하' : '없음'}</b><small>20% 이상, ₩${krw(RULE.minSaveKrw)} 이상 쌀 때</small></div>
</div>
${matchLine(p)}
<form class="mini-calc" data-mini-calc data-domestic="${p.domesticKrw}" data-ship="${p.shipUsd}" data-origin="${p.origin}" data-method="${p.method}" data-category="${p.category}">
  <label for="mc-price"><b>지금 ${esc(p.storeName)} 가격을 넣어 보세요</b><span>${esc(p.storeName)}에서 본 가격을 그대로 넣으면 바로 판정해요. 원화(KRW)로 보이면 ₩를 골라 주세요.</span></label>
  <div class="mc-row"><select class="mc-cur" aria-label="통화"><option value="usd">$</option><option value="krw">₩</option></select><input id="mc-price" type="number" inputmode="decimal" min="0" step="any" placeholder="예: 119.99"></div>
  <div class="mc-out" aria-live="polite"></div>
</form>`;
  }
  const risks = (p.risks || []).map((r) => `<span class="risk">${icon.warn}${esc(r)}</span>`).join('');
  // 요약 문장 속 {be}·{beKrw}는 빌드할 때 손익분기 값으로 바꿔요(가격·환율이 바뀌어도 문장이 맞게)
  const fill = (s) => s
    .replace(/\{be\}/g, ev.breakeven != null ? '$' + ev.breakeven : '-')
    .replace(/\{beKrw\}/g, ev.beKrw != null ? '₩' + krw(ev.beKrw) : '-')
    .replace(/\{diff\}/g, ev.kind === 'priced' ? '₩' + krw(Math.abs(ev.diff)) : '-')
    .replace(/\{pct\}/g, ev.kind === 'priced' ? ev.pctNum + '%' : '-')
    .replace(/\{total\}/g, ev.kind === 'priced' ? '₩' + krw(ev.cost.total) : '-');
  // 환율·가격이 바뀌어 판정이 달라졌는데 요약 문장이 예전 판정 단어(직구각·애매·국내가 나음)를 말하면,
  // 그 문장만 지금 판정에 맞는 자동 문장으로 바꿔요. 빌드 로그에 남기면 price-checker가 다시 써요.
  const autoLine = {
    good: '지금 환율로 계산하면 해외 체감가 {total}로 국내보다 {diff}({pct}) 싸서 직구각이에요.',
    meh: '지금 환율로 계산하면 해외가 {diff}({pct}) 싸지만, 직구각 기준(20%·₩10,000 이상)에는 못 미쳐 애매해요.',
    bad: '지금 환율로 계산하면 관부가세·배송비까지 더한 해외 체감가가 국내보다 {diff} 비싸서 국내가 나아요.'
  };
  const summaryLines = (p.summary || []).map((s) => {
    const claim = verdictClaim(s);
    if (ev.kind !== 'priced' || !claim || claim === ev.verdict || !autoLine[ev.verdict]) return s;
    FIXED_SUMMARIES.push(`${p.slug}: "${s.slice(0, 40)}…" (${claim} → ${ev.verdict})`);
    return autoLine[ev.verdict];
  });
  const summary = summaryLines.map((s) => `<li>${esc(fill(s))}</li>`).join('');
  const desc = ev.kind === 'priced'
    ? `${p.name} 해외직구 최종 체감가 ₩${krw(ev.cost.total)} vs 국내 최저가 ₩${krw(p.domesticKrw)}. ${v.label} 판정과 관부가세 계산.`
    : `${p.name} 해외직구 손익분기 가격과 국내 최저가 ₩${krw(p.domesticKrw)} 비교.`;
  // 자주 묻는 질문 2개: 화면에 보이는 숫자 그대로 한 문단 답(검색·AI 답변이 이 문단을 인용하기 좋게). 아마존은 가격 대신 손익분기만.
  const when = `${p.checkedAt ? String(p.checkedAt).replace(/\s.*$/, '') : kstToday().replace(/-/g, '.')} 기준`;
  const qa = [];
  if (ev.kind === 'priced') {
    const c = ev.cost;
    const tail = ev.verdict === 'good' ? `해외가 ${krw(ev.diff)}원(${ev.pctNum}%) 싸서 직구각이에요.`
      : ev.verdict === 'meh' ? `해외가 ${krw(ev.diff)}원 싸지만 직구각 기준(20% 이상, ${krw(RULE.minSaveKrw)}원 이상)에는 못 미쳐 애매해요.`
      : `국내가 ${krw(-ev.diff)}원 더 싸서 국내 구매가 나아요.`;
    qa.push([`${p.name} 직구가 국내보다 싼가요?`, `${when} ${p.storeName} 상품가에 국제 배송비와 관세·부가세를 더한 해외 최종 체감가는 ${krw(c.total)}원, 국내 최저가는 ${krw(p.domesticKrw)}원(${p.domesticSource})이에요. ${tail}`]);
    qa.push([`${p.name} 직구하면 관세가 붙나요?`, c.dutyFree
      ? `상품가 ${usd(c.price)}로 면세 한도 ${c.limit}달러 안이라 관세·부가세가 붙지 않아요. 같은 날 다른 해외 주문과 함께 들어오면 합산돼 한도를 넘을 수 있어요.`
      : `면세 한도 ${c.limit}달러를 넘어서 배송비를 포함한 전체 금액에 관세 ${Math.round(c.rate * 100)}%와 부가세 10%가 붙어요. 이 상품은 세금이 약 ${krw(c.duty + c.vat)}원이에요. 최종 세액은 세관 고지를 따라요.`]);
  } else if (ev.kind === 'break') {
    qa.push([`${p.name} ${p.storeName} 직구가 국내보다 싼가요?`, `국내 최저가는 ${krw(p.domesticKrw)}원(${p.domesticSource}, ${when})이에요. 관세·부가세·배송비를 모두 넣어 계산하면 ${p.storeName} 가격이 ${ev.breakeven}달러 이하일 때 직구각이에요. ${p.storeName} 가격은 자주 바뀌니 이 페이지에 지금 가격을 넣어 바로 판정해 보세요.`]);
    qa.push([`${p.name} 직구하면 관세가 붙나요?`, `이 상품의 면세 한도는 ${ev.limit}달러예요. 넘으면 배송비를 포함한 전체 금액에 관세와 부가세가 붙어요. 같은 날 들어오는 다른 해외 주문과는 합산돼요.`]);
  }
  const qaHtml = qa.length ? `<section class="block pd-faq" aria-labelledby="faq-title"><h2 class="h2" id="faq-title">자주 묻는 질문</h2>${qa.map(([q, a]) => `<details class="faq" open><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>` : '';
  const ld = [
    crumbLd([['홈', '/'], [cat.label, `/?cat=${p.category}`], [p.name, `/p/${p.slug}`]]),
    { '@type': 'WebPage', name: `${p.name} 직구 판정`, url: absUrl(`/p/${p.slug}`), inLanguage: 'ko-KR', dateModified: isoDate(p.checkedAt), publisher: { '@type': 'Organization', name: site.siteName, url: site.siteUrl } },
    faqLd(qa)
  ];
  const body = `
<nav class="crumbs" aria-label="현재 위치"><a href="/">홈</a><span aria-hidden="true">›</span><a href="/?cat=${esc(p.category)}">${esc(cat.label)}</a><span aria-hidden="true">›</span><span>${esc(p.name)}</span></nav>
${domesticSaleNotice()}
<div class="pd">
  <div class="pd-left">
    <div class="pd-img">${imgBlock(p, true)}</div>
    ${summary ? `<div class="ai-box"><div class="ai-head"><span class="ai-tag">AI 요약</span><b>직구 전에 알아둘 3줄</b></div><ol>${summary}</ol><small>요약은 참고용이에요. 가격 확인 결과와 제조사·쇼핑몰 정보를 바탕으로 정리했어요.</small></div>` : ''}
  </div>
  <div class="pd-right">
    <div class="pd-head"><span class="store-chip static">${esc(p.storeName)}</span><h1>${esc(p.name)}</h1><span class="muted small">${p.sample ? '예시 가격 · ' : ''}${esc(p.checkedAt || kstToday().replace(/-/g, '.'))} 기준 가격</span></div>
    ${hero}
    ${money}
    ${risks ? `<div class="risks">${risks}</div>` : ''}
    <div class="buy">
      <span class="ad-note"><b>광고</b> · 이 링크로 구매하면 직구각이 수수료를 받아요. 가격은 같아요.</span>
      ${out}
      <button type="button" class="btn btn-line" data-share data-title="${esc(p.name + ' 직구 판정')}">${icon.share}PC로 보내기 · 공유</button>
    </div>
    ${preferred ? `<div class="buybar" data-buybar hidden><div class="bb-v ${esc(v.cls)}"><b>${esc(v.label)}</b><span>${esc(ev.kind === 'priced' ? `₩${krw(ev.cost.total)} vs 국내 ₩${krw(p.domesticKrw)}` : ev.breakeven ? `${p.storeName}가 $${ev.breakeven} 이하면 직구각` : '')}</span></div>${linkBtn(preferred.url, domesticFirst ? '국내에서 사기' : p.store === 'amazon' ? '현재가 보기' : '사러 가기', true)}</div>` : ''}
  </div>
</div>
<section class="before" aria-labelledby="before-title">
  <h2 id="before-title">결제 전 30초 체크</h2>
  <div><a href="/guide#address">영문 주소 넣는 법</a><a href="/guide#pccc">통관부호 유효기간 확인</a><a href="/guide#combine">합산과세 주의</a></div>
</section>
${priceHistory(p)}
${qaHtml}
${guideBlock({ amazon: 'us', aliexpress: 'ali', iherb: 'iherb' }[p.store] || 'common', 3)}`;
  return layout({ title: `${p.name} 직구 vs 쿠팡 최종가, 관세 포함`, description: desc, urlPath: `/p/${p.slug}`, body, ld, image: p.image || '', scripts: ev.kind === 'priced' ? [] : ['/assets/mini-calc.js'] });
}

// ---------- 페이지: 관세 계산기 ----------
function pageCalculator() {
  const cats = Object.entries(CATEGORIES).map(([k, c], i) => `<button type="button" data-cat="${k}" aria-pressed="${i === 0}"><b>${esc(c.label)}</b><small>${esc(c.sub)}</small></button>`).join('');
  const body = `
<div class="page-head"><h1 class="display">관세 계산기</h1><p class="muted">상품 하나는 단품, 여러 개를 한 번에 받으면 장바구니로 계산해요. 국내 최저가를 넣으면 직구각인지 판정해요.</p></div>
<div class="calc-tabs" role="tablist" aria-label="계산 방식">
  <button type="button" role="tab" id="tab-single" aria-controls="panel-single" aria-selected="true" data-tab="single"><b>단품 계산</b><small>상품 하나</small></button>
  <button type="button" role="tab" id="tab-cart" aria-controls="panel-cart" aria-selected="false" data-tab="cart"><b>장바구니 합산</b><small>여러 개 한 번에</small></button>
</div>
<div role="tabpanel" id="panel-single" aria-labelledby="tab-single" data-panel="single">
<div class="calc" data-calc data-fx="${FX}" data-payfx="${PAYFX}" data-min-krw="${RULE.minSaveKrw}" data-min-pct="${RULE.minSavePct}">
  <section class="calc-in" aria-label="입력">
    <fieldset><legend>어디서 보내나요?</legend><div class="seg" data-group="origin"><button type="button" data-val="us" aria-pressed="true">미국</button><button type="button" data-val="other" aria-pressed="false">그 외 (중국·일본·유럽)</button></div></fieldset>
    <fieldset><legend>어떻게 배송되나요?</legend><div class="seg" data-group="method"><button type="button" data-val="express" aria-pressed="true">특송·쇼핑몰 직배송</button><button type="button" data-val="post" aria-pressed="false">우편 (EMS 등)</button></div></fieldset>
    <fieldset><legend>무엇을 사나요?</legend><div class="seg seg-cat" data-group="category">${cats}</div></fieldset>
    <div class="two">
      <div class="field"><label for="c-price">상품가 (달러)</label><input id="c-price" type="number" inputmode="decimal" min="0" step="0.01" value="119"><small>판매국 세금·현지 배송비 포함</small></div>
      <div class="field"><label for="c-ship">국제 배송비 (달러)</label><input id="c-ship" type="number" inputmode="decimal" min="0" step="0.01" value="10"><small>결제 화면에 따로 적힌 금액, 무료면 0</small></div>
    </div>
    <div class="field"><label for="c-dom">국내 최저가 (원)</label><input id="c-dom" type="number" inputmode="numeric" min="0" step="100" value="219000"><small>네이버쇼핑·쿠팡에서 같은 모델의 최저가</small></div>
  </section>
  <section class="calc-out" aria-label="계산 결과" aria-live="polite">
    <div class="vhero" data-out-verdict><span class="vword">-</span><div><b>-</b></div></div>
    <div class="signal" data-out-signal><div class="lights" aria-hidden="true"><i></i><i></i><i></i></div><span><b>-</b><br><small>-</small></span></div>
    <p class="rule-note" data-out-note hidden></p>
    <div class="receipt">
      <b class="r-title">체감가 영수증</b>
      <div class="r-row"><span>상품가</span><span data-r="goods">-</span></div>
      <div class="r-row"><span>국제 배송비</span><span data-r="ship">-</span></div>
      <div class="r-row"><span data-r="rate">관세</span><span data-r="duty">-</span></div>
      <div class="r-row"><span>부가세 10%</span><span data-r="vat">-</span></div>
      <div class="r-total"><span>최종 체감가</span><span data-r="total">-</span></div>
      ${receiptSources()}
    </div>
    <div class="be" data-out-be></div>
    <p class="calc-next"><a href="/search" data-out-next>국내 최저가를 모르면 상품 이름으로 찾아보기 →</a></p>
    <p class="muted small">${esc(FX_LABEL)}. 관세율은 품목별 기본세율 예시이며, 실제 세율과 최종 세액은 <a href="https://unipass.customs.go.kr/csp/index.do" target="_blank" rel="noopener">관세청 예상세액 조회</a>와 세관 고지를 따릅니다.</p>
  </section>
</div>
</div>
<div role="tabpanel" id="panel-cart" aria-labelledby="tab-cart" data-panel="cart" hidden>
<div class="calc" data-cart data-fx="${FX}" data-payfx="${PAYFX}" data-min-krw="${RULE.minSaveKrw}" data-min-pct="${RULE.minSavePct}">
  <template data-store-options>${Object.entries(CART_STORES).map(([k, c]) => `<option value="${k}">${esc(c.label)}</option>`).join('')}</template>
  <template data-cat-options>${Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}">${esc(c.label)}</option>`).join('')}</template>
  <section class="calc-in" aria-label="장바구니 입력">
    <div class="cart-how"><b>쇼핑몰별로 따로 계산해요</b><span>아마존·알리·아이허브는 따로 배송돼서 면세 한도도 따로예요. 같은 쇼핑몰 물건은 넉넉하게 한 상자로 합쳐서 보여 줘요(판매자·구매일이 다르면 실제로는 따로 볼 수 있어요).</span></div>
    <form class="cart-add" data-cart-add>
      <label for="cart-q"><b>담은 상품 넣기</b><span>알리 링크는 이름·가격까지, 아마존·아이허브 링크는 이름과 쇼핑몰이 자동으로 채워져요. 상품 이름만 써도 돼요</span></label>
      <div class="paste-row"><input id="cart-q" type="text" placeholder="알리 링크 또는 상품 이름" autocomplete="off" enterkeyhint="done"><button type="submit" class="btn btn-point">담기</button></div>
      <p class="small" data-cart-msg hidden></p>
    </form>
    <ol class="cart-list" data-cart-list aria-label="담은 상품"></ol>
    <button type="button" class="btn btn-line cart-blank" data-cart-blank>+ 직접 입력할 줄 추가</button>
    <div class="cart-ships" data-cart-ships></div>
  </section>
  <section class="calc-out" aria-label="장바구니 계산 결과" aria-live="polite">
    <div class="vhero" data-c-verdict><span class="vword">-</span><div><b>-</b></div></div>
    <div class="signal" data-c-signal><div class="lights" aria-hidden="true"><i></i><i></i><i></i></div><span><b>-</b><br><small>-</small></span></div>
    <ul class="cart-boxes" data-c-boxes></ul>
    <ul class="cart-notes" data-c-notes></ul>
    <div class="receipt">
      <b class="r-title">장바구니 전체 영수증</b>
      <div class="r-row"><span data-cr="count">물품가 합계</span><span data-cr="goods">-</span></div>
      <div class="r-row"><span>국제 배송비</span><span data-cr="ship">-</span></div>
      <div class="r-row"><span>관세 (상자별·품목별 세율)</span><span data-cr="duty">-</span></div>
      <div class="r-row"><span>부가세 10%</span><span data-cr="vat">-</span></div>
      <div class="r-total"><span>최종 체감가</span><span data-cr="total">-</span></div>
      <div class="r-row" data-cr-domrow hidden><span>국내가 합계</span><span data-cr="dom">-</span></div>
      ${receiptSources()}
    </div>
    <p class="muted small">쇼핑몰마다 한 상자로 보고 계산해요(특송 기준). 같은 판매자에게 같은 날 산 물건은 따로 주문·배송해도 합쳐질 수 있어요(<a href="/guide#combine">합산과세</a>, 판매자·구매일이 다르면 따로 보는 게 원칙). 알리는 판매자가 다르면 따로 계산될 수도 있지만, 여기선 넉넉하게 합쳐서 봐요. ${esc(FX_LABEL)}. 관세율은 품목별 기본세율 예시이며 실제 세액은 세관 고지를 따릅니다.</p>
    <button type="button" class="btn btn-line" data-cart-clear>장바구니 비우기</button>
  </section>
</div>
</div>
<section class="block calc-how" aria-labelledby="ch-title"><h2 id="ch-title" class="h2">관세가 붙는지, 이렇게 계산해요</h2>
<ol>
  <li><b>면세 한도부터 봐요.</b> 미국에서 특송으로 오는 일반 물품은 물품가 200달러(${guideTokens('{krw200}')}원)까지, 그 밖의 나라와 우편은 150달러(${guideTokens('{krw150}')}원)까지 관세와 부가세가 없어요. 건강기능식품·식품은 어디서 오든 150달러예요.</li>
  <li><b>한도는 물품가로 따져요.</b> 일반 물품은 국제 배송비를 뺀 물품가만 보고, 건강기능식품·식품은 배송비까지 더한 금액으로 봐요.</li>
  <li><b>넘으면 전체에 세금이 붙어요.</b> 한도를 1달러라도 넘으면 넘은 만큼이 아니라 물품가와 배송비를 더한 전체 금액에 관세(품목별 세율)와 부가세 10%가 붙어요.</li>
  <li><b>환율은 두 가지를 써요.</b> 한도와 세금은 관세청 주간 과세환율로, 카드로 나가는 돈은 매매기준율로 계산해요. ${esc(FX_LABEL)}.</li>
  <li><b>국내 최저가와 비교해 판정해요.</b> 최종 체감가가 국내보다 ${Math.round(RULE.minSavePct * 100)}% 이상, 그리고 ₩${krw(RULE.minSaveKrw)} 이상 싸면 직구각, 조금이라도 싸면 애매, 아니면 국내가 나음이에요.</li>
</ol></section>
${guideBlock('common', 6, 'aliexpress-customs-duty', '관세·면세 한도, 질문별로 바로 답해요')}`;
  return layout({ title: '해외직구 관세 계산기', description: '미국 $200, 그 외 $150 면세 한도와 관세·부가세를 상품 하나 또는 장바구니 합계로 계산하고, 국내 최저가와 비교해 직구할 각인지 판정해요.', urlPath: '/calculator', body, current: '/calculator', scripts: ['/assets/calculator.js', '/assets/cart.js'] });
}

// ---------- 페이지: 세일 딜 모음 (/deals/<slug>) — 알리 제휴 API 실시간 가격 + 관부가세 최종가 ----------
// 알리 상품 링크·상품명 붙여 넣기 입력창(홈·딜 페이지 공용)
function pasteBar(id = 'paste-q') {
  return `<form class="paste-bar" action="/search" method="get" role="search">
  <label for="${id}"><b>상품명이나 쇼핑몰 링크를 넣으세요</b><span>쿠팡·알리·아마존·아이허브 링크 모두 돼요. 같은 제품을 찾아 관세·배송비까지 더한 최종가로 비교해요</span></label>
  <div class="paste-row"><input id="${id}" name="q" type="search" placeholder="QCY T13 또는 상품 링크 붙여 넣기" autocomplete="off" enterkeyhint="go"><button type="submit" class="btn btn-point">판정하기</button></div>
</form>`;
}

// 공개 전 딜 페이지(publishFrom이 아직 안 온 것)는 만들되 noindex·사이트맵·띠·llms.txt에서 빼요
const dealLive = (d) => !d.publishFrom || d.publishFrom <= kstToday();
// 행사가 끝난 딜 페이지(12/9 검색 점검): 페이지는 남기되 사이트맵 날짜를 '오늘'로 붙이지 않고, llms.txt에서는 '지난 행사'로 뒤에 둬요
const dealEnded = (d) => { const e = events.find((ev) => ev.id === d.event); return !!e && (e.end || e.date) < kstToday(); };
// 블프 페이지(아마존): 아마존 가격은 쓰지 않고 목표가(손익분기)만. 한국 배송은 확인하지 않고 결제 전 확인 안내를 붙여요(11/6 운영자, 아마존이 AI 접속을 막아서)
function pageDealsAmazon(d) {
  const ev = events.find((e) => e.id === d.event);
  const approx = (n) => { const k = Math.floor(n / 1000), man = Math.floor(k / 10), chun = k % 10; return `약 ${[man ? man + '만' : '', chun ? chun + '천' : ''].filter(Boolean).join(' ')} 원`; };
  const targets = items.filter((p) => p.store === 'amazon' && !p.sample && p.ev.kind === 'break' && !p.unavailable && !p.bfHold); // bfHold: 쿠팡가 확인이 오래된 상품은 잠시 빼요
  const showTable = targets.length >= 6;
  const rows = targets.map((p) => `<tr>
    <th scope="row"><a href="/p/${esc(p.slug)}">${esc(p.name)}</a></th>
    <td>₩${krw(p.domesticKrw)}<span class="muted small">${esc(String(p.checkedAt || '').replace(/\s.*$/, ''))} 확인</span></td>
    <td><b class="bf-target">${approx(p.ev.breakeven * PAYFX)}</b><span class="muted small">$${p.ev.breakeven} 이하</span></td>
    <td>${p.ev.breakeven > p.ev.limit ? `넘음<span class="muted small">세금까지 넣은 목표가</span>` : '한도 안'}</td>
  </tr>`).join('\n');
  // 200달러 예시: 음향기기(관세 8%), 국제 배송비 0원 가정, 빌드 때 이번 주 환율로 계산
  const ex = [[195, 'express', '특송'], [210, 'express', '특송'], [180, 'mail', '우편']].map(([usd, method, how]) => {
    const c = landedCost({ priceUsd: usd, shipUsd: 0, origin: 'us', method, category: 'audio', fx: FX, payFx: PAYFX });
    return `<tr><th scope="row">${usd}달러 · ${how}</th><td>₩${krw(c.duty + c.vat)}<span class="muted small">${c.dutyFree ? '면세' : `${c.limit}달러 넘음`}</span></td><td>₩${krw(c.total)}</td><td>${c.dutyFree ? '면세' : `${c.limit}달러 넘음`}</td></tr>`;
  }).join('');
  const faq = (d.faq || []).map((f) => `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: (d.faq || []).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  const body = `
<div class="page-head"><h1 class="display">${esc(d.h1)}</h1><p class="muted">${esc(d.intro.replace('{krw200}', krw(Math.floor(200 * FX))))}</p>${ev ? `<p class="small"><b>${esc(ev.name)}</b> ${esc(ev.date.slice(5).replace('-', '/'))}${(() => { const aw = events.find((e) => e.id === 'amazon-bf-week-2026'); if (!aw) return ''; const r = `${aw.date.slice(5).replace('-', '/')}~${(aw.end || aw.date).slice(5).replace('-', '/')}`; return aw.status === 'confirmed' ? ` · 아마존 블프 위크 ${esc(r)}(아마존 공식 발표)` : ` · 아마존 블프 위크는 발표 전(예상 ${esc(r)})`; })()}</p>` : ''}</div>
<section class="block" aria-labelledby="bf-200">
  <div class="block-head"><div><h2 id="bf-200" class="h2">200달러 넘으면 세금이 얼마나 붙나요</h2><span class="muted small">음향기기(관세 8%) 예시 · 국제 배송비 0원 가정 · 이번 주 환율로 계산</span></div></div>
  <div class="bf-table-wrap"><table class="bf-table">
    <thead><tr><th scope="col">물품가격</th><th scope="col">관세·부가세</th><th scope="col">최종 체감가</th><th scope="col">면세 한도</th></tr></thead>
    <tbody>${ex}</tbody>
  </table></div>
  <p class="muted small">미국에서 특송으로 오는 일반 물품은 200달러, 우편으로 오면 150달러가 한도예요. 넘으면 넘은 만큼이 아니라 배송비까지 포함한 전체에 관세·부가세가 붙어요.</p>
</section>
${showTable ? `<section class="block" aria-labelledby="bf-target">
  <div class="block-head"><div><h2 id="bf-target" class="h2">블프 아마존 목표가</h2><span class="muted small">아마존 가격이 이 밑으로 내려가면 직구각이에요. 쿠팡 같은 모델 최저가 기준이에요.</span></div></div>
  <p class="warn-line">한국 배송은 상품마다 달라요. 결제 전에 아마존에서 '대한민국으로 배송'이 뜨는지 꼭 확인하세요.</p>
  <div class="bf-table-wrap"><table class="bf-table">
    <thead><tr><th scope="col">상품</th><th scope="col">국내 최저가</th><th scope="col">직구각 목표가</th><th scope="col">200달러 기준</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
  <p class="muted small">목표가 원화는 결제 환율로 바꾼 값이에요(천 원 단위 버림). 아마존 현재가는 아마존에서 확인하세요.</p>
</section>` : ''}
<section class="block">
  <div class="guide-cta"><b>아마존에서 본 가격으로 바로 계산해 보세요</b><span>아마존 링크 붙여 넣기는 지원하지 않아요. 본 가격과 국내 최저가를 계산기에 넣으면 관세까지 더해 판정해요.</span><a class="btn btn-point" href="/calculator">관세 계산기로 계산하기</a></div>
</section>
${guideBlock('us', 4, 'black-friday-direct-duty')}
${faq ? `<section class="block"><h2 class="h2">자주 묻는 질문</h2>${faq}<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script></section>` : ''}
<p class="muted small">${esc(FX_LABEL)}. 관세율은 품목별 기본세율 예시이고, 최종 세액은 세관 고지를 따릅니다. 아마존 링크로 구매하면 직구각이 제휴 수수료를 받을 수 있어요(구매가는 같아요).</p>`;
  return layout({ title: d.title, description: d.description, urlPath: `/deals/${d.slug}`, body, noindex: !dealLive(d) });
}
function pageDeals(d) {
  if (d.kind === 'amazon') return pageDealsAmazon(d);
  const ev = events.find((e) => e.id === d.event);
  const aliMine = items.filter((p) => p.store === 'aliexpress' && !p.sample);
  const chips = d.cats.map((c, i) => `<button type="button" class="deal-chip" data-deal-q="${esc(c.q)}" data-deal-cat="${esc(c.cat || '')}" aria-pressed="${i === 0}">${esc(c.name)}</button>`).join('');
  const faq = (d.faq || []).map((f) => `<details class="faq"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('');
  const ld = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: (d.faq || []).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  const body = `
<div class="page-head"><h1 class="display">${esc(d.h1)}</h1><p class="muted">${esc(d.intro)}</p>${ev ? `<p class="small"><b>${esc(ev.name)}</b> ${esc(ev.date.slice(5).replace('-', '/'))}${ev.end && ev.end !== ev.date ? '~' + esc(ev.end.slice(5).replace('-', '/')) : ''}</p>` : ''}</div>
${pasteBar('deal-paste-q')}
${domesticSaleNotice()}
${aliMine.length ? `<section class="block"><div class="block-head"><div><h2 class="h2">직구각이 확인한 알리 상품</h2><span class="muted small">같은 모델의 국내 최저가와 비교해 판정까지 끝낸 상품이에요</span></div></div><div class="grid">${aliMine.map(card).join('\n')}</div></section>` : ''}
<section class="block" data-deals data-fx="${FX}" data-min-krw="${RULE.minSaveKrw}" data-min-pct="${RULE.minSavePct}">
  <div class="block-head"><div><h2 class="h2">품목별 알리 인기 상품 최종가</h2><span class="muted small">알리 제휴 API 실시간 가격(일반 판매가, 신규 회원가·쿠폰 제외) · 관부가세·배송비 포함</span></div></div>
  <div class="deal-chips" role="group" aria-label="품목">${chips}</div>
  <p class="s-status" data-deal-status role="status" aria-live="polite"></p>
  <ol class="deal-list" data-deal-list></ol>
  <p class="muted small">판매량순으로 보여 드려요. "국내가 넣고 판정"을 누르면 같은 상품을 쿠팡 최저가와 비교할 수 있어요. 알리 링크로 구매하면 직구각이 제휴 수수료를 받을 수 있어요(구매가는 같아요).</p>
</section>
${guideBlock('ali', 4, d.slug === '1111' ? 'singles-day-ali-duty-limit' : '')}
${faq ? `<section class="block"><h2 class="h2">자주 묻는 질문</h2>${faq}<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script></section>` : ''}
<p class="muted small">${esc(FX_LABEL)}. 최종 세액은 세관 고지를 따릅니다.</p>`;
  return layout({ title: d.title, description: d.description, urlPath: `/deals/${d.slug}`, body, scripts: ['/assets/deals.js'] });
}

// ---------- 페이지: 검색 (판정한 상품 + 알리 실시간 가격, 국내가는 방문자가 입력) ----------
function pageSearch() {
  const catOpts = Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}">${esc(c.label)} (${esc(c.sub)})</option>`).join('');
  const body = `
<div class="page-head"><h1 class="display" data-s-title>직구각 검색</h1><p class="muted" data-s-sub>상품명이나 쇼핑몰 링크를 넣으면 알리익스프레스·쿠팡에서 같은 제품을 찾아, 관부가세까지 더한 최종가로 나란히 비교해요.</p></div>
<form class="s-form" action="/search" method="get" role="search">
  <label for="sq" class="sr-only">상품 검색</label>
  <input id="sq" name="q" type="search" placeholder="상품명이나 쿠팡·알리·아마존·아이허브 링크" autocomplete="off">
  <button type="submit" class="btn btn-buy">검색</button>
</form>
<p class="s-tip muted small">브랜드·모델명으로 검색하면 국내 같은 상품과 비교하기 쉬워요.</p>
${domesticSaleNotice()}
${trendBlock('in-search')}
<section class="block" data-s-curated hidden>
  <div class="block-head"><div><h2 class="h2">직구각 등록 상품 가격 비교</h2><span class="muted small">같은 모델끼리 국내 최저가와 해외 최종가(관세·배송비 포함)를 나란히 비교해요</span></div></div>
  <div class="cmp-list">${items.map(compareCard).join('\n')}</div>
</section>
<section class="s-none" data-s-none hidden>
  <b>직구각에 등록된 상품이 아직 없어요</b>
  <p class="muted small">아래 알리익스프레스 실시간 가격과 쿠팡 검색으로 직접 비교할 수 있어요. 자주 찾는 상품이면 판정 페이지로 만들어 드릴게요.</p>
  <a href="#" class="btn btn-line small" data-feedback>이 상품 판정해 달라고 요청하기</a>
</section>
<section class="block" data-s-live hidden data-fx="${FX}" data-payfx="${PAYFX}" data-min-krw="${RULE.minSaveKrw}" data-min-pct="${RULE.minSavePct}">
  <div class="block-head"><div><h2 class="h2" data-s-live-title>알리·쿠팡 실시간 가격 비교</h2><span class="muted small" data-s-live-sub>검색어와 비슷한 순서 · 알리 가격은 관부가세 포함 최종가로 판정해요</span></div></div>
  <p class="s-status" data-s-status role="status" aria-live="polite"></p>
  <ol class="s-list" data-s-list></ol>
  ${site.coupangSearchWidget ? `<div class="s-cp" id="s-cp" data-s-cp hidden>
    <div class="s-cp-head"><b>① 쿠팡 최저가 찾기</b><span class="muted small">검색어를 복사해서 아래 쿠팡 검색창에 붙여 넣고 검색하세요</span></div>
    <div class="s-cp-row"><code class="s-cp-q" data-s-cp-q></code><button type="button" class="btn btn-ink small" data-s-cp-copy>검색어 복사</button><span class="s-cp-msg small" data-s-cp-msg role="status" aria-live="polite"></span></div>
    <iframe class="s-cp-frame" src="${esc(site.coupangSearchWidget)}" width="100%" height="75" frameborder="0" scrolling="no" referrerpolicy="unsafe-url" title="쿠팡 검색" loading="lazy"></iframe>
    <p class="muted small">이 검색창은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 검색 결과가 열리지 않으면 <a data-s-cp-plain target="_blank" rel="noopener">쿠팡에서 직접 검색</a>해 주세요.</p>
  </div>` : ''}
  <div class="s-more" data-s-more hidden><span class="muted small">국내 최저가 찾아보기</span>${site.coupangSearchWidget ? '' : '<a data-s-coupang target="_blank" rel="noopener">쿠팡에서 검색</a>'}<a data-s-naver target="_blank" rel="noopener">네이버쇼핑에서 검색</a></div>
  ${site.affiliateIds && site.affiliateIds.amazon ? `<div class="s-more" data-s-amazon-wrap hidden><span class="muted small">미국 직구도 보기</span><a data-s-amazon data-tag="${esc(site.affiliateIds.amazon)}" target="_blank" rel="sponsored noopener">아마존에서 검색</a><span class="muted small">아마존 가격을 계산기에 넣으면 판정해 드려요</span></div>` : ''}
</section>
<template id="s-row">
  <li class="s-item">
    <div class="s-main">
      <img class="s-img" alt="" loading="lazy" width="88" height="88">
      <div class="s-info">
        <span class="s-title"></span>
        <div class="s-meta"><b class="s-price"></b><s class="s-orig"></s><span class="s-mall"></span></div>
        <div class="s-btns"><button type="button" class="btn btn-ink small s-open">국내가 넣고 판정</button><a class="btn btn-line small s-buy" target="_blank" rel="sponsored noopener">알리에서 보기</a></div>
      </div>
    </div>
    <div class="s-judge" hidden>
      <div class="s-cpc" hidden></div>
      <div class="s-cp-slot"></div>
      <div class="s-naver" hidden></div>
      <div class="s-grid">
        <div class="field"><label>${site.coupangSearchWidget ? '② ' : ''}국내 최저가 (원)</label><input class="s-dom-in" type="number" inputmode="numeric" min="0" step="100" placeholder="쿠팡·네이버 최저가">${site.coupangSearchWidget ? '<small>위 쿠팡 검색에서 찾은 가격을 넣어 주세요</small>' : '<small><a class="s-dom-coupang" target="_blank" rel="noopener">쿠팡에서 같은 상품 찾기</a></small>'}</div>
        <div class="field"><label>알리 가격 (원)</label><input class="s-price-in" type="number" inputmode="numeric" min="0" step="10"><small>색·용량 등 옵션마다 가격이 달라요. 알리에서 고른 옵션 가격으로 바꿔 주세요</small></div>
        <div class="field"><label>국제 배송비 (원)</label><input class="s-ship-in" type="number" inputmode="numeric" min="0" step="100" value="0"><small>무료배송이면 0</small></div>
        <div class="field s-wide"><label>품목</label><select class="s-cat">${catOpts}</select></div>
      </div>
      <div class="s-result" aria-live="polite"></div>
    </div>
  </li>
</template>
<p class="muted small">알리·쿠팡 가격은 각 제휴 프로그램 API로 받아온 가격이에요. 회원·쿠폰·옵션에 따라 실제 결제가는 다를 수 있어요. 쿠팡 결과는 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다. 알리·아마존 링크로 구매해도 직구각이 제휴 수수료를 받을 수 있어요(구매가는 같아요). ${esc(site.fx.label)}.</p>`;
  return layout({ title: '직구각 검색', description: '아무 상품이나 검색하면 알리익스프레스 실시간 가격을 찾고, 국내 최저가와 관부가세까지 계산해 직구각인지 판정해요.', urlPath: '/search', body, noindex: true, scripts: ['/assets/search.js'] });
}

// ---------- 세일 일정 도우미 ----------
const evEnd = (e) => e.end || e.date;
const evRange = (e) => (e.end ? `${md(e.date)}~${md(e.end)}` : md(e.date));
const evDday = (e) => { const d = daysUntil(e.date); return d > 0 ? 'D-' + d : d === 0 ? 'D-DAY' : daysUntil(evEnd(e)) >= 0 ? '진행 중' : '종료'; };
const ddayAttr = (e) => `data-dday="${e.date}"${e.end ? ` data-dday-end="${e.end}"` : ''}`;
const upcoming = events.filter((e) => daysUntil(evEnd(e)) >= 0).sort((a, b) => a.date.localeCompare(b.date));
// 홈·상단 D-day는 전국적인 대형 세일만(events.json의 major). 표시가 하나도 없으면 전체에서 골라요
const MAJOR_FALLBACK = ['singles-day', 'black-friday', 'cyber-monday', '11st-grand-2026', 'korea-sale-festa-2026'];
const isMajor = (e) => (events.some((x) => 'major' in x) ? e.major === true : MAJOR_FALLBACK.includes(e.id));
const upcomingMajor = upcoming.filter(isMajor).length ? upcoming.filter(isMajor) : upcoming;
const STATUS = { confirmed: '날짜 확정', reported: '공식 발표 전 · 업계 안내', expected: '예상 · 작년 기준' };
const SCOPE = { overseas: '해외 직구', domestic: '국내 쇼핑몰' };
const nextSaleFor = (storeName) => upcoming.find((e) => e.scope === 'overseas' && e.stores.includes(storeName));

// 가장 가까운 세일 D-day 원: 빌드 때 값을 넣고, 브라우저에서 오늘 날짜로 다시 골라요(app.js)
const weekdayLong = (iso) => `${Number(iso.slice(5, 7))}월 ${Number(iso.slice(8))}일 ${weekday(iso)}요일`;
const shortStores = (e) => e.stores.split(' · ').slice(0, 2).join(' · ');
function nextSaleCircle() {
  const nx = upcomingMajor[0];
  if (!nx) return '';
  const ongoing = daysUntil(nx.date) <= 0;
  return `<div class="dday-circle ns-circle" data-next-sale>
  <span class="ns-scope ${nx.scope}" data-ns-scope>${SCOPE[nx.scope]}</span>
  <span class="ns-stores" data-ns-stores>${esc(shortStores(nx))}</span>
  <b data-ns-dday>${evDday(nx)}</b>
  <span class="ns-name" data-ns-name>${esc(nx.name)}</span>
  <span class="ns-date" data-ns-date>${ongoing && nx.end ? `${md(nx.end)}까지` : weekdayLong(nx.date)}</span>
</div>`;
}

// ---------- 페이지: 세일 직구각 모음 ----------
function pageSale() {
  const chips = upcoming.slice(0, 5).map((e) => `<span><b>${evRange(e)}</b> ${esc(e.name)} <i ${ddayAttr(e)}>${evDday(e)}</i></span>`).join('');
  const good = items.filter((p) => p.ev.verdict === 'good');
  const targets = items.filter((p) => p.ev.kind === 'break' && !p.unavailable && !p.bfHold); // bfHold: 쿠팡가 확인이 오래된 상품은 잠시 빼요 // 지금 한국 배송이 안 되는 상품은 목표가 표에서 빼요
  const domestic = items.filter((p) => p.ev.verdict === 'bad' || p.ev.verdict === 'meh');
  const rows = targets.map((p) => {
    const sale = nextSaleFor(p.storeName);
    return `<tr>
    <th scope="row"><a href="/p/${esc(p.slug)}">${esc(p.name)}</a><span class="muted small">${esc(p.storeName)}</span></th>
    <td>₩${krw(p.domesticKrw)}</td>
    <td><b class="bf-target">$${p.ev.breakeven} 이하</b></td>
    <td>${sale ? `${esc(sale.name)}<span class="muted small">${evRange(sale)}</span>` : '-'}</td>
  </tr>`;
  }).join('\n');
  const body = `
<section class="bf-hero">
  <div>
    <span class="hero-pill">다가오는 세일 ${upcoming.length}개</span>
    <h1>세일 직구각 모음</h1>
    <p>관세·부가세·배송비까지 더한 체감가로 골랐어요. 세일 당일엔 목표가만 확인하고 바로 사세요.</p>
    <div class="bf-dates">${chips}</div>
  </div>
  ${nextSaleCircle()}
</section>

${dealPromo()}
<section class="block" aria-labelledby="sale-now">
  <div class="block-head"><div><h2 id="sale-now" class="h2 big">지금 사도 직구각</h2><span class="muted small">세일을 기다릴 필요 없이 이미 국내보다 20% 이상 싼 상품</span></div></div>
  <div class="grid">${good.map(card).join('\n')}</div>
</section>

<section class="block" aria-labelledby="sale-target">
  <div class="block-head"><div><h2 id="sale-target" class="h2 big">세일 목표가</h2><span class="muted small">해외 가격이 이 밑으로 떨어지면 직구각이에요. 국내 최저가 기준으로 계산했어요.</span></div></div>
  <div class="bf-table-wrap"><table class="bf-table">
    <thead><tr><th scope="col">상품</th><th scope="col">국내 최저가</th><th scope="col">직구각 목표가</th><th scope="col">노릴 세일</th></tr></thead>
    <tbody>${rows}</tbody>
  </table></div>
</section>

<section class="block" aria-labelledby="sale-dom">
  <div class="block-head"><div><h2 id="sale-dom" class="h2 big">세일에도 국내가 나은 것</h2><span class="muted small">해외가 싸 보여도 배송비·세금을 더하면 국내와 비슷하거나 더 비싸요. 11번가 십일절·빅스마일데이 땐 국내가 더 내려가요.</span></div></div>
  <div class="grid">${domestic.map(card).join('\n')}</div>
</section>

<section class="guide-strip" aria-labelledby="sale-check">
  <h2 id="sale-check" class="h2">세일 결제 전 5가지 체크</h2>
  <ol class="bf-checks">
    <li><b>면세 한도</b> 미국에서 특송으로 오면 $200, 그 외 나라·영양제·식품은 $150까지 면세예요.</li>
    <li><b>합산과세</b> 같은 판매자에게서 같은 날 산 물건은 나눠 받아도 금액을 합쳐서 면세 여부를 따져요. 한도를 넘으면 세금까지 더한 최종가로 국내가와 비교하세요.</li>
    <li><b>달러로 결제</b> 해외 쇼핑몰이 원화로 결제하자고 하면 거절하고 현지 통화를 고르세요. 환전 수수료를 아껴요.</li>
    <li><b>무료배송 기준</b> 아마존은 한국행 무료배송 상품을 $49 이상, 아이허브는 ₩40,000 이상 담아야 배송비가 0원이에요.</li>
    <li><b>통관부호</b> 개인통관고유부호가 유효한지, 이름·전화번호가 주문 정보와 같은지 미리 확인하세요. <a href="/guide#pccc">확인하는 법</a></li>
  </ol>
  <div class="hero-btns"><a class="btn btn-ink" href="/calendar">세일 일정 전체 보기</a><a class="btn btn-line" href="/calculator">관세 계산기</a></div>
</section>`;
  return layout({ title: '세일 직구각 모음', description: '광군제·블랙프라이데이·사이버먼데이·박싱데이 등 해외직구 세일 때 관부가세까지 더한 체감가로 직구할 상품과 목표가를 정리했어요.', urlPath: '/sale', body, current: '/sale' });
}

// ---------- 페이지: 직구보다 국내(쿠팡)가 싼 상품 ----------
function pageDomestic() {
  const bad = items.filter((p) => p.ev.verdict === 'bad');
  const meh = items.filter((p) => p.ev.verdict === 'meh');
  const body = `
<div class="page-head">
  <h1 class="display">직구보다 쿠팡이 싼 상품</h1>
  <p class="muted">해외 가격표만 보면 싸 보여도, 국제 배송비와 관세·부가세를 더하면 쿠팡이 같거나 더 싼 상품이 있어요. 같은 모델·같은 구성끼리 최종가로 비교했어요. 이런 상품은 기다리지 말고 국내에서 사는 게 나아요.</p>
</div>

<section class="block" aria-labelledby="dom-bad">
  <div class="block-head"><div><h2 id="dom-bad" class="h2 big">국내가 나음</h2><span class="muted small">관부가세·배송비까지 더하면 쿠팡이 같거나 더 싸요 · 가격은 각 상품 페이지의 확인 날짜 기준</span></div></div>
  <div class="grid">${bad.map(card).join('\n')}</div>
</section>

${meh.length ? `<section class="block" aria-labelledby="dom-meh">
  <div class="block-head"><div><h2 id="dom-meh" class="h2 big">애매: 차이가 작아요</h2><span class="muted small">해외가 조금 싸지만 20%·₩10,000 기준엔 못 미쳐요. 배송 기다림·반품 번거로움을 생각하면 국내도 괜찮아요</span></div></div>
  <div class="grid">${meh.map(card).join('\n')}</div>
</section>` : ''}

<section class="guide-strip" aria-labelledby="dom-why">
  <h2 id="dom-why" class="h2">왜 직구가 더 비싸질까요</h2>
  <ol class="bf-checks">
    <li><b>배송비</b> 아이허브는 ₩40,000 미만이면 배송비 ₩6,000이 붙어요. 싼 상품 하나만 사면 배송비가 가격 차이를 다 먹어요.</li>
    <li><b>관세·부가세</b> 면세 한도(미국 특송 $200, 그 외·영양제·식품 $150)를 넘으면 배송비까지 포함한 전체에 세금이 붙어요.</li>
    <li><b>국내 할인</b> 쿠팡 와우·로켓배송 가격이 해외 정가보다 낮은 상품도 많아요.</li>
  </ol>
  <div class="hero-btns"><a class="btn btn-ink" href="/calculator">내 상품 계산해 보기</a><a class="btn btn-line" href="/sale">세일 직구각 모음</a></div>
</section>`;
  return layout({ title: '직구보다 쿠팡이 싼 상품', description: '관세·부가세·국제 배송비까지 더하면 해외직구보다 쿠팡이 같거나 더 싼 상품 모음. 같은 모델끼리 최종가로 비교했어요.', urlPath: '/domestic', body, current: '/domestic' });
}

// ---------- 페이지: 세일 캘린더 ----------
function gcalLink(e) {
  const d = e.date.replace(/-/g, '');
  const next = new Date(Date.parse(evEnd(e)) + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `${e.name} (${e.stores})`, dates: `${d}/${next}`, details: `${e.note}\n${absUrl('/calendar')}` });
  return 'https://calendar.google.com/calendar/render?' + q.toString();
}
const SALE_CATS = { general: '종합몰', fashion: '의류·신발', electronics: '가전·디지털', beauty: '뷰티', health: '영양제·건강', living: '리빙', kids: '유아동·완구' };
const evCats = (e) => (Array.isArray(e.cats) && e.cats.length ? e.cats : ['general']);
function pageCalendar() {
  const rows = upcoming.map((e) => `<li class="ev" data-scope="${e.scope}" data-cats="${esc(evCats(e).join(' '))}" data-id="${esc(e.id)}">
  <div class="ev-date"><b>${md(e.date)}</b><span>${weekday(e.date)}요일</span></div>
  <div class="ev-body">
    <div class="ev-title"><i class="ev-dot c-${esc(evCats(e)[0])}" aria-hidden="true"></i><b>${esc(e.name)}</b><span class="ev-dday" ${ddayAttr(e)}>${evDday(e)}</span>${isMajor(e) ? '<span class="ev-major">대형 세일</span>' : ''}</div>
    <div class="ev-tags"><span class="ev-tag ${e.scope}">${SCOPE[e.scope]}</span><span class="ev-tag ${e.status}">${STATUS[e.status]}</span>${evCats(e).map((c) => `<span class="ev-tag cat">${esc(SALE_CATS[c] || c)}</span>`).join('')}<span class="ev-range">${evRange(e)}</span></div>
    <span class="ev-store">${esc(e.stores)}</span><p>${esc(e.note)}</p>
  </div>
  <a class="btn btn-line small" href="${esc(gcalLink(e))}" target="_blank" rel="noopener">구글 캘린더에 추가</a>
</li>`).join('\n');
  const data = upcoming.map((e) => ({ id: e.id, n: e.name, d: e.date, e: e.end || e.date, k: e.scope, c: evCats(e), m: isMajor(e), st: e.status }));
  const catBtns = [['all', '전체'], ...Object.entries(SALE_CATS)].map(([k, l], i) => `<button type="button" class="cal-chip${k === 'all' ? '' : ' c-' + k}" data-cal-cat="${k}" aria-pressed="${i === 0}">${k === 'all' ? '' : '<i aria-hidden="true"></i>'}${esc(l)}</button>`).join('');
  const body = `
<div class="page-head"><h1 class="display">세일 캘린더</h1><p class="muted">해외 직구 세일부터 국내에서 많이 쓰는 쇼핑몰·브랜드 세일까지 한 달 달력으로 보여 드려요. 카테고리와 국내·해외로 골라 보세요.</p>
<a class="btn btn-ink small" href="/calendar.ics">내 캘린더에 전체 구독 (.ics)</a></div>
${dealPromo()}
<div class="cal-filters">
  <div class="cal-cats" role="group" aria-label="카테고리">${catBtns}</div>
  <div class="filters ev-filters" role="group" aria-label="국내·해외">
    <button type="button" data-ev-filter="all" aria-pressed="true">국내·해외 전체</button>
    <button type="button" data-ev-filter="domestic" aria-pressed="false">국내 쇼핑몰·브랜드</button>
    <button type="button" data-ev-filter="overseas" aria-pressed="false">해외 직구</button>
  </div>
</div>
<section class="cal" aria-label="세일 달력">
  <div class="cal-head"><button type="button" class="cal-nav" data-cal-prev aria-label="이전 달">‹</button><h2 class="cal-title" data-cal-title aria-live="polite"></h2><button type="button" class="cal-nav" data-cal-next aria-label="다음 달">›</button></div>
  <div class="cal-grid" data-cal-grid></div>
  <p class="muted small cal-hint">날짜를 누르면 그날 진행 중인 세일만 아래에 보여 줘요. 색은 카테고리예요.</p>
</section>
<div class="cal-day" data-cal-day hidden><b data-cal-day-title></b><button type="button" class="linklike" data-cal-day-clear>전체 일정 보기</button></div>
<ol class="events">${rows}</ol>
<p class="muted small">'예상'은 작년 일정을 기준으로 적었고, 쇼핑몰이 날짜를 발표하면 바로 '확정'으로 바꿔요. 할인 내용은 쇼핑몰 공식 발표를 따라요.</p>
<script type="application/json" id="jg-events">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
  return layout({ title: '세일 캘린더: 해외직구·국내 쇼핑몰 세일 일정', description: '광군제·블랙프라이데이·사이버먼데이 같은 해외 직구 세일과 무신사·올리브영·11번가 등 국내 쇼핑몰 세일 일정을 달력으로 한눈에. 카테고리·국내/해외로 골라 보세요.', urlPath: '/calendar', body, current: '/calendar', scripts: ['/assets/calendar.js'] });
}
function calendarIcs() {
  const stamp = BUILT.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//jikgugak//sale calendar//KO', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:직구각 세일 캘린더'];
  for (const e of upcoming) {
    const d = e.date.replace(/-/g, '');
    const next = new Date(Date.parse(evEnd(e)) + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
    const desc = `${e.status === 'expected' ? '[예상] ' : e.status === 'reported' ? '[공식 발표 전] ' : ''}${e.note}`;
    lines.push('BEGIN:VEVENT', `UID:${e.id}@jikgugak`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${next}`, `SUMMARY:${e.name} (${e.stores})`, `DESCRIPTION:${desc.replace(/[,;]/g, (m) => '\\' + m)}`, 'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n') + '\r\n';
}

// ---------- 페이지: 가이드 ----------

// ---------- 질문별 답 페이지 (/guide/<slug>) — content/guides/<slug>.md ----------
// 본문 숫자 토큰: {fx} 이번 주 과세환율, {fxLabel} 적용 기간, {krw150}·{krw200} 면세 한도 원화(과세환율, 원 미만 버림)
const GUIDE_DIR = path.join(root, 'content', 'guides');
const guideTokens = (t) => String(t)
  .replace(/\{fx\}/g, FX.toLocaleString('ko-KR', { maximumFractionDigits: 2 }))
  .replace(/\{fxLabel\}/g, RATES.customs.label || '')
  .replace(/\{krw150\}/g, formatKrw(Math.floor(150 * FX)))
  .replace(/\{krw200\}/g, formatKrw(Math.floor(200 * FX)));
// 가이드 주제(11/19 검색·AI 노출): 같은 주제 가이드끼리, 상품·딜 페이지에서도 그 주제 가이드로 바로 연결해요(전엔 앞 4개·/guide 목록만).
function guideTopic(slug) { return /ali|singles|split|same-seller/.test(slug) ? 'ali' : /iherb/.test(slug) ? 'iherb' : /us-direct|black-friday/.test(slug) ? 'us' : 'common'; }
function guidesFor(topic, n, except = '', pin = '') {
  const rank = (g) => (g.slug === pin ? -1 : guideTopic(g.slug) === topic ? 0 : guideTopic(g.slug) === 'common' ? 1 : 2);
  return GUIDES.filter((g) => g.slug !== except).map((g, i) => [g, rank(g), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).slice(0, n).map((x) => x[0]);
}
function guideBlock(topic, n, pin = '', title = '같이 많이 묻는 질문') {
  const list = guidesFor(topic, n, '', pin);
  return list.length ? `<section class="block"><h2 class="h2">${title}</h2><ul class="guide-list">${list.map((x) => `<li><a href="/guide/${esc(x.slug)}">${esc(guideTokens(x.question || x.title))}</a></li>`).join('')}</ul></section>` : '';
}
const GUIDES = fs.existsSync(GUIDE_DIR) ? fs.readdirSync(GUIDE_DIR).filter((f) => f.endsWith('.md') && !f.startsWith('_')).map((f) => {
  const { meta, body } = frontMatter(fs.readFileSync(path.join(GUIDE_DIR, f), 'utf8'));
  return { slug: f.replace(/\.md$/, ''), ...meta, body };
}).filter((g) => g.title && g.status !== 'draft').sort((a, b) => (Number(a.order) || 99) - (Number(b.order) || 99)) : [];

// 가이드 본문엔 이번 주 과세환율 숫자가 들어가서, 수정일은 '내용 확인일'과 '이번 주 환율 시작일' 중 늦은 날(11/6 SEO 점검)
const FX_WEEK_START = (() => { const m = String(RATES.customs.label || '').match(/(\d{4})\.(\d{2})\.(\d{2})~/); return m ? `${m[1]}-${m[2]}-${m[3]}` : ''; })();
const guideDate = (g) => [String(g.updated || '').replace(/\./g, '-'), FX_WEEK_START].filter(Boolean).sort().pop() || kstToday();
function pageGuideArticle(g) {
  const urlPath = `/guide/${g.slug}`;
  const faq = Array.isArray(g.faq) ? g.faq : [];
  const cta = g.cta || '/calculator';
  const ctaLabel = cta.includes('#cart') ? '장바구니 합계로 계산하기' : cta.startsWith('/search') ? '상품 링크 붙여 넣고 판정하기' : '관세 계산기로 계산하기';
  const related = guidesFor(guideTopic(g.slug), 4, g.slug);
  const body = `
<nav class="crumbs small muted" aria-label="위치"><a href="/guide">직구 가이드</a> › <span>${esc(g.question || g.title)}</span></nav>
<div class="page-head"><h1 class="display guide-h1">${esc(guideTokens(g.title))}</h1>${g.updated ? `<p class="muted small">규정 확인 ${esc(g.updated)}${FX_WEEK_START ? ` · 숫자 갱신 ${esc(FX_WEEK_START.replace(/-/g, '.'))}` : ''} · ${esc(FX_LABEL)} 기준</p>` : ''}</div>
<article class="prose guide-article">
${mdToHtml(guideTokens(g.body))}
<div class="guide-cta"><b>내 상품으로 바로 계산해 보세요</b><span>가입 없이 무료예요. 관세·부가세·배송비를 더한 최종가와 국내 최저가를 비교해 직구각인지 판정해요.</span><a class="btn btn-point" href="${esc(cta)}">${esc(ctaLabel)}</a></div>
${faq.length ? `<section><h2>자주 묻는 질문</h2>${faq.map((f) => `<h3>${esc(guideTokens(f.q))}</h3><p>${esc(guideTokens(f.a))}${f.source ? ` <a href="${esc(f.source)}" target="_blank" rel="noopener">근거</a>` : ''}</p>`).join('')}</section>` : ''}
<p class="muted small">예상 세액이에요. 품목별 세율과 최종 세액은 관세청 고지를 따라요. <a href="https://unipass.customs.go.kr/csp/index.do" target="_blank" rel="noopener">관세청 예상세액 조회</a></p>
</article>
${related.length ? `<section class="block"><h2 class="h2">같이 많이 묻는 질문</h2><ul class="guide-list">${related.map((x) => `<li><a href="/guide/${esc(x.slug)}">${esc(guideTokens(x.question || x.title))}</a></li>`).join('')}</ul></section>` : ''}`;
  const ld = [
    { '@type': 'Article', headline: guideTokens(g.title), description: guideTokens(g.description || ''), dateModified: guideDate(g), author: { '@type': 'Organization', name: site.siteName }, publisher: { '@type': 'Organization', name: site.siteName }, mainEntityOfPage: absUrl(urlPath) },
    faq.length ? { '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: guideTokens(f.q), acceptedAnswer: { '@type': 'Answer', text: guideTokens(f.a) } })) } : null,
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: '직구 가이드', item: absUrl('/guide') }, { '@type': 'ListItem', position: 2, name: guideTokens(g.question || g.title), item: absUrl(urlPath) }] }
  ];
  return layout({ title: guideTokens(g.title), description: guideTokens(g.description || ''), urlPath, body, current: '/guide', ld });
}

function pageGuide() {
  const body = `
<div class="page-head"><h1 class="display">직구 가이드</h1><p class="muted">결제 직전에 막히는 세 가지를 미리 풀어 둬요.</p></div>
${GUIDES.length ? `<section class="block guide-qs"><h2 class="h2">질문별로 바로 답해요</h2><ul class="guide-list">${GUIDES.map((g) => `<li><a href="/guide/${esc(g.slug)}">${esc(guideTokens(g.question || g.title))}</a></li>`).join('')}</ul></section>` : ''}
<article class="prose">
<section id="address">
<h2>1. 영문 주소 넣는 법</h2>
<p><a href="https://www.juso.go.kr/" target="_blank" rel="noopener">도로명주소 안내시스템</a>에서 주소를 검색하면 영문 주소를 볼 수 있어요. 해외 쇼핑몰 입력칸에는 이렇게 나눠 넣어요.</p>
<table>
<thead><tr><th scope="col">쇼핑몰 입력칸</th><th scope="col">넣을 내용</th><th scope="col">예시</th></tr></thead>
<tbody>
<tr><td>Address Line 1</td><td>건물번호 + 도로명</td><td>[건물번호] [도로명]-ro</td></tr>
<tr><td>Address Line 2</td><td>동·호수</td><td>[동]-dong [호]-ho</td></tr>
<tr><td>City</td><td>시·군·구</td><td>[구]-gu, Seoul</td></tr>
<tr><td>State / Province</td><td>시·도</td><td>Seoul</td></tr>
<tr><td>ZIP / Postal code</td><td>우편번호 5자리</td><td>[우편번호]</td></tr>
</tbody>
</table>
<p>받는 사람 이름은 개인통관고유부호에 등록한 영문 이름과 같게 적어요.</p>
</section>
<section id="pccc">
<h2>2. 통관부호 3초 점검</h2>
<ul class="checklist">
<li><b>유효기간:</b> 2026년부터 개인통관고유부호는 1년마다 갱신해요. 2026년 이전에 받았다면 2027년 본인 생일이 만료일이에요. 만료일 전후 30일 안에 갱신하지 않으면 자동 해지돼요.</li>
<li><b>등록 이메일:</b> 2026년 8월 28일 뒤에 부호를 새로 받았거나 정보를 바꾸거나 갱신했다면, 쇼핑몰 주문 때 일회용 인증번호가 등록 이메일로 와요. 지금 쓰는 메일인지 확인해요.</li>
<li><b>배송지 우편번호:</b> 통관할 때 등록 주소와 배송지 우편번호를 대조해요. 받는 곳이 여러 곳이면 미리 등록해 둬요.</li>
</ul>
<p>확인과 갱신은 <a href="https://unipass.customs.go.kr/csp/persIndex.do" target="_blank" rel="noopener">관세청 개인통관고유부호 페이지</a>에서 해요. 직구각은 통관부호를 저장하거나 묻지 않아요.</p>
</section>
<section id="limit">
<h2>3. 면세 한도</h2>
<table>
<thead><tr><th scope="col">구분</th><th scope="col">면세 기준</th></tr></thead>
<tbody>
<tr><td>미국에서 특송·쇼핑몰 직배송</td><td>물품가격 $200 이하</td></tr>
<tr><td>미국에서 우편(EMS 등)</td><td>$150 이하</td></tr>
<tr><td>미국 외 국가</td><td>$150 이하</td></tr>
<tr><td>건강기능식품·의약품·식품류 (어디서든)</td><td>$150 이하 · 건강기능식품은 총 6병까지</td></tr>
</tbody>
</table>
<p>물품가격에는 판매국 세금과 현지 배송비가 들어가고, 결제 화면에 따로 적힌 국제 배송비는 빠져요. 단, <b>건강기능식품·식품은 국제 배송비까지 합친 금액</b>이 150달러 이하여야 면세예요(<a href="https://www.customs.go.kr/call/ad/crmcc/selectFaqViewPage.do?mi=6822&amp;cnslKnwlSrno=501" target="_blank" rel="noopener">관세청 안내</a>). 한도를 넘으면 넘은 부분이 아니라 <b>배송비를 포함한 전체 금액</b>에 관세와 부가세가 붙어요. <a href="/calculator">관세 계산기</a>로 바로 확인해 보세요.</p>
</section>
<section id="combine">
<h2>4. 합산과세 주의</h2>
<ul>
<li>같은 판매자(해외공급자)에게서 <b>같은 날</b> 산 물건은 나눠 받아도 금액이 합쳐질 수 있어요. 판매자나 구매일이 다르면 따로 보는 게 원칙이에요(2022.11.17부터).</li>
<li>하나의 운송장으로 들어온 물건은 나눠 통관해도 합쳐질 수 있어요. 애매하면 관세청 고객지원센터(125)에 확인하세요.</li>
<li>영양제와 다른 상품을 한 상자에 섞으면 상자 전체가 $150 기준을 받아요.</li>
</ul>
<p><a href="/calculator#cart">장바구니 합산 계산기로 담은 상품 합계 확인하기 →</a></p>
<p>판매자가 다르거나 산 날짜가 다르면, 같은 날 도착해도 합산하지 않아요. 애매하면 관세청 고객지원센터(국번 없이 125)에 물어보세요.</p>
</section>
</article>`;
  return layout({ title: '해외직구 가이드: 영문 주소, 통관부호, 면세 한도', description: '해외직구 영문 주소 입력법, 개인통관고유부호 갱신, 미국 $200·그 외 $150 면세 한도와 합산과세 주의점.', urlPath: '/guide', body, current: '/guide' });
}

// ---------- 페이지: 고지·개인정보 ----------
function pageDisclosure() {
  const body = `
<div class="page-head"><h1 class="display">광고·제휴 고지</h1></div>
<article class="prose">
<p>직구각은 상품을 직접 팔지 않아요. 상품 페이지의 구매 버튼은 제휴 링크이고, 그 링크로 구매가 이뤄지면 직구각이 쇼핑몰로부터 수수료를 받을 수 있어요. <b>구매하는 분이 내는 가격은 똑같아요.</b></p>
<h2>참여 중인 제휴 프로그램</h2>
<ul><li>쿠팡 파트너스</li><li>아마존 어소시에이트 (Amazon Associates)</li><li>아이허브 제휴 프로그램${(site.affiliatePending || []).includes('iherb') ? ' (승인 대기 중 — 승인 전 아이허브 링크는 수수료가 없는 일반 링크예요)' : ''}</li><li>알리익스프레스 제휴 프로그램</li></ul>
<p>이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p>
<p lang="en">As an Amazon Associate I earn from qualifying purchases.</p>
<h2>판정 기준</h2>
<p>수수료와 관계없이 같은 기준으로 판정해요. 해외 최종 체감가(상품가 + 국제 배송비 + 예상 관세·부가세)가 국내 최저가보다 <b>20% 이상, 그리고 ₩${krw(RULE.minSaveKrw)} 이상</b> 싸면 '직구각', 조금이라도 싸면 '애매', 아니면 '국내가 나음'이에요. 국내가 나을 때는 국내 쇼핑몰 링크를 안내해요.</p>${(site.affiliatePending || []).length ? `
<p>다만 보여 드리는 순서에는 제휴 여부가 영향을 줘요. 홈 상품 목록은 같은 판정 안에서 제휴가 있는 쇼핑몰 상품을 먼저 보여 드리고, 홈 '최근 판정' 띠에서도 제휴가 있는 쇼핑몰 상품을 앞에 둬요. 판정 결과는 바뀌지 않아요.</p>` : ''}
<h2>가격 정보</h2>
<p>아마존 상품의 현재가는 직구각에 표시하지 않고, 국내 최저가로 계산한 '손익분기 가격'만 보여 드려요. 실제 가격은 쇼핑몰에서 확인해 주세요. 세액은 예상치이며 최종 세액은 세관 고지를 따릅니다.</p>
</article>`;
  return layout({ title: '광고·제휴 고지', urlPath: '/disclosure', body });
}
function pagePrivacy() {
  const body = `
<div class="page-head"><h1 class="display">개인정보처리방침</h1><p class="muted">시행일: ${esc(site.privacyEffective)}</p></div>
<article class="prose">
<p>${esc(site.businessName || site.siteName)}(운영자 ${esc(site.operator)}, 이하 '운영자')은 직구각 서비스를 운영하며, 이용자의 개인정보를 소중히 다룹니다.</p>
<h2>1. 수집하는 정보</h2>
<p>직구각은 회원가입이 없으며, 이름·주소·개인통관고유부호를 수집하지 않아요. 연락처(이메일)는 이용자가 의견 보내기에서 직접 남긴 경우에만 받아요(아래 5번). 관세 계산기에 입력한 값은 이용자의 브라우저 안에서만 계산돼요.</p>
<p>서비스 개선을 위해 방문 통계(접속 페이지, 유입 경로, 브라우저 종류, 대략적 국가)를 Vercel Web Analytics와 Google Analytics(GA4)로 집계해요. Vercel Web Analytics는 쿠키를 쓰지 않고, GA4는 방문을 구분하기 위해 쿠키를 사용해요.</p>
<p>GA4로는 구매 링크 클릭(쇼핑몰·페이지·유입 경로), 계산기 완료(계산기 종류·판정 결과), 의견 보내기(평점)·앱 추가 버튼 같은 이용 기록도 집계해요. 계산기에 입력한 값과 검색어, 의견 내용과 이메일은 GA4로 보내지 않아요.</p>
<p>직구각 서버에서도 구매 링크를 누른 횟수를 유입 경로·쇼핑몰·페이지별 합계로만 세요(400일 보관). 이 서버에는 누가 눌렀는지 저장하지 않아요.</p>
<p>사이트는 Vercel(미국)에서 운영돼요. 보안과 오류 확인을 위해 접속 기록(IP 주소, 접속 시각, 요청한 주소, 브라우저 정보)이 Vercel 서버에 일정 기간 자동으로 남아요.</p>
<h2>2. 검색 기능</h2>
<p>검색창에 입력한 검색어는 상품 가격을 찾기 위해 직구각 서버와 알리익스프레스 제휴 API로 전달돼요. 검색어는 이용자를 식별하는 정보와 연결해 저장하지 않으며, 같은 검색의 결과를 빠르게 보여 주기 위해 잠시 보관(캐시)될 수 있어요. 인기 검색어 순위를 만들기 위해 검색어와 검색 횟수만 날짜별로 8일 동안 저장해요. 검색창에 이름·연락처·통관부호 같은 개인정보는 넣지 마세요.</p>
<h2>3. 제휴 링크와 쿠키</h2>
<p>구매 링크를 누르면 이동한 쇼핑몰(쿠팡, 아마존, 아이허브, 알리익스프레스 등)이 추천 경로 확인을 위해 쿠키를 설정할 수 있어요. 이 쿠키는 각 쇼핑몰의 개인정보처리방침을 따릅니다.</p>
<h2>4. 쿠키 거부</h2>
<p>브라우저 설정에서 쿠키 저장을 거부하거나 삭제할 수 있어요.</p>
<h2 id="feedback">5. 의견 보내기</h2>
<p>사이트의 '의견 보내기'에서 남긴 평점·의견과, 선택해서 적은 이메일 주소, 보낸 페이지 주소를 받아요. 의견을 확인하고 답장하며 사이트를 고치는 데만 써요. 이메일을 남기지 않아도 의견을 보낼 수 있어요.</p>
<p>보낸 내용은 사이트 운영사 Vercel과 연결된 데이터 저장 서비스 Upstash(Redis)에 저장되고, 운영자만 비밀번호로 볼 수 있어요. 받은 날부터 1년이 지나면 자동으로 지워지고, 그 전에 지워 달라고 하시면 바로 지워요(${esc(site.contactEmail)}).</p>
<p>베타 안내와 의견 창을 다시 띄우지 않기 위해, 본 페이지 수와 창을 본 날짜를 이용자의 브라우저(로컬 저장소)에만 저장해요. 서버로 보내지 않아요.</p>
<h2>6. 문의</h2>
<p>개인정보 관련 문의: ${esc(site.contactEmail)}</p>
</article>`;
  return layout({ title: '개인정보처리방침', urlPath: '/privacy', body });
}
function page404() {
  return layout({ title: '페이지를 찾을 수 없어요', urlPath: '/404', body: `<div class="page-head"><h1 class="display">페이지를 찾을 수 없어요</h1><p class="muted">주소가 바뀌었거나 없는 페이지예요.</p><a class="btn btn-buy" href="/">홈으로 가기</a></div>` });
}

// ---------- 출력 ----------
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(path.join(dist, 'p'), { recursive: true });
fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
fs.copyFileSync(path.join(root, 'src', 'calc.js'), path.join(dist, 'assets', 'calc.js'));
fs.copyFileSync(path.join(root, 'src', 'links.js'), path.join(dist, 'assets', 'links.js'));
fs.copyFileSync(path.join(root, 'src', 'variants.js'), path.join(dist, 'assets', 'variants.js'));
fs.copyFileSync(path.join(root, 'src', 'rank.js'), path.join(dist, 'assets', 'rank.js'));
// 승인된 SNS 게시물 이미지(content/<폴더>/publish/*.jpg)를 공개 주소로: 인스타 API가 이미지를 URL로만 받아요
for (const d of fs.existsSync(path.join(root, 'content')) ? fs.readdirSync(path.join(root, 'content')) : []) {
  const src = path.join(root, 'content', d, 'publish');
  if (!fs.existsSync(src)) continue;
  // 게시가 끝난 지 3일 넘은 폴더는 올리지 않아요(11/26: 지난 릴스 영상 전부가 배포마다 올라가 Vercel 배포 저장 공간 10GB가 4~5일마다 참).
  // 게시 도구(tools/publish/run.mjs)는 publish-result.json이 있는 폴더를 다시 올리지 않으니, 공개 주소는 게시 전과 게시 직후에만 필요해요.
  const done = path.join(root, 'content', d, 'publish-result.json');
  if (fs.existsSync(done)) {
    let at = 0;
    try { at = Date.parse(JSON.parse(fs.readFileSync(done, 'utf8')).at) || 0; } catch { at = 0; }
    if (Date.now() - at > 3 * 86400000) continue;
  }
  fs.cpSync(src, path.join(dist, 'social', d), { recursive: true });
}

const write = (rel, content) => { const f = path.join(dist, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); };
write('index.html', pageHome());
write('calculator.html', pageCalculator());
write('search.html', pageSearch());
for (const d of DEALS) write(`deals/${d.slug}.html`, pageDeals(d));
write('calendar.html', pageCalendar());
write('sale.html', pageSale());
write('domestic.html', pageDomestic());
write('calendar.ics', calendarIcs());
write('guide.html', pageGuide());
for (const g of GUIDES) write(`guide/${g.slug}.html`, pageGuideArticle(g));
write('disclosure.html', pageDisclosure());
write('privacy.html', pagePrivacy());
write('404.html', page404());
for (const p of items) write(`p/${p.slug}.html`, pageProduct(p));
// 숨긴 상품(가격 다시 확인 중)은 404 대신 안내 페이지(noindex)를 둬요. SNS·블로그로 들어온 사람이 길을 잃지 않게, 구글엔 색인하지 않게.
for (const p of products.filter((x) => x.hidden)) {
  const body = `<div class="page-head"><h1 class="display">${esc(p.name)}</h1><p class="muted">이 상품은 지금 가격과 같은 제품인지 다시 확인하고 있어요. 확인이 끝나면 판정을 다시 보여 드릴게요.</p></div>
<div class="s-btns"><a class="btn btn-buy" href="/search?q=${encodeURIComponent(p.name.replace(/\(.*?\)/g, '').trim())}">이 상품 실시간 가격 비교</a><a class="btn btn-line" href="/">오늘의 직구각 보기</a></div>`;
  write(`p/${p.slug}.html`, layout({ title: `${p.name} 가격 확인 중`, description: `${p.name} 가격을 다시 확인하고 있어요. 실시간 가격 비교로 지금 가격을 볼 수 있어요.`, urlPath: `/p/${p.slug}`, body, noindex: true }));
}
// 예약 SNS 글이 게시 직전에 "지금 환율로도 숫자가 맞는지" 확인할 때 쓰는 값(tools/publish/run.mjs의 fxCheck)
write('live.json', JSON.stringify({ updated: new Date().toISOString(), fx: { customs: FX, pay: PAYFX, src: (RATES.customs.source || 'settings') + '/' + ((RATES.pay && RATES.pay.source) || 'settings') }, products: Object.fromEntries(items.map((p) => [p.slug, { verdict: p.ev.verdict, breakeven: p.ev.breakeven ?? null, beKrw: p.ev.beKrw ?? null, diff: p.ev.diff ?? null, pct: p.ev.pctNum ?? null, total: p.ev.cost ? p.ev.cost.total : null }])) }) + '\n');
if (FIXED_SUMMARIES.length) console.warn(`⚠ 판정이 바뀌어 요약 문장 ${FIXED_SUMMARIES.length}개를 자동 문장으로 바꿨어요(price-checker가 다시 써 주세요):\n  ` + FIXED_SUMMARIES.join('\n  '));

// lastmod는 내용이 실제로 바뀌는 날만: 상품은 가격 확인일, 홈·세일·캘린더는 매일(환율·D-day), 나머지는 생략
const ckDate = (c) => { const m = String(c || '').match(/(\d{4})\.(\d{1,2})\.(\d{1,2})/); return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : ''; };
const smap = [['/', kstToday()], ['/sale', kstToday()], ['/calendar', kstToday()], ['/domestic', kstToday()], ['/calculator', FX_WEEK_START], ['/guide', GUIDES.map(guideDate).sort().pop() || ''], ...GUIDES.map((g) => [`/guide/${g.slug}`, guideDate(g)]), ...DEALS.filter(dealLive).map((d) => [`/deals/${d.slug}`, dealEnded(d) ? '' : kstToday()]), ...items.map((p) => [`/p/${p.slug}`, ckDate(p.checkedAt)]), ['/disclosure', ''], ['/privacy', '']];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${smap.map(([u, d]) => `  <url><loc>${absUrl(u)}</loc>${d ? `<lastmod>${d}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
// llms.txt: AI 검색(ChatGPT·Claude·Perplexity 등)이 사이트를 한 번에 이해하게 하는 안내 파일(10/28~). 구글은 필요 없다고 했지만 해롭지 않아요.
// 판정·날짜만 쓰고 아마존 가격은 쓰지 않아요(손익분기만).
const llmsLine = (p) => {
  const v = VERDICT[p.ev.verdict].label;
  const when = p.checkedAt ? String(p.checkedAt).replace(/\s.*$/, '') : '';
  const what = p.ev.kind === 'priced' ? `${v}: 해외 최종 체감가 ₩${krw(p.ev.cost.total)} vs 국내 최저가 ₩${krw(p.domesticKrw)}` : p.ev.kind === 'break' ? `${p.storeName} 가격이 $${p.ev.breakeven} 이하면 직구각 (국내 최저가 ₩${krw(p.domesticKrw)})` : v;
  return `- [${p.name}](${absUrl('/p/' + p.slug)}): ${what}${when ? ` (${when} 기준)` : ''}`;
};
write('llms.txt', `# ${site.siteName}

> ${site.description} 한국에 사는 사람이 알리익스프레스·아마존·아이허브에서 직구할 때, 관세·부가세·국제 배송비까지 더한 최종 가격이 쿠팡 등 국내 최저가보다 정말 싼지 판정하는 무료 사이트예요. 가입이 필요 없어요.

## 판정 방법
- 직구각: 해외 최종 체감가가 국내 최저가보다 20% 이상 그리고 ${krw(RULE.minSaveKrw)}원 이상 쌀 때. 조금 싸면 애매, 아니면 국내가 나음.
- 같은 제품끼리만 비교해요(바코드 또는 제조사 모델번호·색·용량 같은 옵션 일치).
- 면세 한도: 미국발 특송 200달러, 그 외 나라·우편 150달러, 건강기능식품은 어디서든 150달러(6병). 넘으면 배송비 포함 전체에 과세.
- 환율: 관세 계산은 관세청 주간 과세환율, 달러 결제 금액은 한국수출입은행 매매기준율. ${FX_LABEL}.
- 알리 가격은 신규 회원가·쿠폰이 아닌 일반 판매가예요. 아마존은 가격을 표시하지 않고 "이 가격 이하면 직구각"인 손익분기만 보여 줘요.
- 직구각은 쿠팡 파트너스·알리익스프레스·아마존 제휴 링크로 수수료를 받을 수 있어요(구매가는 같아요). 국내가 더 싸면 그대로 국내가 나음이라고 판정해요.

## 주요 페이지
- [홈: 오늘의 판정·링크 붙여넣기 판정](${absUrl('/')})
- [관세 계산기: 단품·장바구니 합산](${absUrl('/calculator')})
${DEALS.filter((d) => dealLive(d) && !dealEnded(d)).map((d) => `- [${d.h1}](${absUrl('/deals/' + d.slug)})\n`).join('')}- [해외 세일 캘린더](${absUrl('/calendar')})
- [직구 가이드: 면세 한도·합산과세·통관부호](${absUrl('/guide')})${DEALS.filter((d) => dealLive(d) && dealEnded(d)).map((d) => `\n- [지난 행사 기록: ${d.h1}](${absUrl('/deals/' + d.slug)})`).join('')}

## 질문별 답 (직구 가이드)
${GUIDES.map((g) => `- [${guideTokens(g.title)}](${absUrl('/guide/' + g.slug)}): ${guideTokens(g.description || '')}`).join('\n')}

## 상품별 판정
${items.filter((p) => !p.sample).map(llmsLine).join('\n')}

## 문의
${site.contactEmail}
`);
write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${absUrl('/sitemap.xml')}\n`);

console.log(`빌드 완료: 페이지 ${8 + items.length}개 → dist/`);
console.log(`  환율: 과세 ${FX} (${RATES.customs.source}) · 결제 ${PAYFX} (${RATES.pay ? RATES.pay.source : '과세환율과 같음'})`);
for (const p of items) console.log(`  ${p.name.padEnd(20)} ${VERDICT[p.ev.verdict].label}${p.ev.kind === 'priced' ? ` (₩${krw(p.ev.cost.total)} vs ₩${krw(p.domesticKrw)})` : p.ev.kind === 'break' ? ` (손익분기 $${p.ev.breakeven})` : ''}`);
