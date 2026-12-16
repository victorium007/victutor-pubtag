/* VicTutor – מתרגל תאגידים ציבוריים. ריבוי יחידות: כל יחידה נטענת מ־/units/*.js ונשמרת בנפרד בדפדפן. */
(function () {
var UNITS = window.VT_UNITS || [];
var HE = ['א','ב','ג','ד'];
var VIEWS = ['mcq','tf','issues','kb','search'];
var U = null, D = null, KEY = '', state = null, topics = [];

function el(tag, cls, text){ var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
function srcBlock(src){ var d = el('div','src'); d.appendChild(el('b','', 'מקורות: ')); d.appendChild(document.createTextNode(src.join(' · '))); return d; }
function save(){ try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
function unitById(id){ for (var i = 0; i < UNITS.length; i++) if (UNITS[i].id === id) return UNITS[i]; return null; }

function loadState(){
  state = {ans:{}, filter:'', tf:{}, iss:{}, isOrd:{}};
  try { var s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s && s.ans) state = s; } catch (e) {}
  if (!state.tf) state.tf = {};
  if (!state.iss) state.iss = {};
  if (!state.isOrd) state.isOrd = {};
  if (state.filter === undefined) state.filter = '';
  delete state.open;
  // תיקונים חד־פעמיים שנעשו ביחידה 1 (פריטים שהוחלפו במקומם)
  if (U.id === 'u1'){
    try { if (!state.v3){ delete state.iss[14]; delete state.isOrd[14]; state.v3 = 1; } } catch (e) {}
    try { if (!state.v2){ [8,13,19].forEach(function(k){ delete state.ans[k]; }); state.v2 = 1; } } catch (e) {}
  }
  save();
}

// ----- רב־ברירה -----
function renderFilters(){
  var f = document.getElementById('filters'); f.textContent = '';
  if (topics.indexOf(state.filter) < 0) state.filter = '';
  [''].concat(topics).forEach(function(t){
    var b = el('button','', t || 'כל הנושאים'); b.type = 'button';
    b.setAttribute('aria-pressed', String(state.filter === t));
    b.onclick = function(){ state.filter = t; save(); renderFilters(); renderMcq(); };
    f.appendChild(b);
  });
}
function renderMcq(){
  var list = document.getElementById('mcq-list'); list.textContent = '';
  D.mcq.forEach(function(q, i){
    if (state.filter && q.topic !== state.filter) return;
    var picked = state.ans[i]; var done = picked !== undefined;
    var c = el('article','card' + (done ? ' done' : '')); c.id = 'mcq-' + i;
    var m = el('div','meta'); m.appendChild(el('span','qn','שאלה ' + (i+1))); m.appendChild(el('span','pill', q.topic)); m.appendChild(el('span','', 'רמה: ' + q.level)); c.appendChild(m);
    c.appendChild(el('p','q', q.q));
    var opts = el('div','opts');
    q.o.forEach(function(o, j){
      var lab = el('label','opt' + (done && j === q.a ? ' right' : '') + (done && j === picked && j !== q.a ? ' wrong' : ''));
      var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'q' + i; inp.id = 'q' + i + 'o' + j; inp.checked = picked === j; inp.disabled = done;
      inp.onchange = function(){ state.ans[i] = j; save(); VT.answer('mcq', i, q.q, {pick:j, ok:j === q.a}); renderMcq(); stats(); };
      lab.appendChild(inp); lab.appendChild(el('span','l', HE[j] + '.'));
      var t = el('span'); t.appendChild(document.createTextNode(o)); t.appendChild(el('div','why', q.why[j])); lab.appendChild(t);
      opts.appendChild(lab);
    });
    c.appendChild(opts);
    if (done){
      var ok = picked === q.a;
      c.appendChild(el('div','verdict ' + (ok ? 'ok' : 'no'), ok ? 'תשובה נכונה.' : 'לא מדויק. התשובה הנכונה: ' + HE[q.a] + '.'));
      c.appendChild(srcBlock(q.src));
    }
    list.appendChild(c);
  });
}
function stats(){
  var done = 0, ok = 0; D.mcq.forEach(function(q, i){ if (state.ans[i] !== undefined){ done++; if (state.ans[i] === q.a) ok++; } });
  document.getElementById('s-done').textContent = done; document.getElementById('s-ok').textContent = ok; document.getElementById('s-all').textContent = D.mcq.length;
}
document.getElementById('reset').onclick = function(){ state.ans = {}; save(); renderMcq(); stats(); };

// ----- נכון / לא נכון -----
function tfStats(){
  var done = 0, ok = 0; D.tf.forEach(function(q, i){ var p = state.tf[i]; if (p !== undefined){ done++; if (p === q.a) ok++; } });
  document.getElementById('tf-done').textContent = done; document.getElementById('tf-ok').textContent = ok; document.getElementById('tf-all').textContent = D.tf.length;
}
function renderTf(){
  var list = document.getElementById('tf-list'); list.textContent = '';
  D.tf.forEach(function(q, i){
    var p = state.tf[i], done = p !== undefined;
    var c = el('article','card'); c.id = 'tf-' + i;
    var m = el('div','meta'); m.appendChild(el('span','qn','טענה ' + (i+1))); m.appendChild(el('span','pill', q.topic)); c.appendChild(m);
    c.appendChild(el('p','q', q.s));
    var row = el('div','tfbtns'); row.setAttribute('role','group'); row.setAttribute('aria-label','סימון טענה ' + (i+1));
    [[true,'נכון'],[false,'לא נכון']].forEach(function(o){
      var b = el('button', done && p === o[0] ? 'picked' : 'ghost', o[1]); b.type = 'button'; b.disabled = done;
      b.onclick = function(){ state.tf[i] = o[0]; save(); VT.answer('tf', i, q.s, {pick:o[0], ok:o[0] === q.a}); renderTf(); tfStats(); };
      row.appendChild(b);
    });
    c.appendChild(row);
    if (done){
      var ok = p === q.a;
      c.appendChild(el('div','verdict ' + (ok ? 'ok' : 'no'), ok ? 'תשובה נכונה.' : 'תשובה לא נכונה.'));
      c.appendChild(el('p','', q.why));
      c.appendChild(srcBlock(q.src));
    }
    list.appendChild(c);
  });
}
document.getElementById('tf-reset').onclick = function(){ state.tf = {}; save(); renderTf(); tfStats(); };

// ----- זיהוי סוגיות -----
function isStats(){
  var done = 0, full = 0;
  D.iss.forEach(function(q, i){ var st = state.iss[i]; if (st && st.checked){ done++; var perfect = q.options.every(function(o, n){ return !!st.sel[n] === o[1]; }); if (perfect) full++; } });
  document.getElementById('is-done').textContent = done; document.getElementById('is-ok').textContent = full; document.getElementById('is-all').textContent = D.iss.length;
}
// סדר הסוגיות מעורבב אקראית לכל אירוע, ונשמר עד ניסיון חוזר או איפוס
function isOrder(i, len){
  var o = state.isOrd[i];
  if (!o || o.length !== len){
    o = []; for (var k = 0; k < len; k++) o.push(k);
    for (var k2 = len - 1; k2 > 0; k2--){ var j = Math.floor(Math.random() * (k2 + 1)); var t = o[k2]; o[k2] = o[j]; o[j] = t; }
    state.isOrd[i] = o; save();
  }
  return o;
}
function renderIss(){
  var list = document.getElementById('is-list'); list.textContent = '';
  D.iss.forEach(function(q, i){
    var st = state.iss[i] || (state.iss[i] = {sel:{}, checked:false});
    var c = el('article','card' + (st.checked ? ' done' : '')); c.id = 'is-' + i;
    var m = el('div','meta'); m.appendChild(el('span','qn','אירוע ' + (i+1) + ': ' + q.title)); m.appendChild(el('span','pill', q.topic)); c.appendChild(m);
    c.appendChild(el('p','scen', q.q));
    c.appendChild(el('p','q','אילו סוגיות מעורר האירוע? סמנו את כל המתאימות.'));
    var opts = el('div','opts');
    isOrder(i, q.options.length).forEach(function(n){ var o = q.options[n];
      var chosen = !!st.sel[n], cls = 'iopt', tag = '';
      if (st.checked){
        if (o[1] && chosen){ cls += ' hit'; tag = 'זוהתה'; }
        else if (o[1]){ cls += ' miss'; tag = 'לא סומנה'; }
        else if (chosen){ cls += ' bad'; tag = 'אינה עולה כאן'; }
      }
      var lab = el('label', cls);
      var cb = document.createElement('input'); cb.type = 'checkbox'; cb.id = 'is' + i + 'o' + n; cb.checked = chosen; cb.disabled = st.checked;
      cb.onchange = function(){ st.sel[n] = cb.checked; save(); };
      lab.appendChild(cb);
      var body = el('span'); body.appendChild(el('span','', o[0]));
      if (tag) body.appendChild(el('span','tag', '· ' + tag));
      body.appendChild(el('div','why', o[2])); lab.appendChild(body);
      opts.appendChild(lab);
    });
    c.appendChild(opts);
    var row = el('div','row');
    if (!st.checked){
      var b = el('button','', 'בדיקה'); b.type = 'button';
      b.onclick = function(){ st.checked = true; save(); var sel = [], miss = [], wrong = []; q.options.forEach(function(o, n){ if (st.sel[n]) sel.push(n); if (o[1] && !st.sel[n]) miss.push(o[0]); if (!o[1] && st.sel[n]) wrong.push(o[0]); }); VT.answer('iss', i, q.title, {pick:sel, miss:miss, wrong:wrong, ok:!miss.length && !wrong.length}); renderIss(); isStats(); };
      row.appendChild(b);
    } else {
      var hit = 0, need = 0, bad = 0;
      q.options.forEach(function(o, n){ if (o[1]){ need++; if (st.sel[n]) hit++; } else if (st.sel[n]) bad++; });
      var full = hit === need && bad === 0;
      c.appendChild(el('div','verdict ' + (full ? 'ok' : (hit ? 'mid' : 'no')), 'זיהיתם ' + hit + ' מתוך ' + need + ' סוגיות' + (bad ? '; סימנתם ' + (bad === 1 ? 'סוגיה אחת שאינה עולה' : bad + ' סוגיות שאינן עולות') + ' כאן.' : '.')));
      c.appendChild(srcBlock(q.src));
      var r = el('button','ghost', 'ניסיון חוזר'); r.type = 'button';
      r.onclick = function(){ state.iss[i] = {sel:{}, checked:false}; delete state.isOrd[i]; save(); renderIss(); isStats(); };
      row.appendChild(r);
    }
    c.appendChild(row);
    list.appendChild(c);
  });
}
document.getElementById('is-reset').onclick = function(){ state.iss = {}; state.isOrd = {}; save(); renderIss(); isStats(); };

// ----- מאגר ידע -----
function renderKb(){
  var toc = document.getElementById('kb-toc'), list = document.getElementById('kb-list');
  toc.textContent = ''; list.textContent = '';
  document.getElementById('kb-lead').textContent = D.meta.kbLead || '';
  D.kb.forEach(function(s, i){
    var a = el('a','', (i+1) + '. ' + s.title); a.href = '#kb'; a.onclick = function(e){ e.preventDefault(); document.getElementById('kb-' + s.id).scrollIntoView(); }; toc.appendChild(a);
    var c = el('article','card'); c.id = 'kb-' + s.id;
    c.appendChild(el('h3','', (i+1) + '. ' + s.title));
    var ul = el('ul'); s.points.forEach(function(p){ ul.appendChild(el('li','', p)); }); c.appendChild(ul);
    if (s.note) c.appendChild(el('div','note', s.note));
    c.appendChild(srcBlock(s.src));
    list.appendChild(c);
  });
}

// ----- יחידות -----
// יחידות עם meta.group מוצגות ככפתור אחד שפותח תפריט משני (למשל: יסודות דיני חברות → יחידה 1, יחידה 2)
var openGroup = null;
function unitBtn(u, label){
  var b = el('button','', label); b.type = 'button';
  b.setAttribute('aria-current', String(u === U));
  b.onclick = function(){ if (u !== U){ setUnit(u, true); go(currentView()); } };
  return b;
}
function renderUnitNav(){
  var nav = document.getElementById('units'), sub = document.getElementById('subunits');
  Array.prototype.slice.call(nav.querySelectorAll('button')).forEach(function(b){ nav.removeChild(b); });
  sub.textContent = '';
  var seen = {};
  UNITS.forEach(function(u){
    var g = u.data.meta.group;
    if (!g){ nav.appendChild(unitBtn(u, u.data.meta.short || u.data.meta.unit)); return; }
    if (seen[g]) return; seen[g] = 1;
    var b = el('button','grp', g); b.type = 'button';
    b.setAttribute('aria-current', String(U.data.meta.group === g));
    b.setAttribute('aria-expanded', String(openGroup === g));
    b.setAttribute('aria-controls', 'subunits');
    b.appendChild(el('span','caret', openGroup === g ? '▴' : '▾'));
    b.onclick = function(){ openGroup = openGroup === g ? null : g; renderUnitNav(); };
    nav.appendChild(b);
  });
  if (openGroup){
    sub.appendChild(el('span','lbl', openGroup + ':'));
    UNITS.forEach(function(u){ if (u.data.meta.group === openGroup) sub.appendChild(unitBtn(u, u.data.meta.sub || u.data.meta.short)); });
  }
  sub.hidden = !openGroup;
}
function setUnit(u, track){
  U = u; D = u.data; KEY = u.key; openGroup = D.meta.group || null;
  try { localStorage.setItem('victutor-unit', u.id); } catch (e) {}
  loadState();
  topics = []; D.mcq.forEach(function(q){ if (topics.indexOf(q.topic) < 0) topics.push(q.topic); });
  document.getElementById('unit-title').textContent = D.meta.unit;
  document.getElementById('updated').textContent = D.meta.updated;
  document.getElementById('mcq-n').textContent = D.mcq.length;
  document.getElementById('tf-n').textContent = D.tf.length;
  document.title = 'מתרגל תאגידים ציבוריים תשפ״ז · ' + (D.meta.short || D.meta.unit);
  renderUnitNav(); renderFilters(); renderMcq(); stats(); renderTf(); tfStats(); renderIss(); isStats(); renderKb();
  if (track) VT.unit(D.meta.track || D.meta.unit);
}

// ----- ניווט: #<יחידה>/<לשונית>; קישור ישן #<לשונית> נשאר ביחידה הנוכחית -----
function parseHash(){
  var h = (location.hash || '').replace('#',''), p = h.split('/'), u = null, v = '';
  if (p.length > 1){ u = unitById(p[0]); v = p[1]; } else if (unitById(p[0])) u = unitById(p[0]); else v = p[0];
  if (VIEWS.indexOf(v) < 0) v = 'mcq';
  return {u: u, v: v};
}
function currentView(){ return parseHash().v; }
function go(v){ var h = '#' + U.id + '/' + v; if (location.hash !== h) location.hash = h; else route(); }
function route(){
  var r = parseHash();
  if (r.u && r.u !== U) setUnit(r.u, true);
  var v = r.v;
  VIEWS.forEach(function(n){ document.getElementById('v-' + n).classList.toggle('on', n === v); });
  Array.prototype.forEach.call(document.querySelectorAll('nav.tabs a'), function(a){
    a.href = '#' + U.id + '/' + a.dataset.v;
    if (a.dataset.v === v) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', function(){ route(); VT.view(currentView()); });

// ----- חיפוש: מאגרי הידע של כל היחידות -----
// נרמול: בלי ניקוד, גרשיים וגרש; מקף ורווחים מצטמצמים לרווח אחד. map שומר את המיקום בטקסט המקורי לצורך הדגשה.
function normMap(s){
  var out = '', map = [];
  for (var k = 0; k < s.length; k++){
    var ch = s.charAt(k);
    if (/[־\-–\s]/.test(ch)){ if (out === '' || out.slice(-1) === ' ') continue; ch = ' '; }
    else if (/[֑-ׇ׳״"'`’”]/.test(ch)) continue;
    out += ch.toLowerCase(); map.push(k);
  }
  return {s: out, map: map};
}
function norm(s){ return normMap(s).s.trim(); }
var IDX = [];
UNITS.forEach(function(u){
  u.data.kb.forEach(function(s, i){
    var head = (i+1) + '. ' + s.title;
    var add = function(t){ IDX.push({unit:u, kind:u.data.meta.short || u.data.meta.unit, head:head, text:t, src:s.src, go:'kb-' + s.id}); };
    s.points.forEach(add);
    if (s.note) add(s.note);
  });
});
IDX.forEach(function(r){ r.n = norm(r.head + ' ' + r.text); });
function hl(text, terms){
  var nm = normMap(text), rs = [];
  terms.forEach(function(t){ var a = nm.s.indexOf(t); while (a >= 0){ rs.push([nm.map[a], nm.map[a + t.length - 1] + 1]); a = nm.s.indexOf(t, a + 1); } });
  rs.sort(function(x, y){ return x[0] - y[0]; });
  var f = document.createDocumentFragment(), pos = 0;
  rs.forEach(function(r){ if (r[1] <= pos) return; var st = Math.max(r[0], pos); if (st > pos) f.appendChild(document.createTextNode(text.slice(pos, st))); f.appendChild(el('mark','', text.slice(st, r[1]))); pos = r[1]; });
  if (pos < text.length) f.appendChild(document.createTextNode(text.slice(pos)));
  return f;
}
function goTo(r){
  if (r.unit !== U) setUnit(r.unit, true);
  go('kb'); route();
  var n = document.getElementById(r.go);
  if (n){ n.scrollIntoView({block:'start'}); n.classList.add('flash'); setTimeout(function(){ n.classList.remove('flash'); }, 2000); }
}
function runSearch(){
  var raw = document.getElementById('q-search').value, q = norm(raw), list = document.getElementById('s-list'), cnt = document.getElementById('s-count');
  list.textContent = '';
  if (q.replace(/ /g,'').length < 2){ cnt.textContent = 'הקלידו לפחות שני תווים.'; return; }
  var terms = q.split(' ').filter(Boolean);
  var hits = IDX.filter(function(r){ return terms.every(function(t){ return r.n.indexOf(t) >= 0; }); });
  // תוצאות היחידה הנוכחית תחילה
  hits.sort(function(a, b){ return (a.unit === U ? 0 : 1) - (b.unit === U ? 0 : 1); });
  cnt.textContent = hits.length ? 'נמצאו ' + hits.length + ' תוצאות' : 'לא נמצאו תוצאות. ייתכן שהנושא טרם נלמד או טרם נכלל במתרגל.';
  hits.forEach(function(r){
    var c = el('a','card res'); c.href = '#' + r.unit.id + '/kb';
    c.onclick = function(e){ e.preventDefault(); goTo(r); };
    var m = el('div','meta'); m.appendChild(el('span','pill', r.kind)); var h = el('span','h'); h.appendChild(hl(r.head, terms)); m.appendChild(h); c.appendChild(m);
    var p = el('p'); p.appendChild(hl(r.text, terms)); c.appendChild(p);
    if (r.src) c.appendChild(srcBlock(r.src));
    list.appendChild(c);
  });
}
document.getElementById('q-search').addEventListener('input', function(){ runSearch(); VT.search(document.getElementById('q-search').value); });

// ----- אתחול -----
document.getElementById('t1').textContent = UNITS[0].data.meta.course + ' · ' + UNITS[0].data.meta.lecturer;
document.getElementById('t2').textContent = UNITS[0].data.meta.school + ' · ' + UNITS[0].data.meta.term;
var start = parseHash().u, last = null;
try { last = unitById(localStorage.getItem('victutor-unit')); } catch (e) {}
setUnit(start || last || UNITS[0], false);
route(); runSearch();
VT.start(D.meta.track || D.meta.unit, currentView());
})();
