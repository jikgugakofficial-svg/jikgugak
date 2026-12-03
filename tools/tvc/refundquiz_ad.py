# 약 17초 세로 릴스 "반품 관세 환급, 6개월은 어느 날부터?" — 12/8(화) 퀴즈. 12/1 일본 한도 퀴즈(japanquiz_ad.py, ad4)와 같은 기준(실제 곡 박자, 한 모양이 변신).
#   python tools/tvc/refundquiz_ad.py            → content/2026-12-08-reel-refundquiz/publish/reel-refundquiz.mp4
#   STILLS=1 T=초,초,… python tools/tvc/refundquiz_ad.py   → 정지 화면
# 숫자는 6개월·125뿐: 관세청 해외직구물품 관세환급 안내(cntntsId=828, 매니저 12/3 원문 확인) = 가이드 content/guides/overseas-return-duty-refund.md.
#   굽기 전에 가이드 문장이 그대로인지 확인하고, 다르면 멈춰요. 상품·가격·환율 없음(사진 칸 없음).
# 음악: Mixkit 무료 곡 "What About Action?"(Diego Nava, https://mixkit.co/free-stock-music/ , Mixkit Stock Music Free License: 소셜 영상·온라인 광고 가능, tools/tvc/music/README.md).
#   파일은 tools/tvc/music/mixkit/mixkit-474.mp3 (저장소에는 올리지 않아요).
#   121 BPM. 조용한 구간 뒤 다시 커지는 순간(곡의 63.69초 = 128번째 박, tools/tvc/beat_scan.py로 잼)을 정답 장면(8박)에 맞춰 곡의 59.72초부터 34박(16.9초)을 써요.
#   효과음(딸깍·휙·쿵)은 코드로 만들어 음악 아래에 작게 깔아요.
import json, os, subprocess, sys, time, wave
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render_b as R

ROOT = R.ROOT
D = os.path.join(ROOT, 'content/2026-12-08-reel-refundquiz')
OUT = os.path.join(D, 'publish')
NAME = 'reel-refundquiz'
TRACK = os.path.join(ROOT, 'tools/tvc/music/mixkit/mixkit-474.mp3')
BPM, BEATS = 121, 34
BEAT = 60 / BPM
DUR = BEATS * BEAT
DROP, DROP_BEAT = 63.686, 8         # 곡이 다시 커지는 시각 → 영상의 8박(정답)
START = DROP - DROP_BEAT * BEAT     # 곡의 이 시각이 영상 0초
PORT = '8794'
SR = 44100
GUIDE = 'overseas-return-duty-refund'


def check_facts():
    g = open(os.path.join(ROOT, 'content/guides', GUIDE + '.md'), encoding='utf-8').read()
    for must in ('수입신고 수리일부터 6개월', '세금을 낸 날이 아니라', '부가세는 관세청(125)', '조건을 맞추면 환급 대상'):
        assert must in g, f'가이드 문장이 바뀌었어요: "{must}" → 영상 글자를 다시 맞춰야 해요'
    assert 'status: live' in g, '가이드가 공개 상태가 아니에요'


def site_shot():
    subprocess.run(['node', 'scripts/build.mjs'], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', errors='replace', check=True)
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', PORT, '--bind', '127.0.0.1'], cwd=os.path.join(ROOT, 'dist'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1)
        env = dict(os.environ, SHOT_PORT=PORT, REMOVE='.guide-h1 + p.muted', NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True, shell=os.name == 'nt').stdout.strip())
        rows = json.dumps({'vat': 'article table tbody tr:nth-child(2)', 'duty': 'article table tbody tr:nth-child(1)'})
        subprocess.run(['node', os.path.join(ROOT, 'tools/tvc/page_clip.cjs'), f'/guide/{GUIDE}.html', os.path.join(D, 'site.png'), os.path.join(D, 'site-rows.json'),
                        'h1.guide-h1', 'article table', rows], check=True, env=env)
    finally:
        srv.terminate()


def build_tl():
    rows = json.load(open(os.path.join(D, 'site-rows.json'), encoding='utf-8'))
    assert 'vat' in rows, '가이드 표에서 부가세 줄을 못 찾았어요'
    return {
        'bpm': BPM, 'beat': BEAT, 'beats': BEATS, 'dur': DUR,
        'rows': rows,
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
    R.N = n
    fx = np.zeros(n)
    bt = lambda b: b * BEAT
    add = lambda at, sig, g: R.add(fx, at, sig, g)
    for b in (0, 0.5, 1, 1.5, 2, 2.5, 3):                 # 훅 단어가 찍힘
        add(bt(b), R.tick(), 0.35)
    add(bt(4) - 0.05, R.whoosh(0.28), 0.4)                # 훅이 위로
    for b in (4.5, 5, 5.5):                               # 보기 알약
        add(bt(b), R.thud(), 0.3); add(bt(b), R.tick(), 0.4)
    for b in (6, 6.5, 7, 7.25, 7.5, 7.75):                # 선택 테두리가 훑음
        add(bt(b), R.tick(), 0.5)
    add(bt(8), R.bell(1318.5), 0.45); add(bt(8), R.thud(), 0.5)   # 정답
    add(bt(10) - 0.06, R.whoosh(0.3), 0.45)               # 달력 카드로 변신
    for b in (12, 12.5):                                  # 아닌 보기 둘
        add(bt(b), R.thud(), 0.3)
    for b in (13, 13.5):                                  # 줄이 그어짐
        add(bt(b) - 0.03, R.whoosh(0.18), 0.35)
    for k, b in enumerate((16.5, 17, 17.5, 18, 18.5, 19)):   # 달력 장이 넘어감
        add(bt(b), R.tick(), 0.55); add(bt(b), R.pluck(523.25 * 2 ** (k / 12), 0.12), 0.25)
    add(bt(22) - 0.06, R.whoosh(0.3), 0.4)
    add(bt(22), R.bell(987.77), 0.4); add(bt(22), R.thud(), 0.5)  # 관세 환급 대상
    add(bt(26) - 0.06, R.whoosh(0.32), 0.45)              # 가이드 화면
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
    check_facts()
    site_shot()
    TL = build_tl()
    with open(os.path.join(D, 'timeline.js'), 'w', encoding='utf-8') as f:
        f.write('window.TL=' + json.dumps(TL, ensure_ascii=False) + ';\n')
    r = ['node', os.path.join(ROOT, 'tools/tvc/render_html.mjs'), os.path.join(D, 'ad.html')]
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
