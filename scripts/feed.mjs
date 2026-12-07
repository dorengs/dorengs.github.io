// 블로그 새 글·유튜브 최신 영상을 받아 site/feed.json을 만든다.
// 게시 직전에 GitHub Actions가 돌린다(.github/workflows/site.yml). 첫 화면이 이 파일을 읽어 목록을 그린다.
// 한쪽을 받지 못하면 지금 홈페이지에 올라가 있는 내용을 그대로 쓴다. 그래서 받기에 실패해도 게시는 멈추지 않는다.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const BLOG_RSS = 'https://rss.blog.naver.com/doreng.xml';
const YT_RSS = 'https://www.youtube.com/feeds/videos.xml?channel_id=UCMdvCsV07L4Dew5Zh2E3hug';
const LIVE = 'https://yonseirealty.co.kr/feed.json';
const OUT = new URL('../site/feed.json', import.meta.url);
const KEEP = 6; // 첫 화면은 4개씩 보여 주지만 여유 있게 6개까지 담아 둔다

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

// 유튜브 채널 RSS(Atom): <entry><yt:videoId>, <title>, <published>
export function parseVideos(xml) {
  return xml.split(/<entry[\s>]/i).slice(1).map((chunk) => {
    const it = chunk.split(/<\/entry>/i)[0];
    return { id: decode(tag(it, 'yt:videoId')), title: decode(tag(it, 'title')).replace(/\s+/g, ' '), date: kstDay(decode(tag(it, 'published'))) };
  }).filter((v) => v.title && /^[\w-]{11}$/.test(v.id));
}

async function main() {
  let prev = {};
  try { prev = JSON.parse(await get(LIVE)); }
  catch { try { prev = JSON.parse(await readFile(OUT, 'utf8')); } catch { /* 처음 돌릴 때는 직전 내용이 없다 */ } }

  const out = { asOf: new Date().toISOString(), blog: Array.isArray(prev.blog) ? prev.blog : [], videos: Array.isArray(prev.videos) ? prev.videos : [] };

  try {
    const blog = parseBlog(await get(BLOG_RSS));
    if (blog.length) out.blog = blog.slice(0, KEEP);
    else console.log('::warning::블로그 새 글 목록이 비어 있어 직전 내용을 그대로 씁니다.');
  } catch (e) { console.log(`::warning::블로그 새 글을 받지 못해 직전 내용을 그대로 씁니다: ${e.message}`); }

  try {
    const videos = parseVideos(await get(YT_RSS));
    if (videos.length) out.videos = videos.slice(0, KEEP);
    else console.log('::warning::유튜브 영상 목록이 비어 있어 직전 내용을 그대로 씁니다.');
  } catch (e) { console.log(`::warning::유튜브 영상을 받지 못해 직전 내용을 그대로 씁니다: ${e.message}`); }

  await writeFile(OUT, JSON.stringify(out, null, 1) + '\n');
  console.log(`feed.json: 블로그 ${out.blog.length}건, 영상 ${out.videos.length}건`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
