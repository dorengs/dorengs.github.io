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

async function get(url) {
  const r = await fetch(url, {
    headers: { 'user-agent': 'Mozilla/5.0 (compatible; yonseirealty-feed/1.0; +https://yonseirealty.co.kr)' },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.text();
}

export function decode(s) {
  return String(s ?? '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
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
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
