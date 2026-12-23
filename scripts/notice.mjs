// 새소식 게시판 만들기.
//   posts/*.md  →  site/notice/index.html(목록) · site/notice/<글 주소>/index.html(글)
//                 site/notice/new.js(최근 7일 안에 글이 있으면 모든 화면의 메뉴 '새소식'에 NEW를 붙인다.
//                                    글의 '바로가기'가 무료 도구이면 첫 화면의 그 도구 단추에도 같은 기간 NEW를 붙인다)
//                 site/sitemap.xml 에 게시판 주소를 넣는다
//   글 속 그림은 posts/img/ 에 두면 site/notice/img/ 로 복사된다.
// 머리말·메뉴·바닥글은 회사소개 화면(site/about/index.html)에서 그대로 가져와, 메뉴가 바뀌어도 따로 고칠 일이 없다.
// 글 하나가 잘못돼도 나머지는 만들고, 어떤 경우에도 오류로 끝나지 않는다(홈페이지 게시를 멈추지 않으려고).
//
// 글 파일 쓰는 법 (posts/20261221-graph.md 처럼 "날짜-영문이름.md"; 파일 이름이 글 주소가 된다)
//   ---
//   제목: 실거래 전광판에 가격 흐름 그래프가 생겼습니다
//   날짜: 2026-12-21
//   분류: 업데이트            ← 업데이트 · 공지 · 글 가운데 하나
//   요약: 목록에 보이는 한두 줄 (없으면 본문 앞부분)
//   바로가기: /apgujeong/ | 실거래 전광판 열기      ← 없어도 됨
//   그림: img/20261221-graph.jpg                    ← 목록에 보일 작은 그림. 없어도 됨
//   숨김: 예                                        ← 쓰는 중인 글. 게시판에 안 나온다
//   ---
//   본문. 빈 줄로 문단을 나눈다.  ## 소제목   - 목록   > 인용   **굵게**   [글자](주소)   ![설명](img/파일.jpg)
//
// 시험 주소로 만들 때: NOTICE_BASE=notice-proto node scripts/notice.mjs  (검색에 안 걸리게 표시하고, 위에 '시안' 띠를 단다)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.NOTICE_BASE || 'notice').replace(/[^a-z0-9-]/g, '') || 'notice';
const PROTO = BASE !== 'notice';
const SRC = path.join(ROOT, 'posts');
const OUT = path.join(ROOT, 'site', BASE);
const SHELL = path.join(ROOT, 'site/about/index.html');
const ORIGIN = 'https://yonseirealty.co.kr';
const NAME = '새소식';
const FRESH_DAYS = 7;          // 이 날수 안에 올라온 글에는 NEW 를 붙인다(목록과 메뉴 모두)
const TOOL_NEW_FROM = '2026-12-23';   // 도구 단추의 NEW 는 게시판을 연 이 날부터 올라온 글만 센다(그전 글은 메뉴·목록에만)
const TYPES = { '업데이트': 't-up', '공지': 't-no', '글': 't-wr' };
const KEYS = { '제목': 'title', '날짜': 'date', '분류': 'type', '요약': 'summary', '바로가기': 'link', '그림': 'thumb', '숨김': 'hidden',
  title: 'title', date: 'date', type: 'type', summary: 'summary', link: 'link', thumb: 'thumb', hidden: 'hidden' };

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const okUrl = u => /^(https?:\/\/|\/|#|tel:|mailto:)/.test(u);
const imgUrl = u => (/^img\//.test(u) ? '/' + BASE + '/' + u : u);

/* 글자 꾸밈: 그림 · 링크 · 굵게. 먼저 전부 글자로 바꾼 뒤(esc) 허용한 것만 꼬리표로 만든다. */
function inline(s) {
  return esc(s)
    .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (m, alt, u) => (okUrl(imgUrl(u)) ? `<img src="${imgUrl(u)}" alt="${alt}" loading="lazy">` : m))
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => (okUrl(u) ? `<a href="${u}"${/^https?:/.test(u) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>` : m))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
}
function body(md) {
  return md.replace(/\r/g, '').trim().split(/\n\s*\n/).map(b => {
    const lines = b.split('\n').map(l => l.trimEnd());
    const one = lines.join(' ').trim();
    if (/^##\s+/.test(lines[0]) && lines.length === 1) return `<h2>${inline(lines[0].replace(/^##\s+/, ''))}</h2>`;
    if (lines.every(l => /^-\s+/.test(l))) return '<ul>' + lines.map(l => `<li>${inline(l.replace(/^-\s+/, ''))}</li>`).join('') + '</ul>';
    if (lines.every(l => /^>\s?/.test(l))) return `<blockquote>${lines.map(l => inline(l.replace(/^>\s?/, ''))).join('<br>')}</blockquote>`;
    const im = one.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (im && okUrl(imgUrl(im[2]))) return `<figure><img src="${imgUrl(im[2])}" alt="${esc(im[1])}" loading="lazy">${im[1] ? `<figcaption>${esc(im[1])}</figcaption>` : ''}</figure>`;
    return `<p>${lines.map(inline).join('<br>')}</p>`;
  }).join('\n');
}
const plain = md => md.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^[#>-]+\s*/gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const dot = d => d.replace(/-/g, '.');

/* ── 글 읽기 ── */
function read() {
  if (!fs.existsSync(SRC)) return [];
  const posts = [];
  for (const f of fs.readdirSync(SRC).filter(x => x.endsWith('.md')).sort()) {
    try {
      const raw = fs.readFileSync(path.join(SRC, f), 'utf8').replace(/^\uFEFF/, '');
      const m = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
      if (!m) { console.log(`건너뜀 ${f}: 맨 위 --- 칸이 없습니다`); continue; }
      const p = { slug: f.replace(/\.md$/, '').toLowerCase().replace(/[^a-z0-9-]/g, '-') };
      for (const line of m[1].split('\n')) {
        const i = line.indexOf(':'); if (i < 0) continue;
        const k = KEYS[line.slice(0, i).trim()]; if (k) p[k] = line.slice(i + 1).trim();
      }
      if (/^(예|yes|true|y)$/i.test(p.hidden || '')) { console.log(`숨김 ${f}`); continue; }
      if (!p.title || !/^\d{4}-\d{2}-\d{2}$/.test(p.date || '')) { console.log(`건너뜀 ${f}: 제목이나 날짜(2026-12-21 꼴)가 없습니다`); continue; }
      if (!TYPES[p.type]) p.type = '공지';
      p.md = m[2]; p.html = body(m[2]);
      p.summary = p.summary || cut(plain(m[2]), 110);
      if (p.link) { const [u, t] = p.link.split('|').map(x => x.trim()); p.link = okUrl(u) ? { u, t: t || '바로 가기' } : null; }
      if (p.thumb && !okUrl(imgUrl(p.thumb))) p.thumb = '';
      posts.push(p);
    } catch (e) { console.log(`건너뜀 ${f}: ${e.message}`); }
  }
  return posts.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug < b.slug ? 1 : -1));
}

/* ── 화면 틀: 회사소개 화면의 머리말·바닥글을 빌려 쓴다 ── */
const CSS = `
.nt-col{max-width:860px}
.nt-proto{position:sticky;top:0;z-index:50;background:#7a2e22;color:#fff;font-size:13.5px;text-align:center;padding:7px 12px}
.nt-filter{display:flex;flex-wrap:wrap;gap:8px;margin:22px 0 0}
.nt-chip{border:1px solid var(--line);background:#fff;border-radius:999px;padding:8px 16px;font:inherit;font-size:14.5px;font-weight:600;color:var(--muted);cursor:pointer}
.nt-chip[aria-pressed=true]{background:var(--brown);border-color:var(--brown);color:var(--cream)}
.nt-list{padding:20px 0 72px}
.nt-item{display:flex;gap:22px;align-items:center;padding:22px 0;border-top:1px solid var(--line);text-decoration:none;color:var(--ink)}
.nt-item:last-of-type{border-bottom:1px solid var(--line)}
.nt-item[hidden]{display:none}
.nt-item .tx{flex:1;min-width:0}
.nt-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:0 0 7px;font-size:13.5px;color:var(--muted);font-variant-numeric:tabular-nums}
.nt-type{display:inline-block;border-radius:6px;padding:1px 9px;font-size:12.5px;font-weight:700;line-height:1.7}
.nt-type.t-up{background:var(--brown);color:var(--cream)}
.nt-type.t-no{background:#EFE6D6;color:var(--brown)}
.nt-type.t-wr{background:#fff;box-shadow:inset 0 0 0 1px var(--gold);color:#7a5c2e}
.nt-new{background:#c8302b;color:#fff;font-size:11px;font-weight:700;line-height:1.5;letter-spacing:.03em;border-radius:4px;padding:0 6px}
.nt-t{margin:0;font-size:20px;font-weight:700;line-height:1.4;letter-spacing:-.01em;word-break:keep-all}
.nt-item:hover .nt-t{text-decoration:underline}
.nt-s{margin:6px 0 0;font-size:15px;line-height:1.6;color:#5c4f43;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.nt-th{flex:none;width:150px;height:100px;border-radius:10px;overflow:hidden;background:#EFE6D6;border:1px solid var(--line)}
.nt-th img{display:block;width:100%;height:100%;object-fit:cover}
.nt-none{padding:28px 0;color:var(--muted);border-top:1px solid var(--line);border-bottom:1px solid var(--line)}
.nt-head h1{font-size:36px;word-break:keep-all}
.nt-head .eyebrow a{color:inherit;text-decoration:none}
.nt-head .eyebrow a:hover{text-decoration:underline}
.nt-head .nt-meta{margin:0}
.nt-body{padding:26px 0 44px;font-size:17px;line-height:1.85;word-break:keep-all}
.nt-body h2{margin:38px 0 12px;font-family:var(--f-display);font-weight:600;font-size:24px;letter-spacing:-.01em;line-height:1.4}
.nt-body p{margin:0 0 18px}
.nt-body ul{margin:0 0 18px;padding-left:22px}
.nt-body li{margin:5px 0}
.nt-body a:not(.btn){color:#7a5c2e;font-weight:600}
.nt-body figure{margin:28px 0}
.nt-body img{display:block;max-width:100%;height:auto;border-radius:12px;border:1px solid var(--line)}
.nt-body figcaption{margin-top:9px;font-size:13.5px;color:var(--muted);text-align:center}
.nt-body blockquote{margin:0 0 18px;padding:14px 20px;background:#fff;border-left:3px solid var(--gold);border-radius:0 10px 10px 0}
.nt-cta{margin:30px 0 0}
.nt-nav{padding:0 0 72px}
.nt-nav .in{display:grid;grid-template-columns:1fr 1fr;gap:12px;border-top:1px solid var(--line);padding-top:22px}
.nt-nav a{display:block;text-decoration:none;color:var(--ink);background:#fff;border:1px solid var(--line);border-radius:12px;padding:14px 18px}
.nt-nav a:hover{border-color:var(--gold)}
.nt-nav small{display:block;font-size:12.5px;color:var(--muted);margin-bottom:3px}
.nt-nav b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:15.5px;line-height:1.45}
.nt-nav .next{text-align:right}
.nt-nav .all{grid-column:1/-1;text-align:center;font-weight:700;color:var(--brown)}
@media (max-width:860px){
  .nt-list{padding-bottom:48px}
  .nt-item{gap:14px;padding:18px 0}
  .nt-t{font-size:17.5px}
  .nt-s{font-size:14.5px}
  .nt-th{width:92px;height:70px}
  .nt-head h1{font-size:26px}
  .nt-body{font-size:16.5px;padding-bottom:32px}
  .nt-body h2{font-size:21px;margin-top:30px}
  .nt-nav{padding-bottom:48px}
  .nt-nav .in{grid-template-columns:1fr}
  .nt-nav .next{text-align:left}
}`;

function shell() {
  const h = fs.readFileSync(SHELL, 'utf8');
  const a = h.indexOf('</header>') + '</header>'.length, b = h.indexOf('<footer>');
  if (a < 20 || b < 0) throw new Error('회사소개 화면에서 머리말·바닥글을 찾지 못했습니다');
  let top = h.slice(0, a), bottom = h.slice(b);
  top = top.replace(/ aria-current="page"/g, '');
  /* 메뉴에 게시판 이름이 없으면 넣는다(정식 화면들에는 이미 들어 있다) */
  if (!top.includes(`href="/${BASE}/"`)) top = top.replace(/(<a href="\/data\/">[^<]*<\/a>)/, `$1\n      <a href="/${BASE}/">${NAME}</a>`);
  top = top.replace(`<a href="/${BASE}/">`, `<a href="/${BASE}/" aria-current="page">`);
  return (o) => {
    const url = ORIGIN + o.path, img = o.image ? (o.image.startsWith('/') ? ORIGIN + o.image : o.image) : ORIGIN + '/img/hero-pc.jpg';
    let t = top
      .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(o.title)} | 연세부동산중개법인</title>`)
      .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(o.desc)}`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(o.title)} | 연세부동산중개법인`)
      .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(o.desc)}`)
      .replace(/(<meta property="og:type" content=")[^"]*/, `$1${o.article ? 'article' : 'website'}`)
      .replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
      .replace(/(<meta property="og:image" content=")[^"]*/, `$1${img}`)
      .replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`)
      .replace('</head>', `${PROTO ? '<meta name="robots" content="noindex">\n' : ''}<style>${CSS}\n</style>\n${o.head || ''}</head>`);
    if (PROTO) t = t.replace(/<body>/, '<body>\n<div class="nt-proto">시안입니다. 아직 홈페이지 메뉴에 연결하지 않은 시험 화면이에요.</div>');
    return t + '\n\n' + o.main + '\n\n' + bottom;
  };
}

/* ── 화면 만들기 ── */
function meta(p, fresh) {
  return `<p class="nt-meta"><span class="nt-type ${TYPES[p.type]}">${p.type}</span><time datetime="${p.date}">${dot(p.date)}</time>${fresh ? '<span class="nt-new">NEW</span>' : ''}</p>`;
}
function build() {
  const posts = read(), page = shell();
  const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const isNew = p => (Date.parse(today) - Date.parse(p.date)) / 864e5 <= FRESH_DAYS;
  fs.rmSync(OUT, { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  if (fs.existsSync(path.join(SRC, 'img'))) fs.cpSync(path.join(SRC, 'img'), path.join(OUT, 'img'), { recursive: true });

  /* 목록 */
  const used = Object.keys(TYPES).filter(t => posts.some(p => p.type === t));
  const items = posts.map(p => `      <a class="nt-item" href="/${BASE}/${p.slug}/" data-type="${p.type}">
        <div class="tx">
          ${meta(p, isNew(p))}
          <h2 class="nt-t">${esc(p.title)}</h2>
          <p class="nt-s">${esc(p.summary)}</p>
        </div>${p.thumb ? `\n        <div class="nt-th"><img src="${imgUrl(p.thumb)}" alt="" loading="lazy"></div>` : ''}
      </a>`).join('\n');
  const list = `<section class="page-h">
  <div class="wrap nt-col">
    <p class="eyebrow">연세부동산중개법인</p>
    <h1>${NAME}</h1>
    <p>무료 도구가 바뀐 내용과 사무실 소식을 전합니다.</p>${used.length > 1 ? `
    <div class="nt-filter" role="group" aria-label="분류">
      <button type="button" class="nt-chip" aria-pressed="true" data-f="">전체 ${posts.length}</button>
${used.map(t => `      <button type="button" class="nt-chip" aria-pressed="false" data-f="${t}">${t} ${posts.filter(p => p.type === t).length}</button>`).join('\n')}
    </div>` : ''}
  </div>
</section>

<section class="nt-list">
  <div class="wrap nt-col">
${items || '      <p class="nt-none">아직 올라온 소식이 없습니다.</p>'}
  </div>
</section>

<script>
// 분류 고르기: 누른 분류의 글만 보인다.
document.querySelectorAll('.nt-chip').forEach(function (b) {
  b.addEventListener('click', function () {
    document.querySelectorAll('.nt-chip').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    document.querySelectorAll('.nt-item').forEach(function (a) { a.hidden = !!b.dataset.f && a.dataset.type !== b.dataset.f; });
  });
});
</script>`;
  fs.writeFileSync(path.join(OUT, 'index.html'), page({ path: `/${BASE}/`, title: NAME, desc: '연세부동산중개법인의 무료 도구 업데이트와 사무실 소식.', main: list }));

  /* 글 */
  posts.forEach((p, i) => {
    const newer = posts[i - 1], older = posts[i + 1];
    const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: p.title, datePublished: p.date, description: p.summary,
      author: { '@type': 'Organization', name: '연세부동산중개법인(주)', url: ORIGIN + '/' }, mainEntityOfPage: `${ORIGIN}/${BASE}/${p.slug}/` };
    if (p.thumb) ld.image = ORIGIN + imgUrl(p.thumb);
    const main = `<section class="page-h nt-head">
  <div class="wrap nt-col">
    <p class="eyebrow"><a href="/${BASE}/">${NAME}</a></p>
    <h1>${esc(p.title)}</h1>
    ${meta(p, false)}
  </div>
</section>

<article class="nt-body">
  <div class="wrap nt-col">
${p.html}${p.link ? `\n    <p class="nt-cta"><a class="btn btn-dark" href="${p.link.u}">${esc(p.link.t)} →</a></p>` : ''}
  </div>
</article>

<nav class="nt-nav" aria-label="다른 글">
  <div class="wrap nt-col"><div class="in">
    ${older ? `<a class="prev" href="/${BASE}/${older.slug}/"><small>← 이전 글</small><b>${esc(older.title)}</b></a>` : '<span></span>'}
    ${newer ? `<a class="next" href="/${BASE}/${newer.slug}/"><small>다음 글 →</small><b>${esc(newer.title)}</b></a>` : '<span></span>'}
    <a class="all" href="/${BASE}/">목록으로</a>
  </div></div>
</nav>`;
    fs.mkdirSync(path.join(OUT, p.slug), { recursive: true });
    fs.writeFileSync(path.join(OUT, p.slug, 'index.html'), page({ path: `/${BASE}/${p.slug}/`, title: p.title, desc: p.summary, article: true,
      image: p.thumb ? imgUrl(p.thumb) : '', main, head: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` }));
  });

  /* 메뉴의 NEW: 가장 최근 글 날짜를 적어 두고, 화면을 여는 때를 기준으로 며칠 지났는지 본다.
     도구 단추의 NEW: 글의 '바로가기'가 가리키는 주소마다 가장 최근 글 날짜를 적어 두고, 첫 화면 무료 도구 단추(a.tool) 가운데 주소가 같은 것에 붙인다. */
  const tools = {};
  posts.forEach(p => { if (p.link && /^\//.test(p.link.u) && p.date >= TOOL_NEW_FROM && !(tools[p.link.u] > p.date)) tools[p.link.u] = p.date; });
  fs.writeFileSync(path.join(OUT, 'new.js'), `/* 새소식에 최근 ${FRESH_DAYS}일 안에 올라온 글이 있으면 메뉴에 NEW를 붙이고, 그 글이 알리는 무료 도구의 단추에도 NEW를 붙인다. 게시할 때 자동으로 만들어지는 파일입니다(scripts/notice.mjs). */
(function () {
  var FRESH = ${FRESH_DAYS + 1} * 864e5;
  var last = ${posts.length ? `Date.parse('${posts[0].date}T00:00:00+09:00')` : 0};
  var tools = ${JSON.stringify(tools)};          // 도구 주소: 그 도구를 알린 가장 최근 글 날짜
  if (!(Date.now() - last < FRESH)) return;
  function mark() {
    var styled = false;
    document.querySelectorAll('a.tool[href]').forEach(function (a) {
      var d = tools[a.getAttribute('href')];
      if (!d || !(Date.now() - Date.parse(d + 'T00:00:00+09:00') < FRESH) || a.querySelector('.tool-new')) return;
      if (!styled) {          // 넓은 화면은 이름 옆에, 휴대폰(두 칸 배치)은 이름이 줄 바꿈되지 않게 단추 오른쪽 위 모서리에 건다
        styled = true; var st = document.createElement('style');
        st.textContent = '.tool{position:relative}.tool .tool-new{display:inline-block;margin:0 0 0 6px;background:#c8302b;color:#fff;font-size:10px;font-weight:700;line-height:1.5;letter-spacing:.03em;border-radius:4px;padding:0 5px;vertical-align:2px}@media (max-width:860px){.tool .tool-new{position:absolute;top:-7px;right:10px;margin:0;box-shadow:0 1px 3px rgba(0,0,0,.18)}}';
        document.head.appendChild(st);
      }
      var b = document.createElement('span'); b.className = 'tool-new'; b.textContent = 'NEW';
      (a.querySelector('b') || a).appendChild(b);
    });
    document.querySelectorAll('.top nav a[href="/${BASE}/"]').forEach(function (a) {
      if (a.querySelector('.nav-new')) return;
      var b = document.createElement('span'); b.className = 'nav-new'; b.textContent = 'NEW';
      b.style.cssText = 'display:inline-block;margin-left:5px;background:#c8302b;color:#fff;font-size:10px;font-weight:700;line-height:1.5;letter-spacing:.03em;border-radius:4px;padding:0 5px;vertical-align:2px';
      a.appendChild(b);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark); else mark();
})();
`);

  /* 검색엔진에 알려 주는 목록(sitemap.xml)에 게시판 주소를 넣는다. 시안일 때는 넣지 않는다. */
  if (!PROTO) {
    const sm = path.join(ROOT, 'site/sitemap.xml');
    if (fs.existsSync(sm)) {
      const urls = [`/${BASE}/`].concat(posts.map(p => `/${BASE}/${p.slug}/`)).map(u => `  <url><loc>${ORIGIN}${u}</loc></url>`).join('\n');
      const x = fs.readFileSync(sm, 'utf8').split('\n').filter(l => !l.includes(`${ORIGIN}/${BASE}/`)).join('\n');
      if (x.includes('</urlset>')) fs.writeFileSync(sm, x.replace('</urlset>', urls + '\n</urlset>'));
    }
  }
  console.log(`${NAME}: 글 ${posts.length}개 → site/${BASE}/`);
}

try { build(); } catch (e) { console.log(`${NAME} 게시판을 만들지 못했습니다: ${e.message}`); }
