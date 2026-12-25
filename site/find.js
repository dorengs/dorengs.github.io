{
const $ = (id) => document.getElementById(id);
// 물건 자료는 하루 네 번 장부에서 다시 만든다. 사흘 넘게 갱신이 멈추면 팔린 물건을 있다고 하지 않도록 숨긴다.
const AT = new Date(window.YS_FIND_AT || 0), OLD = Date.now() - AT > 3 * 86400000, F = OLD ? [] : window.YS_FIND;
let S = { tab: 'buy', budget: 50, sit: 'one', group: '전체', size: '전체', more: false, open: '', cx: '신현대', py: '35평' };
const SITS = [['one', '이 집 한 채', '무주택이거나 지금 집을 팔고 이사'], ['two', '두 채가 됨', '취득세 8%, 대출 없음']];
const GROUPS = ['전체', '미성', '신현대', '구현대', '한양'], SIZES = ['전체', '30평대까지', '40·50평대', '60평 이상'];
const NEAR = 2, FIRST = 5;   // 근접 기준(억), 처음에 보여 줄 줄 수

// 전광판 자료
let B = null;   // [{i, zone, unit, py, high, recent}]
const trade = (s) => { if (!s) return null; const f = s.split(','); return { p: +f[0], d: f[1], fl: f[2], flag: f[4] || '' }; };
const eok = (m) => { const e = Math.floor(m / 10000), r = m % 10000; return e + '억' + (r ? ' ' + r.toLocaleString('ko-KR') : ''); };
const ymd = (d) => d.slice(0, 4) + '.' + d.slice(4, 6) + '.' + d.slice(6, 8);
const key = (u, p) => u.replace(/\s/g, '') + ' ' + p;
window.ysReady = () => {
  const A = window.APG; if (!A || !A.cfg) return;
  const line = {}; A.lines.forEach((l) => { const f = l.split('|'); line[f[0]] = f; });
  B = A.cfg.map((c, i) => { const f = c.split('|'), l = line[i] || []; return { i, unit: f[1], py: f[3], high: trade(l[5]), recent: (l[6] || '').split(';').map(trade).filter(Boolean) }; });
  draw();
};
const boardOf = (k) => B && B.find((b) => key(b.unit, b.py) === k);

function item(d, near) {
  const k = d[2] + ' ' + d[3], open = S.open === k, b = boardOf(k), t = b && b.recent.find((x) => !x.flag.includes('D'));
  return `<div class="f-item"><div class="f-row">
<div><b class="f-nm">${k}</b><small>${d[0]}구역</small></div>
<div class="f-mid"><b class="f-st ${near ? 'f-near' : 'f-in'}"><i aria-hidden="true"></i>${near ? '근접한 조율할 만한 물건이 있습니다' : '예산 안에 물건이 있습니다'}</b>
${t ? `<button type="button" class="f-deal" data-board="${b.i}">최근 실거래 ${eok(t.p)} (${ymd(t.d).slice(2, 7)}) 자세히 보기</button>` : ''}</div>
<button class="f-ask" type="button" data-open="${k}" aria-expanded="${open}" aria-label="${k} ${open ? '문의 닫기' : '물건 전화 문의'}">${open ? '닫기' : '전화 문의'}</button></div>
${open ? `<div class="f-tel"><p>${k} 물건은 전화로 안내해 드립니다.</p><a class="js-call" data-from="find_buy" href="tel:025423400">02-542-3400</a><p>이렇게 말씀해 주세요. <b>"홈페이지에서 봤는데, ${S.budget}억으로 ${k} 물건이 궁금합니다."</b></p></div>` : ''}</div>`;
}

function drawBuy() {
  const need = (d) => d[S.sit === 'one' ? 4 : 5];
  const inSize = (p) => { const n = parseInt(p, 10); return S.size === '전체' || (S.size === '30평대까지' ? n < 40 : S.size === '40·50평대' ? n >= 40 && n < 60 : n >= 60); };
  const all = F.filter((d) => (S.group === '전체' || d[1] === S.group) && inSize(d[3]));
  const inn = all.filter((d) => need(d) <= S.budget).sort((a, b) => need(b) - need(a));
  const near = all.filter((d) => need(d) > S.budget && need(d) <= S.budget + NEAR);
  const where = (S.group === '전체' ? '압구정 ' : S.group + ' ') + (S.size === '전체' ? '' : S.size + ' ');
  const cut = S.more ? inn.length : Math.max(2, FIRST - near.length), any = inn.length || near.length;
  $('budget').value = S.budget; $('budget').setAttribute('aria-valuetext', S.budget + '억 원'); $('won').textContent = S.budget;
  for (const k of ['sit', 'group', 'size']) for (const b of $(k).children) b.setAttribute('aria-pressed', S[k] === b.dataset.v);
  $('fold').textContent = [S.group, S.size, S.sit === 'two' ? '두 채' : ''].filter((x) => x && x !== '전체').join(' · ') || '단지·크기 고르기';
  $('f-h').textContent = any ? S.budget + '억이면 볼 수 있는 물건이 있습니다' : OLD ? '물건을 다시 확인하고 있습니다' : '이 조건에 맞는 물건은 지금 없습니다';
  $('f-sub').textContent = any
    ? where + [inn.length ? inn.length + '개 평형이 예산 안에 있습니다' : '', near.length ? near.length + '개 평형은 근접한 조율할 만한 물건이 있습니다' : ''].filter(Boolean).join('. ') + '.'
    : OLD ? '지금 볼 수 있는 물건은 전화로 바로 확인해 드립니다.' : '조건을 바꿔 보시거나 전화 주세요. 찾으시는 조건을 말씀해 주시면 함께 찾아 드립니다.';
  $('rows').innerHTML =
    (near.length ? '<h3 class="f-kind f-near">조율할 만한 물건</h3>' + near.map((d) => item(d, true)).join('') : '') +
    (inn.length ? `<h3 class="f-kind f-in ${near.length ? 'f-gap' : ''}">예산 안</h3>` + inn.slice(0, cut).map((d) => item(d, false)).join('') : '') +
    (inn.length > cut || S.more ? `<button class="f-more" type="button" data-more>${S.more ? '줄여서 보기' : '예산 안 평형 ' + (inn.length - cut) + '개 더 보기'}</button>` : '') +
    (any ? '' : '<a class="btn btn-dark js-call" data-from="find_none" href="tel:025423400">전화 02-542-3400</a>');
}

function drawSell() {
  if (!B) { $('s-out').innerHTML = '<p class="f-sub">거래 자료를 불러오는 중입니다.</p>'; return; }
  const units = [...new Set(B.map((b) => b.unit))], mine = B.filter((b) => b.unit === S.cx);
  if (!mine.some((b) => b.py === S.py)) S.py = mine[0].py;
  $('s-cx').innerHTML = units.map((u) => `<option${u === S.cx ? ' selected' : ''}>${u}</option>`).join('');
  $('s-py').innerHTML = mine.map((b) => `<option${b.py === S.py ? ' selected' : ''}>${b.py}</option>`).join('');
  const b = mine.find((x) => x.py === S.py), last = b.recent[0], nm = `${b.unit} ${b.py}`;
  const box = (h, t) => `<div><dt>${h}</dt><dd>${t ? `<b>${eok(t.p)}</b><span>${ymd(t.d)} · ${t.fl}층</span>` : '<b>-</b><span>신고된 거래 없음</span>'}</dd></div>`;
  $('s-out').innerHTML = `<h2 class="f-h">${nm}</h2><p class="f-sub">2006년 이후 신고된 거래 가운데 최고가와 가장 최근 거래입니다.</p>
<dl class="f-two">${box('역대 최고가', b.high)}${box('최근 거래', last)}</dl>
${b.recent.length > 1 ? `<ul class="f-list">${b.recent.slice(1, 5).map((t) => `<li><span>${ymd(t.d)} · ${t.fl}층${t.flag.includes('D') ? ' · 직거래' : ''}</span><b>${eok(t.p)}</b></li>`).join('')}</ul>` : ''}
<button type="button" class="f-open" data-board="${b.i}">전광판에서 가격 흐름 보기 →</button>
<div class="f-tel"><p>지금 얼마에 내놓으면 좋을지 전화로 상담해 드립니다.</p><a class="js-call" data-from="find_sell" href="tel:025423400">02-542-3400</a><p>이렇게 말씀해 주세요. <b>"홈페이지에서 봤는데, ${nm} 팔려고 합니다."</b></p></div>`;
}

function draw() {
  for (const t of ['buy', 'sell']) { $('t-' + t).setAttribute('aria-selected', S.tab === t); $('p-' + t).hidden = S.tab !== t; }
  drawBuy(); drawSell();
}
const set = (o) => { S = { ...S, ...o }; draw(); };

if (!OLD) { const p = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' }); $('f-at').textContent = p.format(AT) + ' 갱신. '; }
$('sit').innerHTML = SITS.map((s) => `<button type="button" data-v="${s[0]}">${s[1]}<span>${s[2]}</span></button>`).join('');
for (const [id, xs] of [['group', GROUPS], ['size', SIZES]]) $(id).innerHTML = xs.map((g) => `<button type="button" data-v="${g}">${g}</button>`).join('');
for (const t of ['buy', 'sell']) $('t-' + t).addEventListener('click', () => { set({ tab: t }); gtag('event', 'intent_tab', { intent: t }); });
$('fold').addEventListener('click', (e) => { const b = e.currentTarget; b.setAttribute('aria-expanded', b.getAttribute('aria-expanded') !== 'true'); });
$('budget').addEventListener('input', (e) => set({ budget: +e.target.value, more: false, open: '' }));
for (const b of document.querySelectorAll('[data-step]')) b.addEventListener('click', () => set({ budget: Math.max(20, Math.min(200, S.budget + +b.dataset.step)), more: false, open: '' }));
for (const k of ['sit', 'group', 'size']) $(k).addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set({ [k]: b.dataset.v, more: false, open: '' }); });
$('s-cx').addEventListener('change', (e) => set({ cx: e.target.value }));
$('s-py').addEventListener('change', (e) => set({ py: e.target.value }));
$('rows').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || 'board' in b.dataset) return;
  if ('more' in b.dataset) return set({ more: !S.more });
  const k = b.dataset.open; set({ open: S.open === k ? '' : k });
  document.querySelector(`[data-open="${k}"]`).focus({ preventScroll: true });
});

// 전광판 창: 보던 화면 위에 연다. 고른 예산·평형과 보던 위치가 그대로 남는다.
const pop = $('b-pop'), bodyEl = $('b-body'), HASH = '#sales';
function openBoard(row) {
  const f = document.createElement('iframe');
  f.title = '압구정 실거래 전광판'; f.src = '/apgujeong/' + (row === '' ? '' : '#row-' + row);
  bodyEl.replaceChildren(f);
  if (!pop.open) pop.showModal();
  document.documentElement.classList.add('pop-on');
  if (location.hash !== HASH) location.hash = HASH;      // 휴대폰 뒤로 가기로도 닫히게 한다
  gtag('event', 'board_open', { from_row: row });
}
function shut() { if (pop.open) pop.close(); }
pop.addEventListener('close', () => {
  bodyEl.replaceChildren(); document.documentElement.classList.remove('pop-on');
  if (location.hash === HASH) try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
});
pop.querySelector('.b-back').addEventListener('click', shut);
addEventListener('hashchange', () => { if (location.hash !== HASH) shut(); else if (!pop.open) openBoard(''); });
addEventListener('message', (e) => { if (e.data === 'ys-close-board') shut(); });
document.addEventListener('click', (e) => { const b = e.target.closest('[data-board]'); if (b) openBoard(b.dataset.board); });

draw();
if (window.APG) window.ysReady();
if (location.hash === HASH) openBoard('');
}
