# 곡의 빠르기(BPM)·박 위치·마디별 세기를 재는 도구 (librosa 없이 numpy·scipy만). 11/30 매니저.
#   python -I tools/tvc/beat_scan.py <곡.mp3> [--json 결과.json]
# 방법: ffmpeg로 모노 22.05kHz로 풀기 → 짧은 구간 스펙트럼의 '늘어난 양'(온셋 세기) → 자기상관으로 박 간격 → 빗 모양 맞춤으로 박 위치.
# 출력: bpm, 첫 박 시각, 박 시각 목록, 4박(마디)마다의 세기와 낮은 소리 세기 → 어디서 곡이 커지는지(드롭) 보고 영상 시작점을 정해요.
import json, subprocess, sys
import numpy as np
from scipy.signal import stft

SR = 22050


def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)


def scan(path):
    x = load(path)
    hop = 256
    f, t, Z = stft(x, fs=SR, nperseg=1024, noverlap=1024 - hop, padded=False, boundary=None)
    mag = np.log1p(40 * np.abs(Z))
    flux = np.maximum(0, np.diff(mag, axis=1)).sum(axis=0)
    flux = flux - np.convolve(flux, np.ones(87) / 87, mode='same')  # 느린 변화 빼기(약 1초)
    flux = np.maximum(0, flux)
    fps = SR / hop
    # 박 간격: 70~180 BPM 사이 자기상관이 가장 큰 곳(두 배·절반 헷갈림은 100~140을 조금 선호)
    ac = np.correlate(flux, flux, mode='full')[len(flux) - 1:]
    best, bscore = None, -1
    for bpm in np.arange(70, 180.01, 0.25):
        lag = 60 / bpm * fps
        s = sum(np.interp(lag * k, np.arange(len(ac)), ac) for k in (1, 2, 4)) * (1.15 if 95 <= bpm <= 135 else 1.0)
        if s > bscore:
            best, bscore = bpm, s
    period = 60 / best * fps
    # 박 위치: 간격을 고정하고 시작점을 밀어 보며 온셋 합이 가장 큰 곳
    offs = np.arange(0, period, 0.25)
    idx = lambda o: np.arange(o, len(flux) - 1, period)
    score = [np.interp(idx(o), np.arange(len(flux)), flux).sum() for o in offs]
    o = offs[int(np.argmax(score))]
    beats = idx(o) / fps
    # 박마다 세기(전체·낮은 소리)
    e = np.abs(Z) ** 2
    low = e[f < 150].sum(axis=0)
    tot = e.sum(axis=0)
    fr = lambda a, b: (int(a * fps), max(int(a * fps) + 1, int(b * fps)))
    be = [float(np.sqrt(tot[slice(*fr(beats[i], beats[i + 1]))].mean())) for i in range(len(beats) - 1)]
    bl = [float(np.sqrt(low[slice(*fr(beats[i], beats[i + 1]))].mean())) for i in range(len(beats) - 1)]
    on = [float(np.interp(b * fps, np.arange(len(flux)), flux)) for b in beats]
    return {'path': path, 'dur': len(x) / SR, 'bpm': float(best), 'first': float(beats[0]), 'beats': [round(float(b), 4) for b in beats], 'energy': be, 'low': bl, 'onset': on}


if __name__ == '__main__':
    r = scan(sys.argv[1])
    if '--json' in sys.argv:
        json.dump(r, open(sys.argv[sys.argv.index('--json') + 1], 'w'))
    be, bl = np.array(r['energy']), np.array(r['low'])
    mx, ml = be.max() + 1e-9, bl.max() + 1e-9
    print(f"{r['path']}  길이 {r['dur']:.1f}초  BPM {r['bpm']:.2f}  첫 박 {r['first']:.3f}초  박 {len(r['beats'])}개")
    # 4박씩 묶어 세기를 0~9로(전체/낮은 소리)
    row = lambda a, m: ''.join(str(min(9, int(10 * np.mean(a[i:i + 4]) / m))) for i in range(0, len(a) - 3, 4))
    print('  마디별 세기   ', row(be, mx))
    print('  마디별 낮은음 ', row(bl, ml))
