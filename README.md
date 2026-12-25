# 연세부동산중개법인 홈페이지

https://yonseirealty.co.kr

압구정동 현대아파트 전문 연세부동산중개법인(주) · 02-542-3400

## 어떻게 돌아가나

| 위치 | 역할 |
|---|---|
| `site/` | 손님이 보는 화면. 이 폴더만 게시됩니다. |
| `site/index.html` | 첫 화면: 압구정 전경 사진과 사무실 위치 핀, 사진 아래 '사실 분·파실 분' 큰 창, 최근 거래, 블로그 새 글, 유튜브 최신 영상, 무료 도구, 유튜브 쇼츠 줄 |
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
| `site/press-relay.json` | 서버에서 열리지 않는 기관(국토교통부·강남구)의 목록을 대신 적어 두는 파일 |
| `posts/` | 새소식 게시판의 글(글 하나에 `.md` 파일 하나). 그림은 `posts/img/`. 쓰는 법은 `scripts/notice.mjs` 맨 위에 적혀 있습니다. |
| `scripts/notice.mjs` | `posts/`의 글을 새소식 화면(`site/notice/`)으로 만듭니다. 게시할 때마다 자동으로 돕니다. 최근 7일 안에 글이 있으면 모든 화면의 메뉴 '새소식'에 NEW가 붙습니다. 글의 `바로가기`가 무료 도구 주소이면 첫 화면의 그 도구 단추에도 글 날짜부터 7일 동안 NEW가 붙습니다(2026-12-23 이후 글부터). |
| `scripts/feed.mjs` | 네이버 블로그·유튜브 채널·기관 보도자료의 새 글 목록(RSS)을 받아 `feed.json`과 `press.json`을 만듭니다. |
| `.github/workflows/site.yml` | 파일을 고쳐 올릴 때, 그리고 하루 여섯 번(한국 시간 7:17, 10:17, 13:17, 16:17, 19:17, 22:17) 자동으로 게시합니다. |

- 위 메뉴는 회사소개 · 아파트 매물(네이버부동산) · 건물문의 · 무료도구 · 공개자료 · 사이트맵 · Contact Us 순서이고, 모든 화면에 같은 메뉴가 들어 있습니다. 메뉴를 바꿀 때는 화면마다 `<nav aria-label="주요 메뉴">` 안을 똑같이 고칩니다.
- 첫 화면 '사실 분 / 파실 분' 큰 창(`site/find.js`·`site/find.css`): **사실 분**은 쓸 수 있는 돈(20~200억)·단지·크기를 고르면 평형마다 예산 안이나 근접한 조율할 만한 물건이 있는지만 알려 주고 사무실 전화로 안내합니다. **파실 분**은 단지·평형을 고르면 전광판 자료로 최고가·최근 거래를 보여 줍니다. 방문자 집계 이벤트: `intent_tab`(intent=buy/sell), `board_open`, 전화는 `call_click`의 `call_from`(find_buy·find_sell·find_none·dock_buy·dock_sell·buy_page 등)으로 구분합니다.
- `site/find-data.js`는 매물장부에서 하루 네 번(9:50, 12:50, 15:50, 18:50) 자동으로 새로 만들어집니다. 직접 고치지 않습니다. 동·호·층·호가·건수는 넣지 않습니다. 사흘 넘게 갱신이 멈추면 화면이 물건을 숨기고 전화 안내만 보여 줍니다.
- 실거래 전광판은 첫 화면 위에 창으로 열리고(`/apgujeong/`을 안에 띄움) '돌아가기', 휴대폰 뒤로 가기, 전광판 로고로 닫힙니다. 주소 `/#sales`로 들어오면 열린 채로 보입니다.
- `site/buy/index.html`은 광고 도착지로 쓰는 매수 전용 화면입니다. 물건 자료는 첫 화면과 같은 `find-data.js`를 씁니다.
- 최근 거래는 전광판 자료(`/apgujeong/data.js`)를 그대로 읽습니다. 전광판·계산기는 `dorengs/apgujeong` 저장소에 있고 이 도메인 아래 `/apgujeong/` 주소로 열립니다.
- 블로그·유튜브·보도자료 목록을 받지 못한 날에는 직전 목록이 그대로 남고, 게시는 멈추지 않습니다.
- 쇼츠 썸네일은 유튜브의 세로 그림(`oar2.jpg`)을 쓰고, 없으면 첫 장면 → 일반 썸네일 순으로 바꿔 끼웁니다.
- 방문자 집계는 구글 애널리틱스(측정 ID G-G98E5CS6TD, 태그 GTM-WCZ3PTJ5)로 합니다. 전화 버튼 클릭은 `call_click`, 바깥 링크 클릭은 `outbound_click`, 문의 양식 접수는 `inquiry_submit` 이벤트로 `gtag('event', …)`를 써서 보냅니다.
- ChatGPT 광고 전환은 OpenAI 픽셀(ID 4GU3hbuCPd6cqoAPqzMwnd)로 셉니다. 모든 화면 head에 설정 코드가 있고, 전화 버튼 클릭은 맞춤 이벤트 `phone_call_click`(광고 관리자 이름 "홈페이지 전화 클릭"), 문의 접수는 `lead_created`("홈페이지 문의 접수")로 `oaiq('measure', …)`를 보냅니다.
- 저장소 **Settings → Pages**의 게시 방식은 "GitHub Actions"입니다.

## 공개자료(보도자료)

- 재정경제부·서울시는 각 기관이 구독용으로 공개한 RSS를 게시할 때마다 바로 읽습니다. 주소와 기관 목록은 `scripts/feed.mjs`의 `PRESS`에 있습니다.
- 국토교통부 누리집 RSS는 홈페이지 서버(해외)에서는 열리지 않아, 그때는 **정부 정책브리핑(korea.kr) 보도자료 목록에서 국토교통부 글만** 골라 읽습니다(`scripts/feed.mjs`의 `alt`; 정책브리핑은 2025년에 RSS를 없애 목록 화면을 읽음). 그것도 안 되면 아래 대신 받아 둔 목록을 씁니다.
- 국토교통부(정책브리핑도 안 될 때)와 RSS가 없는 강남구는 이 두 곳은 서버에서 억지로 열지 않고, **국내 컴퓨터에서 기관 누리집을 평소처럼 열어 본 목록**을 `site/press-relay.json`에 적어 두면 게시할 때 합쳐집니다. 이 파일을 새로 고친 날짜가 화면의 기관 이름 옆에 "○월 ○일 기준"으로 보입니다.
  - 국토교통부: https://www.molit.go.kr/dev/board/board_rss.jsp?rss_id=NEWS (RSS)
  - 강남구: https://www.gangnam.go.kr/board/B_000031/list.do?mid=ID01_0313 (목록 화면의 제목·담당부서·작성일·글 주소)
  - 항목 모양: `{"title": 제목, "link": 원문 주소, "date": "YYYY-MM-DD", "dept": 담당부서}` · 기관마다 `gotAt`(받은 시각)과 `items`
- `press.json`의 기관별 `via`(rss: 바로 읽음, relay: 대신 받아 둔 목록), `ok`, `why`(바로 못 읽은 까닭)로 상태를 확인할 수 있습니다.

## 휴대폰 홈 화면에 앱처럼 놓기

`site/manifest.webmanifest`가 앱 이름(연세부동산), 아이콘(`site/img/icon-*.png`), 바탕색을 정한다.
휴대폰 브라우저 메뉴의 "홈 화면에 추가"(또는 "앱 설치")를 누르면 아이콘이 생기고, 주소창 없이 열린다.
그렇게 들어온 방문은 주소 뒤에 `utm_source=homescreen`이 붙어 방문 집계에서 구분된다.

## 자주 고치는 곳

- **핀 위치**: `site/site.css`의 `.pin{left:…;top:…}`. 사진 안에서 왼쪽·위쪽에서의 비율(%)이며, PC용과 휴대폰용(아래쪽 `@media` 구간) 값이 따로 있습니다.
- **대표 인사말·회사연혁**: `site/about/index.html`에 넣을 자리를 주석으로 표시해 두었습니다.
- **이메일·카카오톡·영업시간**: `site/contact/index.html`에 넣을 자리를 주석으로 표시해 두었습니다.
- **문의 양식 켜기**: `site/building/index.html`의 `<form … data-key="">`에 Web3Forms 접속 키를 넣습니다.
- **새 글을 바로 반영**: Actions → 홈페이지 게시 → Run workflow.
