# 약 26초 세로 릴스 "일본 직구 면세 한도, 몇 달러일까요?" — 차분한 판(11/30 운영자: "너무 빠르고 정신없어, 음악도 너무 똑같은 것만")
#   python tools/tvc/japanquiz_ad.py            → content/2026-12-01-reel-japanquiz/publish/reel-japanquiz.mp4
#   STILLS=1 python tools/tvc/japanquiz_ad.py   → 정지 화면(T=초,초,… 로 시각 지정)
#   AD=ad3.html(기본). 예전 화면 ad.html·ad2.html은 120 BPM 박자표(timeline.js의 cards·drops 등)가 필요해서 이 스크립트로는 못 구워요(git 기록의 11/30 이전 판 참고).
# 숫자는 굽는 순간 data/settings.json 과세환율(fx)로 계산해요: 150달러 원화값(원 미만 버림). 상품·가격은 안 써요.
# 84 BPM, 한 마디 4박 = 2.857초, 9마디 = 25.7초. 장면은 마디 첫 박에 바뀌어요. 장면표는 content/2026-12-01-reel-japanquiz/storyboard.md
# 음악은 지난 릴스들(120 BPM, Am-F-C-G, 톱니파 신스·박수·심벌)과 다르게: 느린 박, 메이저 세븐 화음의 전기 피아노, 낮은 베이스, 작은 북·림, 칼림바 가락.
import json, os, re, subprocess, sys, time, wave
import numpy as np
from scipy.signal import butter, sosfilt

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_b as R

ROOT = R.ROOT
D = os.path.join(ROOT, 'content/2026-12-01-reel-japanquiz')
OUT = os.path.join(D, 'publish')
NAME = 'reel-japanquiz'
BPM, BARS = 84, 9
BEAT = 60 / BPM
BAR = 4 * BEAT
DUR = BARS * BAR
PORT = '8791'  # 8765는 다른 세션이 쓰고 있을 때가 있어요
SR = 44100


def read_numbers():
    s = json.load(open(os.path.join(ROOT, 'data/settings.json'), encoding='utf-8'))
    fx = s['fx']['usdKrw']
    m = re.search(r'\((\d{4})\.(\d{2})\.(\d{2})~(\d{2})\.(\d{2})', s['fx']['label'])
    period = f'{int(m[2])}.{int(m[3])}~{int(m[4])}.{int(m[5])}' if m else ''
    return {'fx': fx, 'fxText': f'{fx:,.2f}', 'period': period, 'k150': int(150 * fx)}


def site_shot():
    subprocess.run(['node', 'scripts/build.mjs'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', check=True)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', PORT, '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, 'dist'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        env = dict(os.environ, SHOT_PORT=PORT, NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True, shell=os.name == 'nt').stdout.strip())
        rows = json.dumps({'goods': '#panel-cart .receipt .r-row', 'fx': '#panel-cart .receipt + p'})
        subprocess.run(['node', os.path.join(ROOT, 'tools/tvc/page_clip.cjs'), '/calculator.html', os.path.join(D, 'site.png'), os.path.join(D, 'site-rows.json'),
                        '#panel-cart .receipt', '#panel-cart .receipt + p', rows, '#tab-cart'], check=True, env=env)
    finally:
        srv.terminate()


def build_tl(n):
    return {
        'bpm': BPM, 'bar': BAR, 'bars': BARS, 'dur': DUR, **n,
        'rows': json.load(open(os.path.join(D, 'site-rows.json'), encoding='utf-8')),
        'shot': list(__import__('PIL.Image', fromlist=['Image']).open(os.path.join(D, 'site.png')).size),
    }


# ── 악기(이 릴스 전용: 부드러운 소리만) ──
def tarr(sec):
    return np.arange(int(sec * SR)) / SR


def lp(sig, f):
    return sosfilt(butter(2, f, 'lowpass', fs=SR, output='sos'), sig)


def hp(sig, f):
    return sosfilt(butter(2, f, 'highpass', fs=SR, output='sos'), sig)


def epiano(freq, dur):  # 전기 피아노: 사인 + 금방 사라지는 배음, 살짝 떨림
    t = tarr(dur)
    s = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * 3 * freq * t) * np.exp(-t * 9)
    env = (1 - np.exp(-t * 120)) * np.exp(-t * 1.9) * np.minimum(1, (dur - t) / 0.08)
    return s * env * (1 + 0.07 * np.sin(2 * np.pi * 4.3 * t)) * 0.11


def subbass(freq, dur):
    t = tarr(dur)
    return (np.sin(2 * np.pi * freq * t) + 0.25 * np.sin(2 * np.pi * 2 * freq * t)) * (1 - np.exp(-t * 80)) * np.exp(-t * 2.6) * np.minimum(1, (dur - t) / 0.05) * 0.3


def softkick():
    t = tarr(0.3)
    return np.sin(2 * np.pi * (48 * t + 34 * (1 - np.exp(-t * 28)) / 28)) * np.exp(-t * 13) * 0.55


def rim(rng):
    t = tarr(0.09)
    return (lp(hp(rng.standard_normal(len(t)), 900), 3200) * 0.5 + 0.4 * np.sin(2 * np.pi * 760 * t)) * np.exp(-t * 55) * 0.2


def softhat(rng):
    t = tarr(0.06)
    return hp(rng.standard_normal(len(t)), 6500) * np.exp(-t * 75) * 0.06


def kalimba(freq, dur=0.9):
    t = tarr(dur)
    return (np.sin(2 * np.pi * freq * t) + 0.45 * np.sin(2 * np.pi * 2.76 * freq * t) * np.exp(-t * 14)) * (1 - np.exp(-t * 300)) * np.exp(-t * 5.5) * 0.14


def music(path):
    rng = np.random.default_rng(1201)
    n = int(SR * DUR)
    keys, low, drums, mel = np.zeros(n), np.zeros(n), np.zeros(n), np.zeros(n)

    def add(buf, at, sig, g=1.0):
        i = int(at * SR)
        if i < 0 or i >= n:
            return
        j = min(n, i + len(sig))
        buf[i:j] += g * sig[: j - i]

    F, Em, Dm, C, G = (174.61, 220.0, 261.63, 329.63), (164.81, 196.0, 246.94, 293.66), (146.83, 174.61, 220.0, 261.63), (130.81, 164.81, 196.0, 246.94), (196.0, 246.94, 293.66, 392.0)
    chords = [(F, 87.31), (Em, 82.41), (Dm, 73.42), (C, 65.41), (F, 87.31), (Em, 82.41), (Dm, 73.42), (G, 98.0), (C, 65.41)]
    swing = 0.035
    for b, (ch, root) in enumerate(chords):
        t0 = b * BAR
        last = b == BARS - 1
        # 화음: 첫 박에 아래에서 위로 살짝 펼쳐 치고, 둘째 박 뒤에 작게 한 번 더
        for k, f in enumerate(ch):
            add(keys, t0 + k * 0.022, epiano(f, BAR * (1.0 if last else 0.62)), 1.0)
            if not last:
                add(keys, t0 + 2.5 * BEAT + swing + k * 0.018, epiano(f, BEAT * 1.4), 0.55)
        add(low, t0, subbass(root, BEAT * (3.5 if last else 1.8)))
        if not last:
            add(low, t0 + 2.5 * BEAT + swing, subbass(root, BEAT * 1.2), 0.7)
        if b >= 1 and not last:  # 북은 둘째 마디부터 작게
            add(drums, t0, softkick()); add(drums, t0 + 2 * BEAT, softkick(), 0.8)
            add(drums, t0 + BEAT, rim(rng)); add(drums, t0 + 3 * BEAT, rim(rng))
            for h in range(8):
                add(drums, t0 + h * BEAT / 2 + (swing if h % 2 else 0), softhat(rng), 0.6 if h % 2 else 1.0)
    # 가락(칼림바): 성기게, 화면 사건에 맞춘 음만 또렷하게
    C5, D5, E5, G5, A5, C6, E6 = 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1318.5
    at = lambda bar, beat: bar * BAR + beat * BEAT
    for (bar, beat, f, g) in [(0, 2.5, E5, 0.7), (0, 3.5, G5, 0.7),
                              (1, 1, C5, 1.0), (1, 2, E5, 1.0), (1, 3, G5, 1.0),          # 보기 셋이 하나씩(둘째 박부터)
                              (2, 0, C6, 1.0), (2, 0.06, E6, 0.7),                          # 정답
                              (3, 2.5, A5, 0.7), (3, 3.5, G5, 0.7),
                              (4, 1, E5, 0.8), (4, 3, D5, 0.6),
                              (5, 2.5, D5, 0.6), (5, 3.5, E5, 0.6), (6, 2, G5, 0.7), (6, 3.5, A5, 0.6),
                              (7, 2, E5, 0.7), (7, 3.5, D5, 0.6), (8, 0, C5, 0.9), (8, 0.5, G5, 0.6), (8, 1, C6, 0.6)]:
        add(mel, at(bar, beat), kalimba(f), g)
    mix = lp(keys, 4200) * 1.0 + lp(low, 900) * 0.9 + drums * 0.85 + mel * 0.9
    mix = hp(mix, 35)
    fade = int(1.6 * SR); mix[-fade:] *= np.linspace(1, 0, fade) ** 1.5  # 끝 카드 아래로 잦아듦
    mix = np.tanh(mix * 1.05) / np.tanh(1.05)
    d = int(0.014 * SR); right = mix.copy(); right[d:] = 0.86 * mix[d:] + 0.14 * mix[:-d]
    st = np.stack([mix, right], 1); st = st / (np.abs(st).max() + 1e-9) * 0.7
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype(np.int16).tobytes())


def main():
    os.makedirs(OUT, exist_ok=True)
    n = read_numbers()
    print('숫자', n)
    site_shot()
    TL = build_tl(n)
    with open(os.path.join(D, 'timeline.js'), 'w', encoding='utf-8') as f:
        f.write('window.TL=' + json.dumps(TL, ensure_ascii=False) + ';\n')
    r = ['node', os.path.join(ROOT, 'tools/tvc/render_html.mjs'), os.path.join(D, os.environ.get('AD', 'ad3.html'))]
    mp4 = os.path.join(OUT, NAME + '.mp4')
    if os.environ.get('STILLS'):
        ts = os.environ.get('T') or ','.join(f'{b * BAR + 2.2:.2f}' for b in range(BARS))
        subprocess.run(r + [mp4, '--stills', ts], check=True)
        return
    snd = os.path.join(OUT, 'music.wav')
    music(snd)
    subprocess.run(r + [mp4, '--음악', snd, '--sub', os.environ.get('SUB', '4'), '--dur', str(DUR)], check=True)


if __name__ == '__main__':
    main()
