// 블로그 새 글·유튜브 최신 영상·쇼츠를 받아 site/feed.json을 만든다.
// 게시 직전에 GitHub Actions가 돌린다(.github/workflows/site.yml). 첫 화면이 이 파일을 읽어 목록을 그린다.
// 받지 못한 쪽은 지금 홈페이지에 올라가 있는 내용을 그대로 쓴다. 그래서 받기에 실패해도 게시는 멈추지 않는다.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const CHANNEL = 'MdvCsV07L4Dew5Zh2E3hug'; // 유튜브 채널 ID(UC…)에서 앞의 UC를 뺀 부분
const BLOG_RSS = 'https://rss.blog.naver.com/doreng.xml';
const YT = 'https://www.youtube.com/feeds/videos.xml?';
const YT_LONG = `${YT}playlist_id=UULF${CHANNEL}`;   // 일반(가로) 영상만
const YT_SHORTS = `${YT}playlist_id=UUSH${CHANNEL}`; // 쇼츠만
const YT_ALL = `${YT}channel_id=UC${CHANNEL}`;       // 전체(일반 영상 목록을 못 받을 때 대신 씀)
const LIVE = 'https://yonseirealty.co.kr/feed.json';
const OUT = new URL('../site/feed.json', import.meta.url);
const KEEP = 6;         // 블로그·일반 영상: 첫 화면은 4개씩 보여 주지만 여유 있게 6개
const KEEP_SHORTS = 12; // 쇼츠 가로 줄

// 공개자료(보도자료 모아보기): 각 기관이 구독용으로 공개한 RSS 주소를 읽는다.
// 홈페이지 서버(해외)를 받아 주지 않는 기관(국토교통부)과 RSS가 없는 기관(강남구)은 여기서 억지로 열지 않고,
// 국내 컴퓨터에서 기관 누리집을 평소처럼 열어 본 목록(site/press-relay.json)을 합쳐서 보여 준다.
const PRESS_LIVE = 'https://yonseirealty.co.kr/press.json';
const PRESS_OUT = new URL('../site/press.json', import.meta.url);
const PRESS_RELAY = new URL('../site/press-relay.json', import.meta.url);
const KEEP_PRESS = 40; // 화면에는 10건씩 보이고, '부동산 관련만' 고를 때를 위해 넉넉히 담는다
export const PRESS = [
  { key: 'molit', name: '국토교통부', host: 'molit.go.kr',
    home: 'https://www.molit.go.kr/USR/NEWS/m_71/lst.jsp',
    rss: 'https://www.molit.go.kr/dev/board/board_rss.jsp?rss_id=NEWS',
    // 국토교통부 누리집은 해외 서버(GitHub)의 접속을 받지 않는다. 그때는 정부 정책브리핑(korea.kr) 보도자료 목록에서 국토교통부 글만 골라 읽는다.
    // (정책브리핑은 2025년에 RSS를 모두 없앴다. 목록 화면은 한 쪽에 20건, 전 부처 글이 섞여 있어 앞쪽 몇 쪽을 읽고 부처 이름으로 고른다.)
    alt: [{ url: 'https://www.korea.kr/briefing/pressReleaseList.do', host: 'korea.kr', list: true, only: '국토교통부', pages: 8 }] },
  { key: 'mofe', name: '재정경제부', note: '옛 기획재정부', host: 'mofe.go.kr',
    home: 'https://www.mofe.go.kr/',
    rss: 'https://www.mofe.go.kr/com/detailRssTagService.do?bbsId=MOSFBBS_000000000028' },
  { key: 'seoul', name: '서울특별시', host: 'seoul.go.kr',
    home: 'https://www.seoul.go.kr/news/news_report.do',
    rss: 'https://seoulboard.seoul.go.kr/rss/RSSGenerator?bbsNo=158' },
  { key: 'gangnam', name: '강남구', host: 'gangnam.go.kr',
    home: 'https://www.gangnam.go.kr/board/B_000031/list.do?mid=ID01_0313',
    rss: null }, // 구독용 주소가 없다: site/press-relay.json의 목록을 쓴다
];

// 주소 하나를 읽어 글자로 돌려준다. 옛 한글 방식(EUC-KR)으로 보내는 기관도 있어 글자 방식을 확인한다.
async function get(url) {
  const r = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; yonseirealty-feed/1.0; +https://yonseirealty.co.kr)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  const hint = (r.headers.get('content-type') || '') + buf.subarray(0, 200).toString('latin1');
  return new TextDecoder(/euc-kr|ms949|ks_c_5601/i.test(hint) ? 'euc-kr' : 'utf-8').decode(buf);
}

export function decode(s) {
  return String(s ?? '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    // 정책브리핑 등은 가운뎃점·따옴표를 이름으로 쓴 글자(&middot; 등)로 보낸다. &amp;middot;처럼 한 번 더 싸여 오기도 해서 &amp;를 푼 뒤에 바꾼다.
    .replace(/&amp;/g, '&')
    .replace(/&(middot|nbsp|hellip|lsquo|rsquo|ldquo|rdquo|bull|ndash|mdash|lt|gt|quot);/g, (_, n) => ({ middot: '·', nbsp: ' ', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', bull: '•', ndash: '–', mdash: '—', lt: '<', gt: '>', quot: '"' })[n])
    .trim();
}

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? m[1] : '';
}

// 한국 시간 기준 날짜(YYYY-MM-DD)
function kstDay(s) {
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? '' : new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10);
}

// 제목 끝의 해시태그(#shorts 등)는 목록에서 뺀다. 해시태그뿐인 제목은 그대로 둔다.
export function cleanTitle(s) {
  const t = String(s).replace(/\s+/g, ' ').trim();
  return t.replace(/\s*#[^\s#]+/g, '').trim() || t;
}

// 네이버 블로그 RSS(2.0): <item><title>, <link>, <guid>, <description>(본문 요약·대표 사진), <pubDate>
export function parseBlog(xml) {
  return xml.split(/<item[\s>]/i).slice(1).map((chunk) => {
    const it = chunk.split(/<\/item>/i)[0];
    const guid = decode(tag(it, 'guid'));
    const link = (/^https?:\/\//.test(guid) ? guid : decode(tag(it, 'link'))).split('?')[0].replace(/^http:/, 'https:');
    const img = decode(tag(it, 'description')).match(/<img[^>]+src=["']([^"']+)["']/i);
    const thumb = img && /^https:\/\//.test(img[1]) ? img[1] : '';
    return { title: decode(tag(it, 'title')).replace(/\s+/g, ' '), link, date: kstDay(decode(tag(it, 'pubDate'))), thumb };
  }).filter((p) => p.title && /^https:\/\/(m\.)?blog\.naver\.com\//.test(p.link));
}

// 유튜브 RSS(Atom): <entry><yt:videoId>, <title>, <published>. 재생목록 RSS는 올린 순서가 아닐 수 있어 날짜로 다시 줄 세운다.
export function parseVideos(xml) {
  return xml.split(/<entry[\s>]/i).slice(1).map((chunk) => {
    const it = chunk.split(/<\/entry>/i)[0];
    const published = decode(tag(it, 'published'));
    return { id: decode(tag(it, 'yt:videoId')), title: cleanTitle(decode(tag(it, 'title'))), date: kstDay(published), at: Date.parse(published) || 0 };
  }).filter((v) => v.title && /^[\w-]{11}$/.test(v.id))
    .sort((a, b) => b.at - a.at)
    .map(({ at, ...v }) => v);
}

// 날짜 글자를 YYYY-MM-DD로. '2026-12-07 08:34:59', '2026.12.07' 같은 한국 시간 표기는 앞부분을 그대로 쓴다.
export function pressDay(s) {
  const m = String(s).trim().match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  return m ? `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}` : kstDay(s);
}

// 기관 보도자료 RSS(2.0): <item><title>, <link>, <pubDate> 또는 <dc:date>, (있으면) 담당부서 <dept>.
// 링크가 그 기관 주소(host)가 아니면 버린다.
export function parsePress(xml, host, only) {
  const hosts = [].concat(host);
  const onHost = (u) => { try { const h = new URL(u); return /^https?:$/.test(h.protocol) && hosts.some((x) => h.hostname === x || h.hostname.endsWith('.' + x)); } catch { return false; } };
  return xml.split(/<item[\s>]/i).slice(1).map((chunk) => chunk.split(/<\/item>/i)[0])
    .filter((it) => !only || decode(it).includes(only)) // 전체 목록에서 그 부처 글만
    .map((it) => {
    const when = decode(tag(it, 'pubDate') || tag(it, 'dc:date') || tag(it, 'regDate') || tag(it, 'date'));
    return {
      title: decode(tag(it, 'title')).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(),
      link: decode(tag(it, 'link')).replace(/\s+/g, '').replace(/^http:\/\/(www\.mofe\.go\.kr)\//, 'https://$1/'), // 재정경제부는 http 주소로 주지만 https로 열린다
      date: pressDay(when),
      // 담당부서 표시는 <dept>가 있는 기관(서울시)만. <author>에는 담당자 개인 이름이 오는 곳이 있어 쓰지 않는다.
      dept: decode(tag(it, 'dept')).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 40),
    };
  }).filter((p) => p.title && onHost(p.link))
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.date < b.p.date ? 1 : a.p.date > b.p.date ? -1 : a.i - b.i)) // 최신 날짜 먼저, 같은 날은 받은 순서
    .map(({ p }) => p);
}

// 정책브리핑(korea.kr) 보도자료 목록 화면 한 쪽에서 글을 뽑는다. 글마다 <li> 안에 pressReleaseView.do?newsId= 링크(제목),
// 날짜(YYYY.MM.DD), 부처 이름(span.source)이 있다. only가 있으면 부처 이름이 그 글자인 글만 남긴다.
export function parseBriefingList(html, only) {
  const text = (h) => decode(String(h).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
  const DAY = /(\d{4})[.-](\d{2})[.-](\d{2})/;
  return html.split(/<li[\s>]/i).slice(1).map((chunk) => chunk.split(/<\/li>/i)[0])
    .filter((li) => /pressReleaseView\.do\?newsId=\d+/.test(li))
    .map((li) => {
      const id = li.match(/pressReleaseView\.do\?newsId=(\d+)/)[1];
      // 부처 이름: span.source 칸(날짜와 부처) 이후의 글자. 그 칸이 없으면 날짜 뒤의 글자. 제목에 다른 부처 이름이 나와도 헷갈리지 않게 제목은 빼고 본다.
      const at = li.search(/class=["'][^"']*\bsource\b/i);
      const strong = li.match(/<strong[^>]*>([\s\S]*?)<\/strong>/i);
      const a = li.match(/<a[^>]+pressReleaseView[^>]*>([\s\S]*?)<\/a>/i);
      const all = text(li), d = all.match(DAY);
      const who = at >= 0 ? text(li.slice(at).replace(/^[^>]*>/, '')) : d ? all.slice(d.index) : '';
      let title = strong ? text(strong[1]) : a ? text(a[1]) : '';
      if (!strong) title = (d ? title.slice(0, title.search(DAY) >= 0 ? title.search(DAY) : undefined) : title).trim();
      return { title: title.slice(0, 200), link: 'https://www.korea.kr/briefing/pressReleaseView.do?newsId=' + id,
               date: d ? `${d[1]}-${d[2]}-${d[3]}` : '', dept: '', who };
    })
    .filter((p) => p.title && (!only || p.who.includes(only)))
    .map(({ who, ...p }) => p);
}

async function briefingList(a) {
  const out = [];
  for (let page = 1; page <= (a.pages || 5) && out.length < 12; page++) {
    const html = await get(a.url + '?pageIndex=' + page);
    const all = parseBriefingList(html, '');
    if (!all.length) { // 화면 모양이 바뀌었을 때 고칠 수 있도록 한 번 남겨 둔다
      const i = html.indexOf('pressReleaseView');
      console.log(`::warning::정책브리핑 목록 ${page}쪽에서 글을 찾지 못했습니다. 주변 글자: ${JSON.stringify(html.slice(Math.max(0, i - 600), i + 900)).slice(0, 1500)}`);
      break;
    }
    out.push(...parseBriefingList(html, a.only));
    await new Promise((r) => setTimeout(r, 400));
  }
  return out;
}

// 대신 받아 둔 목록(site/press-relay.json)이나 직전 목록에서 온 항목을 다듬는다: 제목·그 기관 주소의 링크가 있는 것만, 글자 길이 제한.
export function cleanPress(items, host) {
  const hosts = [].concat(host);
  const onHost = (u) => { try { const h = new URL(u); return /^https?:$/.test(h.protocol) && hosts.some((x) => h.hostname === x || h.hostname.endsWith('.' + x)); } catch { return false; } };
  return (Array.isArray(items) ? items : []).filter((p) => p && typeof p.title === 'string' && p.title.trim() && typeof p.link === 'string' && onHost(p.link))
    .map((p) => ({ title: p.title.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim().slice(0, 200), link: p.link, date: pressDay(p.date || ''), dept: String(p.dept || '').replace(/<[^>]+>/g, '').trim().slice(0, 40) }));
}

// 두 목록을 링크 기준으로 합쳐 최신 날짜 먼저 늘어놓는다(앞 목록이 우선).
export function mergePress(first, second) {
  const seen = new Set();
  return [...first, ...second].filter((p) => !seen.has(p.link) && seen.add(p.link))
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.date < b.p.date ? 1 : a.p.date > b.p.date ? -1 : a.i - b.i))
    .map(({ p }) => p);
}

// site/press.json: 기관별 최신 보도자료.
// ① 기관 RSS를 바로 읽는다. ② 못 읽는 기관(해외 서버를 받아 주지 않거나 RSS가 없는 곳)은
//    국내 컴퓨터에서 열어 본 목록을 적어 둔 site/press-relay.json을 쓴다. ③ 둘 다 없으면 직전 목록을 그대로 둔다.
async function press() {
  let prev = {}, relay = {};
  try { prev = JSON.parse(await get(PRESS_LIVE)); }
  catch { try { prev = JSON.parse(await readFile(PRESS_OUT, 'utf8')); } catch { /* 처음에는 직전 내용이 없다 */ } }
  try { relay = JSON.parse(await readFile(PRESS_RELAY, 'utf8')); } catch { /* 대신 받아 둔 목록이 없어도 된다 */ }
  const before = Object.fromEntries((Array.isArray(prev.sources) ? prev.sources : []).map((s) => [s.key, s]));
  const sources = [];
  for (const s of PRESS) {
    const hosts = [s.host, ...(s.alt || []).map((a) => a.host)];
    const row = { key: s.key, name: s.name, note: s.note || '', home: s.home, auto: !!s.rss, ok: false, via: '', items: cleanPress(before[s.key]?.items, hosts), gotAt: before[s.key]?.gotAt || null };
    if (s.rss) {
      try {
        const list = parsePress(await get(s.rss), s.host);
        if (!list.length) throw new Error('목록이 비어 있음');
        Object.assign(row, { ok: true, via: 'rss', items: list.slice(0, KEEP_PRESS), gotAt: new Date().toISOString() });
      } catch (e) {
        row.why = String(e.message || e).slice(0, 160) + (e.cause ? ` (${String(e.cause.code || e.cause.message || '').slice(0, 80)})` : '');
        console.log(`::warning::${s.name} 보도자료를 바로 받지 못했습니다: ${row.why}`);
      }
    }
    for (const a of (row.ok ? [] : s.alt || [])) {
      try {
        const list = a.list ? await briefingList(a) : parsePress(await get(a.url), a.host, a.only);
        if (!list.length) throw new Error('목록이 비어 있음');
        // 기관 RSS로 받은 직전 목록과 합쳐 둔다(같은 글이 두 주소로 겹칠 수 있어 제목으로도 한 번 거른다).
        const seen = new Set(list.map((p) => p.title));
        const old = row.items.filter((p) => !seen.has(p.title));
        Object.assign(row, { ok: true, via: a.host, items: mergePress(list, old).slice(0, KEEP_PRESS), gotAt: new Date().toISOString() });
        console.log(`${s.name} 보도자료를 ${a.url} 에서 받았습니다: ${list.length}건`);
        break;
      } catch (e) {
        console.log(`::warning::${s.name} 보도자료를 ${a.url} 에서도 받지 못했습니다: ${String(e.message || e).slice(0, 120)}${e.cause ? ` (${String(e.cause.code || e.cause.message || '').slice(0, 60)})` : ''}`);
      }
    }
    const r = relay[s.key];
    if (!row.ok && r && Date.parse(r.gotAt)) {
      const list = cleanPress(r.items, hosts);
      if (list.length) {
        // 대신 받아 둔 목록이 직전 것보다 새로우면 그 날짜로, 항목은 직전 목록과 합쳐 넉넉히 남긴다.
        if (!row.gotAt || Date.parse(r.gotAt) >= Date.parse(row.gotAt)) row.gotAt = new Date(r.gotAt).toISOString();
        row.items = mergePress(list, row.items).slice(0, KEEP_PRESS);
        row.via = 'relay';
      }
    }
    sources.push(row);
  }
  await writeFile(PRESS_OUT, JSON.stringify({ asOf: new Date().toISOString(), sources }, null, 1) + '\n');
  console.log('press.json: ' + sources.map((s) => `${s.name} ${s.items.length}건${s.via ? '(' + s.via + ')' : ''}`).join(', '));
}

async function main() {
  let prev = {};
  try { prev = JSON.parse(await get(LIVE)); }
  catch { try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* 처음 돌릴 때는 직전 내용이 없다 */ } }
  const keep = (k) => (Array.isArray(prev[k]) ? prev[k] : []);
  const out = { asOf: new Date().toISOString(), blog: keep('blog'), videos: keep('videos'), shorts: keep('shorts') };

  // name: 기록에 남길 이름, key: feed.json 항목, urls: 차례로 시도할 주소, parse: 해석, n: 담을 개수
  const jobs = [
    { name: '블로그 새 글', key: 'blog', urls: [BLOG_RSS], parse: parseBlog, n: KEEP },
    { name: '유튜브 일반 영상', key: 'videos', urls: [YT_LONG, YT_ALL], parse: parseVideos, n: KEEP },
    { name: '유튜브 쇼츠', key: 'shorts', urls: [YT_SHORTS], parse: parseVideos, n: KEEP_SHORTS },
  ];
  for (const j of jobs) {
    let got = null, why = '목록이 비어 있음';
    for (const url of j.urls) {
      try { const list = j.parse(await get(url)); if (list.length) { got = list; break; } }
      catch (e) { why = e.message; }
    }
    if (got) out[j.key] = got.slice(0, j.n);
    else console.log(`::warning::${j.name}을(를) 받지 못해 직전 내용을 그대로 씁니다: ${why}`);
  }

  await writeFile(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(`feed.json: 블로그 ${out.blog.length}건, 일반 영상 ${out.videos.length}건, 쇼츠 ${out.shorts.length}건`);

  try { await press(); }
  catch (e) { console.log(`::warning::공개자료 목록을 만들지 못했습니다: ${e.message}`); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
