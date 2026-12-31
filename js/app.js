/* Nexilix v1: static single-page app, hash routing, no build step. */
(function () {
'use strict';
const D = window.ELIXUS;
const S = D.stages, IDS = S.map(s => s[0]);
const N = Object.fromEntries(S.map(s => [s[0], s[1]]));
const SHORT = id => N[id].replace(/ \(.*\)/, '');
const L = D.links.map(([a, b, s, e, d]) => ({ a, b, s, e, d }));
const PH = D.phases;
const SECS = D.sections, PHASES = SECS.map(x => [x[0], x[1], x[2]]);
const SEC = Object.fromEntries(SECS.map(x => [x[0], { id: x[0], name: x[1], color: x[2], desc: x[3], ids: x[4] }]));
const secLink = id => `<a href="#section/${PH[id]}">${esc(PHN[PH[id]])}</a>`;
const PHN = Object.fromEntries(PHASES.map(p => [p[0], p[1]]));
const NEW = new Set(['PAT']);
const PROBS = D.problems || [];
const problemsFor = id => PROBS.filter(p => p.path.includes(id));
const probChip = p => `<a class="chip" href="#problems/${p.id}">${esc(p.title)}</a>`;
const trace = ids => `<div class="trace">${ids.map((s, k) => `${k ? '<span class="arrow">→</span>' : ''}<a class="chip" href="#sector/${s}" title="${esc(N[s])}">${esc(SHORT(s))}</a>`).join('')}</div>`;
const docChip = n => DOCS.has(slug(n)) ? docLink(n) : `<span class="chip">${esc(n)}</span>`;
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const slug = t => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d } catch (e) { return d } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };
const app = document.getElementById('app');

/* ---------- documents index ---------- */
// A document is named in a sector's key documents, or carries a link ("Carried by").
const DOCS = new Map();
function doc(name) {
  const k = slug(name);
  if (!DOCS.has(k)) DOCS.set(k, { name, slug: k, sectors: new Set(), links: [] });
  return DOCS.get(k);
}
S.forEach(s => D.content[s[0]].docs.forEach(n => doc(n).sectors.add(s[0])));
L.forEach(l => {
  const parts = l.d.split(/,\s*/).filter(p => p.length > 2 && !/^\d/.test(p));
  (parts.length ? parts : [l.d]).forEach(p => doc(p).links.push(l));
});
const DOCLIST = [...DOCS.values()].sort((x, y) => x.name.localeCompare(y.name));
const DM = D.docmeta;
DOCLIST.forEach(d => { const m = DM.items[d.name] || ['RR', 'N', 'M', 1];
  d.purpose = m[0]; d.ctd = m[1]; d.who = m[2]; d.check = !!m[3];
  const ps = d.sectors.size ? [...d.sectors] : [...new Set(d.links.map(l => l.a))];
  d.secs = [...new Set(ps.map(i => D.phases[i]).filter(Boolean))]; });
const DIMS = [['section', 'Lifecycle section'], ['purpose', 'Purpose'], ['ctd', 'CTD module'], ['who', 'Who prepares it']];
const dimVals = dim => dim === 'section' ? D.sections.map(x => [x[0], x[1]]) : Object.entries(DM[dim]);
const dimLabel = (dim, v) => dim === 'section' ? (SEC[v] ? SEC[v].name : v) : DM[dim][v];
const docVals = (d, dim) => dim === 'section' ? d.secs : [d[dim]];
const docLabels = d => DIMS.map(([dim, name]) => `<div class="dlab"><span class="eyebrow">${name}</span>${docVals(d, dim).map(v => `<a class="chip" href="#documents/${dim}=${v}">${esc(dimLabel(dim, v))}</a>`).join('') || '<span class="note">None</span>'}</div>`).join('');
const docLink = name => `<a class="chip" href="#doc/${slug(name)}">${esc(name)}</a>`;
const carried = d => d.split(/,\s*/).map(p => p.length > 2 && !/^\d/.test(p) ? `<a href="#doc/${slug(p)}">${esc(p)}</a>` : esc(p)).join(', ');

/* ---------- shared bits ---------- */
function chain() {
  return `<div class="chain" role="list">${S.map(s => `<a role="listitem" style="border-top-color:${SEC[PH[s[0]]].color}" href="#sector/${s[0]}"><span class="eyebrow">${s[0]}</span>${esc(SHORT(s[0]))}</a>`).join('')}</div>
  <div class="phase-legend">${PHASES.map(p => `<span style="--c:${p[2]}">${p[1]}</span>`).join('')}</div>`;
}
function libItem(x) {
  const go = x[5] ? `<a class="btn go" href="${esc(x[5])}" target="_blank" rel="noopener">${['Article', 'Book', 'Analysis'].includes(x[0]) ? 'Read' : 'Official source'}</a>` : `<span class="note go">${x[0] === 'Template' ? 'Planned' : 'Reference only'}</span>`;
  return `<div class="item"><div class="type">${esc(x[0])}</div><div style="min-width:0"><div class="t">${esc(x[1])}</div><div class="note">${esc(x[2])}</div><div>${x[3].map(s => `<a class="chip" href="#sector/${s}">${esc(SHORT(s))}</a>`).join('')}${x[4] ? `<span class="chip gxp">${esc(x[4])}</span>` : ''}</div></div>${go}</div>`;
}
const linkRow = (l, other) => `<div class="link"><span class="str s${l.s}" title="Strength ${l.s}">${l.s}</span><div style="min-width:0"><a href="#sector/${other}">${esc(N[other])}</a><div>${esc(l.e)}</div><div class="doc">Carried by: ${carried(l.d)}</div></div></div>`;
const neighbours = id => new Set(L.filter(l => l.a === id || l.b === id).map(l => l.a === id ? l.b : l.a)).size;

/* ---------- views ---------- */
const howto = (items, ex) => `<details class="howto" open><summary>How to read this</summary><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul>${ex ? `<p class="hex"><strong>Example:</strong> ${ex}</p>` : ''}</details>`;
const EST = 'Link strengths (1 to 3) are Nexilix estimates from the process interdependency matrix, not measured data. They will be corrected as practice data come in.';
function closeMenus(except) { document.querySelectorAll('#nav .grp').forEach(g => { if (g === except) return; g.querySelector('.gbtn').setAttribute('aria-expanded', 'false'); g.querySelector('.menu').hidden = true; }); }
document.querySelectorAll('#nav .grp').forEach(g => { const b = g.querySelector('.gbtn'), m = g.querySelector('.menu');
  b.addEventListener('click', e => { e.stopPropagation(); const open = b.getAttribute('aria-expanded') === 'true'; closeMenus(g); b.setAttribute('aria-expanded', String(!open)); m.hidden = open; if (!open) m.querySelector('a').focus({ preventScroll: true }); });
  g.addEventListener('keydown', e => { const as = [...m.querySelectorAll('a')], i = as.indexOf(document.activeElement);
    if (e.key === 'Escape') { closeMenus(); b.focus(); }
    if (e.key === 'ArrowDown' && !m.hidden) { e.preventDefault(); as[(i + 1) % as.length].focus(); }
    if (e.key === 'ArrowUp' && !m.hidden) { e.preventDefault(); as[(i - 1 + as.length) % as.length].focus(); } });
  m.addEventListener('click', () => closeMenus()); });
document.addEventListener('click', e => { if (!e.target.closest('#nav')) closeMenus(); });
const views = {};

const pillars = () => `<section class="grid g3 pillars">
    <div class="card pil" style="--c:#2f6f9f"><span class="eyebrow">Science</span><h3 style="margin-top:4px">What is known, and how</h3><p>The history of each section with how every problem was found, cited to peer-reviewed articles and official investigations. New methods such as docking and AI.</p><p><a href="#history">History</a> · <a href="#sector/AI">Docking &amp; AI</a> · <a href="#library">Library</a></p></div>
    <div class="card pil" style="--c:#7a4fa0"><span class="eyebrow">Regulation</span><h3 style="margin-top:4px">What the rules require</h3><p>The GxP rules, guidelines and documents of every process, linked to the issuing body, and which document carries each link between processes.</p><p><a href="#documents">Documents</a> · <a href="#map">Lifecycle map</a></p></div>
    <div class="card pil" style="--c:#b5651d"><span class="eyebrow">Practice</span><h3 style="margin-top:4px">What happens at work</h3><p>Real problems from regulatory, distribution and pharmacy work, traced across the lifecycle, with fixes and tools you can use today.</p><p><a href="#problems">Problems</a> · <a href="#practice">Impact checker</a> · <a href="#practice/fefo">FEFO check</a></p></div>
  </section>`;

views.home = () => `
  <section><span class="eyebrow">Pharmaceutical knowledge platform</span>
    <h1 style="margin-top:6px">Where science, regulation and practice meet</h1>
    <p class="lead">Nexilix connects what research has proven, what the rules require, and what really happens at work, for every stage of a medicine's life, from the laboratory to disposal after expiry.</p>
    <p style="margin-top:16px"><a class="btn primary" href="#sections">Explore the sections</a> <a class="btn" href="#map">Open the lifecycle map</a> <a class="btn" href="#guide">How to use Nexilix</a></p></section>
  ${pillars()}
  <section class="card"><h2>The life cycle of a medicine</h2><p class="note" style="margin:4px 0 14px">${S.length} processes in ${SECS.length} sections, in the order a medicine passes through them. Tap one to open its page, or <a href="#guide">read how to use Nexilix</a>.</p>${chain()}</section>
  <section><h2 style="margin-bottom:12px">Sections</h2><div class="grid g4">${SECS.map((x, k) => `<a class="card sec" href="#section/${x[0]}" style="--c:${x[2]}"><span class="eyebrow">${k + 1}</span><h3 style="margin-top:2px">${esc(x[1])}</h3><p>${esc(x[3])}</p></a>`).join('')}</div></section>
  <section class="grid g3">
    <a class="card" href="#map"><span class="eyebrow">Explore</span><h3 style="margin-top:4px">Lifecycle map</h3><p>Click a process to light up what it affects and what affects it, with the document that carries each link.</p></a>
    <a class="card" href="#documents"><span class="eyebrow">Find</span><h3 style="margin-top:4px">${DOCLIST.length} documents</h3><p>From the target product profile to the PSUR: where each document is made and which links it carries.</p></a>
    <a class="card" href="#practice"><span class="eyebrow">Apply</span><h3 style="margin-top:4px">Impact checker</h3><p>Pick a process that changes and see who must act next and which documents to update.</p></a>
  </section>
  <section class="grid g2">
    <a class="card" href="#problems"><span class="eyebrow">New</span><h3 style="margin-top:4px">Problems from practice</h3><p>${PROBS.length} real problems from regulatory, distribution and pharmacy work, each traced across the map with its fix.</p></a>
    <a class="card" href="#sector/EOL"><span class="eyebrow">New process</span><h3 style="margin-top:4px">End of life: disposal &amp; environment</h3><p>What happens to expired and unused medicines, and how medicines affect the environment and animals.</p></a>
    <a class="card" href="#sector/AI"><span class="eyebrow">Discover</span><h3 style="margin-top:4px">In silico discovery: docking &amp; AI</h3><p>How virtual screening and AI now shape early discovery, what they can and cannot prove, and what regulators expect.</p></a>
    <div class="card"><span class="eyebrow">Connection of the day</span><h3 style="margin-top:4px">Manufacturing → Sales</h3><p>A shortage or recall at the plant stops sales within days. The link is carried by recall and deviation reports.</p><p><a href="#map/CMC">See it on the map</a></p></div>
  </section>`;

views.map = sel => {
  const totOut = id => L.filter(l => l.a === id).reduce((n, l) => n + l.s, 0), totIn = id => L.filter(l => l.b === id).reduce((n, l) => n + l.s, 0);
  return `<section><h1>Lifecycle map</h1><p class="lead">${S.length} processes, ${L.length} rated links. Click a process to see what it affects (green) and what affects it (amber). Every link names the document that carries it.</p></section>
  <section class="maplayout">
    <div class="card"><div class="maptools">
      <label>Show links of strength <select id="minS" aria-label="Minimum link strength"><option value="1">1 and above</option><option value="2">2 and above</option><option value="3">3 only</option></select></label>
      <span class="key" style="--c:var(--accent)"><i></i>affects</span><span class="key" style="--c:var(--amber)"><i></i>is affected by</span>
      <button id="clr" type="button" ${sel ? '' : 'hidden'}>Clear selection</button></div>
      ${howto(['Each box is a <strong>process</strong> in the life of a medicine. Boxes are grouped into 8 coloured <strong>sections</strong>, from R&amp;D to after expiry.', '<strong>Hover</strong> over a box to preview its links; <strong>click</strong> it to keep them on screen and open its details in the panel on the right.', '<span style="color:var(--accent);font-weight:600">Green</span> lines and boxes are processes this one <strong>affects</strong>. <span style="color:var(--amber);font-weight:600">Amber</span> ones <strong>affect it</strong>.', 'A thick line is a strong link (3), a thin line medium (2), a dashed line weak (1). Use “Show links of strength” to hide weak links.', 'Under each name: ↗ is the total strength of links going out (how much it drives others), ↙ the total coming in (how exposed it is).', EST], 'click <a href="#map/CMC">CMC &amp; manufacturing</a>. A green line runs to Regulatory affairs with strength 3: quality data and GMP status of sites are a condition for approval, carried by CTD Module 3 and the GMP certificate.')}
      <p class="maphint" id="mhint">Hover over a process to preview its links. Click it to keep them on screen.</p>
      <div class="mapscroll"><div class="lmap" id="lmap"><svg class="edges" id="edges" aria-hidden="true"></svg>
      ${PHASES.map((p, k) => `<div class="lcol" style="--c:${p[2]}"><h3><a href="#section/${p[0]}"><span class="num">${k + 1}</span>${esc(p[1])}</a></h3>${S.filter(s => PH[s[0]] === p[0]).map(s => `<button type="button" class="node${NEW.has(s[0]) ? ' new' : ''}" data-id="${s[0]}" aria-pressed="false"><span class="nm">${esc(SHORT(s[0]))}</span><span class="meta"><span class="code">${s[0]}</span><span title="Strength of links out (drives others) and in (exposed to others)">↗ ${totOut(s[0])} · ↙ ${totIn(s[0])}</span></span></button>`).join('')}</div>`).join('')}
      </div></div></div>
    <aside class="card panel" id="panel" aria-live="polite"></aside>
  </section>
  <section class="card"><h2>All connections</h2><p class="note" style="margin:4px 0 8px">The same links as the map, in one table.</p>
  ${howto(['Each <strong>row</strong> is the process that changes. Each <strong>column</strong> is the process it affects. Column codes are listed below the table.', 'The number is the strength: <strong>3</strong> strong, <strong>2</strong> medium, <strong>1</strong> weak. An empty cell means no link is listed. Darker cells are stronger.', '<strong>Out</strong> (last column) adds up how much a process affects others. <strong>In</strong> (last row) adds up how much it is affected by others.', 'Hover a cell to see the effect and the document that carries it; click it to open the row\'s process on the map.', EST], 'row <strong>CMC &amp; manufacturing</strong>, column <strong>RA</strong> shows 3: a manufacturing change strongly affects registration. Regulatory affairs has the highest Out (24), so it drives the most; Sales has the highest In (20), so it is the most exposed.')}<div class="mxwrap"><table class="mx"><tr><th></th>${IDS.map(b => `<th title="${esc(N[b])}">${b}</th>`).join('')}<th title="Total strength out">Out</th></tr>${IDS.map(a => `<tr><th class="rowh" title="${esc(N[a])}"><span class="code">${a}</span> ${esc(SHORT(a))}</th>${IDS.map(b => { const l = L.find(x => x.a === a && x.b === b); return a === b ? '<td>—</td>' : l ? `<td class="c${l.s}" title="${esc(N[a])} → ${esc(N[b])}: ${esc(l.e)} (${esc(l.d)})"><a href="#map/${a}" style="color:inherit;text-decoration:none;display:block">${l.s}</a></td>` : '<td></td>' }).join('')}<td>${totOut(a)}</td></tr>`).join('')}<tr><th title="Total strength in">In</th>${IDS.map(b => `<td>${totIn(b)}</td>`).join('')}<td></td></tr></table></div><p class="note" style="margin-top:10px">${IDS.map(i => `<strong>${i}</strong> ${esc(SHORT(i))}`).join(' · ')}</p></section>`;
};

function panelHtml(id) {
  if (!id) return `<span class="eyebrow">How to use the map</span><h2>Pick a process</h2>
    <p class="note">Click any box on the map. This panel then shows its steps, documents and every dependency, both ways.</p>
    <p class="note">↗ is the total strength of links going out (how much it drives others). ↙ is the total coming in (how exposed it is).</p>
    <h3>Biggest drivers</h3>${IDS.map(i => [i, L.filter(l => l.a === i).reduce((n, l) => n + l.s, 0)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([i, n]) => `<div><a href="#map/${i}">${esc(N[i])}</a> <span class="pill">${n}</span></div>`).join('')}`;
  const c = D.content[id];
  const out = L.filter(l => l.a === id).sort((x, y) => y.s - x.s), inn = L.filter(l => l.b === id).sort((x, y) => y.s - x.s);
  return `<span class="eyebrow">${secLink(id)} · ${id}</span><h2>${esc(N[id])}</h2><p class="note">${esc(c.plain)}</p>
    <p><span class="chip gxp">${esc(c.gxp)}</span></p>
    <h3>Documents</h3><div>${c.docs.map(docLink).join('')}</div>
    <h3>Affects (${out.length})</h3>${out.map(l => linkRow(l, l.b)).join('') || '<p class="note">None.</p>'}
    <h3>Is affected by (${inn.length})</h3>${inn.map(l => linkRow(l, l.a)).join('') || '<p class="note">None.</p>'}
    <p style="margin-top:14px"><a class="btn primary" href="#sector/${id}">Open full page</a></p>`;
}

views.sector = id => {
  const s = S.find(x => x[0] === id); if (!s) return views.notfound();
  const c = D.content[id], i = IDS.indexOf(id);
  const out = L.filter(l => l.a === id).sort((x, y) => y.s - x.s), inn = L.filter(l => l.b === id).sort((x, y) => y.s - x.s);
  const lib = D.library.filter(x => x[3].includes(id));
  const prev = IDS[i - 1], next = IDS[i + 1];
  return `<section class="stagehead"><div><span class="eyebrow">${secLink(id)} · process ${i + 1} of ${S.length}${NEW.has(id) ? ' · new' : ''}</span><h1 style="margin-top:6px">${esc(s[1])}</h1><p class="lead">${esc(c.plain)}</p></div><a class="btn" href="#map/${id}">Show on map</a></section>
  <section class="grid g2">
    <div class="card"><h2>How it works</h2><ol class="steps">${c.steps.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>
    <div class="card"><h2>Rules and documents</h2>
      <p class="eyebrow" style="margin-top:12px">GxP</p><div><span class="chip gxp">${esc(c.gxp)}</span></div>
      <p class="eyebrow" style="margin-top:12px">Official rules</p><div>${c.rules.map(r => `<span class="chip code">${esc(r)}</span>`).join('')}</div>
      <p class="eyebrow" style="margin-top:12px">Key documents</p><div>${c.docs.map(docLink).join('')}</div></div>
  </section>
  ${c.facts ? `<section class="card"><h2>Key facts</h2><div class="facts">${c.facts.map(f => `<div><strong>${esc(f[0])}.</strong> ${esc(f[1])}</div>`).join('')}</div><p class="note" style="margin-top:12px">${esc(c.factsNote || 'Figures as of December 2026, from the SWOT analysis listed in the library. Check the original sources before quoting them.')}</p></section>` : ''}
  ${c.case ? `<section class="card"><span class="tag-ex">Case study</span><h2 style="margin-top:4px">${esc(c.case[0])}</h2><p>${esc(c.case[1])}</p>${c.case[2] ? `<p><a href="${esc(c.case[2])}" target="_blank" rel="noopener">Source</a></p>` : ''}</section>` : ''}
  <section class="grid g2">
    <div class="card"><h2>This process affects</h2>${out.map(l => linkRow(l, l.b)).join('') || '<p class="note">No outgoing links.</p>'}</div>
    <div class="card"><h2>This process is affected by</h2>${inn.map(l => linkRow(l, l.a)).join('') || '<p class="note">No incoming links.</p>'}</div>
  </section>
  ${uzCard(id)}
  ${c.history ? thenNow(c.history) : ''}
  ${problemsFor(id).length ? `<section class="card"><h2>Problems from practice here</h2><p class="note" style="margin:4px 0 8px">Real problems that pass through this process.</p><div>${problemsFor(id).map(probChip).join('')}</div></section>` : ''}
  <section class="grid g2">
    <div class="card"><h2>From the library</h2>${lib.length ? lib.map(libItem).join('') : '<p class="note">No items yet.</p>'}</div>
    <div class="card quiz" id="quiz"><h2>Check yourself</h2><p style="color:var(--ink)">${esc(c.quiz[0])}</p>${c.quiz[1].map((o, k) => `<button type="button" data-k="${k}">${esc(o)}</button>`).join('')}<p class="note" id="qfb" aria-live="polite"></p></div>
  </section>
  <nav class="pager">${prev ? `<a class="btn" href="#sector/${prev}">← ${esc(N[prev])}</a>` : '<span></span>'}${next ? `<a class="btn primary" href="#sector/${next}">${esc(N[next])} →</a>` : ''}</nav>`;
};

const srcLinks = (arr, lab) => arr && arr.length ? `<p class="src"><span>${lab || 'Sources:'}</span> ${arr.map((x, k) => `<a href="${esc(x[1])}" target="_blank" rel="noopener">[${k + 1}] ${esc(x[0])}</a>`).join(' ')}</p>` : '';
const uzCard = id => { const u = (D.uz || {})[id]; if (!u) return '';
  return `<section class="card"><span class="eyebrow">Regulation · Uzbekistan</span><h2 style="margin-top:4px">In Uzbekistan</h2><div class="uzr">${u.map(r => `<div class="uzi"><h3>${esc(r[0])}</h3><p>${esc(r[1])}</p>${srcLinks([r[2]], 'Source:')}<p class="note" style="margin:2px 0 0">Last checked: ${esc(r[3])}. Check lex.uz for later changes before relying on it.</p></div>`).join('')}</div></section>`; };
views.names = () => { const N2 = D.names;
  return `<section><span class="eyebrow">Regulation · Practice</span><h1 style="margin-top:6px">Document name translator</h1><p class="lead">The same document often has a different name in local practice and in the CTD. Find the local name, then ask the manufacturer for the CTD section and the English name.</p></section>
  <section class="card">${howto(['Type any name you have, in English, Russian or Uzbek. The table keeps only matching rows.', '<strong>CTD place</strong> is the module or section where the document sits in the Common Technical Document. Ask the manufacturer for that section and the English name.', '<span class="lv mid">check</span> means the Uzbek name is a working translation that still needs review.'], 'type “НД”: it is the quality specification and analytical procedures, CTD section 3.2.P.5.')}<div class="filters" style="margin-top:12px"><input id="nq" type="search" placeholder="Type a name in English, Russian or Uzbek" aria-label="Filter names" style="width:100%;max-width:420px"></div>
  <div class="mxwrap" style="margin-top:12px"><table class="req" id="ntab"><tr><th>CTD place</th><th>International name</th><th>Russian (CIS practice)</th><th>Uzbek</th><th>Note</th></tr>${N2.rows.map(r => `<tr><td class="mono">${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])} <span class="lv mid">check</span></td><td>${esc(r[4])}</td></tr>`).join('')}</table></div>
  <p class="note" style="margin-top:10px">${esc(N2.note)}</p>${srcLinks(N2.src)}</section>`; };
const caseCard = c => `<article class="card" id="case-${c.id}"><span class="tag-ex">Illustrative case</span><h3 style="margin-top:4px">${esc(c.title)}</h3>
  <ol class="cs">${c.steps.map(x => `<li><a class="chip" href="#sector/${x[0]}">${esc(SHORT(x[0]))}</a><div>${esc(x[1])}<br><span class="note">Document: ${esc(x[2])}</span></div></li>`).join('')}</ol>
  <p><strong>Lesson:</strong> ${esc(c.lesson)}</p><p class="note">Problem: <a href="#problems/${c.problem}">${esc((PROBS.find(p => p.id === c.problem) || {}).title || '')}</a>. Built from typical practice, not a single real case.</p></article>`;
views.documents = () => `<section><h1>Documents</h1><p class="lead">Every document named in Nexilix: the key documents each process produces, and the documents that carry a link from one process to another.</p><p style="margin-top:12px"><a class="btn" href="#collect">How to collect registration documents</a> <a class="btn" href="#names">Document name translator: local name to CTD</a> <a class="btn" href="#library">Library of guidelines and references</a> <a class="btn" href="#standards">Standards and certification: ICH, ISO, GMP</a></p><p class="note" style="margin-top:10px">Each section page also has its own Resources: <a href="#section/rd">R&amp;D</a>, <a href="#section/rg">Regulatory &amp; safety</a> and the others.</p></section>
  <section class="card">${howto(['Every document carries four labels: the <strong>lifecycle section</strong> where it is made, its <strong>purpose</strong>, its place in the <strong>CTD</strong> dossier, and <strong>who prepares it</strong>.', '<strong>Group by</strong> changes the headings. The <strong>filters</strong> can be combined; <strong>Clear</strong> resets them.', 'CTD placement follows ICH M4; documents outside the dossier are “Not part of the CTD”. <span class="lv mid">check</span> marks a label that still needs review.'], 'group by <em>Who prepares it</em> and filter <em>CTD module = Module 3: quality</em> to see what to ask the manufacturer for the quality part of a dossier.')}
  <div class="dtools"><span class="eyebrow">Group by</span><div class="seg" id="dgrp">${DIMS.map(([k, n], i) => `<button type="button" data-g="${k}" class="${i ? '' : 'on'}">${n}</button>`).join('')}</div></div>
  <div class="filters dfil"><input id="dq" type="search" placeholder="Filter by name" aria-label="Filter documents by name">${DIMS.map(([k, n]) => `<select data-f="${k}" aria-label="${n}"><option value="">${n}: all</option>${dimVals(k).map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join('')}</select>`).join('')}<button type="button" id="dclr">Clear</button></div>
  <p class="note" id="dcount" style="margin:12px 0 6px"></p><div id="dlist"></div>${srcLinks(DM.src)}</section>`;

const docProfile = d => { const al = (D.docalias || {})[d.name], P = (D.docprofiles || {})[d.name] || (al && D.docprofiles[al]);
  const alNote = al ? `<p class="note" style="margin-top:8px">Short name for <a href="#doc/${slug(al)}">${esc(al)}</a>; same document.</p>` : '';
  if (!P) return `<section class="card"><h2>About this document</h2><p>${esc(DM.purpose[d.purpose])} document${d.secs.length ? `, made in ${d.secs.map(x => esc(SEC[x].name)).join(' and ')}` : ''}. ${d.ctd === 'N' ? 'It is not part of the CTD dossier.' : `It belongs in CTD ${esc(DM.ctd[d.ctd])}.`} Usually prepared by: ${esc(DM.who[d.who])}.</p>${d.links.length ? `<p>It carries information between processes: ${d.links.map(l => `${esc(SHORT(l.a))} → ${esc(SHORT(l.b))} (${esc(l.e.charAt(0).toLowerCase() + l.e.slice(1))})`).join('; ')}.</p>` : ''}${alNote}<p class="note">A full profile with a sample is planned for this document.</p></section>`;
  const list = a => `<ul class="pl">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  return `<section class="card"><h2>What it is</h2><p>${esc(P.what)}</p>${alNote}</section>
  <section class="grid g2"><div class="card"><h2>When and where it is used</h2><p>${esc(P.when)}</p></div><div class="card"><h2>Who prepares, approves and receives it</h2>${list(P.who)}</div></section>
  <section class="grid g2"><div class="card"><h2>What it contains</h2>${list(P.contents)}</div><div class="card"><h2>Rules that apply</h2>${list(P.rules)}<h2 style="margin-top:16px">Common mistakes</h2>${list(P.mistakes)}</div></section>
  <section class="card"><span class="tag-ex">Illustrative sample</span><h2 style="margin-top:4px">What it looks like</h2><p class="note" style="margin:4px 0 10px">A shortened example for a fictional product, Exampril 10 mg tablets. Not a real document and not a template to submit as is.</p><pre class="sample">${esc(P.sample)}</pre></section>`; };
views.doc = k => {
  const d = DOCS.get(k); if (!d) return views.notfound();
  const secs = [...d.sectors];
  const rel = DOCLIST.filter(x => x !== d && (x.name.toLowerCase().includes(d.name.toLowerCase()) || d.name.toLowerCase().includes(x.name.toLowerCase()))).slice(0, 12);
  return `<section><span class="eyebrow">Document</span><h1 style="margin-top:6px">${esc(d.name)}</h1><p class="lead">${secs.length ? `A key document of ${secs.map(s => esc(SHORT(s))).join(', ')}.` : 'Named as the carrier of a link between processes.'} ${d.links.length ? `It carries ${d.links.length} link${d.links.length === 1 ? '' : 's'} between processes.` : ''}</p></section>
  ${docProfile(d)}
  <section class="card"><h2>How this document is classified</h2><p class="note" style="margin:4px 0 10px">Click a label to see similar documents.${d.check ? ' <span class="lv mid">check</span> these labels still need review.' : ''}</p><div class="dlabs">${docLabels(d)}</div></section>
  <section class="grid g2">
    <div class="card"><h2>Produced in</h2>${secs.length ? secs.map(s => `<div class="link"><span class="str s1">${s}</span><div><a href="#sector/${s}">${esc(N[s])}</a><div class="doc">${esc(D.content[s].plain)}</div></div></div>`).join('') : '<p class="note">Not listed as a key document of any process yet.</p>'}</div>
    <div class="card"><h2>Carries these links</h2>${d.links.length ? d.links.sort((x, y) => y.s - x.s).map(l => `<div class="link"><span class="str s${l.s}">${l.s}</span><div><a href="#sector/${l.a}">${esc(SHORT(l.a))}</a> → <a href="#sector/${l.b}">${esc(SHORT(l.b))}</a><div>${esc(l.e)}</div></div></div>`).join('') : '<p class="note">No links name this document yet.</p>'}</div>
  </section>
  ${rel.length ? `<section class="card"><h2>Related documents</h2><div>${rel.map(x => docLink(x.name)).join('')}</div></section>` : ''}
  <p><a class="btn" href="#documents">← All documents</a></p>`;
};

const LIBTYPES = ['All', ...new Set(D.library.map(x => x[0]))];
views.library = () => `<section><h1>Library</h1><p class="lead">Official guidelines, regulations, standards and databases link straight to the issuing body. Books and articles are listed as references; Nexilix does not host copyrighted text.</p></section>
  <section class="card"><div class="filters" id="lf">
    ${LIBTYPES.map((t, k) => `<button type="button" data-t="${esc(t)}" class="${k ? '' : 'on'}">${esc(t)}</button>`).join('')}
    <select id="lstage" aria-label="Filter by process"><option value="">All processes</option>${S.map(s => `<option value="${s[0]}">${esc(s[1])}</option>`).join('')}</select>
    <select id="lgxp" aria-label="Filter by GxP"><option value="">Any GxP</option>${['GLP', 'GCP', 'GMP', 'GDP', 'GVP'].map(g => `<option>${g}</option>`).join('')}</select>
  </div><p class="note" id="lcount" style="margin:12px 0 0"></p><div id="llist" style="margin-top:6px"></div></section>`;

views.learn = () => {
  const done = store.get('elixus-done', {});
  return `<section><h1>Learn</h1><p class="lead">Short modules grouped into paths. Tick a module when you finish it; your progress stays in this browser.</p></section>
  <section class="grid g2">${D.paths.map((p, pi) => { const n = p[2].filter((_, mi) => done[pi + '-' + mi]).length; return `<div class="card"><span class="eyebrow">${esc(p[1])}</span><h2 style="margin-top:4px">${esc(p[0])}</h2><div class="prog" role="progressbar" aria-valuemin="0" aria-valuemax="${p[2].length}" aria-valuenow="${n}"><i style="width:${n / p[2].length * 100}%"></i></div><p class="note" style="margin:0 0 6px">${n} of ${p[2].length} modules done</p><div class="mods">${p[2].map((m, mi) => `<label><input type="checkbox" data-key="${pi}-${mi}" ${done[pi + '-' + mi] ? 'checked' : ''}><span>${(D.lessons || {})[pi + '-' + mi] ? `<a href="#lesson/${pi}-${mi}">${esc(m)}</a>` : `${esc(m)} <span class="note">coming soon</span>`}</span></label>`).join('')}</div></div>` }).join('')}</section>`;
};

views.lesson = key => {
  const Ls = D.lessons || {}, x = Ls[key]; if (!x) return views.notfound();
  const [pi, mi] = key.split('-').map(Number), path = D.paths[pi], title = path[2][mi], done = store.get('elixus-done', {})[key];
  const nextKey = mi + 1 < path[2].length ? `${pi}-${mi + 1}` : null;
  return `<section><span class="eyebrow"><a href="#learn">Learn</a> · ${esc(path[0])} · module ${mi + 1} of ${path[2].length}</span><h1 style="margin-top:6px">${esc(title)}</h1></section>
  <section class="card"><h2>What you will learn</h2><ul style="margin:8px 0 0;padding-left:18px">${x.goal.map(g => `<li>${esc(g)}</li>`).join('')}</ul></section>
  <section class="card lesson"><h2>The lesson</h2>${x.text.map(t => `<p>${esc(t)}</p>`).join('')}</section>
  <section class="card"><span class="tag-ex">Example from practice</span><p style="margin-top:6px">${esc(x.example)}</p></section>
  <section class="grid g2"><div class="card"><h2>Documents in this lesson</h2><p class="note" style="margin:4px 0 8px">Click one for its links and its four labels.</p>${x.docs.map(n => { const d = DOCS.get(slug(n)); return d ? `<div class="ldoc">${docLink(d.name)}<span class="note">${esc(DM.purpose[d.purpose])} · ${d.ctd === 'N' ? 'not in CTD' : 'CTD Module ' + d.ctd} · ${esc(DM.who[d.who])}</span></div>` : ''; }).join('')}${x.docsLink ? '<p style="margin-top:10px"><a href="#documents">Try the four groupings on the Documents page</a></p>' : ''}${/^1-/.test(key) ? '<p style="margin-top:10px"><a href="#collect">Step-by-step: how to collect the registration documents</a></p>' : ''}</div>
    <div class="card"><h2>See it on Nexilix</h2><div style="margin-top:6px">${x.see.map(i => `<a class="chip" href="#sector/${i}">${esc(N[i])}</a>`).join('')}</div>${srcLinks(x.src)}</div></section>
  <section class="card quiz" id="lquiz"><h2>Check yourself</h2>${x.quiz.map((q, qi) => `<div class="lq" data-q="${qi}"><p style="color:var(--ink);margin:12px 0 6px"><strong>${qi + 1}.</strong> ${esc(q[0])}</p>${q[1].map((o, k) => `<button type="button" data-k="${k}">${esc(o)}</button>`).join('')}<p class="note qfb" aria-live="polite"></p></div>`).join('')}
    <p style="margin-top:16px"><button type="button" id="ldone" class="btn ${done ? '' : 'primary'}">${done ? 'Done ✓ (click to undo)' : 'Mark this module as done'}</button> ${nextKey ? (Ls[nextKey] ? `<a class="btn" href="#lesson/${nextKey}">Next: ${esc(path[2][mi + 1])} →</a>` : '') : '<a class="btn" href="#learn">Back to all paths</a>'}</p></section>
  <p class="note">Lessons are a first draft for review. Check the official text before you rely on it.</p>`;
};

views.practice = () => `<section><h1>Practice</h1><p class="lead">Check the impact of a change, follow a scenario through the whole chain, and use a template.</p></section>
  <section class="card"><h2>Impact checker</h2>${howto(['Choose the process where something changes, for example a new manufacturing site or a new safety signal.', 'The list shows every process that must react, strongest first, with what happens and which documents to update.'], 'choose CMC &amp; manufacturing. The strongest effects are on Regulatory affairs (quality data and GMP status are a condition for approval), Supply chain (shelf life and storage define distribution) and Sales (shortages and recalls stop sales).')}<p class="note" style="margin:12px 0 12px">Which process is changing?</p>
    <div class="filters"><select id="isel" aria-label="Process that changes">${S.map(s => `<option value="${s[0]}" ${s[0] === 'CMC' ? 'selected' : ''}>${esc(s[1])}</option>`).join('')}</select></div>
    <div id="iout" style="margin-top:14px"></div></section>
  <section><h2 style="margin-bottom:12px">Scenarios</h2><div class="grid g3">
    ${[['A new manufacturing site', ['CMC', 'RA', 'SC', 'SL'], 'The site change needs a Module 3 variation in every country. Until it is approved, stock from the new site cannot be sold.'],
       ['A new safety signal', ['PV', 'RA', 'MK', 'SL'], 'The signal leads to an SmPC update. Promotional materials must be withdrawn and reprinted, and sales teams retrained.'],
       ['A weak Phase III comparator', ['CL', 'MA', 'SL'], 'The HTA body sees no added value, reimbursement is refused, and sales stay low despite approval.'],
       ['Expired stock piles up', ['SL', 'SC', 'EOL'], 'Over-ordering and dispensing the newest packs first leave older stock to expire. It must be destroyed safely, and the cost lands on the supply chain.'],
       ['AI picks a candidate', ['AI', 'RD', 'PC', 'CL'], 'A docking hit looks strong, but binding is not efficacy. GLP studies and then trials still decide whether it works and is safe.']].map(x => `<div class="card"><span class="tag-ex">Example scenario</span><h3 style="margin-top:4px">${x[0]}</h3><p>${x[2]}</p><div class="trace">${x[1].map((s, k) => `${k ? '<span class="arrow">→</span>' : ''}<a class="chip" href="#sector/${s}">${s}</a>`).join('')}</div></div>`).join('')}
  </div></section>
  <section class="card" id="fefo"><span class="eyebrow">Pharmacy self-check</span><h2 style="margin-top:4px">FEFO: first expired, first out</h2><p class="note" style="margin:4px 0 12px">Answer for your pharmacy. Your answers stay in this browser.</p><div id="fefoq"></div><div id="fefor" aria-live="polite" style="margin-top:14px"></div></section>
  <section id="cases"><h2 style="margin-bottom:8px">Test cases: one problem, end to end</h2>${howto(['Read each case from top to bottom: it follows one problem as it passes from process to process.', 'The coloured label is the process where the step happens (click it to open that process). Under each step is the document involved.', 'The lesson says what would stop the problem. The cases are illustrative, built from typical practice.'])}<div class="grid g3">${(D.cases || []).map(caseCard).join('')}</div></section>
  <section class="card"><h2>Templates</h2>${D.library.filter(x => x[0] === 'Template').map(libItem).join('')}</section>`;

views.about = () => {
  const rows = [
    ['Educational', 'Plain-language summary on every process page; learning paths with progress; a quiz on every process; scenarios that walk through the chain.'],
    ['Practical', 'Impact checker; templates; every rule and document named exactly as practitioners use it.'],
    ['Connects all sectors', `${S.length} processes, ${L.length} rated links, each with the document that carries it. The lifecycle map shows both directions at a click.`],
    ['Easy to find things', `Global search across processes, steps, ${DOCLIST.length} documents, rules, links and the library.`],
    ['All documentation in one place', 'One library filtered by process and GxP. Official texts link to the issuing body; copyrighted books and articles are cited, not copied.']];
  return `<section><h1>About Nexilix</h1><p class="lead">Nexilix (nexus + elixir) is a pharmaceutical knowledge platform whose main goal is to connect science, regulation and practice. Each rule exists because of a problem that science found; each problem at work can be traced to a rule and a process; and every process in a medicine's life is linked to others through its documents.</p></section>
  <section class="card"><h2>Why connect the three</h2><ul style="margin:10px 0 0;padding-left:18px">
    <li><strong>Science → regulation.</strong> Most rules were written after a disaster was investigated: the sulfanilamide deaths led to the 1938 US law, thalidomide to proof of efficacy, TGN1412 to new first-in-human rules. Nexilix shows the evidence behind each rule.</li>
    <li><strong>Regulation → practice.</strong> Rules reach people as documents. Nexilix shows which document each process produces and which link it carries, so a change in one place is not missed in another.</li>
    <li><strong>Practice → science and regulation.</strong> Problems seen at work, such as unreported changes after registration or expired medicines in household waste, are the evidence that rules and research must answer next.</li></ul></section>
  ${pillars()}
  <section class="card"><h2>What version 1 contains</h2><ul style="margin:10px 0 0;padding-left:18px">
    <li>The full lifecycle map: ${S.length} processes in ${SECS.length} sections, with clickable nodes and the connection matrix.</li>
    <li>A page for every process: steps, rules, documents, dependencies both ways, library items and a quiz.</li>
    <li>New process nodes: <a href="#sector/AI">In silico discovery: docking &amp; AI</a> and <a href="#sector/EOL">End of life: disposal &amp; environment</a>.</li>
    <li><a href="#problems">Problems from practice</a>: real cases traced across the map, and a FEFO self-check for pharmacies.</li>
    <li>A documents index and search across everything.</li></ul></section>
  <section class="card"><h2>Requirements and how the design meets them</h2><div class="mxwrap" style="margin-top:8px"><table class="req"><tr><th>Requirement</th><th>Design answer</th></tr>${rows.map(r => `<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td></tr>`).join('')}</table></div></section>
  <section class="grid g2">
    <div class="card"><h2>Content rules</h2><ul style="margin:10px 0 0;padding-left:18px">
      <li>Official sources only, each with issuing body, version and date.</li>
      <li>Every library item is tagged with process(es) and GxP, so it appears on the right pages automatically.</li>
      <li>Books and articles: full reference and a link to the publisher or DOI; no uploaded copies.</li>
      <li>Link strengths are expert judgement and will be tested on public cases.</li></ul></div>
    <div class="card"><h2>Next versions</h2><ul style="margin:10px 0 0;padding-left:18px">
      <li>Uzbekistan regulatory layer (Decree UP-137 reliance route, national GMP and GPP).</li>
      <li>User accounts and saved progress across devices.</li>
      <li>AI features: a question-answering assistant grounded in the library.</li>
      <li>Uzbek and Russian versions.</li></ul></div>
  </section>`;
};

/* ---------- search ---------- */
const IDX = [];
(D.names ? D.names.rows : []).forEach(r => IDX.push({ k: 'Document name', t: `${r[2]} → ${r[1]}`, sub: r[0], h: '#names', x: r.join(' '), w: 4 }));
S.forEach(s => {
  const c = D.content[s[0]];
  IDX.push({ k: 'Process', t: s[1], sub: s[2], h: `#sector/${s[0]}`, x: [s[1], s[2], c.plain, c.gxp].join(' '), w: 6 });
  c.steps.forEach(st => IDX.push({ k: 'Step', t: st, sub: SHORT(s[0]), h: `#sector/${s[0]}`, x: st, w: 3 }));
  c.rules.forEach(r => IDX.push({ k: 'Rule', t: r, sub: SHORT(s[0]), h: `#sector/${s[0]}`, x: r, w: 4 }));
  ((D.uz || {})[s[0]] || []).forEach(r => IDX.push({ k: 'Rule (Uzbekistan)', t: r[0], sub: SHORT(s[0]), h: `#sector/${s[0]}`, x: r[0] + ' ' + r[1], w: 4 }));
  (c.facts || []).forEach(f => IDX.push({ k: 'Fact', t: f[0], sub: SHORT(s[0]), h: `#sector/${s[0]}`, x: f.join(' '), w: 2 }));
});
DOCLIST.forEach(d => IDX.push({ k: 'Document', t: d.name, sub: [...d.sectors].map(SHORT).join(', ') || `${d.links.length} link${d.links.length === 1 ? '' : 's'}`, h: `#doc/${d.slug}`, x: d.name, w: 5 }));
L.forEach(l => IDX.push({ k: 'Link', t: `${SHORT(l.a)} → ${SHORT(l.b)}`, sub: l.e, h: `#map/${l.a}`, x: [N[l.a], N[l.b], l.e, l.d].join(' '), w: 1 }));
SECS.forEach(x => IDX.push({ k: 'Section', t: x[1], sub: x[3], h: `#section/${x[0]}`, x: [x[1], x[3]].join(' '), w: 7 }));
S.forEach(st => { const h = D.content[st[0]].history; if (!h) return; h.past.forEach(e => IDX.push({ k: 'History', t: `${e.y} · ${e.t}`, sub: SHORT(st[0]), h: `#sector/${st[0]}`, x: [e.y, e.t, e.problem, e.found, e.done, e.result].join(' '), w: 3 })); h.today.forEach(e => IDX.push({ k: 'Problem', t: e[0], sub: `${SHORT(st[0])} · today`, h: `#sector/${st[0]}`, x: e.join(' '), w: 3 })); });
PROBS.forEach(p => IDX.push({ k: 'Problem', t: p.title, sub: p.area, h: `#problems/${p.id}`, x: [p.title, p.story, p.fix.join(' '), p.area].join(' '), w: 5 }));
D.library.forEach(x => IDX.push({ k: x[0], t: x[1], sub: x[2], h: x[5] || `#library`, ext: !!x[5], x: [x[1], x[2], x[4], x[0]].join(' '), w: 3 }));

function search(q) {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return IDX.map(e => {
    const hay = e.x.toLowerCase(), tl = e.t.toLowerCase();
    if (!terms.every(t => hay.includes(t))) return null;
    let sc = e.w;
    terms.forEach(t => { if (tl.includes(t)) sc += 4; if (tl.startsWith(t)) sc += 2; if (new RegExp('\\b' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(tl)) sc += 1; });
    return { e, sc };
  }).filter(Boolean).sort((a, b) => b.sc - a.sc || a.e.t.localeCompare(b.e.t)).map(r => r.e);
}
function mark(text, q) {
  let h = esc(text);
  q.split(/\s+/).filter(t => t.length > 1).forEach(t => { h = h.replace(new RegExp('(' + esc(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'gi'), '<span class="hl">$1</span>'); });
  return h;
}
const hitAttrs = e => `href="${esc(e.h)}"${e.ext ? ' target="_blank" rel="noopener"' : ''}`;
views.search = q => {
  const r = search(q), groups = {};
  r.forEach(e => (groups[e.k] = groups[e.k] || []).push(e));
  const order = ['Section', 'Process', 'Problem', 'History', 'Document', 'Rule', 'Step', 'Link', 'Fact'];
  const keys = Object.keys(groups).sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
  return `<section><span class="eyebrow">Search</span><h1 style="margin-top:6px">${r.length} result${r.length === 1 ? '' : 's'} for “${esc(q)}”</h1>${r.length ? '' : '<p class="lead">Try a shorter word, a document name (PSUR, SmPC, CTD) or a GxP (GMP, GVP). Or <a href="#library">browse the library</a>.</p>'}</section>
  ${keys.map(k => `<section class="card sgroup"><h2>${esc(k === 'Process' ? 'Processes' : k + (k.endsWith('s') ? '' : 's'))} <span class="pill">${groups[k].length}</span></h2>${groups[k].map(e => `<a class="hit" ${hitAttrs(e)}><div class="t">${mark(e.t, q)}</div><div class="note">${mark(e.sub || '', q)}</div></a>`).join('')}</section>`).join('')}`;
};

function pastItem(h, sec) {
  return `<li class="hev"><span class="yr">${esc(h.y)}</span><div><h3>${esc(h.t)}${sec ? ` <a class="chip" href="#sector/${sec}">${esc(SHORT(sec))}</a>` : ''}</h3>
    <dl><dt>Problem</dt><dd>${esc(h.problem)}</dd>${h.found ? `<dt>How it was found</dt><dd>${esc(h.found)}</dd>` : ''}<dt>What was done</dt><dd>${esc(h.done)}</dd><dt>Result</dt><dd>${esc(h.result)}</dd></dl>
    ${h.src && h.src.length ? `<p class="src"><span>Sources:</span> ${h.src.map((x, k) => `<a href="${esc(x[1])}" target="_blank" rel="noopener">[${k + 1}] ${esc(x[0])}</a>`).join(' ')}</p>` : ''}</div></li>`;
}
function thenNow(H) {
  return `<section class="grid g2 thennow">
    <div class="card"><h2>History</h2><p class="note" style="margin:4px 0 10px">Past problems, the decisions made, and what they changed.</p>${howto(['Each entry is one turning point: the <strong>problem</strong>, <strong>how it was found</strong>, <strong>what was done</strong> and the <strong>result</strong>.', 'Numbered <strong>sources</strong> link to the official page or peer-reviewed article the entry is based on.'])}${H.past.length ? `<ol class="hist">${H.past.map(h => pastItem(h)).join('')}</ol>` : '<p class="note">No entries yet.</p>'}</div>
    <div class="card"><h2>Problems today</h2><p class="note" style="margin:4px 0 10px">What is still unsolved, possible solutions, and what happens if nothing changes.</p>${howto(['Each block names a problem that is still open, the <strong>possible solutions</strong>, and what happens <strong>if nothing changes</strong>.', 'This part is Nexilix analysis based on the history sources and on practice, a draft for review.'])}${H.today.map(t => `<div class="today"><h3>${esc(t[0])}</h3><dl><dt>Possible solutions</dt><dd>${esc(t[1])}</dd><dt>If nothing changes</dt><dd>${esc(t[2])}</dd></dl></div>`).join('')}</div>
  </section><p class="note">History entries cite their sources. ${esc(H.basis || '')}</p>`;
}
views.history = () => {
  const all = [];
  S.forEach(st => ((D.content[st[0]].history || {}).past || []).forEach(h => all.push([h, st[0]])));
  all.sort((a, b) => parseInt(a[0].y) - parseInt(b[0].y));
  return `<section><h1>History of the industry</h1><p class="lead">${all.length} turning points, oldest first. Each one began as a problem in one process and changed the rules for others.</p></section>
  <section class="card"><ol class="hist">${all.map(([h, sec]) => pastItem(h, sec)).join('')}</ol></section>
  <p class="note">Each entry links to its sources: official pages of regulators and peer-reviewed articles.</p>`;
};

views.sections = () => `<section><h1>Sections</h1><p class="lead">The life of a medicine in ${SECS.length} sections, from research to what happens after the expiry date. Each section groups its processes, history, problems and documents.</p></section>
  <section class="grid g2">${SECS.map((x, k) => `<a class="card sec" href="#section/${x[0]}" style="--c:${x[2]}"><span class="eyebrow">Section ${k + 1}</span><h2 style="margin-top:2px">${esc(x[1])}</h2><p>${esc(x[3])}</p><div style="margin-top:8px">${x[4].map(i => `<span class="chip">${esc(SHORT(i))}</span>`).join('')}</div></a>`).join('')}</section>`;

views.section = sid => {
  const x = SEC[sid]; if (!x) return views.notfound();
  const k = SECS.findIndex(y => y[0] === sid), prev = SECS[k - 1], next = SECS[k + 1];
  const past = [], today = [];
  x.ids.forEach(i => { const h = D.content[i].history; if (h) { h.past.forEach(e => past.push([e, i])); h.today.forEach(e => today.push([e, i])); } });
  past.sort((a, b) => parseInt(a[0].y) - parseInt(b[0].y));
  const own = PROBS.filter(p => p.section === sid), also = PROBS.filter(p => p.section !== sid && p.path.some(i => x.ids.includes(i)));
  const docs = [...new Set(x.ids.flatMap(i => D.content[i].docs))];
  const outside = L.filter(l => x.ids.includes(l.a) !== x.ids.includes(l.b));
  const nb = [...new Set(outside.map(l => PH[x.ids.includes(l.a) ? l.b : l.a]))];
  return `<section class="stagehead"><div><span class="eyebrow">Section ${k + 1} of ${SECS.length}</span><h1 style="margin-top:6px">${esc(x.name)}</h1><p class="lead">${esc(x.desc)}</p></div><a class="btn" href="#map/${x.ids[0]}">Show on map</a></section>
  <section><h2 style="margin-bottom:12px">Processes in this section</h2><div class="grid g3">${x.ids.map(i => `<a class="card" href="#sector/${i}"><span class="eyebrow">${i}</span><h3 style="margin-top:4px">${esc(N[i])}</h3><p>${esc(D.content[i].plain)}</p><div style="margin-top:10px"><span class="chip gxp">${esc(D.content[i].gxp)}</span><span class="chip">${neighbours(i)} linked processes</span></div></a>`).join('')}</div></section>
  <section id="problems"><h2>Problems in this section</h2><p class="note" style="margin:4px 0 12px">Real problems from practice: what goes wrong, which processes it crosses, and how to fix it.</p>
    ${own.length ? `<div class="grid g2">${own.map(p => probCard(p)).join('')}</div>` : '<p class="note">No problems from practice recorded here yet.</p>'}
    ${also.length ? `<div class="card" style="margin-top:14px"><h3>Problems from other sections that pass through here</h3><div style="margin-top:6px">${also.map(probChip).join('')}</div></div>` : ''}</section>
  <section class="grid g2 thennow">
    <div class="card"><h2>History</h2><p class="note" style="margin:4px 0 10px">Past problems, the decisions made, and what they changed.</p>${howto(['Each entry is one turning point: the <strong>problem</strong>, <strong>how it was found</strong>, <strong>what was done</strong> and the <strong>result</strong>.', 'Numbered <strong>sources</strong> link to the official page or peer-reviewed article the entry is based on.'])}${past.length ? `<ol class="hist">${past.map(([e, i]) => pastItem(e, x.ids.length > 1 ? i : null)).join('')}</ol>` : '<p class="note">No entries yet.</p>'}</div>
    <div class="card"><h2>Problems today</h2><p class="note" style="margin:4px 0 10px">Still unsolved, possible solutions, and what happens if nothing changes.</p>${today.map(([t, i]) => `<div class="today"><h3>${esc(t[0])}${x.ids.length > 1 ? ` <a class="chip" href="#sector/${i}">${esc(SHORT(i))}</a>` : ''}</h3><dl><dt>Possible solutions</dt><dd>${esc(t[1])}</dd><dt>If nothing changes</dt><dd>${esc(t[2])}</dd></dl></div>`).join('') || '<p class="note">No entries yet.</p>'}</div>
  </section>
  <section id="resources"><h2>Resources</h2><p class="note" style="margin:4px 0 12px">Documents, guidelines and references for this section. Each item also appears in every other section it belongs to.</p>
    <div class="grid g2">
      <div class="card"><h3>Documents</h3><p class="note" style="margin:2px 0 8px">Documents made in this section, grouped by purpose. Click one to see its links and labels. <a href="#documents/section=${sid}">See them by CTD module or by who prepares them</a>.</p>${Object.entries(DM.purpose).map(([pk, pl]) => { const g = DOCLIST.filter(d => d.secs.includes(sid) && d.purpose === pk); return g.length ? `<p class="eyebrow" style="margin:10px 0 4px">${esc(pl)}</p><div>${g.map(d => docLink(d.name)).join('')}</div>` : ''; }).join('')}
        ${sid === 'rg' ? `<p style="margin-top:12px"><a class="btn" href="#collect">How to collect the registration documents</a> <a class="btn" href="#expedited">Faster routes to approval (FDA, EU)</a> <a class="btn" href="#names">Document name translator: local name to CTD</a></p>` : ''}${['rd', 'cl', 'rg'].includes(sid) ? `<p style="margin-top:10px"><a class="btn" href="#fda">The US path: FDA's five steps, discovery to safety monitoring</a>${sid === 'rg' ? ' <a class="btn" href="#regulators">Regulators around the world: ICH, FDA, EMA</a>' : ''}</p>` : ''}${['rg', 'mf', 'ds', 'el'].includes(sid) ? `<p style="margin-top:10px"><a class="btn" href="#standards">ICH, ISO and GMP certification explained</a></p>` : ''}</div>
      <div class="card"><h3>Guidelines and references</h3><p class="note" style="margin:2px 0 8px">From the Nexilix library. Official texts link to the issuing body.</p>${(() => { const lib = D.library.filter(y => y[3].some(i => x.ids.includes(i))); return lib.length ? lib.map(libItem).join('') : '<p class="note">No items yet.</p>'; })()}</div>
    </div>
    <p class="note" style="margin-top:10px"><a href="#documents">All documents</a> · <a href="#library">Full library</a></p></section>
  <section>
    <div class="card"><h2>Linked sections</h2><p class="note" style="margin:4px 0 8px">${outside.length} links connect this section with others.</p><div>${nb.map(n => `<a class="chip" href="#section/${n}">${esc(PHN[n])}</a>`).join('')}</div></div>
  </section>
  <p class="note">History entries cite their sources. Problems today: Nexilix analysis based on those sources and on practice, a draft for review.</p>
  <nav class="pager">${prev ? `<a class="btn" href="#section/${prev[0]}">← ${esc(prev[1])}</a>` : '<span></span>'}${next ? `<a class="btn primary" href="#section/${next[0]}">${esc(next[1])} →</a>` : ''}</nav>`;
};

const LV = { strong: ['Measured worldwide', 'ok'], some: ['Partly measured', 'mid'], none: ['Not measured yet', 'no'] };
const freqHtml = f => !f ? '' : `<div class="freq"><p class="eyebrow">How often it happens <span class="lv ${LV[f.level][1]}">${LV[f.level][0]}</span></p><p>${esc(f.global)}</p>${f.src.length ? `<p class="src"><span>Sources:</span> ${f.src.map((x, k) => `<a href="${esc(x[1])}" target="_blank" rel="noopener">[${k + 1}] ${esc(x[0])}</a>`).join(' ')}</p>` : ''}<p class="note" style="margin:6px 0 0">Uzbekistan: ${esc(f.local)}</p></div>`;
const freqTable = () => `<section class="card"><h2>How often each problem happens</h2><p class="note" style="margin:4px 0 10px">What published studies show, and where there is no data yet.</p>${howto(['<span class="lv ok">Measured worldwide</span> large studies or reviews give a frequency. <span class="lv mid">Partly measured</span> some data exist, but not for the exact problem. <span class="lv no">Not measured yet</span> no published data.', 'Each problem card below gives the sources. None of the problems has been measured in Uzbekistan yet; a survey is planned.'], 'falsified medicines are measured worldwide: about 10.5% of samples tested in low- and middle-income countries failed (WHO).')}<div class="mxwrap"><table class="req"><tr><th>Problem</th><th>Evidence</th><th>What the data show</th></tr>${['strong', 'some', 'none'].flatMap(l => PROBS.filter(p => p.freq && p.freq.level === l)).map(p => `<tr><td><a href="#problems/${p.id}">${esc(p.title)}</a></td><td><span class="lv ${LV[p.freq.level][1]}">${LV[p.freq.level][0]}</span></td><td>${esc(p.freq.global)}</td></tr>`).join('')}</table></div></section>`;
const probCard = (p, sel) => `<article class="card prob${p.id === sel ? ' sel' : ''}" id="p-${p.id}"><h3>${esc(p.title)}</h3><p>${esc(p.story)}</p>${trace(p.path)}
    <p class="eyebrow" style="margin-top:14px">How to fix it</p><ul class="fix">${p.fix.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    <p class="eyebrow" style="margin-top:10px">Documents involved</p><div>${p.docs.map(docChip).join('')}</div>
    ${freqHtml(p.freq)}<p class="src"><span>Source of the problem:</span> ${esc(p.source || '')}</p>
    <div class="ptool"><span><strong>Tool:</strong> ${esc(p.tool[0])} <span class="pill">${esc(p.tool[1])}</span></span>${p.tool[2] ? `<a class="btn" href="${esc(p.tool[2])}">Open</a>` : ''}<a class="btn" href="#map/${p.path[0]}">Show on map</a></div></article>`;

views.problems = sel => {
  const secs = SECS.filter(x => PROBS.some(p => p.section === x[0]));
  return `<section><h1>Problems from practice</h1><p class="lead">Real problems met in regulatory, distribution and pharmacy work. Each one is traced across the lifecycle map, with what goes wrong and how to fix it.</p><p style="margin-top:12px"><a class="btn" href="#history">See the history of past problems and solutions</a></p></section>
  ${freqTable()}
  ${secs.map(x => `<section><h2 style="margin-bottom:12px"><a href="#section/${x[0]}" style="color:inherit">${esc(x[1])}</a></h2><div class="grid g2">${PROBS.filter(p => p.section === x[0]).map(p => `${probCard(p, sel)}`).join('')}</div></section>`).join('')}
  <section class="card"><h2>Add a problem</h2><p class="note">These cases come from practice and are a first draft. Each will get a real, anonymised example. Know another problem that crosses departments? It can be added here.</p></section>`;
};

views.guide = () => `<section><span class="eyebrow">Guide</span><h1 style="margin-top:6px">How to use Nexilix</h1><p class="lead">Nexilix connects science, regulation and practice for every stage of a medicine's life. Start from the question you have.</p></section>
  <section class="grid g3">
    <div class="card"><span class="eyebrow">I want to understand a stage</span><h3 style="margin-top:4px">Start with Sections</h3><p>Open <a href="#sections">Sections</a> and pick one, for example Regulatory &amp; safety. Each section page lists its processes, the problems from practice, the history with sources, and the key documents.</p></div>
    <div class="card"><span class="eyebrow">Something is changing</span><h3 style="margin-top:4px">Use the map or the impact checker</h3><p>On the <a href="#map">Lifecycle map</a>, click the process that changes to see who it affects. Or use the <a href="#practice">impact checker</a> for a list of who must act and which documents to update.</p></div>
    <div class="card"><span class="eyebrow">I have a problem at work</span><h3 style="margin-top:4px">Look it up in Problems</h3><p>Each card on <a href="#problems">Problems</a> traces the problem across processes, says how often it happens and how to fix it. The <a href="#practice/cases">test cases</a> follow three problems step by step.</p></div>
  </section>
  <section class="card"><h2>Every page, in one line</h2><div class="mxwrap" style="margin-top:8px"><table class="req"><tr><th>Page</th><th>What it shows</th><th>How to read it</th></tr>
  ${[['<a href="#sections">Sections</a>', 'The 8 stages of a medicine\'s life, from R&amp;D to after expiry.', 'Open a section to see everything about it on one page.'],
     ['<a href="#map">Lifecycle map</a>', 'The 14 processes and the links between them.', 'Hover or click a process. Green: it affects. Amber: it is affected by. Thicker line: stronger link.'],
     ['All connections table (on the map page)', 'The same links as a grid of numbers.', 'Row affects column; 3 strong, 2 medium, 1 weak. Out and In are totals.'],
     ['Process pages', 'Steps, rules (international and Uzbek), documents, links both ways, history, a quiz.', 'Open one from the map or a section. Each Uzbek rule shows its source and the date it was last checked.'],
     ['<a href="#problems">Problems</a>', 'Real problems from practice, with how often they happen and the fix.', 'The table at the top ranks problems by how well they are measured. Each card lists sources.'],
     ['<a href="#history">History</a>', 'Turning points from 1937 to today.', 'Each entry: problem, how it was found, what was done, result, numbered sources.'],
     ['<a href="#documents">Documents</a> and <a href="#names">name translator</a>', 'Every document named in Nexilix, and local names matched to CTD names.', 'Search for a document to see where it is made and which links it carries.'],
     ['<a href="#library">Library</a>', 'Official guidelines and references.', 'Filter by process or GxP. Links go to the issuing body.'],
     ['<a href="#practice">Practice</a>', 'Impact checker, scenarios, test cases, FEFO self-check, templates.', 'Use these to apply what you read to a real change.'],
     ['<a href="#learn">Learn</a>', 'Short modules in learning paths.', 'Tick a module when you finish it; progress stays in your browser.']].map(r => `<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</table></div></section>
  <section class="card"><h2>What to trust</h2><ul style="margin:10px 0 0;padding-left:18px">
    <li><strong>History and frequency</strong> cite official sources and peer-reviewed articles. Click the numbered links.</li>
    <li><strong>Link strengths</strong> on the map and table are Nexilix estimates, not measured data.</li>
    <li><strong>Problems today, test cases and Uzbek names</strong> in the translator are drafts for review.</li>
    <li>Nexilix is not regulatory advice. Check the official text before you act.</li></ul></section>`;
const regPart = P => `<section class="card"><h2>${esc(P.h)}</h2>${P.lead ? `<p>${esc(P.lead)}</p>` : ''}${P.stat ? `<div class="grid g2 rstat" style="margin:8px 0">${P.stat.map(s => `<div class="card" style="text-align:center"><div style="font-size:2rem;font-weight:700;color:var(--accent)">${esc(s[0])}</div><div class="note">${esc(s[1])}</div></div>`).join('')}</div>` : ''}${P.funnel ? `<div class="funnel">${P.funnel.map(f => `<div class="frow"><span class="fl">${esc(f[0])}</span><span class="fbar"><i style="width:${f[1]}%"></i></span><span class="fv"><strong>${f[1]}</strong> of 100${f[2] ? ` <span class="note">· ${esc(f[2])}</span>` : ''}</span></div>`).join('')}</div>` : ''}${P.table ? `<div class="mxwrap" style="margin:8px 0"><table class="req"><tr>${(P.th || ['Topic', 'FDA (United States)', 'EMA (European Union)']).map(h => `<th>${esc(h)}</th>`).join('')}</tr>${P.table.map(r => `<tr><td><strong>${esc(r[0])}</strong></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join('')}</table></div>` : ''}<ul class="pl">${P.b.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${P.msg ? `<p><strong>The main message:</strong> ${esc(P.msg)}</p>` : ''}${P.more ? `<p><a class="btn" href="${P.more[0]}">${esc(P.more[1])}</a></p>` : ''}${P.check ? `<p class="note" style="margin-top:8px"><strong>Check:</strong> ${esc(P.check)}</p>` : ''}${srcLinks(P.src, P.src.length ? 'Sources: the lecture (below) and' : 'Source: the lecture (below)')}${P.src.length ? '' : '<p class="src"><span>Source: the lecture (see Sources below)</span></p>'}</section>`;;
views.regulators = () => { const X = D.regulators;
  const part = regPart;
  return `<section><span class="eyebrow">Regulation · Science</span><h1 style="margin-top:6px">Regulators around the world: ICH, FDA and EMA</h1><p class="lead">Every country has its own medicines regulator, but they share one goal and many rules. This page explains ICH, takes a closer look at the US FDA and its key laws, compares it with the European EMA, and shows how often they reach the same decision.</p></section>
  ${X.parts.map(part).join('')}
  <section class="card" id="regsrc"><h2>Sources</h2><p><strong>Original lecture:</strong> ${esc(X.lecture)}. Summarised in our own words. Lines marked "Check" correct or update the lecture using the sources linked in each part.</p><p class="note">See also <a href="#fda">FDA: five steps to approval</a> and <a href="#expedited">Faster routes to approval</a>.</p></section>`; };
views.fda = () => { const X = D.fdapath;
  return `<section><span class="eyebrow">Science · Regulation</span><h1 style="margin-top:6px">How a medicine is approved in the US: FDA's five steps</h1><p class="lead">From the first molecule to watching safety after approval. The whole path usually takes 10 to 15 years, most of it research and trials. Each step below says what happens, which Nexilix section it belongs to, and where the lecture and FDA's own pages differ.</p></section>
  <section class="card"><h2>The five steps at a glance</h2>${howto(['Read left to right: each box is one step, in order. Click a box to jump to its details.', 'The coloured label under each box is the Nexilix section where that step lives.'])}<ol class="fsteps">${X.steps.map((st, i) => `<li><a href="#fda" data-jump="fs${i}"><span class="cnum">${i + 1}</span><strong>${esc(st.t)}</strong></a><span class="lv" style="background:${SEC[st.sec] ? SEC[st.sec].color : '#eee'};color:#fff">${SEC[st.sec] ? esc(SEC[st.sec].name) : ''}</span></li>`).join('')}</ol></section>
  ${X.steps.map((st, i) => `<section class="card cstep" id="fs${i}"><h2><span class="cnum">${i + 1}</span> ${esc(st.t)}</h2><p>${esc(st.what)}</p>${st.table ? `<div class="mxwrap" style="margin-top:8px"><table class="req"><tr><th>Phase</th><th>Who and how many</th><th>Length</th><th>Main purpose</th><th>Share of drugs that move on</th></tr>${st.table.map(r => `<tr>${r.map((c, j) => `<td>${j ? esc(c) : `<strong>${esc(c)}</strong>`}</td>`).join('')}</tr>`).join('')}</table></div>` : ''}${st.facts.length ? `<ul class="pl" style="margin-top:8px">${st.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${st.more ? `<p><a class="btn" href="${st.more[0]}">${esc(st.more[1])}</a></p>` : ''}<p class="note" style="margin-top:8px"><strong>Lecture and FDA compared:</strong> ${esc(st.check)}</p><p class="note">Source: <a href="${st.src[1]}" target="_blank" rel="noopener">FDA, ${esc(st.src[0])}</a> · Section: <a href="#section/${st.sec}">${SEC[st.sec] ? esc(SEC[st.sec].name) : ''}</a></p></section>`).join('')}
  ${(X.extra || []).map(regPart).join('')}
  <section class="card" id="regsrc"><h2>Sources</h2><p><strong>Original lecture:</strong> ${esc(X.lecture)}. Summarised in our own words; facts checked against FDA's pages and the studies linked in each part.</p>${srcLinks(X.src.concat(X.steps.map(s => ['FDA, ' + s.src[0], s.src[1]])))}<p class="note" style="margin-top:8px">FDA pages checked on 29 December 2026.</p></section>`; };
views.expedited = () => { const X = D.expedited, stages = ['Development', 'Evidence for approval', 'Review'];
  const at = { 'Development and review': [0, 2], 'The evidence needed for approval': [1], 'The review': [2] };
  return `<section><span class="eyebrow">Regulation · Science</span><h1 style="margin-top:6px">Faster routes to approval: FDA's four expedited programs</h1><p class="lead">For serious conditions, the US FDA has four programs that bring a medicine to patients sooner. Two speed up development, one changes the evidence needed for approval, and one shortens the review. None of them lowers the safety standard, and one medicine can have several.</p></section>
  <section class="card"><h2>Where each program acts</h2>${howto(['Each row is a program; a green label shows each stage it speeds up.', 'Read the table below for who qualifies and what the company gets.'])}<div class="mxwrap"><table class="req"><tr><th>Program</th>${stages.map(x => `<th>${x}</th>`).join('')}</tr>${X.progs.map(p => `<tr><td><strong>${esc(p[0])}</strong></td>${stages.map((x, i) => `<td style="text-align:center">${(at[p[1]] || []).includes(i) ? '<span class="lv ok">speeds up</span>' : ''}</td>`).join('')}</tr>`).join('')}</table></div></section>
  <section class="card"><h2>The four programs</h2><div class="mxwrap"><table class="req"><tr><th>Program</th><th>Who qualifies</th><th>What the company gets</th><th>How to get it</th></tr>${X.progs.map(p => `<tr><td><strong>${esc(p[0])}</strong></td><td>${esc(p[2])}</td><td>${esc(p[3])}</td><td>${esc(p[4])}</td></tr>`).join('')}</table></div>
  <h3 style="margin-top:14px">Good to know</h3><ul class="pl">${X.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></section>
  <section class="card"><h2>The same idea in the EU and Uzbekistan</h2>${howto(['Each row is one kind of speed-up; read across to see what the US, the EU and Uzbekistan offer for it.', 'The programs are similar in purpose, not identical in rules.'])}<div class="mxwrap"><table class="req"><tr><th>Kind of speed-up</th><th>US (FDA)</th><th>EU (EMA)</th><th>Uzbekistan</th></tr>${X.compare.map(r => `<tr>${r.map((c, i) => `<td>${i ? esc(c) : `<strong>${esc(c)}</strong>`}</td>`).join('')}</tr>`).join('')}</table></div><p class="note" style="margin-top:8px">See also <a href="#collect">how to collect the registration documents in Uzbekistan</a> and the <a href="#section/rg">Regulatory &amp; safety section</a>.</p></section>
  <section class="card"><h2>Sources</h2>${srcLinks(X.src)}<p class="note" style="margin-top:8px">Checked on 29 December 2026.</p></section>`; };
views.collect = (arg) => { const C = D.collect, r = C.routes.some(x => x[0] === arg) ? arg : 'full', R = C.routes.find(x => x[0] === r), done = store.get('collect-' + r, {});
  const dl = n => { const d = DOCS.get(slug(n)); return d ? `<a href="#doc/${slug(n)}">${esc(n)}</a>` : esc(n); };
  let k = 0, total = 0;
  const steps = C.steps.map((st, i) => { const docs = st.docs.filter(d => d[2] === 'all' || d[2].split(',').includes(r));
    const rows = docs.map(d => { const id = 'c' + i + '-' + slug(d[0]); total++; return `<tr><td><input type="checkbox" class="cchk" data-id="${id}" aria-label="${esc(d[0])} received"${done[id] ? ' checked' : ''}></td><td><strong>${dl(d[0])}</strong>${d[3] ? `<div class="note">${esc(d[3])}</div>` : ''}</td><td>${esc(d[1])}</td></tr>`; }).join('');
    return `<section class="card cstep"><h2><span class="cnum">${i + 1}</span> ${esc(st.t)}</h2><p class="note" style="margin:4px 0 8px">${esc(st.why)}</p><ul class="pl">${st.do.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${i === 1 ? `<p><button type="button" class="btn" id="ccopy">Copy request list for the manufacturer</button> <a class="btn" href="#names">Document name translator</a> <span id="ccopied" class="note" aria-live="polite"></span></p><pre class="sample" id="cletter"></pre>` : ''}${rows ? `<div class="mxwrap"><table class="req"><tr><th style="width:36px">Got it</th><th>Document</th><th>Who provides it</th></tr>${rows}</table></div>` : ''}</section>`; }).join('');
  return `<section><span class="eyebrow">Regulation · Practice</span><h1 style="margin-top:6px">How to collect the registration documents</h1><p class="lead">${esc(C.intro)}</p></section>
  <section class="card"><h2>First: which route is your product on?</h2>${howto(['Pick the route; the steps and document lists below change to match it.', 'Tick each document when you have received it and checked it. Ticks are saved in this browser only, separately for each route.', 'Underlined document names open a full page about the document, with a sample.'])}<div class="seg" role="group" aria-label="Registration route" style="margin:10px 0">${C.routes.map(x => `<a class="btn${x[0] === r ? ' on' : ''}" href="#collect/${x[0]}"${x[0] === r ? ' aria-current="true"' : ''}>${esc(x[1])}</a>`).join(' ')}</div><p><strong>${esc(R[1])}:</strong> ${esc(R[2])}</p><p class="note" id="cprog"></p></section>
  ${steps}
  <section class="card"><h2>Sources</h2>${srcLinks(C.src)}<p class="note" style="margin-top:8px">This path is a general guide built on the CTD. Country document lists change: check the regulator's current list for your route before you submit. <a href="#lesson/1-4">Lesson: registering a medicine in Uzbekistan</a> · <a href="#section/rg">Regulatory &amp; safety section</a></p><button type="button" class="btn" id="creset">Clear my ticks for this route</button></section>`; };
views.standards = () => { const SR = [['ISO: Certification (ISO does not certify organisations)', 'https://www.iso.org/certification.html'], ['Amtivo: the three-year certification cycle', 'https://amtivo.com/uk/resources/insights/the-three-year-certification-cycle/'], ['ICH guidelines: Quality, Safety, Efficacy and Multidisciplinary', 'https://www.ich.org/page/ich-guidelines'], ['EMA presentation: introduction to the ICH guideline development process (PDF)', 'https://www.ema.europa.eu/en/documents/presentation/presentation-11-introduction-ich-guideline-development-process-l-lindstrom-m-bonelli-e-szepessy_en.pdf'], ['WHO: Good manufacturing practices', 'https://www.who.int/teams/health-product-and-policy-standards/standards-and-specifications/norms-and-standards/gmp'], ['Decree UP-137 of 19 August 2025, national legislation database', 'https://lex.uz']];
  const steps = (a) => `<ol class="cs">${a.map(x => `<li><strong>${x[0]}</strong><div>${x[1]}</div></li>`).join('')}</ol>`;
  return `<section><span class="eyebrow">Regulation · Practice</span><h1 style="margin-top:6px">Standards and certification: ICH, ISO and GMP</h1><p class="lead">Three things that are often mixed up. ICH writes guidelines but certifies no one. ISO writes standards, and independent bodies certify against them. GMP certificates come from regulators after an inspection.</p></section>
  <section class="card"><h2>The difference in one table</h2>${howto(['Read across a row to see who writes the rules, who checks them and what you get at the end.', 'Only GMP (and GPP for pharmacies) is required for every medicine maker or pharmacy. ISO certification is voluntary unless a law asks for it, as Uzbekistan does for medical devices.'])}<div class="mxwrap"><table class="req"><tr><th></th><th>ICH</th><th>ISO</th><th>GMP</th></tr>
    <tr><td><strong>Who writes the rules</strong></td><td>ICH: regulators and industry associations working together</td><td>ISO, through national standards bodies</td><td>WHO, regional bodies (EU, PIC/S) and national regulators</td></tr>
    <tr><td><strong>What they are</strong></td><td>Technical guidelines for registering medicines (Q quality, S safety, E efficacy, M multidisciplinary)</td><td>Management system standards (quality, environment, safety, information security) and technical standards</td><td>Legal requirements for how medicines are made and controlled</td></tr>
    <tr><td><strong>Who checks</strong></td><td>Regulators, when they assess a dossier or inspect a trial or site</td><td>Independent certification bodies, accredited by a national accreditation body</td><td>The regulator's inspectors</td></tr>
    <tr><td><strong>What you get</strong></td><td>No certificate. Compliance shows in an approved dossier or a clean inspection</td><td>An ISO certificate, valid 3 years with yearly surveillance audits</td><td>A GMP certificate or inspection report</td></tr>
    <tr><td><strong>Is it mandatory?</strong></td><td>Yes, where a regulator has adopted the guideline</td><td>Voluntary, unless a law or customer requires it</td><td>Yes, to make or import medicines</td></tr></table></div></section>
  <section class="grid g2">
    <div class="card"><h2>ICH: how a guideline is made and used</h2><p class="note" style="margin:4px 0 8px">ICH is the International Council for Harmonisation. Its guidelines are what most registration rules are built on.</p>${steps([['Steps 1 and 2', 'Experts from regulators and industry draft the guideline and reach consensus; the draft is endorsed for consultation.'], ['Step 3', 'Each region runs a public consultation, and the experts revise the draft.'], ['Step 4', 'The regulatory members of the ICH Assembly adopt the harmonised guideline.'], ['Step 5', 'Each regulator implements it in its own rules, with its own date.']])}<p style="margin-top:10px"><strong>For a company:</strong> there is no 'ICH certificate'. You follow ICH by writing the dossier in CTD format (M4), testing stability as Q1A says, running trials to E6 and reporting safety as E2 says. Regulators check this when they review your dossier or inspect you.</p></div>
    <div class="card"><h2>ISO certification, step by step</h2><p class="note" style="margin:4px 0 8px">ISO does not certify anyone itself. You choose a certification body that is accredited; you can check certificates in the IAF CertSearch database.</p>${steps([['1. Choose the standard', 'For example ISO 9001 (quality) or ISO 13485 (medical devices).'], ['2. Gap analysis', 'Compare what you do today with each clause of the standard.'], ['3. Build the system', 'Write the policy, procedures and forms; train staff; keep records.'], ['4. Run it', 'Use it for a few months so there is evidence to audit.'], ['5. Internal audit and management review', 'Check yourself and fix gaps before the external audit.'], ['6. Stage 1 audit', 'The certification body reviews your documents and readiness.'], ['7. Stage 2 audit', 'A full on-site audit of how the system works in practice. Nonconformities need corrective actions.'], ['8. Certificate', 'Valid 3 years, with surveillance audits every year and a recertification audit at the end.']])}</div>
  </section>
  <section class="card"><h2>ISO standards that matter in pharma</h2><div class="mxwrap" style="margin-top:8px"><table class="req"><tr><th>Standard</th><th>What it covers</th><th>Where in Nexilix</th></tr>
    ${[['ISO 9001', 'Quality management system, for any organisation. Common for distributors, packaging and service suppliers.', 'ds', 'Distribution'], ['ISO 13485', 'Quality management for medical devices. In Uzbekistan, required for device conformity certification from 1 July 2027 (UP-137).', 'mf', 'Manufacturing'], ['ISO 14001', 'Environmental management: waste, emissions, pharmaceutical residues.', 'el', 'After expiry'], ['ISO 45001', 'Occupational health and safety, for example handling potent substances.', 'mf', 'Manufacturing'], ['ISO/IEC 17025', 'Competence of testing and calibration laboratories. Labs are accredited, not certified.', 'mf', 'Manufacturing'], ['ISO 15189', 'Medical laboratories (clinical tests). Also accreditation.', 'cl', 'Clinical'], ['ISO/IEC 27001', 'Information security: protects trial, patient and dossier data.', 'rg', 'Regulatory & safety'], ['ISO 14971', 'Risk management for medical devices. Used inside ISO 13485; not certified on its own.', 'mf', 'Manufacturing']].map(r => `<tr><td><strong>${r[0]}</strong></td><td>${r[1]}</td><td><a href="#section/${r[2]}">${r[3]}</a></td></tr>`).join('')}</table></div></section>
  <section class="card"><h2>GMP certification by the regulator, step by step</h2>${steps([['1. Application', 'The manufacturer applies and sends a site master file and a list of products and dosage forms.'], ['2. Document review', 'Inspectors review procedures, validation and recent quality data.'], ['3. Inspection', 'On-site inspection of premises, equipment, documents and people.'], ['4. Findings', 'Deficiencies are graded (critical, major, other); the company replies with corrective and preventive actions.'], ['5. Certificate', 'Issued when the site complies, for the dosage forms inspected. Re-inspection follows at intervals set by the regulator.']])}<p style="margin-top:10px"><strong>In Uzbekistan:</strong> a national GMP certificate is required from 1 January 2026; reliance-route and WHO-prequalified products are exempt. Pharmacies need a GPP certificate, valid 3 years, issued by the GxP Center of the Pharma Agency. See <a href="#doc/gmp-certificate">GMP certificate</a>.</p></section>
  <section class="card"><h2>Sources</h2>${srcLinks(SR)}<p class="note" style="margin-top:6px">A draft for review. Certification rules change; check the current text with the regulator or certification body.</p></section>`; };
views.notfound = () => `<section><h1>Page not found</h1><p class="lead"><a href="#home">Go to the home page</a> or <a href="#map">open the lifecycle map</a>.</p></section>`;

/* ---------- behaviour per view ---------- */
function drawEdges(selected) {
  const box = document.getElementById('lmap'), svg = document.getElementById('edges');
  if (!box || !svg) return;
  const min = +document.getElementById('minS').value;
  const r0 = box.getBoundingClientRect(), pos = {};
  box.querySelectorAll('button.node').forEach(b => { const r = b.getBoundingClientRect(); pos[b.dataset.id] = { l: r.left - r0.left, r: r.right - r0.left, y: r.top - r0.top + r.height / 2, cx: r.left - r0.left + r.width / 2 }; });
  svg.setAttribute('viewBox', `0 0 ${r0.width} ${r0.height}`);
  const paths = L.filter(l => l.s >= min).map(l => {
    const A = pos[l.a], B = pos[l.b]; let d;
    if (Math.abs(A.cx - B.cx) < 5) { // same column: loop out on the right
      const x = A.r, bend = 26 + Math.abs(A.y - B.y) * 0.12;
      d = `M${x} ${A.y - 4} C${x + bend} ${A.y - 4},${x + bend} ${B.y + 4},${x} ${B.y + 4}`;
    } else {
      const fwd = B.cx > A.cx, x1 = fwd ? A.r : A.l, x2 = fwd ? B.l : B.r, dx = (x2 - x1) * 0.5;
      d = `M${x1} ${A.y} C${x1 + dx} ${A.y},${x2 - dx} ${B.y},${x2} ${B.y}`;
    }
    let cls = '';
    cls = !selected ? 'hide' : l.a === selected ? 'out' : l.b === selected ? 'in' : 'hide';
    return `<path d="${d}" class="${cls}" stroke-width="${l.s === 3 ? 2.4 : l.s === 2 ? 1.6 : 1}" ${l.s === 1 ? 'stroke-dasharray="3 3"' : ''}${cls === 'out' || cls === 'in' ? ` marker-end="url(#ar-${cls})"` : ''}/>`;
  });
  svg.innerHTML = `<defs>${['out', 'in'].map(c => `<marker id="ar-${c}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" style="fill:var(--${c === 'out' ? 'accent' : 'amber'});stroke:none;opacity:1"/></marker>`).join('')}</defs>` + paths.join('');
}
function selectNode(id) {
  const min = +document.getElementById('minS').value;
  const outs = new Set(L.filter(l => l.a === id && l.s >= min).map(l => l.b)), ins = new Set(L.filter(l => l.b === id && l.s >= min).map(l => l.a));
  document.querySelectorAll('#lmap button.node').forEach(b => {
    const n = b.dataset.id;
    b.classList.toggle('sel', n === id); b.setAttribute('aria-pressed', n === id);
    b.classList.toggle('out', !!id && outs.has(n)); b.classList.toggle('in', !!id && ins.has(n));
    b.classList.toggle('dim', !!id && n !== id && !outs.has(n) && !ins.has(n));
  });
  document.getElementById('panel').innerHTML = panelHtml(id);
  document.getElementById('clr').hidden = !id; const h = document.getElementById('mhint'); if (h) h.hidden = !!id;
  drawEdges(id);
}

let ro = null;
function wire(v, arg) {
  if (ro) { ro.disconnect(); ro = null; }
  if (v === 'fda') document.querySelectorAll('[data-jump]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.dataset.jump).scrollIntoView({ behavior: 'smooth' }); }));
  if (v === 'collect') { const C = D.collect, r = C.routes.some(x => x[0] === arg) ? arg : 'full', key = 'collect-' + r, R = C.routes.find(x => x[0] === r);
    const boxes = [...document.querySelectorAll('.cchk')], prog = () => { const n = boxes.filter(b => b.checked).length; document.getElementById('cprog').textContent = `${n} of ${boxes.length} documents received and checked.`; };
    boxes.forEach(b => b.addEventListener('change', () => { const d = store.get(key, {}); b.checked ? d[b.dataset.id] = 1 : delete d[b.dataset.id]; store.set(key, d); prog(); })); prog();
    const lines = []; C.steps.forEach(st => st.docs.filter(d => (d[2] === 'all' || d[2].split(',').includes(r)) && !/^You|^Issued/.test(d[1])).forEach(d => { const n = (D.names.rows || []).find(x => x[1] && x[1].toLowerCase() === d[0].toLowerCase()); lines.push(`- ${d[0]}${n ? ' (CTD ' + n[0] + ')' : ''}${d[3] ? ': ' + d[3] : ''}`); }));
    const txt = C.letter.replace('[route]', R[1].toLowerCase()) + '\n\n' + lines.join('\n') + '\n\nKind regards,\n[your name]';
    document.getElementById('cletter').textContent = txt;
    document.getElementById('ccopy').addEventListener('click', () => { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => document.getElementById('ccopied').textContent = 'Copied.', () => document.getElementById('ccopied').textContent = 'Select the text below and copy it.'); });
    document.getElementById('creset').addEventListener('click', () => { store.set(key, {}); boxes.forEach(b => b.checked = false); prog(); });
  }
  if (v === 'map') {
    let cur = IDS.includes(arg) ? arg : null;
    const set = id => { cur = id; history.replaceState(null, '', id ? `#map/${id}` : '#map'); selectNode(id); };
    document.querySelectorAll('#lmap button.node').forEach(b => { b.addEventListener('click', () => set(cur === b.dataset.id ? null : b.dataset.id));
      b.addEventListener('mouseenter', () => { if (!cur) drawEdges(b.dataset.id); }); b.addEventListener('mouseleave', () => { if (!cur) drawEdges(null); }); });
    document.getElementById('clr').addEventListener('click', () => set(null));
    document.getElementById('minS').addEventListener('change', () => selectNode(cur));
    selectNode(cur);
    ro = new ResizeObserver(() => drawEdges(cur)); ro.observe(document.getElementById('lmap'));
    if (document.fonts) document.fonts.ready.then(() => drawEdges(cur));
  }
  if (v === 'sector') {
    const q = document.getElementById('quiz'), c = D.content[arg];
    if (q) q.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const ok = +b.dataset.k === c.quiz[2];
      q.querySelectorAll('button').forEach(x => x.classList.remove('right', 'wrong'));
      b.classList.add(ok ? 'right' : 'wrong');
      document.getElementById('qfb').textContent = ok ? 'Correct.' : `Not quite. The answer is: ${c.quiz[1][c.quiz[2]]}.`;
    }));
  }
  if (v === 'documents') {
    const inp = document.getElementById('dq'), sels = [...document.querySelectorAll('.dfil select')];
    let grp = 'section';
    if (arg && arg.includes('=')) { const [k, v] = arg.split('='); const s = sels.find(x => x.dataset.f === k); if (s) { s.value = v; grp = k === 'section' ? 'purpose' : 'section'; } }
    const item = d => `<a href="#doc/${d.slug}">${esc(d.name)}${(D.docprofiles || {})[d.name] || (D.docprofiles || {})[(D.docalias || {})[d.name]] ? ' <span class="lv ok">profile + sample</span>' : ''}${d.check ? ' <span class="lv mid">check</span>' : ''} <span class="n">${esc(DM.purpose[d.purpose])} · ${d.ctd === 'N' ? 'not in CTD' : 'CTD M' + d.ctd} · ${esc(DM.who[d.who])}</span></a>`;
    const draw = () => {
      document.querySelectorAll('#dgrp button').forEach(b => b.classList.toggle('on', b.dataset.g === grp));
      const t = inp.value.trim().toLowerCase(), f = sels.map(s => [s.dataset.f, s.value]).filter(x => x[1]);
      const r = DOCLIST.filter(d => (!t || d.name.toLowerCase().includes(t)) && f.every(([k, v]) => docVals(d, k).includes(v)));
      document.getElementById('dcount').textContent = `${r.length} document${r.length === 1 ? '' : 's'}`;
      document.getElementById('dlist').innerHTML = r.length ? dimVals(grp).map(([v, l]) => { const g = r.filter(d => docVals(d, grp).includes(v)); return g.length ? `<h3 class="dgh">${esc(l)} <span class="pill">${g.length}</span></h3><div class="doclist">${g.map(item).join('')}</div>` : ''; }).join('') : '<p class="note">No document matches.</p>';
    };
    inp.addEventListener('input', draw); sels.forEach(s => s.addEventListener('change', draw));
    document.querySelectorAll('#dgrp button').forEach(b => b.addEventListener('click', () => { grp = b.dataset.g; draw(); }));
    document.getElementById('dclr').addEventListener('click', () => { inp.value = ''; sels.forEach(s => s.value = ''); grp = 'section'; draw(); });
    draw();
  }
  if (v === 'library') {
    let t = 'All';
    const draw = () => {
      const st = document.getElementById('lstage').value, g = document.getElementById('lgxp').value;
      const r = D.library.filter(x => (t === 'All' || x[0] === t) && (!st || x[3].includes(st)) && (!g || x[4] === g));
      document.getElementById('lcount').textContent = `${r.length} item${r.length === 1 ? '' : 's'}`;
      document.getElementById('llist').innerHTML = r.map(libItem).join('') || '<p class="note">Nothing matches these filters.</p>';
    };
    document.querySelectorAll('#lf button').forEach(b => b.addEventListener('click', () => { t = b.dataset.t; document.querySelectorAll('#lf button').forEach(x => x.classList.toggle('on', x === b)); draw(); }));
    document.getElementById('lstage').addEventListener('change', draw); document.getElementById('lgxp').addEventListener('change', draw); draw();
  }
  if (v === 'lesson' && D.lessons[arg]) {
    const x = D.lessons[arg];
    document.querySelectorAll('.lq').forEach(w => { const q = x.quiz[+w.dataset.q]; w.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
      const ok = +b.dataset.k === q[2]; w.querySelectorAll('button').forEach(y => y.classList.remove('right', 'wrong')); b.classList.add(ok ? 'right' : 'wrong');
      w.querySelector('.qfb').textContent = ok ? 'Correct.' : `Not quite. The answer is: ${q[1][q[2]]}.`; })); });
    document.getElementById('ldone').addEventListener('click', () => { const d = store.get('elixus-done', {}); d[arg] = !d[arg]; store.set('elixus-done', d); render(); });
  }
  if (v === 'learn') {
    document.querySelectorAll('.mods input').forEach(i => i.addEventListener('change', () => { const d = store.get('elixus-done', {}); d[i.dataset.key] = i.checked; store.set('elixus-done', d); render(); }));
  }
  if (v === 'names') { const q = document.getElementById('nq'); q.addEventListener('input', () => { const t = q.value.toLowerCase(); document.querySelectorAll('#ntab tr').forEach((tr, k) => { if (k) tr.style.display = tr.textContent.toLowerCase().includes(t) ? '' : 'none'; }); }); }
  if (v === 'practice') {
    const sel = document.getElementById('isel');
    const draw = () => {
      const cur = sel.value, first = L.filter(l => l.a === cur && l.s >= 2).sort((x, y) => y.s - x.s), fs = new Set(first.map(l => l.b));
      const seen = new Set(), sec = [];
      first.forEach(f => L.filter(l => l.a === f.b && l.s === 3 && l.b !== cur && !fs.has(l.b)).forEach(l => { if (!seen.has(l.b)) { seen.add(l.b); sec.push({ via: f.b, ...l }); } }));
      const docs = [...new Set(first.concat(sec).map(l => l.d))];
      document.getElementById('iout').innerHTML = `<div class="grid g2"><div><h3>Act first (${first.length})</h3>${first.map(l => `<div class="link"><span class="str s${l.s}">${l.s}</span><div><a href="#sector/${l.b}">${esc(N[l.b])}</a><div class="doc">${esc(l.e)}</div></div></div>`).join('') || '<p class="note">No strong direct links.</p>'}</div>
        <div><h3>Then check (${sec.length})</h3>${sec.map(l => `<div class="link"><span class="str s3">3</span><div><a href="#sector/${l.b}">${esc(N[l.b])}</a><div class="doc">via ${esc(N[l.via])}: ${esc(l.e)}</div></div></div>`).join('') || '<p class="note">Nothing beyond the first step.</p>'}</div></div>
        <p class="eyebrow" style="margin-top:14px">Documents to update</p><div class="doc">${docs.map(carried).join(' · ')}</div>`;
    };
    sel.addEventListener('change', draw); draw();
    const F = D.fefo || [], ans = store.get('elixus-fefo', {});
    const fq = document.getElementById('fefoq');
    fq.innerHTML = F.map((f, i) => `<div class="fq"><span>${i + 1}. ${esc(f[0])}</span><span class="yn" role="group" aria-label="Answer ${i + 1}"><button type="button" data-i="${i}" data-a="y">Yes</button><button type="button" data-i="${i}" data-a="n">No</button></span></div>`).join('');
    const fdraw = () => {
      fq.querySelectorAll('button').forEach(b => { const on = ans[b.dataset.i] === b.dataset.a; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      const done = F.filter((_, i) => ans[i]).length, yes = F.filter((_, i) => ans[i] === 'y').length, gaps = F.map((f, i) => ans[i] === 'n' ? f[1] : null).filter(Boolean);
      document.getElementById('fefor').innerHTML = done < F.length ? `<p class="note">${done} of ${F.length} answered.</p>` : `<h3>Score: ${yes} of ${F.length}</h3><p>${yes === F.length ? 'Your pharmacy follows FEFO. Keep the monthly log going.' : yes >= F.length - 2 ? 'Good, with a few gaps to close:' : 'Expired stock is likely to build up. Start with these steps:'}</p>${gaps.length ? `<ul class="fix">${gaps.map(g => `<li>${esc(g)}</li>`).join('')}</ul>` : ''}<p><button type="button" id="freset">Start again</button></p>`;
      const r = document.getElementById('freset'); if (r) r.addEventListener('click', () => { Object.keys(ans).forEach(k => delete ans[k]); store.set('elixus-fefo', ans); fdraw(); });
    };
    fq.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ans[b.dataset.i] = b.dataset.a; store.set('elixus-fefo', ans); fdraw(); });
    fdraw();
    if (arg && document.getElementById(arg)) document.getElementById(arg).scrollIntoView();
  }
  if (v === 'problems' && arg) { const el = document.getElementById('p-' + arg); if (el) el.scrollIntoView(); }
}

/* ---------- router ---------- */
function route() {
  let h = decodeURIComponent((location.hash || '#home').slice(1));
  if (h.startsWith('stage-')) h = 'sector/' + h.slice(6); // prototype links
  if (h === 'design-notes') h = 'about';
  const [v, ...rest] = h.split('/');
  return [v, rest.join('/')];
}
const TITLES = { home: '', sections: 'Sections', history: 'History', problems: 'Problems from practice', map: 'Lifecycle map', documents: 'Documents', library: 'Library', learn: 'Learn', practice: 'Practice', about: 'About', standards: 'Standards and certification', collect: 'Collect registration documents', expedited: 'Faster routes to approval', fda: 'FDA: five steps to approval', regulators: 'Regulators around the world', lesson: 'Lesson', guide: 'How to use Nexilix', names: 'Document name translator' };
function render() {
  let [v, arg] = route();
  if (!views[v]) v = 'notfound';
  app.classList.toggle('wide', v === 'map');
  app.innerHTML = `<div class="view">${views[v](arg)}</div>`;
  const nav = v === 'sector' || v === 'map' ? 'map' : v === 'doc' || v === 'library' || v === 'names' ? 'documents' : v === 'collect' ? 'collect' : v === '__x' ? 'documents' : v === 'history' ? 'problems' : v === 'section' ? 'sections' : v === 'lesson' ? 'learn' : v;
  document.querySelectorAll('#nav .grp').forEach(g => g.querySelector('.gbtn').classList.toggle('on', !!g.querySelector(`a[data-v="${nav}"]`)));
  closeMenus();
  document.querySelectorAll('#nav a').forEach(a => { const on = a.dataset.v === nav; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  const t = v === 'section' && SEC[arg] ? SEC[arg].name : v === 'sector' && N[arg] ? N[arg] : v === 'doc' && DOCS.get(arg) ? DOCS.get(arg).name : v === 'search' ? `Search: ${arg}` : TITLES[v];
  document.title = t ? `${t} · Nexilix` : 'Nexilix';
  wire(v, arg);
}
let lastView = null;
window.addEventListener('hashchange', () => {
  document.getElementById('qr').hidden = true;
  const v = route()[0];
  render();
  const own = (v === 'map' && lastView === 'map') || ((v === 'problems' || v === 'practice') && route()[1]);
  if (!own) window.scrollTo(0, 0);
  lastView = v;
});
lastView = route()[0];
render();

/* ---------- search box ---------- */
const q = document.getElementById('q'), qr = document.getElementById('qr');
let active = -1;
function drop() {
  const t = q.value.trim(); active = -1;
  if (t.length < 2) { qr.hidden = true; return; }
  const r = search(t);
  qr.innerHTML = r.slice(0, 8).map(e => `<a ${hitAttrs(e)}><span class="eyebrow">${esc(e.k)}</span><span>${mark(e.t, t)}</span>${e.sub ? `<span class="sub">${esc(e.sub)}</span>` : ''}</a>`).join('') + `<a href="#search/${encodeURIComponent(t)}"><strong>${r.length ? `See all ${r.length} results` : 'No match. Search anyway'}</strong></a>`;
  qr.hidden = false;
}
q.addEventListener('input', drop);
q.addEventListener('focus', drop);
q.addEventListener('keydown', e => {
  const items = [...qr.querySelectorAll('a')];
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (qr.hidden || !items.length) return;
    e.preventDefault();
    active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items.forEach((a, i) => a.classList.toggle('sel', i === active));
  } else if (e.key === 'Escape') { qr.hidden = true; }
});
document.getElementById('sform').addEventListener('submit', e => {
  e.preventDefault();
  const items = [...qr.querySelectorAll('a')], t = q.value.trim();
  if (active >= 0 && items[active]) { items[active].click(); }
  else if (t) location.hash = `#search/${encodeURIComponent(t)}`;
  qr.hidden = true; q.blur();
});
qr.addEventListener('click', () => { qr.hidden = true; q.value = ''; });
document.addEventListener('click', e => { if (!e.target.closest('.search')) qr.hidden = true; });
document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); } });
})();
