// N21 사진 2장: node content/2027-01-07-naver-resell-after-duty-free/naver/shots.mjs (표 카드 + 실서버 계산기 '줄마다 근거 보기')
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
const need = createRequire(import.meta.url);
const { chromium } = need(path.join(execSync('npm root -g').toString().trim(), 'playwright'));
const D = 'content/2027-01-07-naver-resell-after-duty-free/';
const font = readFileSync('tools/cards/fonts/PretendardVariable.ttf').toString('base64');
const rows = [
  ['팔려고 산 물건을<br>자가사용으로 들여옴', '처벌될 수 있음', '#D23A10'],
  ['쓰던 물건 처분,<br>주문 실수', '관세청 예외 안내<br><small>위법인지는 사정을 보고 판단</small>', '#1F2E57'],
  ['안 쓴 새 물건', '125에 먼저 물어보기', '#1F2E57'],
];
const html = `<style>@font-face{font-family:P;src:url(data:font/ttf;base64,${font});font-weight:100 900}
*{box-sizing:border-box;margin:0}body{width:1080px;height:1080px;background:#FBF7F0;font-family:P;color:#1F2E57;padding:76px 64px;word-break:keep-all}
h1{font-size:62px;font-weight:800;line-height:1.3;letter-spacing:-.02em;margin-bottom:46px}
.r{display:flex;align-items:center;background:#fff;border-radius:32px;margin-bottom:26px;height:204px;padding:0 40px}
.a{width:410px;font-size:38px;font-weight:600;line-height:1.4}.b{flex:1;font-size:44px;font-weight:800;line-height:1.35}small{font-size:30px;font-weight:500;color:#555}
p{font-size:28px;color:#555;margin-top:30px;line-height:1.5}</style>
<h1>면세로 들여온 직구 물건,<br>팔기 전에 나눠 볼 세 경우</h1>
${rows.map(([a, b, c]) => `<div class="r"><div class="a">${a}</div><div class="b" style="color:${c}">${b}</div></div>`).join('')}
<p>근거: 관세청 안내(2027.1.2 확인) · 직구각</p>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: D + 'img/01-three-cases.png' });
const q = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.5 });
await q.goto('https://www.jikgugak.com/calculator', { waitUntil: 'networkidle' });
const d = q.locator('details.r-src').first();
await d.evaluate((e) => { e.open = true; [...e.querySelectorAll('li')].forEach((l) => { if (!/^(면세 한도|건강기능식품)/.test(l.textContent)) l.style.display = 'none'; }); });
await q.addStyleTag({ content: '.tabbar,.buybar,.topbar,header{display:none!important}' });
await d.screenshot({ path: D + 'img/02-limit-basis.png' });
await b.close();
