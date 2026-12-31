# 릴스 장면표: "관세 8%면 세금도 8%일까?" (2027-01-05 화 12:25 · 약 17.6초 · 밤 무대)

작성: marketing-lead · 2026-12-31(목) · 틀: `tools/tvc/intro_ad.py` + 12/29 `ad.html`(109.05 BPM 32박, 같은 곡, 효과음 박 `CUTS`와 `music()` 그대로)
- 상품 0개 · 가격 0개 · 환율 0개. 게시 날 고칠 숫자가 없어요.
- 주인공은 **쌓이는 블록**이에요. 100 위에 8, 그 위에 10.8. 블록 높이는 숫자 비율 그대로예요(1 = 3.8px).
- 여는 장면은 12/29(홈 입력칸)와 달리 큰 숫자 "8%"가 쿵 찍히며 시작해요.
- **아래 코드는 팀장이 작업용 임시 폴더에서 붙여 정지 화면 30장을 뽑아 눈으로 봤어요.** 저장소의 코드는 하나도 안 고쳤고, 영상(mp4)과 소리는 안 구웠어요.

## 장면 (1박 = 0.55초)
| 박(초) | 카드 안 | 아래 두 줄 자막(흰색 / 주황, 한 줄 12자 이내) | 움직임 · 소리(효과음 박 그대로) |
| --- | --- | --- | --- |
| 0~4 (0~2.2) | "관세율" 아래 큰 "8%", 1박에 점선 칸 "세금 합계 ?" · 오른쪽 위 꼬리표 "면세 한도를 넘었을 때" | 관세 8%면 / 세금도 8%일까? | 8%가 1.9배에서 줄며 찍힘, 점선 칸이 튀어 올라오고 3박에 흔들림 |
| 4~7 (2.2~3.9) | 파란 블록 "물건값" + 옅은 블록 "배송비" = 이름표 "물건값+배송비 100" | 아니에요, / 100부터 쌓아요 | 물건값이 바닥에서 자라고 5박에 배송비가 떨어져 얹힘(쿵) |
| 7~9.5 (3.9~5.2) | 주황 블록, 이름표 "관세 8% · 8" | 관세 8% / 8이 쌓이고 | 8박에 블록이 떨어지며 눌림(쿵) |
| 9.5~14 (5.2~7.7) | 왼쪽 묶음표 "108" → 10.6박 빨간 블록 "부가세 10% · 10.8" → 12박 도장 "세금 합계 18.8%" | 108에 또 10% / 더하면 18.8% | 묶음표가 100과 8을 감싸고, 블록이 떨어지고, **12박(6.6초)에 도장**(종 + 쿵, 고리 한 번) |
| 14~18 (7.7~9.9) | "세금 18.8을 풀어 보면" · 띠 조각 셋 + 줄 셋: 관세 8 / 물건값+배송비의 10% 10 / 관세 8의 10% 0.8 | 0.8은 어디서? / 관세에도 10% | 조각이 15·15.5·16박에 하나씩 끼워짐(딸깍 셋). 마지막 흰 조각 0.8이 부풀었다 돌아옴 |
| 18~23 (9.9~12.7) | "관세율이 다르면" · 0% → 10%, 8% → 18.8%, 13% → 24.3% · 아래 "예시 세율" | 8%는 예시예요 / 품목마다 달라요 | 가로 막대가 18.3·19·20박에 차례로 차오름. 8% 줄만 주황 |
| 23~28 (12.7~15.4) | "세금이 붙는 건" · 점선 "면세 한도" · 왼쪽 막대는 선 아래, 오른쪽은 선을 넘음 · 꼬리표가 "일반 물품 기준"으로 · 아래 "막대 높이는 예시" | 한도 안이면 0원 / 넘으면 전체에 | 24.5박에 오른쪽 막대가 선을 뚫고, 26박에 빨간 "+ 세금"이 떨어지고 왼쪽엔 "세금 0" |
| 28~32 (15.4~17.6) | ㄱ 로고 · "직구각" · "프로필 링크에서" · "가입 없이 무료" | 관세까지 더한 / 최종가, 직구각 | 12/29와 같은 끝맺음 |

- 빠르기: 답이 2.2초에 "아니에요", 6.6초에 숫자로 나와요. 도장 뒤와 세율 비교에서 한 숨 쉬고, 연달아 치는 곳은 15~16박 한 번뿐이에요.
- 색은 남색·주황·흰색만.

## 숫자 확인
100 × 8% = 8 · (100 + 8) × 10% = 10.8 · 8 + 10.8 = 18.8 · 10.8 = 10 + 0.8 · 0% → 10% · 13% → 13 + 11.3 = 24.3. 가이드 `content/guides/duty-vat-formula.md` 표와 같아요.

## 매니저가 굽는 법
1. `content/2026-12-29-reel-intro-sitestage/ad.html`을 이 폴더에 `ad.html`로 복사.
2. 아래 ①~③을 바꾸고 ④ 다섯 줄을 고쳐요.
3. `intro_ad.py`에 ⑤ `TEXT_VAT`와 `REELS` 한 줄을 더해요. `music()`·`CUTS`는 안 건드려요.
4. 정지 화면: `REEL=vat188 STILLS=1 T=0.4,1.5,2.6,3.6,4.6,5.9,7.3,8.6,9.4,10.8,11.8,13.6,15.0,17 python -I tools/tvc/intro_ad.py` → 이상 없으면 `REEL=vat188 python -I tools/tvc/intro_ad.py`
5. 표지: `node tools/cards/cover.mjs content/2027-01-05-reel-vat188`(주황 바탕, 12/29 크림 다음 차례)

### ① CSS: `</style></head>` 바로 앞에 끼워 넣기
```css
  .hd{left:46px;top:44px;font-size:44px;font-weight:800;letter-spacing:-1.2px;white-space:nowrap}
  #big{left:0;top:150px;width:900px;text-align:center;font-family:D;font-size:300px;line-height:1;color:#FF8A5C;text-shadow:0 0 60px rgba(255,122,69,.55)}
  #biglb{left:0;top:96px;width:900px;text-align:center;font-size:38px;font-weight:800;color:#C9D4F5}
  #ask{left:200px;top:520px;width:500px;height:150px;border-radius:30px;border:5px dashed #FF8A5C;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-family:D;font-size:66px;color:#FFB08A}
  .blk{left:170px;width:230px;box-sizing:border-box}
  #k100{background:linear-gradient(180deg,#A9BBF5,#5B78D6);border-radius:0 0 10px 10px}
  #kship{background:linear-gradient(180deg,#C7D3FA,#A9BBF5);border-radius:16px 16px 0 0}
  #kduty{background:#FF8A5C;box-shadow:0 0 26px rgba(255,122,69,.6)}
  #kvat{background:linear-gradient(180deg,#F0582B,#D23A10);box-shadow:0 0 30px rgba(255,90,40,.7);border-radius:10px 10px 0 0}
  .kin{left:170px;width:230px;text-align:center;font-size:32px;font-weight:800;white-space:nowrap}
  #floor{left:130px;top:712px;width:310px;height:3px;border-radius:2px;background:rgba(255,255,255,.28)}
  .tagr{left:486px;width:370px;height:92px;border-radius:26px;display:flex;align-items:center;justify-content:space-between;padding:0 26px;box-sizing:border-box;background:rgba(255,255,255,.055);border:1.5px solid rgba(255,255,255,.16);font-size:35px;font-weight:800;letter-spacing:-.8px;white-space:nowrap}
  .tagr b{font-family:D;font-weight:400;font-size:46px;color:#FFB08A}
  #wire{left:0;top:0;width:900px;height:770px}
  #brk{left:128px;width:26px;border:4px solid #FFB08A;border-right:0;border-radius:12px 0 0 12px;box-sizing:border-box}
  #brkt{left:28px;width:92px;text-align:right;font-family:D;font-size:46px;color:#FFB08A}
  #sum{left:486px;top:44px;width:370px;height:140px;border-radius:26px;border:7px solid #FF7A45;color:#FF7A45;font-family:D;font-size:92px;display:flex;align-items:center;justify-content:center;background:rgba(20,10,8,.62);box-shadow:0 0 44px rgba(255,122,69,.5),inset 0 0 26px rgba(255,122,69,.22);text-shadow:0 0 22px rgba(255,122,69,.7);box-sizing:border-box}
  #sring{left:541px;top:-16px;width:260px;height:260px;border-radius:50%;border:4px solid #FF7A45}
  .sg{top:150px;height:120px;box-sizing:border-box;border-radius:14px}
  .pr{left:44px;width:812px;height:104px;border-radius:26px;display:flex;align-items:center;padding:0 28px;box-sizing:border-box;background:rgba(255,255,255,.045);border:1.5px solid rgba(255,255,255,.14);font-size:38px;font-weight:800;letter-spacing:-.8px;white-space:nowrap}
  .pr u{display:block;width:30px;height:30px;border-radius:9px;margin-right:22px;flex:none}
  .pr b{margin-left:auto;font-family:D;font-weight:400;font-size:54px;color:#FFB08A}
  .rt{left:44px;width:812px;height:150px;border-radius:28px;background:rgba(255,255,255,.045);border:1.5px solid rgba(255,255,255,.12);box-sizing:border-box}
  .rt .a{position:absolute;left:28px;top:20px;font-size:34px;font-weight:800;color:#C9D4F5}
  .rt .t{position:absolute;left:28px;top:84px;width:530px;height:38px;border-radius:19px;background:rgba(255,255,255,.08);overflow:hidden}
  .rt .t i{display:block;height:100%;width:0;border-radius:19px;background:linear-gradient(90deg,#7C96EA,#A9BBF5)}
  .rt .v{position:absolute;right:28px;top:48px;font-family:D;font-size:58px;color:#fff}
  .rt.on{border-color:rgba(255,122,69,.7)} .rt.on .t i{background:linear-gradient(90deg,#FF8A5C,#D23A10)} .rt.on .v{color:#FF8A5C}
  .pil{width:230px;border-radius:18px 18px 0 0;background:linear-gradient(180deg,#A9BBF5,#5B78D6);box-sizing:border-box}
  #lim{left:44px;top:330px;height:0;border-top:5px dashed #FFB08A}
  #liml{left:44px;top:276px;font-size:34px;font-weight:800;color:#FFB08A}
  #tx1{width:230px;height:70px;border-radius:18px;background:linear-gradient(180deg,#F0582B,#D23A10);display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:800;box-sizing:border-box;box-shadow:0 0 34px rgba(255,90,40,.6)}
  #tx0{height:76px;border-radius:38px;font-size:38px;font-weight:800}
  .foot{left:44px;top:700px;font-size:27px;font-weight:700;color:#9FB0DE;white-space:nowrap}
  #sumlb{left:170px;top:92px;width:290px;text-align:right;font-size:42px;font-weight:800;letter-spacing:-1px;white-space:nowrap}
```

### ② HTML: `<div id="LD"`부터 `LC` 층 끝까지(카드 안 전부, `#card` 닫는 태그 앞까지) 지우고 이걸로
```html
      <div id="LQ" class="abs lay">
        <div id="biglb" class="abs">관세율</div>
        <div id="big" class="abs">8%</div>
        <div id="ask" class="abs">세금 합계 ?</div>
      </div>
      <div id="LK" class="abs lay">
        <svg id="wire" class="abs" viewBox="0 0 900 770" fill="none" stroke="#FFB08A" stroke-width="3"><path id="w0"/><path id="w1"/><path id="w2"/></svg>
        <div id="floor" class="abs"></div>
        <div id="k100" class="abs blk"></div><div id="kship" class="abs blk"></div><div id="kduty" class="abs blk"></div><div id="kvat" class="abs blk"></div>
        <div id="kin1" class="abs kin">물건값</div><div id="kin2" class="abs kin" style="color:#162352;font-size:28px">배송비</div>
        <div id="brk" class="abs"></div><div id="brkt" class="abs">108</div>
        <div id="g0" class="abs tagr" style="top:520px">물건값+배송비<b>100</b></div>
        <div id="g1" class="abs tagr" style="top:372px">관세 8%<b>8</b></div>
        <div id="g2" class="abs tagr" style="top:224px">부가세 10%<b>10.8</b></div>
        <div id="sumlb" class="abs">세금 합계</div><div id="sring" class="abs"></div><div id="sum" class="abs">18.8%</div>
      </div>
      <div id="LS" class="abs lay">
        <div class="abs hd">세금 18.8을 풀어 보면</div>
        <div id="s0" class="abs sg" style="left:44px;width:345px;background:#FF8A5C"></div>
        <div id="s1" class="abs sg" style="left:393px;width:424px;background:linear-gradient(180deg,#8FA6F2,#5B78D6)"></div>
        <div id="s2" class="abs sg" style="left:821px;width:35px;background:#fff"></div>
        <div id="p0" class="abs pr" style="top:318px"><u style="background:#FF8A5C"></u>관세<b>8</b></div>
        <div id="p1" class="abs pr" style="top:440px"><u style="background:#7C96EA"></u>물건값+배송비의 10%<b>10</b></div>
        <div id="p2" class="abs pr" style="top:562px"><u style="background:#fff"></u>관세 8의 10%<b>0.8</b></div>
      </div>
      <div id="LR" class="abs lay">
        <div class="abs hd">관세율이 다르면</div>
        <div id="t0" class="abs rt" style="top:138px"><div class="a">관세율 0%</div><div class="t"><i></i></div><div class="v">10%</div></div>
        <div id="t1" class="abs rt on" style="top:318px"><div class="a">관세율 8%</div><div class="t"><i></i></div><div class="v">18.8%</div></div>
        <div id="t2" class="abs rt" style="top:498px"><div class="a">관세율 13%</div><div class="t"><i></i></div><div class="v">24.3%</div></div>
        <div class="abs foot">세금 합계, 물건값+배송비 대비 · 예시 세율</div>
      </div>
      <div id="LM" class="abs lay">
        <div class="abs hd">세금이 붙는 건</div>
        <div id="h0" class="abs pil" style="left:130px"></div><div id="h1" class="abs pil" style="left:540px"></div>
        <div id="lim" class="abs"></div><div id="liml" class="abs">면세 한도</div>
        <div id="tx1" class="abs" style="left:540px">+ 세금</div>
        <div id="tx0" class="abs chip" style="left:130px;width:230px;justify-content:center;top:236px">세금 0</div>
        <div id="mfloor" class="abs" style="left:44px;top:690px;width:812px;height:3px;background:rgba(255,255,255,.28)"></div>
        <div class="abs foot">막대 높이는 예시</div>
      </div>
```

### ③ JS: `// ---------- 0~4박: 홈 입력칸`부터 `// ---------- 28박~: 끝 카드` 바로 앞까지 지우고 이걸로
```js
  // ---------- 0~4박: 8% 큰 숫자 → 빈칸 ----------
  const qOut = ex(pr(t, 3.8, 0.22));
  show('LQ', 1 - qOut).style.transform = `translateY(${-34 * qOut}px)`;
  { const p = pr(t, 0.25, 0.34); $('big').style.opacity = cl(p * 4); $('big').style.transform = `scale(${p > 0 ? lerp(1.9, 1, bk(p, 1.6)) : 1.9})`; $('biglb').style.opacity = ex(pr(t, 0.4, 0.3));
    const q = pr(t, 1, 0.34), w = pr(t, 3, 0.4); $('ask').style.opacity = cl(q * 3); $('ask').style.transform = `translateY(${(1 - bk(q, 1.8)) * 60}px) rotate(${3 * Math.sin(w * Math.PI * 3) * (1 - w)}deg)`; }
  // ---------- 4~14박: 100 → +8 → +10.8 (막대 높이는 숫자 비율 그대로, 1 = 3.8px) ----------
  const U = 3.8, FL = 712, W100 = 84, SH = 16;
  const kOut = ex(pr(t, 13.8, 0.22));
  show('LK', cl(pr(t, 4, 0.2) * 3) * (1 - kOut)).style.transform = `translateY(${-34 * kOut}px)`;
  const drop = (id, at, bottom, h, from = 170) => { const f = cl((t - (at - 0.7) * B) / (0.7 * B)), e = show(id, cl(f * 4)), sq = pr(t, at, 0.22), y = bottom - h - (1 - f * f) * from; e.style.top = y + 'px'; e.style.height = h + 'px'; e.style.transformOrigin = '50% 100%'; e.style.transform = `scale(${1 + 0.05 * Math.sin(Math.PI * sq)},${1 - 0.16 * Math.sin(Math.PI * sq)})`; return y; };
  { const g = ex(pr(t, 4.05, 0.36)), h = W100 * U * g, e = $('k100'); e.style.top = FL - h + 'px'; e.style.height = h + 'px'; $('kin1').style.top = FL - W100 * U / 2 - 20 + 'px'; $('kin1').style.opacity = ex(pr(t, 4.3, 0.25)); }
  const top100 = FL - 100 * U, top108 = FL - 108 * U, top118 = FL - 118.8 * U;
  { const y = drop('kship', 5, FL - W100 * U, SH * U); const e = show('kin2', cl((t - 4.4 * B) / 0.1)); e.style.top = y + 11 + 'px'; }
  drop('kduty', 8, top100, 8 * U - 3); drop('kvat', 10.6, top108, 10.8 * U - 3, 120);
  show('floor', ex(pr(t, 4, 0.3)));
  [['g0', 5.2], ['g1', 8], ['g2', 10.6]].forEach(([id, s], i) => { const p = pr(t, s, 0.34), e = $(id); e.style.opacity = cl(p * 3); e.style.transform = `translateX(${(1 - bk(p, 1.6)) * 60}px)`;
    const y0 = [FL - 50 * U, top100 - 4 * U, top108 - 5.4 * U][i], y1 = [566, 418, 270][i], w = $('w' + i); w.setAttribute('d', `M406 ${y0} H440 L470 ${y1} H484`); w.style.opacity = 0.75 * ex(pr(t, s + 0.15, 0.25)); });
  { const p = ex(pr(t, 9.5, 0.3)), e = show('brk', p); e.style.top = top108 + 'px'; e.style.height = 108 * U * p + 'px'; const z = show('brkt', p); z.style.top = (top108 + FL) / 2 - 30 + 'px'; z.style.transform = `scale(${bk(pr(t, 9.6, 0.3), 2.4)})`; }
  { const st = pr(t, 12, 0.28); show('sum', cl(st * 4)).style.transform = `rotate(-4deg) scale(${lerp(2.1, 1, bk(st, 2.4))})`; $('sumlb').style.opacity = ex(pr(t, 11.8, 0.25)); const rg = pr(t, 12, 0.7); show('sring', rg > 0 && rg < 1 ? (1 - rg) * 0.9 : 0).style.transform = `scale(${0.5 + 1.7 * ex(rg)})`; }
  // ---------- 14~18박: 18.8 = 8 + 10 + 0.8 ----------
  const sOut = ex(pr(t, 17.8, 0.22));
  show('LS', cl(pr(t, 14, 0.2) * 3) * (1 - sOut)).style.transform = `translateY(${-34 * sOut}px)`;
  [15, 15.5, 16].forEach((q, i) => { const p = pr(t, q, 0.3), e = $('s' + i), r = $('p' + i); e.style.opacity = cl(p * 4); e.style.transform = `translateY(${(1 - bk(p, 1.8)) * -80}px) scale(${i === 2 && p > 0 ? 1 + 0.25 * Math.sin(Math.PI * pr(t, 16, 0.5)) : 1})`;
    const inn = cl((t - 14.05 * B - i * 0.08) / 0.34); r.style.opacity = cl(inn * 2.5) * lerp(0.4, 1, ex(p)); r.style.transform = `translateX(${(1 - bk(inn, 1.2)) * 70}px)`; const v = r.querySelector('b'); v.style.opacity = cl(p * 4); v.style.display = 'block'; v.style.transform = `scale(${p > 0 ? bk(p, 2.6) : 0})`;
    r.style.borderColor = `rgba(255,${Math.round(lerp(255, 122, ex(p)))},${Math.round(lerp(255, 69, ex(p)))},${lerp(0.14, i === 2 ? 0.95 : 0.45, ex(p))})`; });
  // ---------- 18~23박: 관세율이 다르면 ----------
  const rOut = ex(pr(t, 22.85, 0.22));
  show('LR', cl(pr(t, 18, 0.2) * 3) * (1 - rOut)).style.transform = `translateY(${-34 * rOut}px)`;
  [[18.3, 10], [19, 18.8], [20, 24.3]].forEach(([q, v], i) => { const e = $('t' + i), inn = cl((t - 18.05 * B - i * 0.08) / 0.36), p = pr(t, q, 0.45); e.style.opacity = cl(inn * 2.5); e.style.transform = `translateX(${(1 - bk(inn, 1.2)) * 80}px)`;
    e.querySelector('i').style.width = v / 24.3 * 100 * ex(p) + '%'; const n = e.querySelector('.v'); n.style.opacity = cl(p * 4); n.style.transform = `scale(${p > 0 ? bk(p, 2.2) : 0})`; });
  // ---------- 23~28박: 한도 안 / 한도 넘음 ----------
  $('tag').textContent = b < 23 ? '면세 한도를 넘었을 때' : '일반 물품 기준';
  show('LM', cl(pr(t, 23, 0.2) * 3));
  const lw = ex(pr(t, 23.1, 0.35)); $('lim').style.width = 812 * lw + 'px'; $('liml').style.opacity = lw;
  const h0 = 250 * ex(pr(t, 23.3, 0.4)), h1 = 250 * ex(pr(t, 23.3, 0.4)) + 150 * bk(pr(t, 24.5, 0.34), 1.3);
  $('h0').style.height = h0 + 'px'; $('h0').style.top = 690 - h0 + 'px'; $('h1').style.height = h1 + 'px'; $('h1').style.top = 690 - h1 + 'px';
  drop('tx1', 26, 690 - h1 + 2, 70, 130);
  { const p = pr(t, 26.2, 0.34), e = $('tx0'); e.style.opacity = cl(p * 3); e.style.top = '350px'; e.style.transform = `scale(${p > 0 ? bk(p, 2.2) : 0})`; }
```

### ④ 다섯 줄 바꾸기
| 지금 | 바꿀 것 |
| --- | --- |
| `const segT = [[0, 7], [7, 18], [18, 28]];` | `const segT = [[0, 4], [4, 18], [18, 28]];` |
| `(1 - ex(pr(t, 14, 0.35)))` (`hot` 줄) | `(1 - ex(pr(t, 13.8, 0.35)))` |
| `ex(pr(t, 20, 0.3))` (`glow` 줄) | `ex(pr(t, 26, 0.3))` |
| `[12, 16].forEach((q) => { const h = cl(` (`bump` 줄) | `[8, 10.6, 12, 26].forEach((q) => { const h = cl(` |
| 꼬리표 `직구각 판정</div>` | `면세 한도를 넘었을 때</div>` |

### ⑤ 화면 글자
```python
TEXT_VAT = {
    'caps': [
        [0, 3.9, [['관세', 0.15], ['8%면', 0.45]], [['세금도', 0.8], ['8%일까?', 1.2]]],
        [4, 6.9, [['아니에요,', 4.1]], [['100부터', 5.0], ['쌓아요', 5.5]]],
        [7, 9.4, [['관세', 7.1], ['8%', 7.5]], [['8이', 8.0], ['쌓이고', 8.3]]],
        [9.5, 13.7, [['108에', 9.6], ['또', 10.2], ['10%', 10.6]], [['더하면', 11.6], ['18.8%', 12.0]]],
        [14, 17.8, [['0.8은', 14.1], ['어디서?', 14.5]], [['관세에도', 15.5], ['10%', 16.0]]],
        [18, 22.8, [['8%는', 18.1], ['예시예요', 18.5]], [['품목마다', 19.0], ['달라요', 20.0]]],
        [23, 27.8, [['한도', 23.2], ['안이면', 23.6], ['0원', 24.0]], [['넘으면', 24.5], ['전체에', 26.0]]],
        [28, 99, [['관세까지', 28.4], ['더한', 28.8]], [['최종가,', 29.4], ['직구각', 29.9]]],
    ],
}
# REELS에: 'vat188': (None, 'content/2027-01-05-reel-vat188', 'reel-vat188', TEXT_VAT),
```

## 예비
- 새 틀이 1/4(월) 17시까지 안 나오면: 12/8 퀴즈 틀(`tools/tvc/refundquiz_ad.py`)에 글자만 바꾼 "면세 한도를 1달러 넘으면 세금은 어디에? ① 1달러 ② 물건값 ③ 배송비까지 전체"(정답 ③). 굽기 자체가 안 되면 1/5는 쉬고 1/12로 넘겨요.

## 훅 10개
| 번호 | 화면 글자 | 첫마디 | 방식 |
| --- | --- | --- | --- |
| 1 | 관세 8%면 / 세금도 8%일까? | 관세 8%면 세금도 8%일까? | 질문 |
| 2 | 관세 0%인데 / 세금은 10% | 관세 0%인 물건도 한도를 넘으면 세금이 10%예요 | 반전 |
| 3 | 8% 더하기 10%는 / 18%가 아니에요 | 직구 세금에서 8% 더하기 10%는 18%가 아니에요 | 반전 |
| 4 | 0.8은 / 어디서 왔을까? | 18이 아니라 18.8, 0.8은 어디서 왔을까? | 질문 |
| 5 | 100이 / 118.8이 돼요 | 한도를 넘은 100이 118.8이 돼요 | 숫자 대비 |
| 6 | 8 vs 18.8 | 관세율 8, 실제 세금 합계 18.8 | 숫자 대비 |
| 7 | 관세만 / 계산했다면 | 관세만 계산했다면 절반도 안 한 거예요 | 흔한 실수 |
| 8 | 부가세를 / 물건값에만? | 부가세를 물건값에만 곱하면 모자라요 | 흔한 실수 |
| 9 | 직구각 영수증 / 세금은 두 줄 | 직구각 영수증에는 세금이 두 줄이에요 | 직구각 데이터 사례 |
| 10 | 관세 한 줄 / 부가세 한 줄 | 직구각 계산기는 관세와 부가세를 따로 보여 줘요 | 직구각 데이터 사례 |
