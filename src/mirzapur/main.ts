// Fills the small-town UP page from the same content.ts as the regular site, so the facts can never differ.
import { ASSISTANT_CASE, BUILT_ACROSS, DEFAULTS, FEATURES, JOURNEY, LINKS, LOOPS, OFF_CLOCK, PLAYGROUND, RECOGNITION, SIGNALS, SKILLS } from '../content';
import type { Feature, PlayItem } from '../content';
import { startHopper } from './hopper';

type Link = { label: string; href: string };

const $ = (id: string) => document.getElementById(id)!;
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const CASE_HASH = '#case/assistant';
// The deep dive opens on this page. Snake only lives on the regular site.
const attrs = (h: string) => (h === CASE_HASH ? `href="${h}"` : `href="${h === '#play' ? '/#playground' : h}" target="_blank" rel="noopener"`);
const btn = (l: Link, solid = false) => `<a class="btn btn--body${solid ? ' btn--solid' : ''}" ${attrs(l.href)}>${esc(l.label)}</a>`;

/* ── Tabs, shared by the ledger and the capabilities ── */
function tabs(list: HTMLElement, panels: HTMLElement) {
  const buttons = [...list.children] as HTMLButtonElement[];
  const steps: Record<string, number> = list.getAttribute('aria-orientation') === 'vertical'
    ? { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } : { ArrowRight: 1, ArrowLeft: -1 };
  const pick = (n: number, focus = false) => {
    buttons.forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === n)); b.tabIndex = i === n ? 0 : -1;
      panels.children[i].classList.toggle('is-on', i === n);
    });
    if (focus) buttons[n].focus();
  };
  buttons.forEach((b, i) => {
    b.onclick = () => pick(i);
    b.onkeydown = e => { const d = steps[e.key]; if (d) { e.preventDefault(); pick((i + d + buttons.length) % buttons.length, true); } };
  });
  pick(0);
}

/* ── Hero ledger ── */
$('loops').innerHTML = LOOPS.map((l, i) => `<button role="tab" id="tab${i}" aria-controls="page${i}">${esc(l.name)}</button>`).join('');
$('pages').innerHTML = LOOPS.map((l, i) => {
  const rows = [['Shikayat', 'Ticket', `“${l.ticket}”`], ['Jad', 'Pattern', l.pattern], ['Ilaaj', 'Tool', l.tool], ['Hisaab', 'Result', l.result]];
  return `<dl class="page" role="tabpanel" id="page${i}" aria-labelledby="tab${i}">${rows.map(([hi, en, text], n) =>
    `<div class="row${n === 3 ? ' row--total' : ''}"><dt>${hi}<span>${en}</span></dt><dd>${esc(text)}</dd></div>`).join('')}</dl>`;
}).join('');
tabs($('loops'), $('pages'));

$('across').insertAdjacentHTML('beforeend', BUILT_ACROSS.map(b => `<span><b>${esc(b.org)}</b> ${esc(b.what)}</span>`).join(''));

$('ads').innerHTML = SIGNALS.map(s => `<article class="ad"><p class="ad__val">${esc(s.value)}</p><h3>${esc(s.title)}</h3><p>${esc(s.body)}</p><p>${esc(s.tag)}</p></article>`).join('');

/* ── The two shops. The little screens are the regular site's demo ones. ── */
const QUEUES = ['FS 58', 'Admin 41', 'Net 33', 'Win 29', 'Nix 24', 'Bu 19', 'Hw 16'];
const CASES = [
  ['#48213', 'SMB write latency on H5600 pool', 'NAC'], ['#48227', 'SyncIQ policy stuck after upgrade', 'Knowledge gap'],
  ['#48240', 'Quota alerts not reaching SMTP', 'Customer delay'], ['#48251', 'NFS mount hangs on client', 'NAC'],
];
const SCREENS: Record<Feature['id'], string> = {
  assistant: `<div class="ui" role="img" aria-label="Illustration: the assistant answering a OneFS question inside the web console with a copyable command and a cited source">
    <div class="ui__bar"><b>PowerScale OneFS</b><span>12 nodes healthy</span></div>
    <div class="ui__in"><p class="ui__q">How do I create an SMB share for /ifs/data/finance?</p><b>Assistant</b><p>Create the share from the CLI with:</p>
      <div class="ui__code"><code>isi smb shares create finance /ifs/data/finance</code><small>Copy</small></div>
      <p class="ui__src">OneFS CLI Command Reference</p><p>Answered from the WebUI guides only</p></div>
    <p class="ui__demo">Demo data</p></div>`,
  l2: `<div class="ui" role="img" aria-label="Illustration: the L2 review board with skill queues, case verdicts and the router's 41% agreement with human labels">
    <div class="ui__bar"><b>L2 Review</b><span>300 cases this week</span></div>
    <div class="ui__in"><div class="ui__tabs">${QUEUES.map(t => `<span>${t}</span>`).join('')}</div>
      ${CASES.map(([id, what, verdict]) => `<div class="ui__row"><code>${id}</code><span>${what}</span><em>${verdict}</em></div>`).join('')}
      <div class="ui__agree"><span>Router agrees with human label</span><b>41%</b></div><div class="ui__track"><i></i></div></div>
    <p class="ui__demo">Demo data</p></div>`,
};
$('shops').innerHTML = FEATURES.map(f => `<article class="shop">
  <div class="shop__sign"><h3>${esc(f.title)}</h3><p>${esc(f.kind)}</p></div><div class="awning" aria-hidden="true"></div>
  <div class="shop__in">${SCREENS[f.id]}<div><p class="shop__q">${esc(f.question)}</p>
    <ol class="steps">${f.steps.map(s => `<li><b>${esc(s.title)}</b>${esc(s.body)}</li>`).join('')}</ol>
    <div class="cta">${btn(f.primary, true)}${btn(f.secondary)}</div><p class="shop__note">${esc(f.note)}</p></div></div></article>`).join('');

$('lamps').innerHTML = Array.from({ length: 30 }, (_, i) => `<i style="--i:${i}"></i>`).join('');
$('awards').innerHTML = RECOGNITION.map(r => `<div><dt>${esc(r.date)}</dt><dd><b>${esc(r.title)}</b>${r.note ? '<br>' + esc(r.note) : ''}</dd></div>`).join('');

/* ── Capabilities ── */
$('planks').innerHTML = SKILLS.map((s, i) => `<button role="tab" id="sk${i}" aria-controls="skp${i}">${esc(s.label)}</button>`).join('');
$('craft').innerHTML = SKILLS.map((s, i) => `<div class="craft__p" role="tabpanel" id="skp${i}" aria-labelledby="sk${i}"><p class="craft__sum">${esc(s.summary)}</p>${s.evidence.map(e => {
  const inner = `<b>${esc(e.title)}</b><p>${esc(e.body)}</p>`;
  return e.href ? `<a class="ev" ${attrs(e.href)}>${inner}</a>` : `<div class="ev">${inner}</div>`;
}).join('')}</div>`).join('');
tabs($('planks'), $('craft'));

/* ── Playground. The drawings are the regular site's own. ── */
const GLYPHS: Record<PlayItem['glyph'], string> = {
  flow: '<rect x="6" y="26" width="26" height="20" rx="5"/><rect x="47" y="8" width="26" height="20" rx="5"/><rect x="47" y="44" width="26" height="20" rx="5"/><rect x="88" y="26" width="26" height="20" rx="5" stroke="var(--accent)"/><path d="M32 36h6l9-18M38 36l9 18M73 18h6l9 18M73 54h6l9-18"/>',
  doc: '<rect x="38" y="6" width="44" height="60" rx="6"/><path d="M48 20h24M48 30h24M48 40h14"/><circle cx="76" cy="52" r="9" stroke="var(--accent)"/><path d="m82.5 58.5 6 6" stroke="var(--accent)"/>',
  display: '<rect x="8" y="12" width="48" height="32" rx="4"/><rect x="64" y="12" width="48" height="32" rx="4" stroke="var(--accent)"/><path d="M26 58h12M32 44v14M82 58h12M88 44v14"/><path d="M54 28h12" stroke-dasharray="2 4"/>',
  wallet: '<rect x="22" y="16" width="62" height="42" rx="8"/><path d="M84 30H70a7 7 0 0 0 0 14h14"/><circle cx="71" cy="37" r="1.5" fill="currentColor"/><path d="M92 20h12a4 4 0 0 1 4 4v10" stroke="var(--accent)"/><path d="m104 30 4 4 4-4" stroke="var(--accent)"/>',
  shield: '<path d="M60 8 36 17v18c0 15 10 24 24 29 14-5 24-14 24-29V17Z"/><path d="M48 18v18c0 9 5 15 12 18 7-3 12-9 12-18V18" stroke="var(--accent)"/><path d="m54 35 4 4 8-9"/>',
  rack: '<rect x="30" y="6" width="60" height="60" rx="6"/><path d="M30 26h60M30 46h60"/><circle cx="78" cy="16" r="2.4" fill="var(--ok)" stroke="none"/><circle cx="78" cy="36" r="2.4" fill="var(--ok)" stroke="none"/><circle cx="78" cy="56" r="2.4" fill="var(--accent)" stroke="none"/><path d="M40 16h22M40 36h22M40 56h22"/>',
  jetpack: '<circle cx="64" cy="14" r="7"/><path d="M64 21v20M64 27l18 4M64 41l10 9M64 41l-3 13"/><path d="M80 27h16v5H80"/><rect x="46" y="21" width="11" height="22" rx="5"/><path d="M48 48l3.5 15 3.5-15" stroke="var(--accent)"/><path d="M8 60h24M88 60h24"/><path d="M20 60V44l10 4-10 4" stroke="var(--accent)"/>',
  snake: '<path d="M18 50h30V28h26v16h22"/><rect x="94" y="40" width="8" height="8" rx="2" fill="var(--accent)" stroke="none"/><rect x="40" y="16" width="6" height="6" rx="1.5"/>',
};
const PAPER = ['#f3b3bf', '#f6d160', '#b7d08c', '#a5cfdd', '#f3ab74'];
const FILTERS = [['All', `All ${PLAYGROUND.length}`], ['Build', 'Builds'], ['Research', 'Research'], ['Prototype', 'Prototypes'], ['Game', 'Game']];
const track = $('track'), prev = $('prev') as HTMLButtonElement, next = $('next') as HTMLButtonElement;
const arrows = () => { prev.disabled = track.scrollLeft < 8; next.disabled = track.scrollLeft > track.scrollWidth - track.clientWidth - 8; };
const drawBills = (kind: string) => {
  const bills = PLAYGROUND.map((p, i) => ({ p, paper: PAPER[i % PAPER.length] })).filter(({ p }) => kind === 'All' || p.kind === kind);
  track.innerHTML = bills.map(({ p, paper }, n) => `<article class="bill" style="--c:${paper}">
    <p class="bill__top"><span>${p.kind}</span><span>${String(n + 1).padStart(2, '0')}</span></p>
    <svg viewBox="0 0 120 72" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GLYPHS[p.glyph]}</svg>
    <h3>${esc(p.title)}</h3><p>${esc(p.line)}</p>${p.takeaway ? `<p class="take">${esc(p.takeaway)}</p>` : ''}<p class="tags">${p.tags.map(esc).join(', ')}</p>
    <div class="cta">${p.links.length ? p.links.map((l, i) => btn(l, i === 0)).join('') : '<span>You’re looking at it.</span>'}</div></article>`).join('');
  track.scrollLeft = 0; arrows();
};
$('filters').innerHTML = FILTERS.map(([k, label]) => `<button data-kind="${k}" aria-pressed="${k === 'All'}">${label}</button>`).join('');
$('filters').onclick = e => {
  const b = (e.target as HTMLElement).closest('button'); if (!b) return;
  for (const x of $('filters').children) x.setAttribute('aria-pressed', String(x === b));
  drawBills(b.dataset.kind!);
};
const smooth = () => (matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
prev.onclick = () => track.scrollBy({ left: -340, behavior: smooth() });
next.onclick = () => track.scrollBy({ left: 340, behavior: smooth() });
track.onscroll = arrows; addEventListener('resize', arrows); drawBills('All');

/* ── Journey ── */
const STOPS = [...JOURNEY, { when: 'Now', org: 'Open to product roles', role: 'Based in Bengaluru', note: 'Product roles where customer signal and the ability to build both count.' }];
$('line').innerHTML = STOPS.map(j => `<li class="stop"><div class="sboard"><b>${esc(j.org)}</b><span>${esc(j.role)}</span></div><div class="posts" aria-hidden="true"></div><div class="txt"><time>${esc(j.when)}</time><p>${esc(j.note)}</p></div></li>`).join('') + '<li class="rail" aria-hidden="true"></li>';
const placeRail = () => {   // the track runs just under the station boards, whatever height they come out at
  const rail = document.querySelector<HTMLElement>('.rail')!, post = document.querySelector<HTMLElement>('.posts')!;
  rail.style.top = post.offsetParent ? post.offsetTop + 'px' : '';
};
placeRail(); addEventListener('resize', placeRail); document.fonts.ready.then(placeRail);

$('off').innerHTML = OFF_CLOCK.map(o => `<li>${esc(o)}</li>`).join('');
$('defaults').innerHTML = DEFAULTS.map((d, i) => `<details${i ? '' : ' open'}><summary>${esc(d.h)}</summary><p>${esc(d.p)}</p></details>`).join('');

/* ── Contact ── */
const mail = $('mail') as HTMLAnchorElement, copy = $('copy');
mail.textContent = LINKS.email; mail.href = 'mailto:' + LINKS.email;
copy.onclick = async () => {
  try { await navigator.clipboard.writeText(LINKS.email); copy.textContent = 'Copied'; setTimeout(() => { copy.textContent = 'Copy email'; }, 2000); }
  catch { location.href = mail.href; }
};
$('links').innerHTML = btn({ label: 'Connect on LinkedIn', href: LINKS.linkedin }, true) + btn({ label: 'See the code on GitHub', href: LINKS.github }) + btn({ label: 'Résumé (PDF)', href: LINKS.resume });

/* ── Deep dive. It has its own address, as on the regular site, so it can be linked and survives a refresh. ── */
const dive = $('case') as HTMLDialogElement, c = ASSISTANT_CASE;
dive.innerHTML = `<h2 id="case-t" tabindex="-1">${esc(c.title)}</h2><p>${esc(c.sub)}</p>
  <dl>${c.facts.map(f => `<div><dt>${esc(f.k)}</dt><dd>${esc(f.v)}</dd></div>`).join('')}</dl>
  ${c.sections.map(s => `<h3>${esc(s.h)}</h3>${(s.p ?? []).map(t => `<p>${esc(t)}</p>`).join('')}${s.list ? `<ul>${s.list.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`).join('')}
  <div class="cta">${c.links.map(l => btn(l)).join('')}<button class="btn" id="case-x">Back to the work</button></div>`;
const openCase = () => { if (!dive.open) dive.showModal(); dive.scrollTop = 0; $('case-t').focus({ preventScroll: true }); };
const closeCase = () => { if (location.hash === CASE_HASH) history.replaceState(null, '', location.pathname); dive.close(); };
const syncCase = () => { if (location.hash === CASE_HASH) openCase(); else closeCase(); };
document.addEventListener('click', e => {
  const t = e.target as HTMLElement;
  if (t.closest(`a[href="${CASE_HASH}"]`) && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); history.pushState(null, '', CASE_HASH); openCase(); }
  else if (t === dive || t.id === 'case-x') closeCase();
});
dive.onclose = () => { if (!dive.open) closeCase(); };   // Escape
addEventListener('hashchange', syncCase); addEventListener('popstate', syncCase); syncCase();

/* ── Lamps light and the gate comes down once, when they scroll into view ── */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver(seen => seen.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('wait'); io.unobserve(e.target); } }), { threshold: 0.45 });
  document.querySelectorAll('[data-watch]').forEach(el => { el.classList.add('wait'); io.observe(el); });
}

startHopper();
