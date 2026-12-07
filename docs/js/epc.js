/* EPC Piping İngilizcesi: 8 edilgen kalıp (8'er örnek), toplantı / CRS / tedarikçi cümleleri,
 * EPC kısaltmaları, fiiller (V1→V3) ve teknik terimler. Ezber modu (söyle / kur), EPC testi,
 * hata kliniği, sesli okuma. Veri: data/epc.json. Kelimeler Data.words'e 'epc:*' kategorisiyle girer. */
const EPC_CATS = { 'epc:docs': 'EPC dokümanları & kısaltmalar', 'epc:verbs': 'Mühendislik fiilleri (V1 → V3)', 'epc:terms': 'Teknik terimler & resmî ifadeler' };
const EPC_QUIZ_LEN = 20;
let epcSess = {};

function epcStore(key, val) {
  try {
    if (val === undefined) return JSON.parse(localStorage.getItem('epc.' + key) || 'null');
    localStorage.setItem('epc.' + key, JSON.stringify(val));
  } catch (e) { /* depolama yoksa yok say */ }
  return null;
}
function epcMastery() { return epcStore('m') || {}; }
function epcSetMastery(id, v) { const m = epcMastery(); m[id] = Math.max(0, Math.min(3, v)); epcStore('m', m); }
function epcKnown(id) { return (epcMastery()[id] || 0) >= 2; }

function epcSpeak(text) {
  try {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 0.92;
    const v = speechSynthesis.getVoices().find((x) => /^en(-|_)(US|GB)/i.test(x.lang));
    if (v) u.voice = v;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) { /* ses yoksa sessiz geç */ }
}
function epcSpk(text) { return `<button class="epc-spk" type="button" data-say="${escapeHtml(text)}" aria-label="Sesli oku">🔊</button>`; }
function epcBindSpeak() { $all('.epc-spk').forEach((b) => b.addEventListener('click', (ev) => { ev.stopPropagation(); epcSpeak(b.dataset.say); })); }

/* Tüm ezberlenecek cümleler: kalıp örnekleri + cümle grupları */
function epcSentences() {
  const E = Data.epc;
  const out = [];
  E.patterns.forEach((p) => p.ex.forEach((x) => out.push({ id: x.id, en: x.en, tr: x.tr, tag: p.name, level: p.level, src: 'pat:' + p.k })));
  E.groups.forEach((g) => g.items.forEach((x) => out.push({ id: x.id, en: x.en, tr: x.tr, tag: g.title, level: x.level, src: 'grp:' + g.k, meet: !!g.meet })));
  return out;
}
function epcCountKnown(list) { return list.filter((x) => epcKnown(x.id)).length; }

/* ---------- Ana ekran ---------- */
function renderEpcHub() {
  setHeader('EPC İngilizcesi');
  const E = Data.epc;
  const all = epcSentences().filter((x) => !x.meet);
  const known = epcCountKnown(all);
  const weak = all.filter((x) => (epcMastery()[x.id] || 0) === 0 && epcMastery()[x.id] !== undefined).length;
  const best = epcStore('best');
  const pats = E.patterns.map((p) => listRow('p:' + p.k, null, `${p.name} · ${p.level}`, p.formula, `${epcCountKnown(p.ex)}/${p.ex.length}`)).join('');
  const grps = E.groups.filter((g) => !g.meet).map((g) => listRow('g:' + g.k, null, g.title, g.items.map((x) => x.level).filter((v, i, a) => a.indexOf(v) === i).join(' · '), `${epcCountKnown(g.items)}/${g.items.length}`)).join('');
  const words = Object.keys(EPC_CATS).map((c) => listRow('w:' + c, null, EPC_CATS[c], 'Kart · test · boşluk doldurma', Data.byCategory(c).length)).join('');
  mount(`
    <div class="hero"><p>Piping Material Engineer · B1 → C2</p><h2>EPC Piping İngilizcesi</h2></div>
    <div class="stat-row">
      <div class="stat-pill"><div class="num">${known}/${all.length}</div><div class="label">Ezberlenen kalıp</div></div>
      <div class="stat-pill"><div class="num">${Data.byCategory('epcall').length}</div><div class="label">EPC kelimesi</div></div>
      <div class="stat-pill"><div class="num">${best != null ? best + '/' + EPC_QUIZ_LEN : '–'}</div><div class="label">En iyi test</div></div>
    </div>
    <button class="feature-card" data-key="daily" type="button">
      <span class="fc-icon">${icon('flame', 26)}</span>
      <span class="fc-text"><span class="fc-title">Günün 10 kalıbı</span>
      <span class="fc-sub">Türkçesini gör → İngilizcesini söyle → kontrol et. Bilmediğin tekrar gelir.</span></span>
      <span class="chev">${icon('chevronRight', 20)}</span>
    </button>
    <div class="list-group">
      ${listRow('build', 'pencil', 'Cümle kur (10 kalıp)', 'Kelimeleri doğru sıraya diz — yapıyı ezberletir')}
      ${listRow('quiz', 'target', `EPC Testi (${EPC_QUIZ_LEN} soru)`, 'V3 · kalıp tanıma · kısaltma · fiil · cümle · hata')}
      ${weak ? listRow('weak', 'close', 'Zorlandıklarım', 'Bilemediğin kalıpları tekrar et', weak) : ''}
      ${listRow('clinic', 'sparkle', 'Hata kliniği', 'be + V1 hatalarını yakala', E.clinic.length)}
    </div>
    <div class="tip"><b>Altın kural:</b> be / been / being'den sonra ASLA yalın fiil gelmez → her zaman <b>V3</b>: to be verifi<b>ed</b>, will be issu<b>ed</b>, is being review<b>ed</b>, has been submitt<b>ed</b>.</div>
    <div class="section-title">Edilgen kalıplar (8 × 8 örnek)</div>
    <div class="list-group">${pats}</div>
    <div class="section-title">Toplantı · CRS · tedarikçi cümleleri</div>
    <div class="list-group">${grps}</div>
    <div class="section-title">Kelimeler</div>
    <div class="list-group">${words}</div>
    <p class="footnote">🔊 ile her cümleyi sesli dinleyebilirsin (telefonun İngilizce sesini kullanır, internet gerekmez).</p>
  `);
  $all('[data-key]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.key;
    if (k === 'daily') epcStartDrill('daily', 'say');
    else if (k === 'build') epcStartDrill('daily', 'build');
    else if (k === 'quiz') epcStartQuiz();
    else if (k === 'weak') epcStartDrill('weak', 'say');
    else if (k === 'clinic') Router.push('epcClinic');
    else if (k.startsWith('p:')) Router.push('epcPattern', { k: k.slice(2) });
    else if (k.startsWith('g:')) Router.push('epcGroup', { k: k.slice(2) });
    else if (k.startsWith('w:')) Router.push('epcWords', { cat: k.slice(2) });
  }));
}

function epcSentList(items) {
  return `<ol class="epc-list">${items.map((x) => `<li class="${epcKnown(x.id) ? 'known' : ''}">
    <div class="en" lang="en">${x.level ? `<span class="klv lv-${x.level}">${x.level}</span> ` : ''}${escapeHtml(x.en)} ${epcSpk(x.en)}</div>
    <div class="trl tr-only">${escapeHtml(x.tr)}</div></li>`).join('')}</ol>`;
}
function epcDrillButtons(src) {
  return `<div class="btn-row">
    <button class="btn btn-primary" data-drill="say" type="button">${icon('flame', 18)} Ezberle</button>
    <button class="btn btn-outline" data-drill="build" type="button">${icon('pencil', 18)} Cümle kur</button>
  </div>`;
}

function renderEpcPattern(params) {
  const p = Data.epc.patterns.find((x) => x.k === params.k);
  setHeader(p.name);
  mount(`
    <div class="g-card">
      <div class="g-title">${escapeHtml(p.name)} <span class="klv lv-${p.level}">${p.level}</span></div>
      <div class="formula" lang="en">${escapeHtml(p.formula)}</div>
      <p class="g-note"><b>Anlamı:</b> ${escapeHtml(p.meaning)}</p>
      ${p.use ? `<p class="g-note"><b>Nerede:</b> ${escapeHtml(p.use)}</p>` : ''}
      <div class="epc-wr"><div class="no">✗ ${escapeHtml(p.wrong)}</div><div class="ok">✓ ${escapeHtml(p.right)}</div></div>
    </div>
    ${epcDrillButtons()}
    <div class="section-title">8 örnek (${epcCountKnown(p.ex)} ezberlendi)</div>
    ${epcSentList(p.ex.map((x) => Object.assign({}, x, { level: '' })))}
  `);
  epcBindSpeak();
  $all('[data-drill]').forEach((b) => b.addEventListener('click', () => epcStartDrill('pat:' + p.k, b.dataset.drill)));
}

function renderEpcGroup(params) {
  const g = Data.epc.groups.find((x) => x.k === params.k);
  setHeader(g.title);
  mount(`
    <p class="lead">${g.items.length} cümle · ${epcCountKnown(g.items)} ezberlendi. Önce sesli dinle, sonra "Ezberle" ile Türkçeden İngilizceye çalış.</p>
    ${epcDrillButtons()}
    ${epcSentList(g.items)}
  `);
  epcBindSpeak();
  $all('[data-drill]').forEach((b) => b.addEventListener('click', () => epcStartDrill('grp:' + g.k, b.dataset.drill)));
}

function epcWordCard(w) {
  return `<div class="kcard">
    <div class="kh"><span class="kt" lang="en">${escapeHtml(w.term)}</span>${w.v3 ? `<span class="kpos">V3: ${escapeHtml(w.v3)}</span>` : ''}<span class="kpos">${escapeHtml(kelPosLabel(w.pos))}</span><span class="klv lv-${w.level}">${w.level}</span></div>
    <div class="ktr tr-only">${escapeHtml(w.translation)}</div>
    <div class="kdef" lang="en"><b>Meaning:</b> ${escapeHtml(w.def)}</div>
    ${w.sentences.map((s, i) => `<div class="ws"><div class="en" lang="en">${escapeHtml(s)} ${epcSpk(s)}</div><div class="trl tr-only">${escapeHtml(w.translations[i])}</div></div>`).join('')}
  </div>`;
}

function renderEpcWords(params) {
  const cat = params.cat;
  const list = Data.byCategory(cat);
  setHeader(EPC_CATS[cat]);
  mount(`
    <div class="list-group">
      ${listRow('flashcards', 'book', 'Kelime Kartları', 'Öğren · biliyorum / bilmiyorum', list.length)}
      ${listRow('test', 'target', 'Test', 'Çoktan seçmeli anlam', Math.min(12, list.length))}
      ${listRow('fillblank', 'pencil', 'Boşluk Doldurma', 'Cümledeki eksik kelimeyi yaz', Math.min(12, list.length))}
    </div>
    <div class="section-title">${list.length} kelime</div>
    <div class="kgrid">${list.map(epcWordCard).join('')}</div>
  `);
  epcBindSpeak();
  $all('.list-row').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.key;
    if (k === 'flashcards') startFlashcards(cat, 'words');
    else if (k === 'test') startTest(cat);
    else startFillblank(cat);
  }));
}

function renderEpcClinic() {
  setHeader('Hata kliniği');
  mount(`
    <p class="lead">Önce hatayı kendin bul, sonra karta dokunup doğrusunu aç. Hepsinin kökü aynı: <b>be / been / being + V3</b>.</p>
    ${Data.epc.clinic.map((c, i) => `<div class="kcard epc-cl"><div class="no">${i + 1}. ✗ ${escapeHtml(c.wrong)}</div><div class="ok k-hide">✓ ${escapeHtml(c.fix)}</div></div>`).join('')}
    <div class="list-group" style="margin-top:12px">${listRow('quiz', 'target', `EPC Testi (${EPC_QUIZ_LEN} soru)`, 'Kendini dene')}</div>
  `);
  $all('.epc-cl').forEach((c) => c.addEventListener('click', () => c.classList.toggle('open')));
  $('.list-row').addEventListener('click', () => epcStartQuiz());
}

/* ---------- Ezber modu ---------- */
function epcStartDrill(source, mode) {
  const all = epcSentences();
  const M = epcMastery();
  let pool;
  if (source === 'daily' || source === 'meetdaily') {
    const meet = source === 'meetdaily';
    pool = shuffle(all.filter((x) => x.meet === meet)).sort((a, b) => (M[a.id] || 0) - (M[b.id] || 0)).slice(0, 10);
  } else if (source === 'weak') {
    pool = shuffle(all.filter((x) => M[x.id] !== undefined && (M[x.id] || 0) === 0)).slice(0, 15);
  } else {
    pool = shuffle(all.filter((x) => x.src === source));
  }
  if (!pool.length) { const t = document.getElementById('toast'); if (t) { t.textContent = 'Tekrar edilecek kalıp yok'; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 1600); } return; }
  epcSess = { kind: 'drill', src: source, mode, queue: pool, index: 0, ok: 0, again: 0, total: pool.length, seen: {} };
  Router.push('epcDrill');
}

function renderEpcDrill() {
  const s = epcSess;
  const x = s.queue[s.index];
  setHeader(`${s.index + 1} / ${s.queue.length}`);
  const tokens = x.en.split(/\s+/);
  s.built = []; s.pool = shuffle(tokens.map((t, i) => ({ t, i })));
  mount(`
    <div class="p-bar-progress" style="margin-bottom:12px"><i style="width:${(s.index / s.queue.length) * 100}%"></i></div>
    <div class="card epc-card">
      <div class="epc-tag">${escapeHtml(x.tag)} · <span class="klv lv-${x.level}">${x.level}</span></div>
      <div class="epc-tr">${escapeHtml(x.tr)}</div>
      ${s.mode === 'build' ? `<div class="p-built epc-built" id="epc-built"></div><div class="p-pool" id="epc-pool"></div>` : ''}
      <div id="epc-ans" class="epc-ans" hidden><div class="en" lang="en">${escapeHtml(x.en)}</div>${epcSpk(x.en)}</div>
      <div id="epc-fb"></div>
    </div>
    <div class="btn-row" id="epc-act">
      ${s.mode === 'build'
        ? `<button class="btn btn-primary" id="epc-check" type="button">Kontrol et</button><button class="btn btn-outline" id="epc-show" type="button">Cevabı göster</button>`
        : `<button class="btn btn-primary btn-block" id="epc-show" type="button">İngilizcesini göster</button>`}
    </div>
    <p class="footnote">${s.mode === 'build' ? 'Kelimelere dokunarak cümleyi kur; yanlış yere koyduğuna tekrar dokun.' : 'Önce cümleyi sesli söyle, sonra göster ve kendini değerlendir.'}</p>
  `);
  const grade = () => {
    $('#epc-act').innerHTML = `<button class="btn btn-outline" id="epc-again" type="button">${icon('close', 18)} Tekrar sor</button><button class="btn btn-primary" id="epc-ok" type="button">${icon('check', 18)} Bildim</button>`;
    $('#epc-ok').addEventListener('click', () => epcDrillNext(true));
    $('#epc-again').addEventListener('click', () => epcDrillNext(false));
  };
  const reveal = () => { $('#epc-ans').hidden = false; epcBindSpeak(); epcSpeak(x.en); grade(); };
  $('#epc-show').addEventListener('click', reveal);
  if (s.mode === 'build') {
    const draw = () => {
      $('#epc-built').innerHTML = s.built.map((o, j) => `<button class="p-chip on" data-b="${j}" type="button">${escapeHtml(o.t)}</button>`).join('') || '<span class="mut-sub">Kelimelere dokun…</span>';
      $('#epc-pool').innerHTML = s.pool.map((o, j) => `<button class="p-chip" data-p="${j}" type="button">${escapeHtml(o.t)}</button>`).join('');
      $all('[data-p]').forEach((b) => b.addEventListener('click', () => { s.built.push(s.pool.splice(+b.dataset.p, 1)[0]); draw(); }));
      $all('[data-b]').forEach((b) => b.addEventListener('click', () => { s.pool.push(s.built.splice(+b.dataset.b, 1)[0]); draw(); }));
    };
    draw();
    $('#epc-check').addEventListener('click', () => {
      const ok = s.built.map((o) => o.t).join(' ') === x.en;
      $('#epc-fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'bad'}">${ok ? 'Doğru! 👏' : 'Sıra farklı — doğrusu aşağıda.'}</div>`;
      reveal();
      if (!ok) { $('#epc-ok').textContent = 'Yine de bildim'; }
    });
  }
}

function epcDrillNext(ok) {
  const s = epcSess;
  const x = s.queue[s.index];
  const M = epcMastery();
  if (ok) { if (!s.seen[x.id]) s.ok++; epcSetMastery(x.id, (M[x.id] || 0) + 1); } else {
    s.again++; s.seen[x.id] = true; epcSetMastery(x.id, 0);
    s.queue.push(x); // bilinmeyen sona eklenir, oturumda tekrar gelir
  }
  s.index++;
  if (s.index >= s.queue.length) Router.replace('epcDone');
  else Router.replace('epcDrill');
}

/* ---------- EPC testi ---------- */
function epcV3Blank(en) {
  const m = /\b(be|been|being)\s+([A-Za-z-]+)/i.exec(en);
  if (!m) return null;
  const start = m.index + m[0].length - m[2].length;
  return { q: en.slice(0, start) + '_____' + en.slice(start + m[2].length), ans: m[2] };
}
const EPC_BASE = ('addressed:address,allocated:allocate,answered:answer,approved:approve,avoided:avoid,awarded:award,beveled:bevel,' +
  'caught:catch,checked:check,clarified:clarify,closed:close,communicated:communicate,compiled:compile,compromised:compromise,' +
  'confirmed:confirm,coordinated:coordinate,cross-checked:cross-check,evaluated:evaluate,extended:extend,extracted:extract,' +
  'finalized:finalize,identified:identify,investigated:investigate,issued:issue,mandated:mandate,marked:mark,minimized:minimize,' +
  'notified:notify,obtained:obtain,ordered:order,overlooked:overlook,performed:perform,permitted:permit,provided:provide,' +
  'raised:raise,re-quoted:re-quote,recalculated:recalculate,reconciled:reconcile,rejected:reject,resolved:resolve,returned:return,' +
  'reviewed:review,seal-welded:seal-weld,segregated:segregate,sent:send,specified:specify,submitted:submit,supplied:supply,' +
  'traced:trace,updated:update,verified:verify,withheld:withhold,witnessed:witness').split(',').reduce((o, p) => { const [a, b] = p.split(':'); o[a] = b; return o; }, {});
function epcBase(v3, hint) {
  if (hint) return hint;
  const l = v3.toLowerCase();
  if (EPC_BASE[l]) return EPC_BASE[l];
  const vb = Data.byCategory('epc:verbs').find((w) => w.v3 === l);
  return vb ? vb.term : null;
}
function epcS(base) {
  if (/[^aeiou]y$/.test(base)) return base.replace(/y$/, 'ies');
  if (/(s|sh|ch|x|z)$/.test(base)) return base + 'es';
  return base + 's';
}
function epcIng(base) {
  if (/^(submit|permit)$/.test(base)) return base + 'ting';
  if (/[^e]e$/.test(base)) return base.replace(/e$/, 'ing');
  return base + 'ing';
}

function epcMakeQuiz() {
  const E = Data.epc;
  const qs = [];
  const sents = shuffle(E.patterns.flatMap((p) => p.ex.map((x) => Object.assign({ p }, x))));
  // 1) V3 boşluk (5)
  sents.filter((x) => { const b = epcV3Blank(x.en); return b && epcBase(b.ans, x.base) && epcBase(b.ans, x.base) !== b.ans; }).slice(0, 5).forEach((x) => {
    const b = epcV3Blank(x.en); const base = epcBase(b.ans, x.base);
    const opts = [b.ans, base, epcIng(base), epcS(base)];
    qs.push({ t: 'V3', q: b.q, sub: x.tr, opts: shuffle(opts), ans: b.ans, ex: `be / been / being + V3 → ${b.ans}` });
  });
  // 2) kalıp tanıma (3)
  sents.slice(5, 8).forEach((x) => {
    const others = shuffle(E.patterns.filter((p) => p.k !== x.p.k)).slice(0, 3);
    qs.push({ t: 'Kalıp', q: `Bu cümle hangi kalıp? "${x.en}"`, sub: x.tr, opts: shuffle([x.p, ...others].map((p) => p.name)), ans: x.p.name, ex: `${x.p.name}: ${x.p.formula}` });
  });
  // 3) Türkçe → İngilizce cümle (3)
  shuffle(E.groups.flatMap((g) => g.items.map((i) => Object.assign({ g }, i)))).slice(0, 3).forEach((x) => {
    const others = shuffle(x.g.items.filter((i) => i.id !== x.id)).slice(0, 3).map((i) => i.en);
    qs.push({ t: 'Cümle', q: x.tr, sub: 'Doğru İngilizce karşılığı hangisi?', opts: shuffle([x.en, ...others]), ans: x.en, ex: '' });
  });
  // 4) kısaltma / terim anlamı (3)
  const dt = Data.byCategory('epc:docs').concat(Data.byCategory('epc:terms'));
  shuffle(dt).slice(0, 3).forEach((w) => {
    const others = shuffle(dt.filter((o) => o.id !== w.id && o.category === w.category)).slice(0, 3).map((o) => o.translation);
    qs.push({ t: 'Kelime', q: `"${w.term}" ne demek?`, sub: '', opts: shuffle([w.translation, ...others]), ans: w.translation, ex: w.def });
  });
  // 5) fiil: V3 yaz (2) + anlam (1)
  const vbs = shuffle(Data.byCategory('epc:verbs'));
  vbs.slice(0, 2).forEach((w) => qs.push({ t: 'Fiil', q: `"${w.term}" (${w.translation}) → V3 nedir?`, sub: 'Yaz', typed: true, ans: w.v3, ex: w.sentences[0] }));
  vbs.slice(2, 3).forEach((w) => {
    const others = vbs.slice(3, 6).map((o) => o.translation);
    qs.push({ t: 'Fiil', q: `"${w.term}" ne demek?`, sub: '', opts: shuffle([w.translation, ...others]), ans: w.translation, ex: w.sentences[0] });
  });
  // 6) hata kliniği (3)
  shuffle(E.clinic).slice(0, 3).forEach((c) => {
    const others = shuffle(E.clinic.filter((o) => o.id !== c.id)).slice(0, 3).map((o) => o.fix);
    qs.push({ t: 'Hata', q: `Hatalı cümle: "${c.wrong}" — doğrusu hangi ifadeyle olur?`, sub: '', opts: shuffle([c.fix, ...others]), ans: c.fix, ex: c.fix });
  });
  return qs.slice(0, EPC_QUIZ_LEN);
}

function epcStartQuiz() {
  epcSess = { kind: 'quiz', queue: epcMakeQuiz(), index: 0, score: 0, wrongs: [] };
  Router.push('epcQuiz');
}

function renderEpcQuiz() {
  const s = epcSess;
  const q = s.queue[s.index];
  setHeader(`Soru ${s.index + 1}/${s.queue.length}`);
  mount(`
    <div class="p-bar-progress" style="margin-bottom:12px"><i style="width:${(s.index / s.queue.length) * 100}%"></i></div>
    <div class="card">
      <div class="epc-tag">${escapeHtml(q.t)} · Skor ${s.score}</div>
      <div class="question-text" style="font-size:17px;text-align:left" lang="en">${escapeHtml(q.q)}</div>
      ${q.sub ? `<div class="mut-sub tr-only" style="margin-top:6px">${escapeHtml(q.sub)}</div>` : ''}
      ${q.typed
        ? `<input id="epc-in" class="fillblank-input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="V3 yaz…"><button class="btn btn-primary btn-block" id="epc-send" type="button" style="margin-top:10px">Kontrol et</button>`
        : `<div class="option-list">${q.opts.map((o, i) => `<button class="option" data-o="${i}" type="button"><span class="letter">${'ABCD'[i]}</span><span class="opt-text" lang="en">${escapeHtml(o)}</span></button>`).join('')}</div>`}
      <div id="epc-fb"></div>
    </div>
  `);
  const done = (ok, given) => {
    if (ok) s.score++; else s.wrongs.push({ q, given });
    $('#epc-fb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'bad'}">${ok ? 'Doğru!' : 'Yanlış. Doğrusu: ' + escapeHtml(q.ans)}${q.ex ? `<div class="expl" lang="en">${escapeHtml(q.ex)}</div>` : ''}</div>
      <button class="btn btn-primary btn-block" id="epc-next" type="button" style="margin-top:12px">${s.index + 1 < s.queue.length ? 'Devam' : 'Sonucu gör'}</button>`;
    $('#epc-next').addEventListener('click', () => {
      s.index++;
      if (s.index >= s.queue.length) {
        const best = epcStore('best');
        if (best == null || s.score > best) epcStore('best', s.score);
        Router.replace('epcDone');
      } else Router.replace('epcQuiz');
    });
  };
  if (q.typed) {
    const send = () => {
      const v = $('#epc-in').value.trim().toLowerCase();
      if (!v) return;
      $('#epc-in').disabled = true; $('#epc-send').disabled = true;
      done(v === q.ans.toLowerCase(), v);
    };
    $('#epc-send').addEventListener('click', send);
    $('#epc-in').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') send(); });
    $('#epc-in').focus();
  } else {
    $all('.option').forEach((b) => b.addEventListener('click', () => {
      const o = q.opts[+b.dataset.o];
      $all('.option').forEach((x) => { x.disabled = true; const t = q.opts[+x.dataset.o]; if (t === q.ans) x.classList.add('correct'); else if (x === b) x.classList.add('wrong'); else x.classList.add('dim'); });
      done(o === q.ans, o);
    }));
  }
}

function renderEpcDone() {
  const s = epcSess;
  setHeader('Sonuç');
  if (s.kind === 'quiz') {
    const pct = Math.round((s.score / s.queue.length) * 100);
    mount(`
      <div class="card" style="text-align:center"><div class="card-term">${s.score} / ${s.queue.length}</div><p class="mut-sub">%${pct} · en iyi: ${epcStore('best')}/${EPC_QUIZ_LEN}</p></div>
      ${s.wrongs.length ? `<div class="section-title">Yanlışların</div>${s.wrongs.map((w) => `<div class="kcard"><div lang="en">${escapeHtml(w.q.q)}</div><div class="no">✗ ${escapeHtml(w.given || '')}</div><div class="ok">✓ ${escapeHtml(w.q.ans)}</div></div>`).join('')}` : '<p class="lead">Hepsi doğru! 🎉</p>'}
      <div class="btn-row"><button class="btn btn-outline" id="epc-home" type="button">EPC ana sayfa</button><button class="btn btn-primary" id="epc-re" type="button">Yeni test</button></div>
    `);
    $('#epc-re').addEventListener('click', () => { epcSess = { kind: 'quiz', queue: epcMakeQuiz(), index: 0, score: 0, wrongs: [] }; Router.replace('epcQuiz'); });
  } else {
    mount(`
      <div class="card" style="text-align:center"><div class="card-term">${s.ok} / ${s.total}</div><p class="mut-sub">ilk denemede bildin · ${s.again} kez tekrar sordun</p></div>
      <p class="lead">Bilemediklerin "Zorlandıklarım" listesine girdi. Her gün "Günün 10 kalıbı" ile en az bildiklerin önce gelir.</p>
      <div class="btn-row"><button class="btn btn-outline" id="epc-home" type="button">EPC ana sayfa</button><button class="btn btn-primary" id="epc-re" type="button">10 kalıp daha</button></div>
    `);
    $('#epc-re').addEventListener('click', () => epcStartDrill(s.src === 'meetdaily' ? 'meetdaily' : 'daily', s.mode));
  }
  $('#epc-home').addEventListener('click', () => { while (Router.stack.length > 1 && Router.current().screen !== 'epcHub') Router.stack.pop(); Router.replace('epcHub'); });
}

/* ---------- Toplantı kalıpları ---------- */
function renderMeetHub() {
  setHeader('Toplantı Kalıpları');
  const groups = Data.epc.groups.filter((g) => g.meet);
  const all = epcSentences().filter((x) => x.meet);
  const rows = groups.map((g) => listRow('g:' + g.k, null, g.title, g.items.slice(0, 2).map((x) => x.en).join(' · '), `${epcCountKnown(g.items)}/${g.items.length}`)).join('');
  mount(`
    <div class="hero"><p>Açılıştan kapanışa · online toplantı · kısa tepkiler</p><h2>Toplantı Kalıpları</h2></div>
    <div class="stat-row">
      <div class="stat-pill"><div class="num">${epcCountKnown(all)}/${all.length}</div><div class="label">Ezberlenen</div></div>
      <div class="stat-pill"><div class="num">${groups.length}</div><div class="label">Bölüm</div></div>
    </div>
    <button class="feature-card" data-key="daily" type="button">
      <span class="fc-icon">${icon('flame', 26)}</span>
      <span class="fc-text"><span class="fc-title">Günün 10 toplantı kalıbı</span>
      <span class="fc-sub">Türkçesini gör → İngilizcesini söyle → kontrol et · bilemediğin tekrar gelir</span></span>
      <span class="chev">${icon('chevronRight', 20)}</span>
    </button>
    <div class="list-group">${listRow('build', 'pencil', 'Cümle kur (10 kalıp)', 'Kelimeleri doğru sıraya diz')}</div>
    <div class="tip"><b>İpucu:</b> Toplantıdan önce o günün durumuna uygun 3 kalıp seç (ör. açılış · netleştirme · kapanış) ve sesli tekrar et. Analiz düğmesiyle her kelimenin türünü ve Türkçesini görebilirsin.</div>
    <div class="section-title">Bölümler</div>
    <div class="list-group">${rows}</div>
  `);
  $all('[data-key]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.key;
    if (k === 'daily') epcStartDrill('meetdaily', 'say');
    else if (k === 'build') epcStartDrill('meetdaily', 'build');
    else if (k.startsWith('g:')) Router.push('epcGroup', { k: k.slice(2) });
  }));
}
