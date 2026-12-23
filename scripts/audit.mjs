// 사이트 점검: 빌드 결과(dist)와 데이터를 훑어 깨진 링크·빠진 메타·제휴 링크 누락을 찾아요. 사용: npm run build && node scripts/audit.mjs
import fs from 'node:fs'; import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(root,'dist');
const files=[]; (function walk(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f); if(fs.statSync(p).isDirectory()) walk(p); else if(p.endsWith('.html')) files.push(p);}})(dist);
const exists=(u)=>{ u=u.split('#')[0].split('?')[0]; if(!u||u==='/') return fs.existsSync(dist+'/index.html'); for (const c of [u,u+'.html',u+'/index.html']) if(fs.existsSync(dist+c)&&fs.statSync(dist+c).isFile()) return true; return false; };
const issues=[];
for (const f of files){
  const h=fs.readFileSync(f,'utf8'); const rel=f.replace(dist,'');
  const t=(h.match(/<title>([^<]*)<\/title>/)||[])[1]; const d=(h.match(/<meta name="description" content="([^"]*)"/)||[])[1];
  if(!t) issues.push(rel+': no title'); if(!d) issues.push(rel+': no description'); else if(d.length>160) issues.push(rel+`: description ${d.length}자`);
  if(!/rel="canonical"/.test(h)) issues.push(rel+': no canonical');
  if(!/<h1/.test(h)) issues.push(rel+': no h1');
  if((h.match(/<h1/g)||[]).length>1) issues.push(rel+': multiple h1');
  for (const m of h.matchAll(/href="(\/[^"]*)"/g)) if(!exists(m[1])) issues.push(rel+': broken internal link '+m[1]);
  for (const m of h.matchAll(/src="(\/[^"]*)"/g)) if(!m[1].startsWith("/_vercel/") && !exists(m[1])) issues.push(rel+': missing asset '+m[1]);
  if(/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g,''))) issues.push(rel+': contains undefined/NaN');
  for (const m of h.matchAll(/<img(?![^>]*alt=)[^>]*>/g)) issues.push(rel+': img without alt');
  if(!/og:image/.test(h)) { if(rel==='/index.html') issues.push('ALL: no og:image (공유 미리보기 이미지 없음)'); }
}
// product checks
const P=JSON.parse(fs.readFileSync(path.join(root,'data','products.json'),'utf8'));
for(const p of P){
  if(p.hidden) continue; // 숨긴 상품은 사이트에 안 나와요
  if(!p.domesticUrl) issues.push(p.slug+': no domesticUrl');
  if(!p.buyUrl) issues.push(p.slug+': no buyUrl');
  if(p.sample) issues.push(p.slug+': sample');
  if(p.store==='iherb' && !/link|impact|partner/.test(p.buyUrl)) issues.push(p.slug+': 아이허브 링크가 제휴 링크 아님');
  if(!p.domesticCheckUrl) issues.push(p.slug+': no domesticCheckUrl');
  if(p.store!=='amazon' && !p.overseasCheckUrl) issues.push(p.slug+': no overseasCheckUrl');
  // 같은 제품 확인(match): 바코드(GTIN·UPC) 또는 모델·옵션으로 국내·해외가 같은 상품인지 기록했는지
  const m=p.match;
  if(!p.hidden){
    if(!m) issues.push(p.slug+': 같은 제품 확인(match) 기록 없음');
    else {
      const norm=(c)=>String(c||'').replace(/\D/g,'').replace(/^0+/,'');
      if(m.method==='barcode' && (!m.domestic || !m.overseas || norm(m.domestic)!==norm(m.overseas))) issues.push('🔴 '+p.slug+`: 바코드 일치로 적었는데 번호가 달라요 (${m.domestic} / ${m.overseas})`);
      if(m.method==='variant' && !m.note) issues.push('🔴 '+p.slug+': 바코드가 다른 포장·용량 차이(variant)는 note에 차이를 적어야 해요');
      if(!['barcode','model','variant'].includes(m.method)) issues.push('🔴 '+p.slug+': match.method는 barcode·model·variant 중 하나');
    }
  }
}
// 세일 일정: 앞으로 남은 '확정'은 공식 출처(쇼핑몰·보도자료 주소)가 있어야 해요. 고정 날짜(블프 등)는 fixedDate
const E=JSON.parse(fs.readFileSync(path.join(root,'data','events.json'),'utf8'));
const todayKst=new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
for(const e of E){
  if((e.end||e.date)<todayKst) continue;
  if(!['confirmed','reported','expected'].includes(e.status)) issues.push('🔴 event '+e.id+': status는 confirmed·reported·expected 중 하나');
  if(e.status==='confirmed' && !e.fixedDate && !/^https?:\/\//.test(e.source||'')) issues.push('🔴 event '+e.id+': 확정인데 출처 주소(source)가 없어요 → 공식 발표 주소를 넣거나 reported/expected로');
  if(e.status==='reported') issues.push('INFO event '+e.id+': 공식 발표 전('+e.date+'~'+(e.end||'')+'), 공식 확인되면 confirmed로');
}
// 릴스 표지: 승인된 새 릴스는 표지(1080×1920 JPEG)가 있어야 해요. 없으면 인스타가 0초 빈 화면을 썸네일로 써요(12/23 운영자 지적)
const jpegSize=(b)=>{ if(b[0]!==0xff||b[1]!==0xd8) return null; for(let i=2;i<b.length-9;){ if(b[i]!==0xff){i++;continue;} const k=b[i+1]; if(k>=0xc0&&k<=0xcf&&![0xc4,0xc8,0xcc].includes(k)) return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)]; i+=2+b.readUInt16BE(i+2); } return null; };
const C=path.join(root,'content');
for(const d of fs.readdirSync(C)){
  const f=path.join(C,d,'publish.json'); if(!fs.existsSync(f)||fs.existsSync(path.join(C,d,'publish-result.json'))) continue;
  const j=JSON.parse(fs.readFileSync(f,'utf8')), r=j.channels&&j.channels.reels; if(j.approved!==true||!r) continue;
  const c=r.cover&&path.join(C,d,r.cover), how=' → cover.json을 쓰고 node tools/cards/cover.mjs content/'+d+', publish.json reels에 "cover":"publish/cover.jpg"';
  if(!c||!fs.existsSync(c)) { issues.push('🔴 '+d+': 릴스 표지 없음'+how); continue; }
  const b=fs.readFileSync(c), z=jpegSize(b);
  if(!z||z[0]!==1080||z[1]!==1920||b.length>8*1024*1024) issues.push('🔴 '+d+': 릴스 표지는 1080×1920 JPEG, 8MB 이하여야 해요(지금 '+(z||'JPEG 아님')+')'+how);
}
const S=JSON.parse(fs.readFileSync(path.join(root,'data','settings.json'),'utf8'));
issues.push('INFO fx: '+S.fx.label);
const sm=fs.readFileSync(dist+'/sitemap.xml','utf8'); issues.push('INFO sitemap urls: '+(sm.match(/<loc>/g)||[]).length);
console.log(files.length+' html files\n'+issues.join('\n'));
