# 연세부동산중개법인 홈페이지

https://yonseirealty.co.kr

압구정동 현대아파트 전문 연세부동산중개법인(주) · 02-542-3400

## 어떻게 돌아가나

| 위치 | 역할 |
|---|---|
| `site/` | 손님이 보는 화면. 이 폴더만 게시됩니다. |
| `site/index.html` | 첫 화면: 압구정 전경 사진과 사무실 위치 핀, 최근 거래, 블로그 새 글, 유튜브 최신 영상, 무료 도구, 유튜브 쇼츠 줄 |
| `site/about/index.html` | 회사소개: 임직원, 회사 정보 |
| `site/building/index.html` | 건물문의: 문의 양식(접속 키를 넣기 전에는 전화 안내만 보입니다) |
| `site/data/index.html` | 공개자료: 국토교통부·재정경제부·서울시·강남구 보도자료 모아보기 |
| `site/contact/index.html` | Contact Us: 연락처, 오시는 길(지도) |
| `site/sitemap/index.html` | 사이트맵: 모든 화면과 무료 도구 목록 |
| `site/site.css` | 모든 화면이 함께 쓰는 모양(860px 이하는 휴대폰 배치) |
| `site/img/` | 로고, 전경 사진(PC용 `hero-pc.jpg`, 휴대폰용 `hero-m.jpg`), 임직원 사진, 사무실 사진, 주소창 아이콘 |
| `site/favicon.ico` | 주소창 아이콘(갈색 바탕에 금색 Y) |
| `site/sitemap.xml`, `site/robots.txt` | 검색엔진에 알려 주는 화면 목록 |
| `site/feed.json` | 블로그 새 글·유튜브 영상·쇼츠 목록. 게시할 때마다 자동으로 새로 만들어집니다(직접 고치지 않습니다). |
| `site/press.json` | 기관별 보도자료 목록. 역시 게시할 때마다 자동으로 새로 만들어집니다. |
| `scripts/feed.mjs` | 네이버 블로그·유튜브 채널·기관 보도자료의 새 글 목록(RSS)을 받아 `feed.json`과 `press.json`을 만듭니다. |
| `.github/workflows/site.yml` | 파일을 고쳐 올릴 때, 그리고 하루 여섯 번(한국 시간 7:17, 10:17, 13:17, 16:17, 19:17, 22:17) 자동으로 게시합니다. |

- 위 메뉴는 회사소개 · 아파트 매물(네이버부동산) · 건물문의 · 무료도구 · 공개자료 · 사이트맵 · Contact Us 순서이고, 모든 화면에 같은 메뉴가 들어 있습니다. 메뉴를 바꿀 때는 화면마다 `<nav aria-label="주요 메뉴">` 안을 똑같이 고칩니다.
- 최근 거래는 전광판 자료(`/apgujeong/data.js`)를 그대로 읽습니다. 전광판·계산기는 `dorengs/apgujeong` 저장소에 있고 이 도메인 아래 `/apgujeong/` 주소로 열립니다.
- 블로그·유튜브·보도자료 목록을 받지 못한 날에는 직전 목록이 그대로 남고, 게시는 멈추지 않습니다.
- 쇼츠 썸네일은 유튜브의 세로 그림(`oar2.jpg`)을 쓰고, 없으면 첫 장면 → 일반 썸네일 순으로 바꿔 끼웁니다.
- 방문자 집계는 구글 애널리틱스(측정 ID G-G98E5CS6TD, 태그 GTM-WCZ3PTJ5)로 합니다. 전화 버튼 클릭은 `call_click`, 바깥 링크 클릭은 `outbound_click`, 문의 양식 접수는 `inquiry_submit` 이벤트로 `gtag('event', …)`를 써서 보냅니다.
- 저장소 **Settings → Pages**의 게시 방식은 "GitHub Actions"입니다.

## 공개자료(보도자료)

- 각 기관이 구독용으로 공개한 RSS 주소만 읽습니다. 주소와 기관 목록은 `scripts/feed.mjs`의 `PRESS`에 있습니다.
- 기관 쪽에서 요청을 받아 주지 않으면 그 기관은 목록 대신 "전체 보기" 바로가기만 보입니다. 막힌 것을 돌아가는 방법은 쓰지 않습니다.
- 강남구는 구독용 주소가 없어 바로가기만 둡니다.
- `press.json`의 기관별 `ok`(이번에 받았는지), `why`(못 받은 까닭)로 상태를 확인할 수 있습니다.

## 자주 고치는 곳

- **핀 위치**: `site/site.css`의 `.pin{left:…;top:…}`. 사진 안에서 왼쪽·위쪽에서의 비율(%)이며, PC용과 휴대폰용(아래쪽 `@media` 구간) 값이 따로 있습니다.
- **대표 인사말·회사연혁**: `site/about/index.html`에 넣을 자리를 주석으로 표시해 두었습니다.
- **이메일·카카오톡·영업시간**: `site/contact/index.html`에 넣을 자리를 주석으로 표시해 두었습니다.
- **문의 양식 켜기**: `site/building/index.html`의 `<form … data-key="">`에 Web3Forms 접속 키를 넣습니다.
- **새 글을 바로 반영**: Actions → 홈페이지 게시 → Run workflow.
