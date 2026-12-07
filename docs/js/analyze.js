/* Analiz modu: İngilizce cümleleri kelimelere ayırır; her kelimenin altında türü (verb, noun…) ve Türkçesi.
 * Üst çubuktaki "Analiz" düğmesiyle açılır/kapanır; kapanınca metin eski haline döner.
 * Sözlük: data/lexicon.json → { lex: {kelime: [tür, TR]}, irr: {biçim: kök} }. Kök bulma kuralları
 * lex'te olmayan biçimler için (-s, -ed, -ing, -er/-est, -ly). Testlerde cevabı ele vermesin diye kapalıdır. */
const AN_SEL = '.ws .en, .exl .en, .epc-list .en, .sent-en, .mp-en, .g-ex li[lang="en"], .kdef[lang="en"], .epc-ans .en, .t-en, .an-en';
const AN_BLOCK = new Set(['examRun', 'practiceTest', 'testSession', 'fillblankSession', 'hizliTurSession', 'reviewQuizSession', 'correctionSession', 'epcQuiz']);
const AN_POS = { n: 'noun', v: 'verb', adj: 'adj', adv: 'adv', prep: 'prep', det: 'det', pron: 'pron', conj: 'conj', aux: 'aux', num: 'num', int: 'int', pv: 'phr.v', phr: 'phrase' };
let anOn = false;

function anStore(v) {
  try { if (v === undefined) return localStorage.getItem('vt_an') === '1'; localStorage.setItem('vt_an', v ? '1' : '0'); } catch (e) { /* yok say */ }
  return false;
}
function anCands(w) {
  const out = [];
  const add = (x) => { if (x && x.length > 1 && out.indexOf(x) < 0) out.push(x); };
  if (/ies$/.test(w)) add(w.slice(0, -3) + 'y');
  if (/es$/.test(w)) add(w.slice(0, -2));
  if (/s$/.test(w) && !/ss$/.test(w)) add(w.slice(0, -1));
  if (/ied$/.test(w)) add(w.slice(0, -3) + 'y');
  if (/ed$/.test(w)) { const b = w.slice(0, -2); add(b); add(b + 'e'); add(w.slice(0, -1)); if (b.length > 2 && b[b.length - 1] === b[b.length - 2]) add(b.slice(0, -1)); }
  if (/ing$/.test(w)) { const b = w.slice(0, -3); add(b); add(b + 'e'); if (b.length > 2 && b[b.length - 1] === b[b.length - 2]) add(b.slice(0, -1)); }
  if (/er$/.test(w)) { const b = w.slice(0, -2); add(b); add(b + 'e'); if (b.length > 2 && b[b.length - 1] === b[b.length - 2]) add(b.slice(0, -1)); }
  if (/est$/.test(w)) { const b = w.slice(0, -3); add(b); add(b + 'e'); }
  if (/ly$/.test(w)) add(w.slice(0, -2));
  return out;
}
function anLookup(raw) {
  const L = Data.lexicon || { lex: {}, irr: {} };
  let w = raw.toLowerCase().replace(/[’‘]/g, "'");
  if (L.lex[w]) return { e: L.lex[w], tag: '' };
  let tag = '';
  if (/'s$/.test(w)) { w = w.slice(0, -2); tag = "'s"; if (L.lex[w]) return { e: L.lex[w], tag }; }
  if (L.irr[w] && L.lex[L.irr[w]]) {
    const e = L.lex[L.irr[w]];
    return { e, tag: e[0] === 'v' ? 'V2/V3' : e[0] === 'n' ? 'pl' : '' , lemma: L.irr[w] };
  }
  for (const c of anCands(w)) {
    const e = L.lex[c];
    if (!e) continue;
    let t = '';
    if (e[0] === 'v' || e[0] === 'aux') t = /ing$/.test(w) ? '-ing' : /ed$/.test(w) ? 'V2/V3' : /s$/.test(w) ? '-s' : '';
    else if (e[0] === 'n' && /s$/.test(w)) t = 'pl';
    else if (e[0] === 'adj' && /(er|est)$/.test(w)) t = /est$/.test(w) ? 'sup.' : 'comp.';
    else if (/ly$/.test(w) && e[0] === 'adj') return { e: ['adv', e[1] + ' (şekilde)'], tag: '' };
    return { e, tag: t, lemma: c };
  }
  return null;
}
function anWordHtml(tok) {
  const r = anLookup(tok);
  if (!r) return `<span class="aw aw-x"><span class="aw-w">${escapeHtml(tok)}</span><span class="aw-p">·</span><span class="aw-t tr-only">&nbsp;</span></span>`;
  const p = r.e[0] || '';
  return `<span class="aw"><span class="aw-w">${escapeHtml(tok)}</span><span class="aw-p ap-${p}">${AN_POS[p] || p}${r.tag ? ' ' + r.tag : ''}</span><span class="aw-t tr-only">${escapeHtml(r.e[1] || '')}</span></span>`;
}
function anTextNode(node) {
  const txt = node.nodeValue;
  if (!/[A-Za-z]/.test(txt)) return;
  const frag = document.createElement('span');
  frag.className = 'an-line';
  frag.innerHTML = txt.split(/([A-Za-z][A-Za-z'’\-]*)/).map((part, i) => (i % 2 ? anWordHtml(part) : (part.trim() ? `<span class="aw-punct">${escapeHtml(part)}</span>` : (part ? ' ' : '')))).join('');
  node.parentNode.replaceChild(frag, node);
}
function anApply() {
  if (!anOn || !Data.lexicon) return;
  const cur = Router.current && Router.current();
  if (cur && AN_BLOCK.has(cur.screen)) return;
  const root = document.getElementById('screen');
  root.querySelectorAll(AN_SEL).forEach((el) => {
    if (el.dataset.an === '1' || el.closest('[data-an="1"]') && el.closest('[data-an="1"]') !== el) return;
    if (el.closest('.ex-opt, .option, .p-q')) return;
    el.dataset.an = '1';
    el._anOrig = el.innerHTML;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('button, .tr-only, .trl, .klv, .kpos') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(anTextNode);
    if (typeof epcBindSpeak === 'function') epcBindSpeak();
  });
}
function anRemove() {
  document.querySelectorAll('[data-an="1"]').forEach((el) => {
    if (el._anOrig != null) el.innerHTML = el._anOrig;
    delete el.dataset.an;
  });
  if (typeof epcBindSpeak === 'function') epcBindSpeak();
}
function anSet(on) {
  anOn = on;
  anStore(on);
  document.body.classList.toggle('an-on', on);
  const b = document.getElementById('btn-an');
  if (b) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  if (on) anApply(); else anRemove();
}
function anInit() {
  const b = document.getElementById('btn-an');
  if (b) b.addEventListener('click', () => {
    anSet(!anOn);
    const t = document.getElementById('toast');
    if (t) { t.textContent = anOn ? 'Analiz açık: kelime türü + Türkçe' : 'Analiz kapalı'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1600); }
  });
  let pend = null;
  new MutationObserver(() => {
    if (!anOn) return;
    clearTimeout(pend);
    pend = setTimeout(anApply, 30);
  }).observe(document.getElementById('screen'), { childList: true, subtree: true });
  anSet(anStore());
}
