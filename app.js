(function () {
  'use strict';
  var KEY = 'cancerGuide.v1';
  var TOTAL = 7;

  var HABITS = [
    { id: 'eat', name: '吃', ico: '🍱', items: ['外食高油高鹽', '燒烤油炸／加工肉品', '蔬果攝取不足', '常吃消夜或滾燙食物'] },
    { id: 'drink', name: '喝', ico: '🧋', items: ['含糖手搖飲／手搖茶', '喝酒應酬', '喝水量不足', '常用塑膠杯裝熱飲'] },
    { id: 'breathe', name: '吸', ico: '🌫️', items: ['空氣污染／PM2.5', '二手菸／抽菸', '廚房油煙', '裝潢甲醛或密閉空間'] },
    { id: 'stress', name: '壓力', ico: '😮‍💨', items: ['長期熬夜睡眠不足', '工作高壓緊繃', '久坐少運動', '情緒常憋在心裡'] }
  ];

  var WORRIES = [
    { id: 'drug', ico: '💊', t: '負擔不起自費標靶／免疫新藥', d: '醫師說有更好的藥，但健保不給付', costs: ['drug'] },
    { id: 'tech', ico: '🏥', t: '想用達文西、質子等新式治療', d: '傷口小、副作用少，但要自費', costs: ['surgery'] },
    { id: 'income', ico: '💼', t: '停工休養，沒有收入', d: '治療加休養，可能 1～2 年不能全力工作', costs: ['income'] },
    { id: 'fixed', ico: '🏠', t: '房貸／房租與家庭開銷照樣來', d: '生病了，帳單不會暫停', costs: ['income'] },
    { id: 'family', ico: '👨‍👩‍👧', t: '不想拖累另一半或父母', d: '不想讓家人為了錢犧牲工作或存款', costs: ['income', 'care'] },
    { id: 'care', ico: '🥣', t: '術後營養與照護品質下降', d: '營養品、看護、往返醫院交通', costs: ['care'] }
  ];

  var COSTS = [
    { id: 'drug', t: '自費藥物：標靶治療、免疫治療', d: '未獲健保給付或不符條件時，標靶藥每月可能逾 10 萬；免疫治療三週療程 30～40 萬，也有病友每月自費 20 萬。以 12 個月療程估算。', low: 120, high: 240 },
    { id: 'surgery', t: '新式手術與放射治療', d: '達文西手術自費約 10～30 萬；質子治療 10～35 次約 30～120 萬（健保未給付、全額自費）。', low: 10, high: 120 },
    { id: 'care', t: '住院雜費、術後營養與照護', d: '依你上方填寫的每月營養／照護費 × 休養月數計算。', calc: 'care' },
    { id: 'income', t: '隱形成本：收入中斷＋家庭固定支出', d: '治療與休養期間，房貸房租、生活費、孝親與孩子開銷照樣要付。依你上方填寫的每月開銷 × 月數計算。', calc: 'income' }
  ];

  var state = load() || { step: 0, habits: [], worries: [], costsOn: { drug: true, surgery: true, care: true, income: true }, monthly: 5, months: 12, care: 1, med: 200, plan: 300, type: 'lump', maxStep: 0 };

  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function fmt(n) { return Math.round(n).toLocaleString('zh-TW'); }
  function wan(n) { return (Math.round(n * 10) / 10).toLocaleString('zh-TW'); }

  /* ---------- navigation ---------- */
  var steps = $$('.step');
  function go(n, opts) {
    n = Math.max(0, Math.min(TOTAL, n));
    var back = n < state.step;
    state.step = n; state.maxStep = Math.max(state.maxStep || 0, n); save();
    steps.forEach(function (s) {
      var on = +s.dataset.step === n;
      s.classList.remove('active', 'back');
      if (on) { void s.offsetWidth; s.classList.add('active'); if (back) s.classList.add('back'); }
    });
    document.body.classList.toggle('on-cover', n === 0);
    $('#stepCount').textContent = n === 0 ? '封面' : 'STEP ' + n + ' / ' + TOTAL;
    $('#progressBar').style.width = (n / TOTAL * 100) + '%';
    $('#prevBtn').disabled = n === 0;
    $('#nextBtn').textContent = n === TOTAL ? '回到開頭 ↺' : (n === 6 ? '看保單差別 →' : '下一步 →');
    $$('.toc button').forEach(function (b) {
      var k = +b.dataset.goto;
      b.classList.toggle('cur', k === n);
      b.classList.toggle('done', k < n);
    });
    toggleToc(false);
    if (!opts || !opts.noScroll) window.scrollTo(0, 0);
    if (history.replaceState) history.replaceState(null, '', '#s' + n);
    onEnter(n);
  }
  function toggleToc(open) {
    var toc = $('#toc');
    if (open === undefined) open = toc.hidden;
    toc.hidden = !open;
    $('#tocBtn').setAttribute('aria-expanded', String(open));
    $('#tocBtn').textContent = open ? '關閉' : '目錄';
  }
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (g) { go(+g.dataset.goto); }
  });
  $('#tocBtn').addEventListener('click', function () { toggleToc(); });
  $('#prevBtn').addEventListener('click', function () { go(state.step - 1); });
  $('#nextBtn').addEventListener('click', function () { go(state.step === TOTAL ? 0 : state.step + 1); });
  document.addEventListener('keydown', function (e) {
    if (e.target.matches('input')) return;
    if (e.key === 'ArrowRight') go(state.step + 1);
    if (e.key === 'ArrowLeft') go(state.step - 1);
    if (e.key === 'Escape') toggleToc(false);
  });
  // swipe
  var sx = null, sy = null;
  document.addEventListener('touchstart', function (e) { if (e.target.closest('input,.table-card')) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) * 2) go(state.step + (dx < 0 ? 1 : -1));
    sx = null;
  }, { passive: true });

  /* ---------- count-up ---------- */
  function countUp(root) {
    $$('[data-count]', root).forEach(function (el) {
      var to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), sep = el.dataset.sep, t0 = null, dur = 1200;
      function f(ts) {
        if (!t0) t0 = ts;
        var p = Math.min(1, (ts - t0) / dur), v = to * (1 - Math.pow(1 - p, 3));
        el.textContent = sep ? fmt(v) : v.toFixed(dec);
        if (p < 1) requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    });
  }

  /* ---------- cover ring + live clock ---------- */
  var startT = Date.now();
  var ring = $('#coverRing');
  function tick() {
    var sec = (Date.now() - startT) / 1000;
    var p = (sec % 228) / 228; // 3分48秒 = 228 秒
    ring.style.strokeDashoffset = String(326.7 * (1 - p));
    $('#liveSec').textContent = Math.floor(sec);
    $('#liveCases').textContent = (sec / 228).toFixed(2);
  }
  setInterval(tick, 250); tick();

  /* ---------- step 1 ---------- */
  var hg = $('#habitGroups');
  hg.innerHTML = HABITS.map(function (g) {
    return '<div class="hgroup" data-g="' + g.id + '"><div class="hgroup-head"><span class="hgroup-ico">' + g.ico + '</span><h3>' + g.name + '</h3><span class="cnt"></span></div><div class="habits">' +
      g.items.map(function (it, i) { var id = g.id + i; return '<button type="button" class="habit" data-h="' + id + '" aria-pressed="false">' + it + '</button>'; }).join('') + '</div></div>';
  }).join('');
  hg.addEventListener('click', function (e) {
    var b = e.target.closest('.habit'); if (!b) return;
    var id = b.dataset.h, i = state.habits.indexOf(id);
    if (i > -1) state.habits.splice(i, 1); else state.habits.push(id);
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) {}
    save(); renderHabits();
  });
  function groupCount(gid) { return state.habits.filter(function (h) { return h.indexOf(gid) === 0 && /\d$/.test(h) && h.slice(0, -1) === gid; }).length; }
  function renderHabits() {
    $$('.habit').forEach(function (b) { var on = state.habits.indexOf(b.dataset.h) > -1; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    HABITS.forEach(function (g) { var c = groupCount(g.id), el = $('.hgroup[data-g="' + g.id + '"] .cnt'); el.textContent = c ? '已選 ' + c : ''; el.classList.toggle('has', c > 0); });
    var n = state.habits.length;
    $('#habitCount').textContent = n;
    var top = HABITS.slice().sort(function (a, b) { return groupCount(b.id) - groupCount(a.id); })[0];
    var msg;
    if (!n) msg = '還沒勾選，點點看上面的習慣吧！';
    else if (n <= 3) msg = '你已經很注意生活了！但' + (groupCount(top.id) ? '「' + top.name + '」' : '') + '這些日常，幾乎每個現代人都躲不掉。';
    else if (n <= 8) msg = '最明顯的是「' + top.name + '」。這些幾乎是每個現代人的日常——癌症真的離我們比想像中近。';
    else msg = '勾了 ' + n + ' 項，跟大多數忙碌的台灣人一樣。癌症真的離我們比想像中近。';
    $('#habitSummary').textContent = msg;
    drawRadar();
  }
  function drawRadar() {
    var c = 110, R = 78, axes = HABITS.map(function (g, i) { var a = -Math.PI / 2 + i * Math.PI / 2; return { g: g, a: a }; });
    var svg = '';
    [1, 2, 3, 4].forEach(function (k) {
      var r = R * k / 4;
      svg += '<polygon class="grid" points="' + axes.map(function (x) { return (c + r * Math.cos(x.a)).toFixed(1) + ',' + (c + r * Math.sin(x.a)).toFixed(1); }).join(' ') + '"/>';
    });
    axes.forEach(function (x) { svg += '<line class="grid" x1="' + c + '" y1="' + c + '" x2="' + (c + R * Math.cos(x.a)).toFixed(1) + '" y2="' + (c + R * Math.sin(x.a)).toFixed(1) + '"/>'; });
    var pts = axes.map(function (x) { var r = R * Math.max(0.06, groupCount(x.g.id) / 4); return (c + r * Math.cos(x.a)).toFixed(1) + ',' + (c + r * Math.sin(x.a)).toFixed(1); }).join(' ');
    svg += '<polygon class="shape" points="' + pts + '"/>';
    axes.forEach(function (x) {
      var lx = c + (R + 20) * Math.cos(x.a), ly = c + (R + 20) * Math.sin(x.a) + 5;
      svg += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle">' + x.g.name + '</text>';
    });
    $('#radar').innerHTML = svg;
  }

  /* ---------- step 4 ---------- */
  $('#worryList').innerHTML = WORRIES.map(function (w) {
    return '<button type="button" class="worry" data-w="' + w.id + '" aria-pressed="false"><span class="w-ico">' + w.ico + '</span><span><b>' + w.t + '</b><small>' + w.d + '</small></span><span class="w-check" aria-hidden="true"></span></button>';
  }).join('');
  $('#worryList').addEventListener('click', function (e) {
    var b = e.target.closest('.worry'); if (!b) return;
    var id = b.dataset.w, i = state.worries.indexOf(id);
    if (i > -1) state.worries.splice(i, 1); else state.worries.push(id);
    save(); renderWorries();
  });
  function renderWorries() {
    $$('.worry').forEach(function (b) { var on = state.worries.indexOf(b.dataset.w) > -1; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    var n = state.worries.length;
    $('#worryHint').textContent = n ? '已選 ' + n + ' 項，下一步幫你標出對應的費用 →' : '還沒選擇';
  }
  function hotCosts() {
    var s = {};
    state.worries.forEach(function (w) { WORRIES.filter(function (x) { return x.id === w; })[0].costs.forEach(function (c) { s[c] = 1; }); });
    return s;
  }

  /* ---------- step 5 ---------- */
  function costRange(c) {
    if (c.calc === 'care') { var v = state.care * state.months; return [v, v]; }
    if (c.calc === 'income') { var m = state.monthly * state.months; return [m, m]; }
    return [c.low, c.high];
  }
  function renderCosts() {
    var hot = hotCosts();
    var sorted = COSTS.slice().sort(function (a, b) { return (hot[b.id] ? 1 : 0) - (hot[a.id] ? 1 : 0); });
    $('#costList').innerHTML = sorted.map(function (c) {
      var r = costRange(c), on = state.costsOn[c.id] !== false;
      var amt = r[0] === r[1] ? '約 ' + wan(r[0]) + ' 萬' : '約 ' + wan(r[0]) + '～' + wan(r[1]) + ' 萬';
      return '<div class="cost' + (hot[c.id] ? ' hot' : '') + (on ? '' : ' off') + '" data-c="' + c.id + '"><div class="cost-top"><h3>' + c.t + '<span class="flag">你最在意</span></h3><button type="button" class="switch" role="switch" aria-checked="' + on + '" aria-label="計入' + c.t + '"></button></div><p>' + c.d + '</p><p class="amt">' + amt + '</p></div>';
    }).join('');
    renderTotal();
  }
  function totals() {
    var lo = 0, hi = 0;
    COSTS.forEach(function (c) { if (state.costsOn[c.id] !== false) { var r = costRange(c); lo += r[0]; hi += r[1]; } });
    return [lo, hi];
  }
  function renderTotal() {
    var t = totals();
    $('#totalLow').textContent = wan(t[0]);
    $('#totalHigh').textContent = wan(t[1]);
  }
  $('#costList').addEventListener('click', function (e) {
    var s = e.target.closest('.switch'); if (!s) return;
    var id = s.closest('.cost').dataset.c;
    state.costsOn[id] = state.costsOn[id] === false;
    save(); renderCosts();
  });
  function bindRange(id, outId, unit) {
    var el = $('#' + id);
    el.value = state[id];
    function upd() { state[id] = parseFloat(el.value); $('#' + outId).textContent = wan(state[id]) + unit; save(); }
    el.addEventListener('input', function () { upd(); refreshCostAmounts(); renderCalc(); });
    upd();
  }
  function refreshCostAmounts() {
    COSTS.forEach(function (c) {
      var el = $('.cost[data-c="' + c.id + '"] .amt'); if (!el) return;
      var r = costRange(c); el.textContent = r[0] === r[1] ? '約 ' + wan(r[0]) + ' 萬' : '約 ' + wan(r[0]) + '～' + wan(r[1]) + ' 萬';
    });
    renderTotal();
  }
  bindRange('monthly', 'monthlyOut', ' 萬');
  bindRange('months', 'monthsOut', ' 個月');
  bindRange('care', 'careOut', ' 萬');

  /* ---------- step 6 ---------- */
  function living() { return state.monthly * state.months + state.care * state.months; }
  function suggested() { return state.med + living(); }
  function suggestedRound() { return Math.ceil(suggested() / 50) * 50; }
  function renderCalc() {
    $('#fMed').textContent = state.med;
    $('#fLive').textContent = wan(living());
    $('#fTotal').textContent = wan(suggested());
    $('#carry').textContent = '每月 ' + wan(state.monthly) + ' 萬＋照護 ' + wan(state.care) + ' 萬，× ' + state.months + ' 個月';
    $$('#medChips button').forEach(function (b) { b.classList.toggle('on', +b.dataset.med === state.med); });
    $$('#planSeg button').forEach(function (b) { b.classList.toggle('on', +b.dataset.plan === state.plan); });
    var P = state.plan, med = Math.min(P, state.med), rest = P - med, per = state.monthly + state.care;
    var mths = per > 0 ? Math.floor(rest / per) : 0;
    $('#barMed').style.width = (med / P * 100) + '%';
    $('#barLive').style.width = (Math.min(rest, living()) / P * 100) + '%';
    var txt;
    if (P < state.med) {
      txt = '<b>' + P + ' 萬</b>還不夠你想預留的 ' + state.med + ' 萬自費醫療，<span class="gap">休養期間的生活費要靠存款</span>。';
    } else {
      txt = '先放 <b>' + state.med + ' 萬</b>給自費新藥／新式治療，剩下 <b>' + wan(rest) + ' 萬</b>可以讓家裡照常生活約 <b>' + mths + ' 個月</b>。';
      txt += mths >= state.months ? '<br><span class="ok">✓ 足夠支撐你設定的 ' + state.months + ' 個月休養，安心專心治療。</span>' : '<br><span class="gap">距離你設定的 ' + state.months + ' 個月還差 ' + (state.months - mths) + ' 個月。</span>';
    }
    $('#planText').innerHTML = txt;
    renderSummary();
  }
  $('#medChips').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; state.med = +b.dataset.med; save(); renderCalc(); });
  $('#planSeg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; state.plan = +b.dataset.plan; save(); renderCalc(); });

  /* ---------- step 7 ---------- */
  var TYPES = {
    treat: '<span class="tag">療程型（住院／化療）</span><h3>「有做才有賠」，逐項逐次申請</h3><ul><li>多半要住院、開刀、做化療或放療，才依天數或次數給付</li><li>口服標靶在家吃、門診免疫治療不用住院 → 常常不符條件</li><li>就算有賠，日額或次數額度對每月 10 萬以上的新藥常是杯水車薪</li><li>停工休養的生活費，通常不在給付範圍</li></ul>',
    lump: '<span class="tag">一次金</span><h3>確診就給一整筆，錢由你決定怎麼用</h3><ul><li>符合條款確診即整筆給付，不綁住院天數、不限治療方式</li><li>想用標靶、免疫、達文西、質子，都能自由選擇</li><li>也可以當休養期間的薪水，房貸、學費照常繳</li><li>治療前就有一筆錢，讓你跟醫師討論時「有選擇」</li></ul>'
  };
  function renderType() {
    $$('#typeSeg button').forEach(function (b) { b.classList.toggle('on', b.dataset.type === state.type); });
    var c = $('#typeCard'); c.className = 'type-card ' + state.type; c.innerHTML = TYPES[state.type];
  }
  $('#typeSeg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; state.type = b.dataset.type; save(); renderType(); });

  function worryNames() { return state.worries.map(function (w) { return WORRIES.filter(function (x) { return x.id === w; })[0].t; }); }
  function renderSummary() {
    var by = HABITS.map(function (g) { return g.name + ' ' + groupCount(g.id); }).join('／');
    $('#sumHabits').textContent = state.habits.length ? state.habits.length + ' 項（' + by + '）' : '尚未勾選';
    var w = worryNames();
    $('#sumWorries').textContent = w.length ? w.join('、') : '尚未選擇';
    var t = totals();
    $('#sumCost').textContent = '約 ' + wan(t[0]) + '～' + wan(t[1]) + ' 萬';
    $('#sumLump').textContent = '約 ' + wan(suggested()) + ' 萬（建議規劃 ' + suggestedRound() + ' 萬）';
  }
  function summaryText() {
    var t = totals(), w = worryNames();
    return ['【我的癌症保障檢視小結】',
      '・生活風險習慣：' + state.habits.length + ' / 16 項（' + HABITS.map(function (g) { return g.name + groupCount(g.id); }).join('、') + '）',
      '・最在意的擔憂：' + (w.length ? w.join('、') : '未選擇'),
      '・預估費用區間：約 ' + wan(t[0]) + '～' + wan(t[1]) + ' 萬',
      '・試算條件：自費醫療預備 ' + state.med + ' 萬＋（每月開銷 ' + wan(state.monthly) + ' 萬＋照護 ' + wan(state.care) + ' 萬）× ' + state.months + ' 個月',
      '・建議一次金：約 ' + wan(suggested()) + ' 萬（建議規劃 ' + suggestedRound() + ' 萬）',
      '・下一步：檢視現有防癌險是「一次金」還是「療程型」',
      '資料：衛福部國健署 112 年癌症登記報告（每 3 分 48 秒 1 人罹癌）',
      location.href.split('#')[0]].join('\n');
  }
  function toast(m) { var t = $('#toast'); t.textContent = m; clearTimeout(toast.t); toast.t = setTimeout(function () { t.textContent = ''; }, 2600); }
  $('#copyBtn').addEventListener('click', function () {
    var txt = summaryText();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      toast(ok ? '已複製摘要，可以貼到 LINE 或記事本 ✓' : '複製失敗，請長按選取文字');
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(function () { toast('已複製摘要，可以貼到 LINE 或記事本 ✓'); }, fallback);
    else fallback();
  });
  $('#restartBtn').addEventListener('click', function () {
    if (!confirm('要清除所有選擇並重新開始嗎？')) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    state = { step: 0, habits: [], worries: [], costsOn: { drug: true, surgery: true, care: true, income: true }, monthly: 5, months: 12, care: 1, med: 200, plan: 300, type: 'lump', maxStep: 0 };
    ['monthly', 'months', 'care'].forEach(function (k) { $('#' + k).value = state[k]; $('#' + k).dispatchEvent(new Event('input')); });
    renderAll(); go(0);
  });

  function onEnter(n) {
    var s = $('.step[data-step="' + n + '"]');
    if (n === 2) countUp(s);
    if (n === 5) renderCosts();
    if (n === 6 || n === 7) renderCalc();
  }
  function renderAll() { renderHabits(); renderWorries(); renderCosts(); renderCalc(); renderType(); }

  renderAll();
  var m = /#s(\d)/.exec(location.hash);
  go(m ? +m[1] : (state.step || 0), { noScroll: true });
})();
