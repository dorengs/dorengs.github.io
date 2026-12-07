// 임시 점검용: 보도자료를 가져올 기관 주소들이 GitHub 서버에서 열리는지, 어떤 모양으로 오는지 확인한다.
// 결과는 site/probe.json 에 남고, 공개자료 메뉴가 완성되면 이 파일과 워크플로 단계는 지운다.
import { writeFile } from 'node:fs/promises';

const UA = 'Mozilla/5.0 (compatible; yonseirealty-feed/1.0; +https://yonseirealty.co.kr)';
const T = {
  korea_rss_guide: 'https://www.korea.kr/etc/rss.do',
  korea_molit: 'https://www.korea.kr/rss/dept_molit.xml',
  korea_moef: 'https://www.korea.kr/rss/dept_moef.xml',
  korea_mofe: 'https://www.korea.kr/rss/dept_mofe.xml',
  korea_press: 'https://www.korea.kr/rss/pressrelease.xml',
  korea_robots: 'https://www.korea.kr/robots.txt',
  molit_rss_page: 'https://www.molit.go.kr/USR/p_etc_rsssvc/m_123/ers.jsp',
  molit_rss: 'http://www.molit.go.kr/dev/board/board_rss.jsp?rss_id=NEWS',
  moef_home: 'https://www.moef.go.kr/',
  seoul_rss: 'https://seoulboard.seoul.go.kr/rss/RSSGenerator?bbsNo=158',
  seoul_list: 'https://www.seoul.go.kr/news/news_report.do',
  seoul_robots: 'https://seoulboard.seoul.go.kr/robots.txt',
  gangnam_list: 'https://www.gangnam.go.kr/board/B_000031/list.do?mid=ID01_0313',
  gangnam_robots: 'https://www.gangnam.go.kr/robots.txt',
};
const squash = (s) => s.replace(/\s+/g, ' ').trim();
const uniq = (a) => [...new Set(a)];

async function probe(url) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA, 'accept-language': 'ko' }, redirect: 'follow', signal: ctl.signal });
    const buf = Buffer.from(await r.arrayBuffer());
    const ct = r.headers.get('content-type') || '';
    const sniff = buf.subarray(0, 600).toString('latin1');
    const cs = /euc-kr|ms949|ks_c_5601/i.test(ct + sniff) ? 'euc-kr' : 'utf-8';
    const text = new TextDecoder(cs).decode(buf);
    const out = { status: r.status, finalUrl: r.url, contentType: ct, charset: cs, bytes: buf.length, head: squash(text.slice(0, 700)) };
    const items = text.match(/<item[\s>][\s\S]*?<\/item>/g);
    if (items) { out.itemCount = items.length; out.firstItem = items[0].slice(0, 1600); out.secondItem = (items[1] || '').slice(0, 900); }
    const rss = uniq(text.match(/[\w:/.?=&;%-]*rss[\w:/.?=&;%-]*/gi) || []).slice(0, 200);
    if (rss.length) out.rssMentions = rss;
    for (const key of ['국토교통부', '재정경제부', '기획재정부', '기획예산처']) {
      const i = text.indexOf(key);
      if (i >= 0) (out.around ||= {})[key] = squash(text.slice(Math.max(0, i - 200), i + 300));
    }
    const tb = text.indexOf('<tbody');
    if (tb >= 0) out.tbody = text.slice(tb, tb + 4000);
    const views = uniq(text.match(/[\w/.-]*view\.do[^"'\s<>]*/g) || []).slice(0, 8);
    if (views.length) out.viewLinks = views;
    return out;
  } catch (e) {
    return { error: String(e && e.message || e), cause: String(e && e.cause && (e.cause.code || e.cause.message) || '') };
  } finally { clearTimeout(timer); }
}

const result = { at: new Date().toISOString() };
for (const [k, url] of Object.entries(T)) { result[k] = { url, ...(await probe(url)) }; console.log(k, result[k].status || result[k].error, result[k].cause || ''); }
await writeFile(new URL('../site/probe.json', import.meta.url), JSON.stringify(result, null, 1));
