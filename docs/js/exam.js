/* Final Sınav: kursun örnek sınavı + 3 varyant (data/exams.json). Gerçek sınav gibi:
 * tüm kâğıt tek sayfada, soru başına 1,5 dk'dan geri sayan süre, süre bitince otomatik teslim,
 * bölüm puanları (Grammar 25 · Vocabulary 10 · Reading 20 · Speaking 15), konu analizi,
 * cevap anahtarı + Türkçe açıklamalar. Açık uçlu okuma soruları anahtar kelimeyle puanlanır, düzeltilebilir. */
const EXAM_SEC_PER_Q = 90;
// Kullanıcının el notundaki final konuları → Gramer Merkezi konuları
const EXAM_TOPIC_LIST = [
  ['Zero / first / second conditional', ['COND12', 'COND03']],
  ['Present perfect / PP continuous ★', ['PPS', 'PPC']],
  ['Future perfect / future continuous', ['FC', 'FUT']],
  ['Past modal verbs (should / must / can\'t have)', ['MODH']],
  ['Stative & dynamic verbs', ['LINK']],
  ['Past continuous', ['PS']],
  ['Past perfect', ['PP']],
  ['Adjective clauses ★ · relative (which / who / that)', ['REL', 'RELWW', 'RELND']],
  ['Conditionals (3rd)', ['COND03']],
  ['Wish / if only', ['WISH']],
  ['Future tense · future passive', ['FUT', 'PASS']],
  ['Full passive · active ↔ passive (5 soru)', ['PASS']],
  ['Gerund / infinitive (3 soru)', ['GERINF']],
  ['Linkers / conjunctions', ['CCONJ', 'RESULT', 'IFWH']],
  ['Reported speech (7D · 8D)', ['REPORT']],
];

function examStore(key, val) {
  try {
    if (val === undefined) return JSON.parse(localStorage.getItem('exam.' + key) || 'null');
    if (val === null) localStorage.removeItem('exam.' + key);
    else localStorage.setItem('exam.' + key, JSON.stringify(val));
  } catch (e) { /* depolama yoksa yok say */ }
  return null;
}
function examById(id) { return Data.exams.find((e) => e.id === id); }
function examItems(ex) {
  const out = [];
  ex.sections.forEach((s) => (s.parts || []).forEach((p) => p.items.forEach((it) => out.push({ it, p, s }))));
  return out;
}
function examFmt(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
}
function examNorm(t) {
  return String(t || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[“”"]/g, '').replace(/[.,!?;:]/g, ' ').replace(/\s+/g, ' ').trim();
}

/* ---------- Puanlama ---------- */
function examScoreItem(row, ans, ov) {
  const { it, p } = row;
  const a = ans[it.id];
  if (p.type === 'mcq') return { pts: a === it.a ? (row.s.k === 'R' ? 2 : 1) : 0, max: row.s.k === 'R' ? 2 : 1 };
  if (p.type === 'typed') {
    const auto = a != null && it.ans.some((x) => examNorm(x) === examNorm(a));
    const ok = ov[it.id] != null ? ov[it.id] > 0 : auto;
    return { pts: ok ? 1 : 0, max: 1, auto };
  }
  // open: anahtar kelime (2 / 1 / 0), kullanıcı düzeltebilir
  const txt = examNorm(a);
  const hit = it.kw.filter((k) => txt.includes(examNorm(k))).length;
  const auto = !txt ? 0 : hit === it.kw.length ? 2 : hit >= Math.ceil(it.kw.length / 2) ? 1 : 0;
  return { pts: ov[it.id] != null ? ov[it.id] : auto, max: 2, auto };
}
function examScore(ex, ans, ov) {
  const res = { pts: 0, max: 0, sec: {}, topics: {} };
  examItems(ex).forEach((row) => {
    const r = examScoreItem(row, ans, ov || {});
    res.pts += r.pts; res.max += r.max;
    const sk = row.s.k;
    res.sec[sk] = res.sec[sk] || { pts: 0, max: 0, title: row.s.title };
    res.sec[sk].pts += r.pts; res.sec[sk].max += r.max;
    const tp = row.it.topic;
    res.topics[tp] = res.topics[tp] || { ok: 0, n: 0 };
    res.topics[tp].n++; if (r.pts === r.max) res.topics[tp].ok++;
  });
  return res;
}

/* ---------- Ana ekran ---------- */
function renderExamHub() {
  setHeader('Final Sınavı');
  const cur = examStore('cur');
  const hist = examStore('hist') || {};
  const rows = Data.exams.map((ex) => {
    const n = examItems(ex).length;
    const h = hist[ex.id] || [];
    const best = h.length ? Math.max(...h.map((x) => x.pct)) : null;
    const going = cur && cur.id === ex.id && !cur.done;
    return `<div class="g-card ex-card">
      <div class="ex-head"><div><div class="g-title" style="margin:0">${escapeHtml(ex.title)}</div><div class="mut-sub">${escapeHtml(ex.sub)} · ${n} soru · ${examFmt(n * EXAM_SEC_PER_Q)}</div></div>
      ${best != null ? `<span class="ex-best">en iyi %${best}</span>` : ''}</div>
      <div class="btn-row" style="margin-top:10px">
        ${going ? `<button class="btn btn-primary" data-go="cont:${ex.id}" type="button">${icon('clock', 18)} Devam et</button><button class="btn btn-outline" data-go="new:${ex.id}" type="button">Baştan</button>`
          : `<button class="btn btn-primary" data-go="new:${ex.id}" type="button">${icon('clock', 18)} Süreli başla</button><button class="btn btn-outline" data-go="free:${ex.id}" type="button">Süresiz</button>`}
      </div>
      ${examStore('last.' + ex.id) ? `<button class="btn btn-outline btn-block" data-go="res:${ex.id}" type="button" style="margin-top:8px">Son sonucum · cevap anahtarı</button>` : ''}
    </div>`;
  }).join('');
  const tl = EXAM_TOPIC_LIST.map(([name, keys], i) => {
    const k = keys.find((x) => Data.grammar.topics.some((t) => t.key === x));
    return listRow(k ? 't:' + k : 'none', null, `${i + 1}. ${name}`, k ? 'Konu özeti + test' : '', '');
  }).join('');
  mount(`
    <div class="hero"><p>Pazar günü · Intermediate (B2) Final</p><h2>Final Sınavı Hazırlık</h2></div>
    <div class="tip"><b>Gerçek sınav gibi:</b> her soru için 1,5 dk (45 soru = 67:30). Süre geri sayar, bitince sınav otomatik teslim edilir. Soruları istediğin sırayla çözebilirsin. Sonunda bölüm puanları, konu analizi ve Türkçe açıklamalı cevap anahtarı çıkar.</div>
    ${rows}
    <div class="section-title">Sınavda çıkacak konular (ders notun)</div>
    <div class="list-group">${tl}</div>
    <p class="footnote">Puanlama: Grammar 25 · Vocabulary 10 · Reading 20 (otomatik) · Speaking 15 (kendin değerlendir). Okuma Part A cevapları anahtar kelimeyle puanlanır; sonuç ekranında düzeltebilirsin.</p>
  `);
  $all('[data-go]').forEach((b) => b.addEventListener('click', () => {
    const [act, id] = b.dataset.go.split(':');
    const ex = examById(id);
    if (act === 'res') { Router.push('examResult', { id }); return; }
    if (act === 'cont') { Router.push('examRun', { id }); return; }
    const n = examItems(ex).length;
    examStore('cur', { id, timed: act !== 'free', start: Date.now(), dur: n * EXAM_SEC_PER_Q, ans: {}, done: false });
    Router.push('examRun', { id });
  }));
  $all('.list-group .list-row').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.key;
    if (k.startsWith('t:')) Router.push('grammarTopic', { key: k.slice(2) });
  }));
}

/* ---------- Sınav kâğıdı ---------- */
function examPassage(p) {
  return p.passage ? `<div class="ex-passage"><div class="ex-ptitle" lang="en">${escapeHtml(p.passage.title)}</div>${p.passage.text.map((t) => `<p lang="en">${escapeHtml(t)}</p>`).join('')}</div>` : '';
}
function examQHtml(row, num, ans, review, ov) {
  const { it, p } = row;
  const a = ans[it.id];
  const r = review ? examScoreItem(row, ans, ov) : null;
  const st = r ? (r.pts === r.max ? 'ok' : r.pts > 0 ? 'mid' : 'bad') : '';
  const topic = review && Data.examTopics[it.topic] ? `<span class="ex-topic">${escapeHtml(Data.examTopics[it.topic])}</span>` : '';
  let body = '';
  if (p.type === 'mcq') {
    body = `<div class="ex-opts">${it.o.map((o, i) => {
      let cls = a === i ? ' sel' : '';
      if (review) cls = i === it.a ? ' correct' : a === i ? ' wrong' : ' dim';
      return `<button class="ex-opt${cls}" data-q="${it.id}" data-i="${i}" type="button"${review ? ' disabled' : ''}><span class="letter">${'abcd'[i]}</span><span lang="en">${escapeHtml(o)}</span></button>`;
    }).join('')}</div>`;
  } else if (p.type === 'typed') {
    body = review
      ? `<div class="ex-given ${r.pts ? 'ok' : 'no'}">${a ? escapeHtml(a) : '<i>boş</i>'}</div><div class="ok">✓ ${escapeHtml(it.ans[0])}</div>
         <button class="chip ex-ov" data-ov="${it.id}" data-v="${r.pts ? 0 : 1}" type="button">${r.pts ? 'Yanlış say' : 'Doğru say'}</button>`
      : `<input class="fillblank-input ex-in" data-q="${it.id}" type="text" value="${escapeHtml(a || '')}" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Cümleyi yaz…">`;
  } else {
    body = review
      ? `<div class="ex-given">${a ? escapeHtml(a) : '<i>boş</i>'}</div><div class="ok">Model: ${escapeHtml(it.model)}</div>
         <div class="ex-pts">Puan: ${[0, 1, 2].map((v) => `<button class="chip ex-ov${r.pts === v ? ' active' : ''}" data-ov="${it.id}" data-v="${v}" type="button">${v}</button>`).join('')} <span class="mut-sub">/ 2</span></div>`
      : `<textarea class="ex-ta" data-q="${it.id}" rows="2" placeholder="Tam cümleyle cevapla…">${escapeHtml(a || '')}</textarea>`;
  }
  return `<div class="ex-q ${st}" id="q-${it.id}"><div class="ex-qt"><b>${num}.</b> <span lang="en">${escapeHtml(it.q)}</span>${topic}</div>${body}
    ${review && it.ex ? `<div class="ex-expl">${escapeHtml(it.ex)}</div>` : ''}</div>`;
}
function examPaper(ex, ans, review, ov) {
  let html = '';
  ex.sections.forEach((s) => {
    html += `<div class="ex-sec"><div class="ex-stitle">${escapeHtml(s.title)} <span>(${s.pts} puan)</span></div>`;
    if (s.k === 'S') {
      html += `<p class="mut-sub">Öğretmenin bu konulardan soru sorar. Örneklerle cevap ver; aşağıdaki kalıpları kullan.</p>
        ${s.topics.map((t) => `<div class="g-card"><div class="g-title" style="font-size:16px" lang="en">${escapeHtml(t.title)}</div><ol class="g-ex">${t.qs.map((q) => `<li lang="en">${escapeHtml(q)} ${typeof epcSpk === 'function' ? epcSpk(q) : ''}</li>`).join('')}</ol></div>`).join('')}
        <div class="tip"><b>Konuşma kalıpları (7C):</b> I couldn't agree more · Absolutely! · I feel the same way · Well, actually I'm not sure I agree · You may have a point. Nevertheless, I think… · I agree up to a point, but… · <b>Bağlaçlar:</b> First of all · Moreover · However · As a result · For example · In my opinion · To sum up</div>`;
    } else {
      s.parts.forEach((p) => {
        html += `<div class="ex-ptit">${escapeHtml(p.title)}</div>${examPassage(p)}`;
        p.items.forEach((it, i) => { html += examQHtml({ it, p, s }, i + 1 + (p === s.parts[1] ? s.parts[0].items.length : 0), ans, review, ov); });
      });
    }
    html += '</div>';
  });
  return html;
}

let examTimer = null;
function renderExamRun(params) {
  const ex = examById(params.id);
  const cur = examStore('cur');
  if (!cur || cur.id !== ex.id || cur.done) { Router.replace('examHub'); return; }
  setHeader(ex.title);
  const total = examItems(ex).length;
  mount(`
    <div class="ex-bar">
      <span class="ex-time${cur.timed ? '' : ' free'}">⏱ <b id="ex-time">${cur.timed ? examFmt(cur.dur) : 'süresiz'}</b></span>
      <span class="ex-cnt"><b id="ex-cnt">0</b>/${total}</span>
      <span class="ex-pace mut-sub" id="ex-pace"></span>
      <button class="btn btn-primary ex-finish" id="ex-finish" type="button">Bitir</button>
    </div>
    ${examPaper(ex, cur.ans, false)}
    <button class="btn btn-primary btn-block" id="ex-finish2" type="button" style="margin-top:12px">Sınavı bitir ve puanla</button>
  `);
  if (typeof epcBindSpeak === 'function') epcBindSpeak();
  const save = () => { examStore('cur', cur); upd(); };
  const answered = () => examItems(ex).filter((r) => { const v = cur.ans[r.it.id]; return v != null && String(v).trim() !== ''; }).length;
  const upd = () => {
    const n = answered();
    $('#ex-cnt').textContent = n;
    if (cur.timed) {
      const left = cur.dur - (Date.now() - cur.start) / 1000;
      $('#ex-time').textContent = examFmt(left);
      $('#ex-time').parentElement.classList.toggle('warn', left < 300);
      const rest = total - n;
      $('#ex-pace').textContent = rest ? `soru başına ~${examFmt(left / rest)}` : 'hepsi cevaplandı';
      if (left <= 0) { finish(true); }
    }
  };
  const finish = (auto) => {
    if (!auto) {
      const empty = total - answered();
      if (empty && !window.confirm(`${empty} soru boş. Sınav bitirilsin mi?`)) return;
    }
    clearInterval(examTimer);
    const used = Math.round((Date.now() - cur.start) / 1000);
    cur.done = true; examStore('cur', cur);
    const sc = examScore(ex, cur.ans, {});
    examStore('last.' + ex.id, { ans: cur.ans, ov: {}, used: cur.timed ? Math.min(used, cur.dur) : used, timed: cur.timed, auto: !!auto, speak: null, date: Date.now() });
    const hist = examStore('hist') || {};
    (hist[ex.id] = hist[ex.id] || []).push({ date: Date.now(), pts: sc.pts, max: sc.max, pct: Math.round((sc.pts / sc.max) * 100) });
    examStore('hist', hist);
    Router.replace('examResult', { id: ex.id, fresh: true, auto: !!auto });
  };
  $all('.ex-opt').forEach((b) => b.addEventListener('click', () => {
    cur.ans[b.dataset.q] = +b.dataset.i;
    $all(`.ex-opt[data-q="${b.dataset.q}"]`).forEach((x) => x.classList.toggle('sel', x === b));
    save();
  }));
  $all('.ex-in, .ex-ta').forEach((el) => el.addEventListener('input', () => { cur.ans[el.dataset.q] = el.value; save(); }));
  $('#ex-finish').addEventListener('click', () => finish(false));
  $('#ex-finish2').addEventListener('click', () => finish(false));
  clearInterval(examTimer);
  upd();
  examTimer = setInterval(() => { if (!document.getElementById('ex-time')) { clearInterval(examTimer); return; } upd(); }, 1000);
}

/* ---------- Sonuç + cevap anahtarı ---------- */
function renderExamResult(params) {
  const ex = examById(params.id);
  const last = examStore('last.' + ex.id);
  if (!last) { Router.replace('examHub'); return; }
  setHeader('Sonuç · ' + ex.title);
  const sc = examScore(ex, last.ans, last.ov);
  const pct = Math.round((sc.pts / sc.max) * 100);
  const sp = last.speak;
  const of70 = sc.pts + (sp || 0);
  const secRows = Object.keys(sc.sec).map((k) => `<tr><td>${escapeHtml(sc.sec[k].title)}</td><td><b>${sc.sec[k].pts}</b> / ${sc.sec[k].max}</td></tr>`).join('');
  const tps = Object.keys(sc.topics).map((t) => Object.assign({ t }, sc.topics[t])).sort((a, b) => (a.ok / a.n) - (b.ok / b.n));
  const tRows = tps.map((x) => `<tr class="${x.ok === x.n ? 'ok' : x.ok ? '' : 'no'}"><td>${escapeHtml(Data.examTopics[x.t] || x.t)}</td><td>${x.ok}/${x.n}</td></tr>`).join('');
  mount(`
    ${params.auto ? '<div class="tip"><b>Süre doldu</b> — sınav otomatik teslim edildi.</div>' : ''}
    <div class="card" style="text-align:center">
      <div class="card-term">${sc.pts} / ${sc.max}</div>
      <p class="mut-sub">yazılı bölümler · %${pct} · süre ${examFmt(last.used)}${last.timed ? ' / ' + examFmt(examItems(ex).length * EXAM_SEC_PER_Q) : ' (süresiz)'}</p>
      <p class="mut-sub">Speaking (kendin değerlendir): <select id="ex-sp" class="kpsel" style="width:auto;display:inline-block;height:34px">${['–'].concat(Array.from({ length: 16 }, (_, i) => String(i))).map((v) => `<option${String(sp) === v || (sp == null && v === '–') ? ' selected' : ''}>${v}</option>`).join('')}</select> / 15</p>
      ${sp != null ? `<p><b>Toplam: ${of70} / 70</b></p>` : ''}
    </div>
    <table class="v-table ex-tab"><tr><th>Bölüm</th><th>Puan</th></tr>${secRows}</table>
    <div class="section-title">Konu analizi (zayıftan güçlüye)</div>
    <table class="v-table ex-tab">${tRows}</table>
    <div class="btn-row"><button class="btn btn-outline" id="ex-hub" type="button">Sınavlar</button><button class="btn btn-primary" id="ex-again" type="button">Tekrar çöz</button></div>
    <div class="section-title">Cevap anahtarı ve açıklamalar</div>
    <p class="mut-sub">Yeşil: doğru · kırmızı: yanlış. Yazılı cevaplarda puanı kendin düzeltebilirsin.</p>
    ${examPaper(ex, last.ans, true, last.ov)}
  `);
  $all('.ex-ov').forEach((b) => b.addEventListener('click', () => {
    last.ov[b.dataset.ov] = +b.dataset.v;
    examStore('last.' + ex.id, last);
    const y = window.scrollY;
    Router.replace('examResult', { id: ex.id });
    window.scrollTo(0, y);
  }));
  $('#ex-sp').addEventListener('change', (e) => {
    last.speak = e.target.value === '–' ? null : +e.target.value;
    examStore('last.' + ex.id, last);
    Router.replace('examResult', { id: ex.id });
  });
  $('#ex-hub').addEventListener('click', () => { Router.reset('menu'); Router.push('examHub'); });
  $('#ex-again').addEventListener('click', () => {
    examStore('cur', { id: ex.id, timed: true, start: Date.now(), dur: examItems(ex).length * EXAM_SEC_PER_Q, ans: {}, done: false });
    Router.replace('examRun', { id: ex.id });
  });
  if (typeof epcBindSpeak === 'function') epcBindSpeak();
}
