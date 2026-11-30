# 약 17초 세로 릴스 "일본 직구 면세 한도, 몇 달러일까요?" — 실제 곡 박자에 맞춘 판(11/30 운영자: "너무 루즈해, 전문가 느낌으로 깔끔하게" + "무료 음원 써도 돼")
#   python tools/tvc/japanquiz_ad.py            → content/2026-12-01-reel-japanquiz/publish/reel-japanquiz.mp4
#   STILLS=1 T=초,초,… python tools/tvc/japanquiz_ad.py   → 정지 화면
#   AD=ad4.html(기본). ad3.html(84 BPM 9마디, 차분한 판)·ad.html·ad2.html(120 BPM)은 박자표가 달라 이 스크립트로는 못 구워요(git 기록 참고).
# 숫자는 굽는 순간 data/settings.json 과세환율(fx)로 계산해요: 150달러 원화값(원 미만 버림). 상품·가격은 안 써요.
# 음악: Mixkit 무료 곡 "Midnight Funk"(Michael Ramir C., https://mixkit.co/free-stock-music/funk/ , Mixkit Stock Music Free License: 소셜 영상·온라인 광고 가능).
#   파일은 tools/tvc/music/mixkit/mixkit-1147.mp3 (저장소에는 올리지 않아요. 없으면 tools/tvc/music/README.md 주소에서 다시 받기).
#   118 BPM. 베이스가 들어오는 순간(곡의 16.27초, tools/tvc/beat_scan.py로 잼)을 정답 장면(8박)에 맞춰 곡의 12.2초부터 34박(17.3초)을 써요.
#   효과음(딸깍·휙·쿵)은 코드로 만들어 음악 아래에 작게 깔아요.
import json, os, re, subprocess, sys, time, wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_b as R

ROOT = R.ROOT
D = os.path.join(ROOT, 'content/2026-12-01-reel-japanquiz')
OUT = os.path.join(D, 'publish')
NAME = 'reel-japanquiz'
TRACK = os.path.join(ROOT, 'tools/tvc/music/mixkit/mixkit-1147.mp3')
BPM, BEATS = 118, 34
BEAT = 60 / BPM
DUR = BEATS * BEAT
DROP, DROP_BEAT = 16.27, 8          # 곡에서 베이스가 들어오는 시각 → 영상의 8박(정답)
START = DROP - DROP_BEAT * BEAT     # 곡의 이 시각이 영상 0초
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
        'bpm': BPM, 'beat': BEAT, 'beats': BEATS, 'dur': DUR, **n,
        'rows': json.load(open(os.path.join(D, 'site-rows.json'), encoding='utf-8')),
        'shot': list(__import__('PIL.Image', fromlist=['Image']).open(os.path.join(D, 'site.png')).size),
    }


def music(path):
    if not os.path.exists(TRACK):
        raise SystemExit('음원 파일이 없어요: ' + TRACK + ' (tools/tvc/music/README.md 주소에서 받아 주세요)')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{START:.4f}', '-t', f'{DUR + 0.2:.4f}', '-i', TRACK, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    n = int(SR * DUR)
    song = np.frombuffer(raw, dtype=np.float32).reshape(-1, 2).astype(np.float64)[:n]
    if len(song) < n:
        song = np.vstack([song, np.zeros((n - len(song), 2))])
    song = song / (np.abs(song).max() + 1e-9)
    fi = int(0.04 * SR); song[:fi] *= np.linspace(0, 1, fi)[:, None]
    fo = int(1.3 * SR); song[-fo:] *= (np.linspace(1, 0, fo) ** 1.6)[:, None]   # 끝 카드 아래로 잦아듦
    # 효과음(render_b의 소리 재료, 작게)
    R.N = n
    fx = np.zeros(n)
    bt = lambda b: b * BEAT
    add = lambda at, sig, g: R.add(fx, at, sig, g)
    for b in (0, 0.5, 1, 1.5, 2, 2.5):                    # 훅 단어가 찍힘
        add(bt(b), R.tick(), 0.35)
    add(bt(4) - 0.05, R.whoosh(0.28), 0.4)                # 훅이 위로
    for b in (4.5, 5, 5.5):                               # 보기 알약
        add(bt(b), R.thud(), 0.3); add(bt(b), R.tick(), 0.4)
    for b in (6, 6.5, 7, 7.25, 7.5, 7.75):                # 선택 테두리가 훑음
        add(bt(b), R.tick(), 0.5)
    add(bt(8), R.bell(1318.5), 0.45); add(bt(8), R.thud(), 0.5)   # 정답
    add(bt(10) - 0.06, R.whoosh(0.3), 0.45)               # 카드로 변신
    for k in range(7):                                    # 원화 계기판이 굴러감
        add(bt(12) + 0.08 + k * 0.07, R.tick(), 0.3)
    add(bt(16) - 0.06, R.whoosh(0.3), 0.45)               # 표 줄로 변신
    add(bt(16.5), R.thud(), 0.3)
    add(bt(20) - 0.06, R.whoosh(0.3), 0.45)
    add(bt(22), R.bell(987.77), 0.4); add(bt(22), R.thud(), 0.45)  # 150달러 선을 넘음
    add(bt(23.5), R.thud(), 0.3); add(bt(24), R.whoosh(0.3), 0.3)
    add(bt(26) - 0.06, R.whoosh(0.32), 0.45)              # 계산기 화면
    add(bt(27.5), R.tick(), 0.5)
    add(bt(30) - 0.06, R.whoosh(0.35), 0.5); add(bt(30.25), R.thud(), 0.45)   # 끝 카드
    mix = song * 0.9 + (fx * 0.5)[:, None]
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix = mix / (np.abs(mix).max() + 1e-9) * 0.82
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


def main():
    os.makedirs(OUT, exist_ok=True)
    n = read_numbers()
    print('숫자', n)
    site_shot()
    TL = build_tl(n)
    with open(os.path.join(D, 'timeline.js'), 'w', encoding='utf-8') as f:
        f.write('window.TL=' + json.dumps(TL, ensure_ascii=False) + ';\n')
    r = ['node', os.path.join(ROOT, 'tools/tvc/render_html.mjs'), os.path.join(D, os.environ.get('AD', 'ad4.html'))]
    mp4 = os.path.join(OUT, NAME + '.mp4')
    if os.environ.get('STILLS'):
        ts = os.environ.get('T') or ','.join(f'{b * BEAT + 0.3:.2f}' for b in range(0, BEATS, 2))
        subprocess.run(r + [mp4, '--stills', ts], check=True)
        return
    snd = os.path.join(OUT, 'music.wav')
    music(snd)
    subprocess.run(r + [mp4, '--음악', snd, '--sub', os.environ.get('SUB', '4'), '--dur', str(DUR)], check=True)


if __name__ == '__main__':
    main()
