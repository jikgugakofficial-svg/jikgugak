// 홈 맨 위 계산기: 해외 가격을 넣는 즉시 세금·최종가, 국내가까지 넣으면 판정(계산은 calc.js, 관세 계산기와 같음)
import { CATEGORIES, cartCost, formatKrw as krw } from './calc.js';

const meta = (n) => Number(document.querySelector(`meta[name="${n}"]`)?.content);
const FX = meta('jg-fx') || 1337.88;
const PAYFX = meta('jg-payfx') || FX;
const form = document.querySelector('[data-home-calc]');
const out = document.querySelector('[data-hc-out]');

if (form && out) {
  const $ = (id) => document.getElementById(id);
  const price = $('hc2-price'), ship = $('hc2-ship'), cur = $('hc2-cur'), cat = $('hc2-cat'), dom = $('hc2-dom');
  let origin = 'other';
  let typed = false;
  // app.js가 받아 GA4 calculator_complete로 보내요(직접 입력한 뒤에만)
  const report = (verdict) => { if (typed) document.dispatchEvent(new CustomEvent('jg:calc', { detail: { type: 'home', verdict } })); };
  const line = (cls, text) => { const p = document.createElement('p'); p.className = cls; p.textContent = text; return p; };
  const run = () => {
    price.placeholder = cur.value === 'krw' ? '예: 159000' : '예: 119.99';
    if (!(Number(price.value) > 0)) { out.replaceChildren(line('hc2-empty', '가격을 넣으면 여기에 최종가가 나와요.')); report('none'); return; }
    const c = cartCost({ items: [{ price: price.value, qty: 1, category: cat.value, dom: dom.value }], currency: cur.value, ship: ship.value, origin, method: 'express', fx: FX, payFx: PAYFX });
    const tax = c.duty + c.vat;
    const rows = [line('', '최종가'), line('hc2-total', `${krw(c.total)}원`),
      line('hc2-tax', c.dutyFree ? `세금 0원 · 면세 한도 ${c.limit}달러 안` : `세금 ${krw(tax)}원 포함 · 면세 한도 ${c.limit}달러 넘음(관세율 ${Math.round(CATEGORIES[cat.value].rate * 100)}%로 계산)`)];
    if (c.hasDom) {
      const v = { good: '직구각', meh: '애매', bad: '국내가 나음' }[c.verdict];
      rows.push(line(`hc2-verdict v-${c.verdict}-text`, v));
      rows.push(line('', c.diff > 0 ? `국내보다 ${krw(c.diff)}원 싸요` : c.diff < 0 ? `국내가 ${krw(-c.diff)}원 더 싸요` : '국내와 값이 같아요'));
    }
    rows.push(line('hc2-note', '예상치예요. 실제 세금은 세관 고지를 따라요.'));
    out.replaceChildren(...rows);
    report(c.verdict);
  };
  form.addEventListener('submit', (e) => e.preventDefault());
  form.addEventListener('input', () => { typed = true; run(); });
  form.addEventListener('change', run);
  form.querySelectorAll('[data-hc-origin]').forEach((b) => b.addEventListener('click', () => {
    origin = b.dataset.hcOrigin;
    form.querySelectorAll('[data-hc-origin]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    if (!price.value) cur.value = origin === 'us' ? 'usd' : 'krw';
    run();
  }));
  run();
}
