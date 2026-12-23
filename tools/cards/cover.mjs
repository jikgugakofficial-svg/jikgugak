// 릴스 표지(썸네일) 만들기: content/<폴더>/cover.json → content/<폴더>/publish/cover.jpg (1080×1920, 게시할 때 cover_url로 보내요)
//   node tools/cards/cover.mjs content/<폴더> [content/<폴더2> …]
// 프로필 격자는 가운데 3:4(위아래 240px 잘림), 피드 공유는 가운데 정사각형(위아래 420px 잘림)만 보여요 → 제목·그림은 모두 y 420~1500 안에.
// cover.json: { "bg": "cream|navy|orange", "lines": ["첫 줄", "강조 줄"], "art": { "type": "…", … } }  규격은 docs/marketing/card-spec.md '릴스 표지'
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { ensureFonts } from './fonts.mjs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
// playwright: 저장소에 없으면 전역 설치(npm root -g)에서 찾아요
const need = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = need('playwright')); } catch { ({ chromium } = need(path.join(execSync('npm root -g').toString().trim(), 'playwright'))); }
ensureFonts();

const dirs = process.argv.slice(2);
if (!dirs.length) { console.error('사용법: node tools/cards/cover.mjs content/<폴더>'); process.exit(1); }
const NAVY = '#1F2E57', ORANGE = '#D23A10', PEACH = '#FFC7A6', CREAM = '#FBF7F0';
const THEME = {
  cream: { bg: CREAM, a: NAVY, b: ORANGE, line: NAVY, chip: NAVY, chipT: '#fff', mark: ORANGE, dot: NAVY },
  navy: { bg: NAVY, a: '#fff', b: PEACH, line: '#fff', chip: ORANGE, chipT: '#fff', mark: '#fff', dot: ORANGE },
  orange: { bg: ORANGE, a: PEACH, b: '#fff', line: '#fff', chip: NAVY, chipT: '#fff', mark: '#fff', dot: NAVY },
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const font = readFileSync(new URL('./fonts/PretendardVariable.ttf', import.meta.url)).toString('base64');
const img = (dir, f) => `data:image/jpeg;base64,${readFileSync(path.join(dir, f)).toString('base64')}`;
const box = (x, y, w, h, css, html = '') => `<div class="b" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;${css}">${html}</div>`;

// 그림(가운데 1080 폭, y 850~1490)
const ART = {
  // 상품 사진 한 장 + 옆에 더하는 칸들
  product: (a, t, d) => box(100, 910, 530, 530, `background:#fff;border-radius:56px;box-shadow:0 18px 50px #0003`, `<img src="${img(d, a.image)}" style="width:84%;height:84%;object-fit:contain">`)
    + a.chips.map((c, i) => box(670, 910 + i * 187, 310, 156, `border-radius:36px;font-size:64px;${i === a.chips.length - 1 ? `background:${t.chip};color:${t.chipT}` : `background:#fff;color:${NAVY}`}`, esc(c))).join(''),
  // 사진 여러 장
  photos: (a, t, d) => a.images.map((f, i) => box([70, 390, 710][i], [960, 900, 960][i], 300, 300, `background:#fff;border-radius:44px;transform:rotate(${[-7, 0, 7][i]}deg);box-shadow:0 14px 36px #0003`, `<img src="${img(d, f)}" style="width:84%;height:84%;object-fit:contain">`)).join('')
    + box(340, 1290, 400, 150, `background:${t.chip};color:${t.chipT};border-radius:75px;font-size:84px`, esc(a.pill)),
  // 보기 세 개
  chips: (a, t) => a.items.map((c, i) => box(210, 880 + i * 198, 660, 162, `background:#fff;color:${NAVY};border-radius:81px;font-size:88px`, esc(c))).join(''),
  // 달력 한 장(큰 글자 하나)
  calendar: (a, t) => box(290, 900, 500, 540, `background:#fff;border-radius:52px;box-shadow:0 18px 50px #0003;color:${NAVY};font-size:178px;padding-top:120px`, esc(a.big))
    + box(290, 900, 500, 170, `background:${t.chip};color:${t.chipT};border-radius:52px 52px 0 0;font-size:72px;padding-top:34px`, esc(a.head))
    + [400, 640].map((x) => box(x, 850, 40, 76, `background:${t.line};border-radius:20px`)).join(''),
  // 달력 줄(날짜 후보에 동그라미)
  week: (a, t) => box(90, 880, 900, 570, `background:#fff;border-radius:52px;box-shadow:0 18px 50px #0003`)
    + box(90, 880, 900, 130, `background:${NAVY};color:#fff;border-radius:52px 52px 0 0;font-size:64px`, esc(a.head))
    + a.days.map((n, i) => { const on = a.marks.includes(n); return box(120 + (i % 7) * 120, 1050 + Math.floor(i / 7) * 190, 120, 150, `font-size:68px;color:${on ? '#fff' : '#8790A8'}`, `<span style="display:flex;align-items:center;justify-content:center;width:104px;height:104px;border-radius:52px;${on ? `background:${ORANGE}` : ''}">${n}</span>`); }).join(''),
  // 한도 선을 넘는 막대
  limit: (a, t, d) => box(120, 1470, 840, 8, `background:${t.line};opacity:.35;border-radius:4px`)
    + box(420, 880, 240, 590, `background:${a.bar === 'orange' ? ORANGE : a.bar === 'white' ? '#fff' : NAVY};color:${a.bar === 'white' ? NAVY : '#fff'};border-radius:36px 36px 0 0;font-size:150px;align-items:flex-start;padding-top:28px`, '?')
    + box(120, 1158, 840, 20, `background:${a.lineColor || ORANGE};border-radius:10px`)
    + box(120, 1040, 270, 100, `background:${a.lineColor || ORANGE};color:${a.lineText || '#fff'};border-radius:50px;font-size:60px`, esc(a.label))
    + (a.image ? box(690, 1200, 250, 250, 'background:#fff;border-radius:40px;box-shadow:0 14px 36px #0003', `<img src="${img(d, a.image)}" style="width:84%;height:84%;object-fit:contain">`) : ''),
  // 가격표
  tag: (a, t) => `<svg class="b" style="left:0;top:830px" width="1080" height="660" viewBox="0 0 1080 660"><g transform="rotate(-8 540 340)"><path d="M250 90h580a50 50 0 0 1 50 50v400a50 50 0 0 1-50 50H250a50 50 0 0 1-36-15L60 385a60 60 0 0 1 0-90L214 105a50 50 0 0 1 36-15z" transform="translate(40 0)" fill="#fff"/><circle cx="190" cy="340" r="34" fill="${t.bg}"/><text x="590" y="${a.small ? 330 : 400}" text-anchor="middle" font-size="190" font-weight="900" fill="${ORANGE}">${esc(a.big)}</text>${a.small ? `<text x="590" y="460" text-anchor="middle" font-size="76" font-weight="800" fill="${NAVY}">${esc(a.small)}</text>` : ''}</g></svg>`,
  // 막대 둘(값을 말하지 않게 둘 다 물음표)
  bars: (a, t) => box(120, 1470, 840, 8, `background:${t.line};opacity:.35;border-radius:4px`)
    + a.items.map((n, i) => box([210, 600][i], 900, 270, 570, `background:${[ORANGE, NAVY][i]};color:#fff;border-radius:40px 40px 0 0;flex-direction:column;gap:20px;font-size:76px`, `<span style="font-size:210px;line-height:1">?</span>${esc(n)}`)).join(''),
};

const html = (d, c) => {
  const t = THEME[c.bg || 'cream'];
  if (!t || !ART[c.art.type] || c.lines.length !== 2) throw new Error(`${d}: cover.json의 bg·art.type·lines(두 줄)를 확인해 주세요`);
  return `<!doctype html><meta charset="utf-8"><style>@font-face{font-family:P;src:url(data:font/ttf;base64,${font});font-weight:45 920}
*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;background:${t.bg};font-family:P;font-weight:800;position:relative;overflow:hidden;letter-spacing:-.03em}
.b{position:absolute;display:flex;align-items:center;justify-content:center;white-space:nowrap}
h1{position:absolute;left:0;width:1080px;text-align:center;font-weight:900;line-height:1;white-space:nowrap}h1 span{display:inline-block}</style>
<svg style="position:absolute;left:414px;top:306px" width="66" height="66" viewBox="0 0 66 66"><path d="M6 8H58V60" fill="none" stroke="${t.mark}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><rect x="8" y="34" width="26" height="26" rx="6" fill="${t.dot}"/></svg>
<div class="b" style="left:500px;top:300px;height:78px;font-size:62px;color:${t.a}">직구각</div>
<h1 style="top:452px;color:${t.a}"><span data-max="150">${esc(c.lines[0])}</span></h1><h1 style="top:626px;color:${t.b}"><span data-max="172">${esc(c.lines[1])}</span></h1>
${ART[c.art.type](c.art, t, d)}
<script>document.fonts.ready.then(()=>{for(const e of document.querySelectorAll('h1 span')){let s=+e.dataset.max;e.style.fontSize=s+'px';while(e.offsetWidth>940&&s>90){s-=2;e.style.fontSize=s+'px'}e.dataset.size=s}window.READY=1})</script>`;
};

const browser = await chromium.launch();
let bad = 0;
await Promise.all(dirs.map(async (d) => {
  const c = JSON.parse(readFileSync(path.join(d, 'cover.json'), 'utf8'));
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  await page.setContent(html(d, c), { waitUntil: 'load' });
  await page.waitForFunction('window.READY');
  // 제목·그림이 안전 칸(x 40~1040, y 420~1500)을 벗어나거나 글자가 칸보다 넓으면 알려요
  const out = await page.evaluate(() => { const r = []; for (const e of document.querySelectorAll('h1 span,div.b')) { const q = e.getBoundingClientRect(); if (q.left < 40 || q.right > 1040 || (q.top < 290) || q.bottom > 1500 || (e.matches('div.b') && e.scrollWidth > e.clientWidth + 2)) r.push((e.textContent || '그림').trim() + ` [${[q.left, q.top, q.right, q.bottom].map(Math.round)}]`); } return { r, sizes: [...document.querySelectorAll('h1 span')].map((e) => e.dataset.size) }; });
  mkdirSync(path.join(d, 'publish'), { recursive: true });
  const f = path.join(d, 'publish', 'cover.jpg');
  await page.screenshot({ path: f, type: 'jpeg', quality: 92 });
  if (out.r.length) bad++;
  console.log(`${f} ${Math.round(statSync(f).size / 1024)}KB 제목 ${out.sizes.join('/')}px${out.r.length ? ' ⚠ 칸을 벗어남: ' + out.r.join(' | ') : ''}`);
  await page.close();
}));
await browser.close();
process.exit(bad ? 1 : 0);
