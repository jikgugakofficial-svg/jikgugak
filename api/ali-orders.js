// 알리 제휴 주문 합계(운영자만, ADMIN_KEY): 알리 제휴 공식 API aliexpress.affiliate.order.list 로 최근 N일 주문을 읽어요(읽기만, 긁어 오기 없음).
// 주문 상세는 저장하지 않고, 상태별 건수·결제액·수수료 합계와 상품 번호별 건수만 돌려줘요. 금액 단위는 알리가 준 값 그대로(raw)예요.
// 쓰는 곳: tools/publish/insights.mjs (매일 content/_insights/latest.json 의 aliOrders).
import crypto from 'node:crypto';
import { send, aliKeys, aliCall } from './_lib/ali.js';

const same = (a, b) => { const x = Buffer.from(String(a)); const y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
// 알리 주문 API의 시각은 태평양 표준시(UTC-8) 'yyyy-MM-dd HH:mm:ss'
const pst = (ms) => new Date(ms - 8 * 3600e3).toISOString().slice(0, 19).replace('T', ' ');
const STATUSES = ['Payment Completed', 'Buyer Confirmed Receipt', 'Completed Settlement', 'Invalid'];
const n = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };

export default async function handler(req, res) {
  const admin = process.env.ADMIN_KEY;
  if (!admin || !same(req.headers['x-admin-key'] || '', admin)) { await new Promise((r) => setTimeout(r, 800)); return send(res, 401, { ok: false, reason: 'unauthorized' }); }
  const keys = aliKeys();
  if (!keys) return send(res, 503, { ok: false, reason: 'not_configured' });
  const days = Math.min(90, Math.max(1, Number(new URL(req.url, 'http://x').searchParams.get('days')) || 30));
  const end = Date.now();
  const start = end - days * 864e5;
  const out = { ok: true, days, window: { start: pst(start), end: pst(end), tz: 'PST' }, byStatus: {}, byProduct: {}, errors: [] };
  const seen = new Set();
  try {
    for (const status of STATUSES) {
      const agg = { orders: 0, paid: 0, estPaidCommission: 0, estFinishedCommission: 0, total: null };
      for (let page = 1; page <= 5; page++) {
        const data = await aliCall('aliexpress.affiliate.order.list', { start_time: pst(start), end_time: pst(end), status, page_no: String(page), page_size: '50' }, keys);
        const rr = data && data.aliexpress_affiliate_order_list_response && data.aliexpress_affiliate_order_list_response.resp_result;
        // 405 'The result is empty' = 그 기간·상태의 주문이 없음(오류 아님)
        if (rr && Number(rr.resp_code) === 405) { if (agg.total === null) agg.total = 0; break; }
        if (!rr || (rr.resp_code && Number(rr.resp_code) !== 200)) {
          const er = (data && data.error_response) || {};
          out.errors.push({ status, code: er.code || (rr && rr.resp_code) || '', msg: String(er.msg || er.sub_msg || (rr && rr.resp_msg) || 'no_result').slice(0, 200) });
          break;
        }
        const r = rr.result || {};
        if (agg.total === null) agg.total = n(r.total_record_count);
        const list = (r.orders && (r.orders.order || r.orders)) || [];
        const rows = Array.isArray(list) ? list : [];
        for (const o of rows) {
          const id = String(o.sub_order_id || o.order_id || o.order_number || '') + '|' + status;
          if (seen.has(id)) continue;
          seen.add(id);
          agg.orders += 1;
          agg.paid += n(o.paid_amount);
          agg.estPaidCommission += n(o.estimated_paid_commission);
          agg.estFinishedCommission += n(o.estimated_finished_commission);
          const pid = String(o.product_id || '-');
          out.byProduct[pid] = (out.byProduct[pid] || 0) + 1;
        }
        if (!rows.length || page >= n(r.total_page_no)) break;
      }
      out.byStatus[status] = agg;
    }
    if (out.errors.length === STATUSES.length) out.ok = false;
    return send(res, 200, out);
  } catch (e) {
    return send(res, 502, { ok: false, reason: 'error', detail: String((e && e.message) || e).slice(0, 200) });
  }
}
