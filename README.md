# 연세부동산중개법인 홈페이지

https://yonseirealty.co.kr

압구정동 현대아파트 전문 연세부동산중개법인(주) · 02-542-3400

## 어떻게 돌아가나

| 위치 | 역할 |
|---|---|
| `site/` | 손님이 보는 화면. 이 폴더만 게시됩니다. |
| `site/index.html` | 첫 화면: 압구정 전경 사진과 사무실 위치 핀, 최근 거래, 블로그 새 글, 유튜브 최신 영상, 무료 도구 |
| `site/about/index.html` | 회사 소개: 대표 소개, 오시는 길, 회사 정보 |
| `site/site.css` | 두 화면이 함께 쓰는 모양(860px 이하는 휴대폰 배치) |
| `site/img/` | 로고, 전경 사진(PC용 `hero-pc.jpg`, 휴대폰용 `hero-m.jpg`), 대표 사진, 사무실 사진 |
| `site/feed.json` | 블로그 새 글·유튜브 최신 영상 목록. 게시할 때마다 자동으로 새로 만들어집니다(직접 고치지 않습니다). |
| `scripts/feed.mjs` | 네이버 블로그와 유튜브 채널의 새 글 목록(RSS)을 받아 `site/feed.json`을 만듭니다. |
| `.github/workflows/site.yml` | 파일을 고쳐 올릴 때, 그리고 하루 여섯 번(한국 시간 7:17, 10:17, 13:17, 16:17, 19:17, 22:17) 자동으로 게시합니다. |

- 최근 거래는 전광판 자료(`/apgujeong/data.js`)를 그대로 읽습니다. 전광판·계산기는 `dorengs/apgujeong` 저장소에 있고 이 도메인 아래 `/apgujeong/` 주소로 열립니다.
- 블로그나 유튜브 목록을 받지 못한 날에는 직전 목록이 그대로 남고, 게시는 멈추지 않습니다.
- 전화 버튼 클릭은 구글 태그에 `call_click`, 바깥 링크 클릭은 `outbound_click` 이벤트로 남습니다.
- 저장소 **Settings → Pages**의 게시 방식은 "GitHub Actions"입니다.

## 자주 고치는 곳

- **핀 위치**: `site/site.css`의 `.pin{left:…;top:…}`. 사진 안에서 왼쪽·위쪽에서의 비율(%)이며, PC용과 휴대폰용(아래쪽 `@media` 구간) 값이 따로 있습니다.
- **대표 인사말·영업시간**: `site/about/index.html`에 넣을 자리를 주석으로 표시해 두었습니다.
- **새 글을 바로 반영**: Actions → 홈페이지 게시 → Run workflow.
