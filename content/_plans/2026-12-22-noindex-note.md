# 법정 자료(12/23): 아마존 36쪽을 구글 색인에서 빼는 시험

2026-12-22 seo-strategist · 제안만(코드·data 안 고침) · 36쪽 = 공개 35 + 숨김 1(이미 noindex)

**추천: 지금은 빼지 않기.** 색인이 늘어난다는 공식 근거가 없고, 11/30 색인 11쪽 중 아마존은 1쪽(T7 Shield)뿐이었어요(지금 10쪽의 구성은 모름).
**뒤집히는 조건: 다음 판단일에도 색인이 10쪽 이하이고, 아마존 쪽의 검색 방문·구매 클릭이 0이면 A안으로 시험해요.**

## ①② 방법과 되돌리기 (`scripts/build.mjs`)
| | A. 구글에만 noindex | B. 사이트맵에서만 빼기 |
|---|---|---|
| 고칠 곳 | `layout()` 195줄 옆에 `<meta name="googlebot" content="noindex">` 조건 1줄, `pageProduct` 690줄에서 `p.store === 'amazon'`이면 켜기 | 1310줄 `smap`의 `items`에서 amazon 제외 |
| 색인에서 빠지나 | 구글이 다시 읽으면 빠짐[1] | 보장 안 됨(안 뺀 것과 비슷할 수 있음). 사이트맵은 발견을 돕는 것이고 색인을 보장하지 않음[3] |
| 걸리는 시간 | 다시 읽기까지 "몇 달"이 걸릴 수 있음[1] | 정해진 문서 문장 없음 |
| 되돌리기 | 줄 삭제 후 push(배포 자동). 다시 읽기 "며칠~몇 주"[4], **다시 실린다는 보장 없음** | 한 줄 되돌려 push |

- A를 할 때는 robots.txt로 막지 않아요(막으면 noindex를 못 읽음)[1]. 다시 읽히도록 사이트맵에는 남겨요. `googlebot` 이름은 구글이 지원하는 지정 방식이에요[2].
- 36쪽을 한꺼번에 빼면 비교할 대상이 없어, 색인 수가 변해도 원인을 가르기 어려워요.

## ③ 구글이 실제로 한 말
- 코어 업데이트 문서: "Deleting content is a last resort" / (검색 엔진용으로 만든 섹션이라면) "deleting the unhelpful content can help the good content on your site perform better."[5] **삭제와 '성과' 얘기이고, noindex나 색인 쪽수 얘기가 아니에요.**
- 2022 블로그: "removing unhelpful content could help the rankings of your other content." 구글이 "오래됐을 수 있음" 표시를 붙인 글이고, 순위 얘기예요[6].
- 도움말 콘텐츠 문서는 순위에 좋을 거라 믿고 옛 글을 많이 지우는 것을 경고 항목으로 둬요[7].
- 크롤링 예산: "Don't use noindex"(읽고 나서 버리므로 크롤링 시간 낭비). 대상은 100만 쪽, 1만 쪽 이상, 또는 '발견됨, 색인 안 됨' 비중이 큰 사이트[8]. 우리는 11/30에 그 항목이 36개였지만 noindex로는 크롤링이 절약되지 않아요.
- **"얇은 페이지를 빼면 나머지의 색인 수가 늘어난다"는 문장: 확인한 문서에는 근거 없음.**

## ④ 다른 검색·AI
- A(`googlebot`): 구글 전용 지정이라 네이버·빙·ChatGPT용 지시는 아니에요. 네이버·빙이 이 태그를 무시한다는 자체 문서는 확인 못 했어요.
- `name="robots"`로 잘못 넣으면 빙에서도 빠져요("noindex: Prevents a page from being indexed"[9]). 네이버(공식 문서 못 읽음)·ChatGPT(OpenAI 문서에 noindex 언급 못 찾음[10])는 영향 확인 못 함. **이 방식은 쓰지 않기를 권해요.**
- B: 빙·네이버의 발견도 약해질 수 있어요(추정). 매일 IndexNow 알림이 사이트맵을 쓰므로 아마존 쪽이 알림에서 빠져요.
- 최근 30일: 방문 ChatGPT 27 · 네이버 3 · 빙 2, 아마존 구매 클릭 2(그중 아마존 쪽 착지 방문 수는 모름).
- 노출이 있던 17쪽(3개월 노출 94 · 클릭 2): A를 하면 구글에서는 이 노출·클릭도 포기해요. 어느 17쪽인지는 이 자료에 없어요.

## ⑤ 아이허브 26쪽
**같이 넣지 않기.** 11/30 색인 상품 9쪽 중 5쪽이 아이허브였고(숨긴 1쪽 포함), 26 중 3은 이미 noindex예요. 공개 23쪽에는 가격 변동 기록도 생겼어요(12/2 때의 '기록 없음'과 다름).

## 실행 전에 확인할 것(운영자 화면 1분)
서치 콘솔 '색인 생성된 페이지' 10개 주소 중 아마존이 몇 개인지.

[1] https://developers.google.com/search/docs/crawling-indexing/block-indexing
[2] https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
[3] https://developers.google.com/search/docs/crawling-indexing/sitemaps/overview
[4] https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl
[5] https://developers.google.com/search/docs/appearance/core-updates
[6] https://developers.google.com/search/blog/2022/08/helpful-content-update
[7] https://developers.google.com/search/docs/fundamentals/creating-helpful-content
[8] https://developers.google.com/search/docs/crawling-indexing/large-site-managing-crawl-budget
[9] https://blogs.bing.com/webmaster/October-2025/Bing-Introduces-Support-for-the-data-nosnippet-HTML-Attribute
[10] https://developers.openai.com/api/docs/bots
