# 약 17.6초 세로 릴스 "사이트 소개 1/4: 다 더해도 직구각" — 12/15(화). motion-reference.md 4-2 '밤 무대' 첫 정식 판.
#   python tools/tvc/intro_ad.py                         → content/2026-12-15-reel-intro-hubwin/publish/reel-intro-hubwin.mp4
#   STILLS=1 T=초,초,… python tools/tvc/intro_ad.py      → 정지 화면
#   DATE=12.15 python tools/tvc/intro_ad.py              → 끝 카드 꼬리표 "가격 12.15 기준"(안 주면 오늘)
# 숫자는 전부 그날 빌드 값: data/products.json + dist/live.json(빌드가 계산한 체감가·판정). 이 파일과 ad.html에 금액을 직접 적지 않아요.
#   굽기 전 조건(check_facts): 판정이 직구각 · 배송비 0원 · 세금 0원(150달러 아래) · 상품 사진 있음. 하나라도 틀리면 멈춰요(자막 문장이 그 조건에 맞춰져 있어요).
# 음악: Mixkit 무료 곡 "Pop Track 03"(Lily J, https://mixkit.co/free-stock-music/ , Mixkit Stock Music Free License, tools/tvc/music/README.md).
#   파일은 tools/tvc/music/mixkit/mixkit-729.mp3 (저장소에는 올리지 않아요). 109.05 BPM, 첫 박 0.065초(12/11 numpy로 잼).
#   곡의 둘째 마디(2.27초, 아직 조용함)를 영상 0초에 맞춰서, 곡이 제대로 들어오는 셋째 마디(4.47초)가 영상의 4박("다 더해 볼게요")이 돼요. 32박 = 17.6초.
#   효과음(딸깍·휙·쿵·종)은 코드로 만들어 화면이 바뀌는 순간에 깔아요. scipy 없이 numpy만 써요(12/11 이 PC에서 scipy DLL이 보안 정책에 막힘).
import datetime, json, os, subprocess, sys, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# 편 고르기: REEL=x3pro python tools/tvc/intro_ad.py (안 주면 12/15 허브 편). 편마다 상품·폴더·화면 글자만 달라요.
REEL = os.environ.get('REEL', 'hubwin')
TRACK = os.path.join(ROOT, 'tools/tvc/music/mixkit/mixkit-729.mp3')
BPM, BEATS = 109.05, 32
BEAT = 60 / BPM
DUR = BEATS * BEAT
START = 0.065 + 4 * BEAT            # 곡의 둘째 마디 첫 박 → 영상 0초
SR = 44100
RNG = np.random.default_rng(15)

# 화면 글자(금액 아님). 자막은 팀장 검수 뒤 고정: [시작 박, 끝 박, 첫 줄 [낱말, 박]…, 둘째 줄 [낱말, 박]…]
TEXT_HUBWIN = {
    'name': '유그린 USB-C 허브', 'sub': '7in1 · 모델 CM512', 'over': '알리', 'overFull': '알리익스프레스',
    'pill0': '알리 일반가 기준', 'shipChip': '무료 배송', 'taxChip': '150달러 아래',
    'rows': [['모델명', 'CM512'], ['구성', '7in1'], ['모델·옵션', '일치']], 'foot': '',
    'caps': [
        [0, 3.9, [['알리', 0.15], ['USB-C', 0.3], ['허브,', 0.45]], [['세금', 0.8], ['더해도', 1.0], ['쌀까?', 1.2]]],
        [4, 6.9, [['다 더해', 4.1], ['볼게요', 4.5]], [['배송비', 5.0], ['0원', 5.5]]],
        [7, 9.9, [['세금도', 7.1], ['0원', 7.5]], [['150달러', 8.0], ['아래라', 8.5]]],
        [10, 13.8, [['다', 10.1], ['더해도', 10.5]], [['알리가', 12.0], ['더 싸요', 12.5]]],
        [14, 17.8, [['같은', 14.1], ['모델끼리', 14.5]], [['비교했어요', 15.0]]],
        [18, 22.8, [['배송은', 18.1], ['1~2주', 18.5]], [['급하면', 20.0], ['쿠팡', 20.5]]],
        [23, 27.8, [['링크', 23.2], ['붙이고', 24.5]], [['바로', 25.5], ['판정', 26.0]]],
        [28, 99, [['관세까지', 28.4], ['더한', 28.8]], [['최종가,', 29.4], ['직구각', 29.9]]],
    ],
}

# 12/22 사이트 소개 2/4 "크게 싼 직구각": 에디파이어 X3 Pro (팀장 장면표 content/2026-12-22-reel-intro-x3pro/storyboard.md)
TEXT_X3PRO = {
    'name': '에디파이어 X3 Pro', 'sub': '노이즈캔슬링 무선 이어폰', 'over': '알리', 'overFull': '알리익스프레스',
    'pill0': '알리 일반가 기준', 'shipChip': '무료 배송', 'taxChip': '150달러 아래',
    'rows': [['모델명', 'X3 Pro'], ['사양', 'ANC · BT 5.4'], ['모델·옵션', '일치']], 'foot': '',
    'caps': [
        [0, 3.9, [['X3 Pro', 0.15], ['이어폰,', 0.3]], [['다', 0.8], ['더하면', 1.0], ['얼마?', 1.2]]],
        [4, 6.9, [['하나씩', 4.1], ['더해요', 4.5]], [['배송비', 5.0], ['0원', 5.5]]],
        [7, 9.9, [['세금도', 7.1], ['0원', 7.5]], [['한도', 8.0], ['150달러', 8.3], ['안', 8.6]]],
        [10, 13.8, [['다', 10.1], ['더해도', 10.5], ['그대로', 10.9]], [['알리가', 12.0], ['더 싸요', 12.5]]],
        [14, 17.8, [['X3 Pro끼리', 14.1]], [['맞춰 봤어요', 15.0]]],
        [18, 22.8, [['배송은', 18.1], ['1~3주', 18.5]], [['쿠팡은', 20.0], ['구매대행', 20.5]]],
        [23, 27.8, [['링크', 23.2], ['붙이고', 24.5]], [['바로', 25.5], ['판정', 26.0]]],
        [28, 99, [['관세까지', 28.4], ['더한', 28.8]], [['최종가,', 29.4], ['직구각', 29.9]]],
    ],
}

# 12/29 사이트 소개 3/4 "사이트가 무대": 상품 0개·가격 0개(storyboard.md). SLUG가 None이면 숫자 확인을 건너뛰어요.
TEXT_SITE = {
    'caps': [
        [0, 3.9, [['알리가', 0.15], ['쌀까,', 0.45]], [['쿠팡이', 0.8], ['쌀까?', 1.2]]],
        [4, 6.9, [['링크', 4.1], ['넣고,', 4.4]], [['같은', 5.0], ['모델', 5.25], ['고르고', 5.5]]],
        [7, 9.9, [['배송비에', 7.1], ['세금까지', 7.5]], [['쌓아', 8.0], ['보면', 8.5]]],
        [10, 13.8, [['많이', 10.1], ['싸면', 10.5]], [['직구각', 12.0]]],
        [14, 15.9, [['조금', 14.1], ['싸면', 14.4]], [['애매', 15.0]]],
        [16, 17.8, [['아니면', 16.0]], [['국내가', 16.3], ['나음', 16.6]]],
        [18, 22.8, [['20%', 18.1], ['그리고', 18.5]], [['1만 원', 19.5], ['이상', 20.0]]],
        [23, 27.8, [['국내가', 23.2], ['나으면', 23.6]], [['국내', 24.5], ['버튼', 24.8], ['먼저', 25.1]]],
        [28, 99, [['관세까지', 28.4], ['더한', 28.8]], [['최종가,', 29.4], ['직구각', 29.9]]],
    ],
}

# 2027-01-05 "관세 8%면 세금도 8%일까?": 상품 0개(storyboard.md)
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

REELS = {
    'hubwin': ('ali-ugreen-7in1-usbc-hub', 'content/2026-12-15-reel-intro-hubwin', 'reel-intro-hubwin', TEXT_HUBWIN),
    'x3pro': ('ali-edifier-x3-pro', 'content/2026-12-22-reel-intro-x3pro', 'reel-intro-x3pro', TEXT_X3PRO),
    'sitestage': (None, 'content/2026-12-29-reel-intro-sitestage', 'reel-intro-sitestage', TEXT_SITE),
    'vat188': (None, 'content/2027-01-05-reel-vat188', 'reel-vat188', TEXT_VAT),
}
SLUG, _dir, NAME, TEXT = REELS[REEL]
D = os.path.join(ROOT, _dir)
OUT = os.path.join(D, 'publish')


def facts():
    ps = json.load(open(os.path.join(ROOT, 'data/products.json'), encoding='utf-8'))
    p = [x for x in ps if x['slug'] == SLUG][0]
    live = json.load(open(os.path.join(ROOT, 'dist/live.json'), encoding='utf-8'))
    lv = live['products'][SLUG]
    price, ship, dom, total = p['priceKrw'], p.get('shipKrw') or 0, p['domesticKrw'], lv['total']
    tax = total - price - ship
    assert not p.get('hidden'), '상품이 숨김 상태예요'
    assert lv['verdict'] == 'good', f"판정이 직구각이 아니에요({lv['verdict']}) → 이 릴스는 못 써요"
    assert dom - total >= 10000 and (dom - total) / dom >= 0.2, '직구각 기준(20%·1만 원)에 못 미쳐요'
    assert ship == 0, f'배송비가 {ship}원이에요 → 자막 "배송비 0원"을 고쳐야 해요'
    assert tax == 0, f'세금이 {tax}원이에요 → 자막 "세금도 0원"을 고쳐야 해요'
    assert total / live['fx']['customs'] < 150, '물건값이 150달러를 넘어요 → 세금 자막을 고쳐야 해요'
    assert os.path.exists(os.path.join(D, 'img/product.jpg')), '상품 사진(img/product.jpg)이 없어요'
    return {'price': price, 'ship': ship, 'tax': tax, 'total': total, 'dom': dom, 'diff': dom - total,
            'checkedAt': p.get('checkedAt'), 'fx': live['fx']['customs']}


def build_tl():
    if SLUG is None:
        return dict(TEXT, beat=BEAT, beats=BEATS, dur=DUR, bpm=BPM)
    f = facts()
    date = os.environ.get('DATE') or datetime.date.today().strftime('%m.%d')
    tl = dict(TEXT, beat=BEAT, beats=BEATS, dur=DUR, bpm=BPM, date=date, **f)
    tl['diffChip'] = f"쿠팡보다 {f['diff']:,}원 쌈"
    return tl


# ---------- 소리(numpy만) ----------
def tarr(sec):
    return np.arange(int(sec * SR)) / SR


def band(sig, lo, hi):
    F = np.fft.rfft(sig); fr = np.fft.rfftfreq(len(sig), 1 / SR)
    F[(fr < lo) | (fr > hi)] = 0
    return np.fft.irfft(F, len(sig))


def tick():
    tt = tarr(0.05)
    return np.sin(2 * np.pi * 1500 * tt) * np.exp(-tt * 80) * 0.35


def whoosh(dur=0.3):
    tt = tarr(dur)
    return band(RNG.standard_normal(len(tt)), 400, 5000) * np.sin(np.pi * tt / dur) ** 2 * 0.55


def thud():
    tt = tarr(0.3)
    s = np.sin(2 * np.pi * np.cumsum(55 + 160 * np.exp(-tt * 22)) / SR) * np.exp(-tt * 12)
    s += band(RNG.standard_normal(len(tt)), 20, 1800) * np.exp(-tt * 40) * 0.5
    return np.tanh(s * 1.4)


def bell(f):
    tt = tarr(0.7)
    return (np.sin(2 * np.pi * f * tt) + 0.4 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt * 6)) * np.exp(-tt * 5) * 0.25


def pluck(f, dur=0.14):
    tt = tarr(dur)
    return sum(np.sin(2 * np.pi * f * k * tt) / k for k in range(1, 6)) * np.exp(-tt * 18) * 0.25


# 효과음이 깔리는 박(화면이 바뀌는 순간). sync_check 때도 이 목록을 써요.
CUTS = [0, 1, 1.25, 4, 5, 7, 8, 10, 10.6, 12, 14, 15, 15.5, 16, 18, 19, 20, 23, 24.5, 26, 28, 28.8]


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
    fo = int(1.3 * SR); song[-fo:] *= (np.linspace(1, 0, fo) ** 1.6)[:, None]     # 끝 카드 아래로 잦아듦
    fx = np.zeros(n)
    bt = lambda b: b * BEAT

    def add(at, sig, g):
        i = int(at * SR)
        if 0 <= i < n:
            j = min(n, i + len(sig)); fx[i:j] += g * sig[: j - i]

    add(0.05, whoosh(0.3), 0.4); add(bt(0.2), thud(), 0.35)                 # 카드가 올라옴
    for b in (0.15, 0.3, 0.45, 0.8, 1.0, 1.2):                               # 훅 낱말
        add(bt(b), tick(), 0.4)
    add(bt(1.0), pluck(392), 0.5); add(bt(1.25), pluck(523.25), 0.5)        # 막대 둘이 자람
    for b in (2.6, 3.0, 3.33, 3.66):                                        # 선택 테두리가 영수증을 훑음
        add(bt(b), tick(), 0.5)
    for b, f in ((5, 659.25), (8, 783.99)):                                 # +0 블록이 닿고 물음표가 값으로
        add(bt(b - 0.9), whoosh(0.4), 0.3); add(bt(b), thud(), 0.45); add(bt(b), pluck(f, 0.2), 0.6)
    for b in (4, 7, 10):                                                    # 다음 줄로
        add(bt(b), tick(), 0.55)
    add(bt(10.6), pluck(987.77, 0.25), 0.6)                                 # 합계
    add(bt(11.2), whoosh(0.35), 0.35)                                       # 차이 화살표
    add(bt(12), bell(1318.5), 0.55); add(bt(12), thud(), 0.7)               # 판정 도장
    add(bt(14) - 0.06, whoosh(0.3), 0.45)                                   # 같은 제품 확인
    for k, b in enumerate((15, 15.5, 16)):                                  # 체크 셋
        add(bt(b), tick(), 0.6); add(bt(b), pluck(659.25 * 2 ** (k * 2 / 12), 0.14), 0.45)
    add(bt(18) - 0.06, whoosh(0.3), 0.45); add(bt(18.1), thud(), 0.3); add(bt(18.5), thud(), 0.25)   # 버튼 둘
    add(bt(19), tick(), 0.7); add(bt(20), pluck(880, 0.18), 0.45)           # 눌림 · 쿠팡 버튼 빛
    add(bt(23) - 0.06, whoosh(0.32), 0.45)                                  # 홈 입력창
    add(bt(24.5), thud(), 0.35); add(bt(24.5), tick(), 0.6)                 # 링크 붙여넣기
    add(bt(26), thud(), 0.5); add(bt(26.2), bell(987.77), 0.3)              # 판정하기 눌림
    add(bt(28) - 0.06, whoosh(0.38), 0.5); add(bt(28.3), thud(), 0.5)       # 끝 카드
    add(bt(28.8), pluck(523.25, 0.25), 0.4); add(bt(29.4), tick(), 0.4); add(bt(29.9), tick(), 0.4)
    mix = song * 0.9 + (fx * 0.5)[:, None]
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix = mix / (np.abs(mix).max() + 1e-9) * 0.82
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


def main():
    os.makedirs(OUT, exist_ok=True)
    tl = build_tl()
    with open(os.path.join(D, 'timeline.js'), 'w', encoding='utf-8') as f:
        f.write('window.TL=' + json.dumps(tl, ensure_ascii=False) + ';\n')
    if SLUG:
        print('숫자', {k: tl[k] for k in ('price', 'ship', 'tax', 'total', 'dom', 'diff', 'date', 'checkedAt')})
    env = dict(os.environ, NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True, shell=os.name == 'nt').stdout.strip())
    r = ['node', os.path.join(ROOT, 'tools/tvc/render_html.mjs'), os.path.join(D, 'ad.html')]
    mp4 = os.path.join(OUT, NAME + '.mp4')
    if os.environ.get('STILLS'):
        ts = os.environ.get('T') or ','.join(f'{b * BEAT + 0.3:.2f}' for b in range(0, BEATS, 2))
        subprocess.run(r + [mp4, '--stills', ts], check=True, env=env)
        return
    snd = os.path.join(OUT, 'music.wav')
    music(snd)
    subprocess.run(r + [mp4, '--음악', snd, '--sub', os.environ.get('SUB', '4'), '--dur', str(DUR)], check=True, env=env)


if __name__ == '__main__':
    main()
