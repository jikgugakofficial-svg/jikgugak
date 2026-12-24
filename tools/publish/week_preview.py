# 다음 주 홍보 묶음 미리보기 한 장(운영자가 한 번 보고 "게시해") — 2026-12-11 매니저, 12/21 이번 주 값으로
#   python -I tools/publish/week_preview.py   → content/_plans/<월요일>-preview/index.html (영상도 이 파일 안에 넣어서 한 파일로 보내요)
# 글은 각 폴더의 draft.md / blog.md / caption.md 에서 그대로 읽어요(이 파일에 본문을 다시 적지 않아요).
# 매주 바꾸는 곳은 아래 WEEK · CHANGED · DAYS · CHECKS 뿐.
import base64, html, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
C = os.path.join(ROOT, 'content')
OUT = os.path.join(C, '_plans', '2026-12-28-preview')
WEEK = '12/28(월)~1/1(금)'
CHANGED = [
    '스레드와 릴스는 검수와 확인이 끝나서 예약돼 있어요. 멈추고 싶은 글이 있으면 "○○ 쉬어"라고 하시면 돼요.',
    '블로그는 2편이에요. 화요일에 면세 한도 1달러 글(N19), 목요일에 과세환율 12주 글(N20)이에요. 아이허브 배송비 글(N18)은 4만 원 미만 배송비 6,000원을 결제 화면에서 아직 확인하지 못해 보류했어요.',
    '화요일 릴스는 사이트 소개 3/4이에요. 실제 화면을 찍은 게 아니라 사이트 글자를 옮긴 카드이고, 상품과 가격이 없어요. 막대 높이는 예시예요.',
    '1/1 새해 스레드는 숫자 없는 질문 글이에요.',
]
DAYS = [
    ('12/28 월', [('thread', '2026-12-28-th-calc-basis', '스레드 · 11:22 자동')]),
    ('12/29 화', [('blog', '2026-12-29-naver-over-limit-all-tax', '블로그 N19 · 10:15쯤 키트를 드리면 대표님이 직접'), ('thread', '2026-12-29-th-address-lines', '스레드 · 11:22 자동'), ('reel', '2026-12-29-reel-intro-sitestage', '릴스 · 12:25 자동 · 사이트 소개 3/4')]),
    ('12/30 수', [('thread', '2026-12-30-th-domestic-filter', '스레드 · 11:22 자동')]),
    ('12/31 목', [('blog', '2026-12-31-naver-weekly-customs-rate', '블로그 N20 · 10:15쯤 키트를 드리면 대표님이 직접'), ('thread', '2026-12-31-th-sale-calendar', '스레드 · 11:22 자동')]),
    ('1/1 금', [('thread', '2027-01-01-th-newyear', '스레드 · 11:22 자동')]),
]
CHECKS = [
    '12/29 아침: 관세청 예상세액 조회 화면의 인용 문구가 그대로인지 보고 블로그 키트를 드려요.',
    '12/29 11:40 전: 새 홈이 열리고 붙여넣기 판정이 되는지 봐요. 쿠팡 검색이 멈춰 있으면 릴스를 쉬어요.',
    '12/31: 세일 캘린더에 예상 일정이 남아 있는지 봐요.',
]

esc = html.escape


def inline(s):
    s = esc(s)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'`(.+?)`', r'<code>\1</code>', s)
    return re.sub(r'(https?://[^\s<]+)', r'<span class="url">\1</span>', s)


def md(text):
    out, lines, i = [], text.strip('\n').split('\n'), 0
    while i < len(lines):
        ln = lines[i].rstrip()
        if not ln:
            i += 1; continue
        if ln.startswith('## '):
            out.append(f'<h4>{inline(ln[3:])}</h4>'); i += 1
        elif ln.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                rows.append([c.strip() for c in lines[i].strip().strip('|').split('|')]); i += 1
            body = [r for r in rows if not all(re.fullmatch(r':?-+:?', c) for c in r)]
            t = '<div class="tw"><table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in body[0]) + '</tr></thead><tbody>'
            t += ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in body[1:]) + '</tbody></table></div>'
            out.append(t)
        elif re.match(r'^(- |\d+\. )', ln):
            tag = 'ul' if ln.startswith('- ') else 'ol'
            items = []
            while i < len(lines) and re.match(r'^(- |\d+\. )', lines[i]):
                items.append(re.sub(r'^(- |\d+\. )', '', lines[i].rstrip())); i += 1
            out.append(f'<{tag}>' + ''.join(f'<li>{inline(x)}</li>' for x in items) + f'</{tag}>')
        elif ln.startswith('[이미지'):
            out.append(f'<p class="note">{inline(ln)}</p>'); i += 1
        else:
            out.append(f'<p>{inline(ln)}</p>'); i += 1
    return '\n'.join(out)


def read(*p):
    return open(os.path.join(C, *p), encoding='utf-8').read().replace('\r\n', '\n')


def verdict(folder):
    try:
        r = read(folder, 'review.md')
    except FileNotFoundError:
        return ('검수 전', 'warn')
    m = re.search(r'^## 최종 판정: *(.+)$', r, re.M)
    head = m.group(1) if m else r[:900]
    if '불가' in head:
        return ('게시 불가', 'bad')
    if '조건부' in head:
        return ('조건부 통과(게시 날 확인 뒤)', 'warn')
    return ('팀장 검수 통과', 'ok')


def thread(folder):
    t = read(folder, 'draft.md')
    body = t.split('\n## 본문\n', 1)[1].split('\n## ', 1)[0].strip()
    n = len(body)
    paras = ''.join(f'<p>{inline(p)}</p>' for p in body.split('\n\n'))
    return f'<div class="post">{paras}</div><p class="meta">{n}자 · 링크 없음(프로필 링크로)</p>'


def blog(folder):
    t = read(folder, 'blog.md')
    titles = re.findall(r'^\d+\. (.+)$', t.split('## 제목 후보', 1)[1].split('\n---', 1)[0], re.M)
    rec = re.search(r'^추천: (\d+)', t, re.M)
    title = titles[int(rec.group(1)) - 1] if rec else titles[0]
    body = t.split('\n## 본문\n', 1)[1].split('\n---\n', 1)[0]
    parts = body.strip().split('\n\n', 2)
    lead = md('\n\n'.join(parts[:2]))
    rest = md(parts[2]) if len(parts) > 2 else ''
    n = len(re.sub(r'\s', '', body))
    return (f'<h3 class="bt">{esc(title)}</h3><div class="post">{lead}'
            f'<details><summary>본문 끝까지 펼치기</summary>{rest}</details></div>'
            f'<p class="meta">공백 빼고 약 {n:,}자 · 사진 {len(set(re.findall(r"img/\d+", body)))}장 · 게시 날 아침에 키트로 드려요</p>')


def reel(folder):
    cap = read(folder, 'caption.md').split('\n---', 1)[0].strip()
    name = folder.split('-', 3)[3]
    src = os.path.join(C, folder, 'publish', name + '.mp4')
    video = base64.b64encode(open(src, 'rb').read()).decode()
    paras = ''.join(f'<p>{inline(p).replace(chr(10), "<br>")}</p>' for p in cap.split('\n\n'))
    return (f'<div class="reelbox"><video controls playsinline preload="metadata" src="data:video/mp4;base64,{video}"></video>'
            f'<div><p class="lbl">캡션</p><div class="post">{paras}</div></div></div>'
            f'<p class="meta">17.6초 · 소리 있음(무료 음원 + 효과음)</p>')


def main():
    os.makedirs(OUT, exist_ok=True)
    kinds = {'thread': thread, 'blog': blog, 'reel': reel}
    secs, count = [], {'thread': 0, 'blog': 0, 'reel': 0}
    for day, items in DAYS:
        cards = []
        for kind, folder, label in items:
            count[kind] += 1
            v, cls = verdict(folder)
            cards.append(f'<article class="card {kind}"><header><span class="kind">{esc(label)}</span><span class="pill {cls}">{v}</span></header>{kinds[kind](folder)}</article>')
        secs.append(f'<section><h2>{day}</h2><div class="stack">{"".join(cards)}</div></section>')
    page = TEMPLATE.replace('{{WEEK}}', WEEK).replace('{{COUNT}}', f"스레드 {count['thread']} · 릴스 {count['reel']} · 블로그 {count['blog']}") \
        .replace('{{CHANGED}}', ''.join(f'<li>{esc(x)}</li>' for x in CHANGED)).replace('{{CHECKS}}', ''.join(f'<li>{esc(x)}</li>' for x in CHECKS)) \
        .replace('{{DAYS}}', '\n'.join(secs))
    with open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(page)
    print('미리보기', os.path.join(OUT, 'index.html'), count)


TEMPLATE = '''<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>직구각 다음 주 게시 미리보기</title>
<meta name="claude:search" content="직구각의 이번 주 홍보 글 묶음을 한 번에 훑어보는 미리보기 페이지예요. 요일별로 스레드 글, 블로그 글, 릴스 영상과 캡션이 실제 게시될 문장 그대로 들어 있고, 팀장 검수 결과가 글마다 표시돼요. 주간 콘텐츠 승인용 검토 문서예요.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap">
<style>
:root{ /* 한 줄 흐름: 요약 → 바뀐 것 → 요일별 카드(글 그대로) → 게시 날 확인 */
  --bg:#F4F5F8; --surface:#FFFFFF; --ink:#141A2E; --muted:#5C6582; --line:#DCE0EA; --accent:#C7380F; --navy:#1E2C5C;
  --ok:#1F7A4D; --warn:#9A6200; --bad:#B3261E; --body:"IBM Plex Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;
}
@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){ color-scheme:dark;
  --bg:#0E1322; --surface:#171E33; --ink:#E9ECF5; --muted:#9BA5C2; --line:#2A3352; --accent:#FF8A5C; --navy:#AFC0F7; --ok:#6FD6A2; --warn:#F2C26B; --bad:#FF9A91; } }
:root[data-theme="dark"]{ color-scheme:dark;
  --bg:#0E1322; --surface:#171E33; --ink:#E9ECF5; --muted:#9BA5C2; --line:#2A3352; --accent:#FF8A5C; --navy:#AFC0F7; --ok:#6FD6A2; --warn:#F2C26B; --bad:#FF9A91; }
*{box-sizing:border-box}
html,body{margin:0}
body{background:var(--bg);color:var(--ink);font-family:var(--body);font-size:16px;line-height:1.7;word-break:keep-all;overflow-wrap:anywhere}
main{max-width:760px;margin:0 auto;padding:32px 16px 72px;display:flex;flex-direction:column;gap:28px}
h1{font-size:28px;line-height:1.3;margin:0;font-weight:700;letter-spacing:-.5px;text-wrap:balance}
h2{font-size:15px;margin:0 0 10px;font-weight:700;color:var(--navy);letter-spacing:.5px}
h3{font-size:15px;margin:0 0 8px;font-weight:700}
h3.bt{font-size:19px;line-height:1.45;margin:0 0 12px;text-wrap:balance}
h4{font-size:16px;margin:22px 0 6px;font-weight:700}
p{margin:0 0 12px} ul,ol{margin:0 0 12px;padding-left:22px} li{margin:0 0 6px}
.sub{color:var(--muted);margin:8px 0 0}
.box{background:var(--surface);border:1px solid var(--line);border-left:4px solid var(--accent);border-radius:10px;padding:16px 18px}
.box ul{margin:0}
.stack{display:flex;flex-direction:column;gap:14px}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:16px 18px}
.card header{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;margin-bottom:12px}
.kind{font-size:14px;font-weight:600;color:var(--muted)}
.pill{font-size:13px;font-weight:600;border:1px solid currentColor;border-radius:999px;padding:1px 10px}
.pill.ok{color:var(--ok)} .pill.warn{color:var(--warn)} .pill.bad{color:var(--bad)}
.post{border-left:3px solid var(--line);padding-left:14px}
.post p:last-child{margin-bottom:0}
.meta,.note,.lbl{font-size:13.5px;color:var(--muted);margin:10px 0 0}
.lbl{margin:0 0 6px;font-weight:600}
.url{color:var(--muted);font-size:13.5px}
code{font-family:inherit;background:var(--bg);border-radius:4px;padding:0 4px}
details{margin-top:8px} summary{cursor:pointer;color:var(--accent);font-weight:600;padding:6px 0}
summary:focus-visible, video:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.tw{overflow-x:auto;margin:0 0 12px} table{border-collapse:collapse;font-size:14.5px;min-width:100%}
th,td{border:1px solid var(--line);padding:6px 10px;text-align:left;vertical-align:top} th{background:var(--bg);font-weight:600}
.reelbox{display:grid;grid-template-columns:minmax(0,240px) minmax(0,1fr);gap:18px;align-items:start}
.reelbox video{width:100%;aspect-ratio:9/16;border-radius:12px;background:#0A1024;display:block}
@media (max-width:560px){ .reelbox{grid-template-columns:1fr} .reelbox video{max-width:280px} }
</style></head>
<body><main>
<header>
  <h1>{{WEEK}} 게시 미리보기</h1>
  <p class="sub">{{COUNT}}. 아래 문장이 그대로 올라가요. 스레드와 릴스는 예약된 시각에 자동으로 올라가고, 블로그는 올릴 날 아침에 키트로 드려요.</p>
</header>
<section class="box"><h3>먼저 볼 것</h3><ul>{{CHANGED}}</ul></section>
{{DAYS}}
<section class="box"><h3>게시 날 아침에 매니저가 확인하는 것</h3><ul>{{CHECKS}}</ul></section>
</main></body></html>
'''

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
