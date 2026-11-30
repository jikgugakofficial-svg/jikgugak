# 릴스에 쓰는 무료 음원 (11/30 운영자 "무료 음원 써도 돼")

음원 파일(mp3)은 저장소에 올리지 않아요(`.gitignore`). 곡만 따로 다시 나눠 주는 일이 되지 않게 하려는 거예요. 굽는 PC의 `tools/tvc/music/mixkit/`에 파일이 없으면 아래 주소에서 다시 받아요.

## 이용 조건 (2026-11-30 매니저가 https://mixkit.co/license/ 의 'Stock Music Free License'를 브라우저로 확인)
- 상업·비상업 프로젝트에 무료. **소셜 미디어 영상 게시물, 온라인 마케팅 광고, 유튜브 영상, 팟캐스트: 허용.**
- 안 되는 것: CD·DVD, TV·라디오 방송, 비디오 게임. **곡을 리믹스하거나 음악만 있는 트랙에 넣는 것, 내 것이라고 주장하는 것, 권리 관리 서비스에 등록하는 것.**
- 영상에 효과음을 얹어 쓰는 건 괜찮아요(음악만 따로 내놓지 않음). 출처 표기는 조건에 없어요.
- 유튜브 등에서 저작권 알림이 오면 team@mixkit.co 로 내용을 보내라고 적혀 있어요(인스타에서 알림이 오면 운영자에게 알리고 그 곡은 쓰지 않아요).
- 조건이 바뀔 수 있으니 새 곡을 받을 때마다 위 주소를 다시 확인하고 날짜를 적어요.

## 받은 곡 (박자는 `python -I tools/tvc/beat_scan.py <파일>`로 잼)
| 파일 | 곡 · 만든 사람 | 분류(사이트 표기) | 길이 | 빠르기 | 쓰기 좋은 곳 | 쓴 릴스 |
| --- | --- | --- | --- | --- | --- | --- |
| mixkit-1147.mp3 | Midnight Funk · Michael Ramir C. | Funk · Pop · Motivating | 1:47 | 118 BPM | 조용한 도입(0~16.2초) 뒤 **16.27초에 베이스가 들어옴** → 정답·판정 순간에 맞추기 좋음 | 12/1 일본 한도 퀴즈(곡의 12.2~29.5초) |
| mixkit-474.mp3 | What About Action? · Diego Nava | House · Dance-Pop | 1:57 | 121 BPM | 처음부터 센 박, 가운데 조용한 구간 뒤 다시 커짐(마디 31쯤) | 아직 안 씀 |
| mixkit-729.mp3 | Pop Track 03 · Lily J | Electronic | 1:37 | 약 109 BPM | 2마디째부터 고르게 센 박 | 아직 안 씀 |
| mixkit-1167.mp3 | Close Up · Michael Ramir C. | Corporate Music | 1:35 | 105 BPM | 차분한 박, 뒤로 갈수록 커짐 | 아직 안 씀 |

받는 주소: `https://assets.mixkit.co/music/<번호>/<번호>.mp3` (예: 1147). 곡 목록 https://mixkit.co/free-stock-music/

## 쓰는 법
1. 곡을 고르고 `beat_scan.py`로 빠르기와 마디별 세기를 봐요(숫자가 갑자기 커지는 곳이 곡이 커지는 순간).
2. 그 순간을 영상의 큰 사건(정답·판정)에 맞춰 곡의 시작 시각을 정해요(본보기 `tools/tvc/japanquiz_ad.py`의 DROP·START).
3. 릴스마다 다른 곡을 쓰고, 위 표 '쓴 릴스' 칸에 적어요. 같은 곡을 연달아 쓰지 않아요.
