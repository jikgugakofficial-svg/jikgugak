// 참고 영상(인스타 릴스·유튜브 쇼츠)을 내려받지 않고 '보고 듣는' 브라우저 조각. 12/8 매니저.
// 쓰는 법(docs/marketing/motion-reference.md 6장): 매니저가 Claude 브라우저로 공개 게시물을 열고(로그인·좋아요·댓글 없음, 가입 창은 닫기만),
// 아래 조각을 페이지 검사용 자바스크립트로 붙여 실행해요. 영상 파일을 저장하지 않고, 화면에 재생되는 한 편을 사람이 보는 속도로만 읽어요.
//   1) __sheet(시작초, 간격초, 장수, 열)  → 화면 왼쪽 위에 정지 화면 격자를 그림(1초 간격으로 전체, 0.1초 간격으로 움직임). 그 화면을 캡처해 읽어요.
//   2) __big([초, 초, 초])                → 세 장을 크게(작은 글자·꼬리표 읽기).
//   3) __rec()                            → 소리를 켜고(페이지의 소리 단추를 먼저 한 번 눌러야 함) 처음부터 끝까지 한 번 재생하며
//                                            25ms마다 [시각, 소리 크기, 소리 변화량, 낮은 소리, 화면 변화량]을 적어요. 소리는 스피커로 안 나가요.
//   4) __report()                         → 컷 시각 목록, 컷 사이 평균 길이, 소리 타격 시각, 컷과 소리가 0.1초 안에 겹친 비율, 초별 소리 크기, 빠르기 후보.
// 한계: 말소리 내용(받아쓰기)은 못 해요 → 화면 자막으로 읽어요. 말이 계속 깔린 영상은 빠르기(BPM)가 안 잡혀요(그럴 땐 "박자 없음, 말 속도"로 적기).
// 원작의 문구·그림·음악은 복사하지 않아요(5장). 결과는 content/_research/ 에 장면표로만 남겨요.

window.__grab = async (v, t) => {
  await new Promise((r) => { const h = () => { v.removeEventListener('seeked', h); r(); }; v.addEventListener('seeked', h); v.currentTime = t; setTimeout(r, 2500); });
  await new Promise((r) => setTimeout(r, 130));
};
window.__canvas = () => {
  let c = document.getElementById('__cs');
  if (!c) { c = document.createElement('canvas'); c.id = '__cs'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#000'; document.body.appendChild(c); }
  c.style.display = 'block'; return c;
};
window.__sheet = async (t0, step, n, cols = 6, fw = 132, fh = 235) => {
  const v = document.querySelector('video'); v.pause(); const c = window.__canvas();
  c.width = cols * fw; c.height = Math.ceil(n / cols) * fh; c.style.width = c.width + 'px'; c.style.height = c.height + 'px';
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < n; i++) {
    const t = t0 + i * step; if (t >= v.duration) break; await window.__grab(v, t);
    const x = (i % cols) * fw, y = Math.floor(i / cols) * fh; g.drawImage(v, x, y, fw, fh);
    g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(x, y, 44, 14); g.fillStyle = '#fff'; g.font = '11px sans-serif'; g.fillText(t.toFixed(1), x + 3, y + 11);
  }
  return `격자 ${c.width}x${c.height}, 영상 ${v.duration.toFixed(2)}초`;
};
window.__big = (times) => window.__sheet2(times);
window.__sheet2 = async (times, fw = 340, fh = 604) => {
  const v = document.querySelector('video'); v.pause(); const c = window.__canvas();
  c.width = times.length * fw; c.height = fh; c.style.width = c.width + 'px'; c.style.height = c.height + 'px'; const g = c.getContext('2d');
  for (let i = 0; i < times.length; i++) { await window.__grab(v, times[i]); g.drawImage(v, i * fw, 0, fw, fh); g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(i * fw, 0, 50, 18); g.fillStyle = '#fff'; g.font = '14px sans-serif'; g.fillText(times[i].toFixed(2), i * fw + 4, 14); }
  return 'ok';
};
window.__rec = async () => {
  const v = document.querySelector('video'); const cs = document.getElementById('__cs'); if (cs) cs.style.display = 'none';
  if (v.muted) return '먼저 페이지의 소리 단추를 눌러 소리를 켜세요(v.muted가 true)';
  const ac = window.__ac || (window.__ac = new (window.AudioContext || window.webkitAudioContext)());
  await Promise.race([ac.resume(), new Promise((r) => setTimeout(r, 1500))]);
  if (!window.__an) { const src = ac.createMediaElementSource(v); window.__an = ac.createAnalyser(); window.__an.fftSize = 1024; src.connect(window.__an); const z = ac.createGain(); z.gain.value = 0; window.__an.connect(z); z.connect(ac.destination); }
  const an = window.__an, fb = new Uint8Array(an.frequencyBinCount), tb = new Uint8Array(an.fftSize);
  const c = document.createElement('canvas'); c.width = 54; c.height = 96; const g = c.getContext('2d', { willReadFrequently: true });
  let prev = null, prevF = null; window.__recData = []; clearInterval(window.__iv); v.loop = false; v.currentTime = 0; await v.play().catch(() => {});
  window.__iv = setInterval(() => {
    an.getByteFrequencyData(fb); an.getByteTimeDomainData(tb);
    let rms = 0; for (let i = 0; i < tb.length; i++) { const d = (tb[i] - 128) / 128; rms += d * d; } rms = Math.sqrt(rms / tb.length);
    let flux = 0, lo = 0; for (let i = 1; i < 300; i++) { if (prevF) { const d = fb[i] - prevF[i]; if (d > 0) flux += d; } if (i < 6) lo += fb[i]; } prevF = fb.slice();
    g.drawImage(v, 0, 0, 54, 96); const d = g.getImageData(0, 0, 54, 96).data; let df = 0;
    if (prev) { for (let i = 0; i < d.length; i += 4) df += Math.abs(d[i] - prev[i]) + Math.abs(d[i + 1] - prev[i + 1]) + Math.abs(d[i + 2] - prev[i + 2]); df /= 54 * 96 * 3; } prev = d.slice();
    window.__recData.push([+v.currentTime.toFixed(3), +rms.toFixed(4), flux, lo, +df.toFixed(2)]);
    if (v.ended || v.currentTime > v.duration - 0.12) { clearInterval(window.__iv); v.pause(); }
  }, 25);
  return `재는 중: ${v.duration.toFixed(1)}초 뒤 __report()`;
};
window.__report = () => {
  const v = document.querySelector('video'), R = window.__recData, dt = 0.025, N = Math.floor(v.duration / dt);
  const grid = (k) => { const out = new Array(N).fill(0); let j = 0; for (let i = 0; i < N; i++) { while (j < R.length - 1 && R[j + 1][0] <= i * dt) j++; out[i] = R[j][k]; } return out; };
  const rms = grid(1), flux = grid(2), df = grid(4);
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length, sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) * (x - m)))); };
  const peaks = (a, th, gap) => { const o = []; for (let i = 2; i < N - 2; i++) if (a[i] > th && a[i] >= a[i - 1] && a[i] >= a[i + 1] && a[i] >= a[i - 2] && a[i] >= a[i + 2]) { if (o.length && i - o[o.length - 1][0] < gap) { if (a[i] > o[o.length - 1][1]) o[o.length - 1] = [i, a[i]]; } else o.push([i, a[i]]); } return o; };
  const cuts = peaks(df, Math.max(18, mean(df) + 3 * sd(df)), 8).map((p) => +(p[0] * dt).toFixed(2));
  const ons = peaks(flux, mean(flux) + 1.5 * sd(flux), 4).map((p) => +(p[0] * dt).toFixed(2));
  const near = cuts.map((c) => ons.reduce((b, o) => Math.abs(o - c) < Math.abs(b) ? o - c : b, 9));
  const hitRate = near.filter((d) => Math.abs(d) <= 0.1).length / Math.max(1, cuts.length);
  const chance = 1 - Math.exp(-ons.length / v.duration * 0.2); // 소리 타격이 아무 데나 있을 때 우연히 겹칠 비율
  const fm = mean(flux), f0 = flux.map((x) => Math.max(0, x - fm)), acs = [];
  for (let lag = 12; lag <= 36; lag++) { let s = 0; for (let i = 0; i + lag * 4 < N; i++) s += f0[i] * f0[i + lag] + 0.5 * f0[i] * f0[i + lag * 2] + 0.25 * f0[i] * f0[i + lag * 4]; acs.push([+(60 / (lag * dt)).toFixed(1), s]); }
  acs.sort((a, b) => b[1] - a[1]);
  const sec = []; for (let s = 0; s < Math.floor(v.duration); s++) sec.push(+(mean(rms.slice(s * 40, (s + 1) * 40)) * 100).toFixed(1));
  return JSON.stringify({ 길이: +v.duration.toFixed(2), 컷수: cuts.length, 컷평균초: +(v.duration / (cuts.length + 1)).toFixed(2), 컷: cuts, 소리타격수: ons.length, 컷과소리겹침: +hitRate.toFixed(2), 우연겹침: +chance.toFixed(2), 빠르기후보: acs.slice(0, 3).map((a) => a[0]), 빠르기뚜렷함: +(acs[0][1] / acs[Math.floor(acs.length / 2)][1]).toFixed(2), 초별소리크기: sec });
};
