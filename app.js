/* Antara muka — Platform PV & Komisyen LG Subscribe (SAMPEL) */
(function () {
  'use strict';
  const E = window.Engine, R = E.R, fmt = E.fmt, fmt2 = E.fmt2;
  const KEY = 'lgsub_pv_state_v1';
  const CATN = { WP: 'Water Purifier', AP: 'Air Purifier', WD: 'Washer / Dryer', REF: 'Peti Sejuk', AC: 'Penyaman Udara', TV: 'TV' };
  const RANKN = { LM: 'LM', LSM: 'LSM', LGM: 'LGM', LSGM: 'LSGM' };
  const MONTHS = []; for (let i = 0; i < 14; i++) MONTHS.push(E.madd('2026-01', i));
  const MN = ['', 'Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis'];
  const mlabel = (m) => MN[+m.slice(5)] + ' ' + m.slice(0, 4);
  const TODAY = '2026-12-17';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RM = (x) => 'RM' + fmt2(x);
  const $ = (s, r) => (r || document).querySelector(s);

  /* ---------- State ---------- */
  let S = null;
  try { const raw = localStorage.getItem(KEY); if (raw) S = JSON.parse(raw); } catch (e) { S = null; }
  if (S && S.demo) S = null;   // buang data contoh lama yang tersimpan
  if (!S || !S.agents) S = { agents: [], sales: [], salesPoints: [], migration: [], config: {}, demo: false };
  S.config = S.config || {}; S.salesPoints = S.salesPoints || []; S.migration = S.migration || [];
  let nextSale = Math.max(0, ...S.sales.map((s) => s.id)) + 1;
  let nextId = Math.max(0, ...S.salesPoints.map((s) => s.id || 0), ...S.migration.map((s) => s.id || 0)) + 1;

  const hot = (window.claude && window.claude.hot) || null;
  const ui0 = { tab: S.agents.length ? 'ringkasan' : 'ejen', month: '2026-12', agent: (S.agents[0] || {}).id || '', cat: 'WP', model: 0, service: 0, plan: 'orig5', date: TODAY, sType: 'sub', sFresh: true, calcAgent: (S.agents[0] || {}).id || '',
    fMonth: '2026-12', fAgent: '', fStatus: '', limit: 60, rkRank: 'LM', rkPeriod: 'M', rkKey: '2026-12', pfRank: '', copy: '', msg: '' };
  let ui = Object.assign({}, ui0);
  function loadUi(d) { if (d && d.tab) ui = Object.assign({}, ui0, d); }

  let ctx = null, saveT = null;
  const getCtx = () => ctx || (ctx = E.prepare(S));
  function touch() {
    ctx = null; clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* tiada storan */ } }, 300);
  }
  function snap() { if (hot && hot.snapshot) hot.snapshot(() => JSON.parse(JSON.stringify(ui))); }

  /* ---------- Katalog ---------- */
  const CAT = window.CATALOG || [];
  const catModels = (c) => { const seen = {}, out = []; CAT.filter((o) => o.cat === c).forEach((o) => { const k = o.model + '|' + o.colour + '|' + o.channel; if (!seen[k]) { seen[k] = 1; out.push({ k, model: o.model, colour: o.colour, channel: o.channel }); } }); return out; };
  const prodRows = (c, mi) => { const m = catModels(c)[mi]; return m ? CAT.filter((o) => o.cat === c && o.model === m.model && o.colour === m.colour && o.channel === m.channel) : []; };
  const agentLabel = (id) => { const a = getCtx().orgAt(ui.month).byId[id]; return a ? a.name + ' (' + a.rank + ')' : id; };
  const agentOpts = (sel, filter) => S.agents.filter(filter || (() => true)).map((a) => '<option value="' + a.id + '"' + (a.id === sel ? ' selected' : '') + '>' + esc(a.name) + ' · ' + a.rank + ' · ' + a.id + '</option>').join('');
  const monthOpts = (sel, list) => (list || MONTHS).map((m) => '<option value="' + m + '"' + (m === sel ? ' selected' : '') + '>' + mlabel(m) + '</option>').join('');

  /* ---------- Tab ---------- */
  const TABS = [['ringkasan', 'Ringkasan'], ['kalkulator', 'Kalkulator PV'], ['jualan', 'Jualan'], ['ejen', 'Ejen & Struktur'], ['penyata', 'Penyata Komisyen'],
    ['gaji', 'Semua Ejen'], ['ranking', 'Ranking'], ['program', 'Program Khas'], ['skim', 'Skim & Andaian']];

  function render() {
    $('#tabs').innerHTML = TABS.map((t) => '<button class="tab' + (ui.tab === t[0] ? ' on' : '') + '" data-act="tab" data-v="' + t[0] + '">' + t[1] + '</button>').join('');
    const v = { ringkasan: vSummary, kalkulator: vCalc, jualan: vSales, ejen: vAgents, penyata: vStatement, gaji: vPayroll, ranking: vRanking, program: vProgram, skim: vRules }[ui.tab];
    if (!S.agents.length && !['ejen', 'skim'].includes(ui.tab)) { $('#main').innerHTML = '<section><h2>Tiada ejen</h2><p>Semua data telah dikosongkan. Buka tab Ejen &amp; Struktur untuk import atau tambah ejen.</p></section>'; snap(); return; }
    $('#main').innerHTML = (ui.msg ? '<div class="msgbar" role="status">' + esc(ui.msg) + '</div>' : '') + (S.demo ? '<div class="banner">DATA CONTOH — ejen dan jualan di sini direka untuk demo. Gantikan dengan data sebenar (tab Jualan &amp; Ejen) sebelum digunakan.</div>' : '') + v();
    snap();
  }

  /* ---------- Ringkasan ---------- */
  function monthTotals(m) {
    const c = getCtx(), st = c.stats(m); let pv = 0, units = 0, act = 0;
    c.state.agents.forEach((a) => { pv += st[a.id].pv; units += st[a.id].units; if (a.rank === 'LM' && st[a.id].n > 0) act++; });
    return { pv, units, act };
  }
  function vSummary() {
    const c = getCtx(), m = ui.month, t = monthTotals(m), pr = E.payroll(c, m);
    const tf = pr.reduce((s, x) => s + x.totalFixed, 0), tv = pr.reduce((s, x) => s + x.totalVar, 0);
    const byRank = E.RANKS.map((r) => { const l = pr.filter((x) => c.orgAt(ui.month).byId[x.id].rank === r); return { r, n: l.length, pv: l.reduce((s, x) => s + x.personal.pv, 0), tot: l.reduce((s, x) => s + x.total, 0) }; });
    const top = pr.slice().sort((a, b) => b.total - a.total).slice(0, 10);
    const series = MONTHS.slice(0, 12).map((mm) => ({ m: mm, pv: monthTotals(mm).pv }));
    const max = Math.max(1, ...series.map((x) => x.pv));
    const bars = series.map((x, i) => { const h = Math.round(x.pv / max * 110), cur = x.m === m; return '<g><rect class="bar' + (cur ? ' cur' : '') + '" x="' + (i * 44 + 6) + '" y="' + (130 - h) + '" width="32" height="' + h + '" rx="2"/><text x="' + (i * 44 + 22) + '" y="146" text-anchor="middle" class="ax">' + MN[+x.m.slice(5)] + '</text>' + (cur ? '<text x="' + (i * 44 + 22) + '" y="' + (124 - h) + '" text-anchor="middle" class="val">' + fmt(x.pv / 1000) + 'k</text>' : '') + '</g>'; }).join('');
    return '<div class="bar-top"><label>Bulan <select id="s-month" data-act="month">' + monthOpts(m) + '</select></label></div>' +
      '<div class="tiles"><div class="tile"><span>PV bersih (semua ejen)</span><b>' + fmt(t.pv) + '</b></div><div class="tile"><span>Unit bersih</span><b>' + fmt(t.units) + '</b></div>' +
      '<div class="tile"><span>LM aktif</span><b>' + t.act + '</b></div><div class="tile accent"><span>Jumlah bayaran komisyen</span><b>' + RM(tf + tv) + '</b><small>Tetap ' + RM(tf) + ' · Berubah ' + RM(tv) + '</small></div></div>' +
      '<div class="grid2"><section><h2>PV bersih bulanan 2026</h2><div class="scroll"><svg viewBox="0 0 540 152" class="chart" role="img" aria-label="PV bersih bulanan 2026">' + bars + '</svg></div></section>' +
      '<section><h2>Ikut pangkat</h2><div class="scroll"><table><thead><tr><th>Pangkat</th><th class="n">Ejen</th><th class="n">PV peribadi</th><th class="n">Bayaran</th></tr></thead><tbody>' +
      byRank.map((x) => '<tr><td>' + x.r + '</td><td class="n">' + x.n + '</td><td class="n">' + fmt(x.pv) + '</td><td class="n">' + RM(x.tot) + '</td></tr>').join('') + '</tbody></table></div></section></div>' +
      '<section><h2>10 pendapatan tertinggi — ' + mlabel(m) + '</h2><div class="scroll"><table><thead><tr><th>Ejen</th><th>Pangkat</th><th class="n">PV peribadi</th><th class="n">PV kumpulan</th><th class="n">Tetap</th><th class="n">Berubah</th><th class="n">Jumlah</th></tr></thead><tbody>' +
      top.map((x) => { const a = c.orgAt(ui.month).byId[x.id]; return '<tr><td><a href="#" data-act="open" data-v="' + a.id + '">' + esc(a.name) + '</a></td><td>' + a.rank + '</td><td class="n">' + fmt(x.personal.pv) + '</td><td class="n">' + fmt(x.group.pv) + '</td><td class="n">' + RM(x.totalFixed) + '</td><td class="n">' + RM(x.totalVar) + '</td><td class="n strong">' + RM(x.total) + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  }

  /* ---------- Kalkulator PV ---------- */
  function promoWarn(plan, date) {
    let w = '';
    if (/^(q88|off|early|special|rac)/.test(plan) && (date < '2026-12-17' || date > '2027-03-31')) w = 'Promosi Q1 Dual Festive sah 17 Dis 2026 – 31 Mac 2027 sahaja.';
    else if (/^ohsem/.test(plan) && date > '2026-12-31') w = 'Ohsem 50% sah sehingga akhir Disember 2026 sahaja.';
    else if (/^rac15/.test(plan)) w = 'RAC Combo 2 unit ke atas: potongan RM15 dikira (harga asal − RM15) × 17; tiada pada kad harga.';
    return w ? '<p class="warnmsg">' + esc(w) + '</p>' : '';
  }
  function vCalc() {
    const models = catModels(ui.cat); if (ui.model >= models.length) ui.model = 0;
    const rows = prodRows(ui.cat, ui.model); if (ui.service >= rows.length) ui.service = 0;
    const row = rows[ui.service]; if (row && !row.plans[ui.plan]) ui.plan = Object.keys(row.plans)[0];
    const p = row && row.plans[ui.plan];
    const boost = p && E.saleBoost({ cat: ui.cat, date: ui.date, qty: 1 });
    const pvNet = p ? p.pv + boost : 0;
    let plansT = '';
    if (row) plansT = '<table><thead><tr><th></th><th>Pelan</th><th class="n">Harga bulanan</th><th class="n">Formula PV</th><th class="n">PV</th></tr></thead><tbody>' +
      Object.keys(row.plans).map((k) => { const q = row.plans[k], mult = q.t === 5 ? 17 : q.t === 7 ? 20 : 0; const keep = mult && q.pv !== q.p * mult;
        const f = q.t === 0 ? 'Outright: PV = PV 5+0 pelan Self/Regular' : (keep ? 'PV asal dikekalkan (promosi %/Trade-In/Ohsem)' : 'RM' + q.p + ' × ' + mult);
        return '<tr class="' + (k === ui.plan ? 'sel' : '') + '"><td><input type="radio" name="plan" id="pl-' + k + '" data-act="plan" data-v="' + k + '"' + (k === ui.plan ? ' checked' : '') + '></td><td><label for="pl-' + k + '">' + esc(q.l) + '</label></td><td class="n">RM' + fmt(q.p) + '</td><td class="n muted">' + f + '</td><td class="n strong">' + fmt(q.pv) + '</td></tr>'; }).join('') + '</tbody></table>';
    // anggaran komisyen
    let est = '';
    if (p) {
      const a = getCtx().orgAt(ui.date.slice(0, 7)).byId[ui.calcAgent], ch = [], isOut = ui.sType === 'out' || ui.plan === 'outright';
      const owners = a ? getCtx().orgAt(ui.date.slice(0, 7)).owners[a.id] : [];
      owners.forEach((id) => { const o = getCtx().orgAt(ui.month).byId[id]; const rate = (id === a.id && o.rank !== 'LM' && S.config.personalAtLM) ? R.basicRate.LM : R.basicRate[o.rank]; const basic = pvNet * rate; ch.push('<tr><td>' + esc(o.name) + '</td><td>' + o.rank + (id === a.id ? ' (penjual)' : '') + '</td><td class="n">' + (rate * 100) + '%</td><td class="n">' + RM(basic) + '</td><td class="n">' + RM(isOut ? basic : basic * R.firstPct) + '</td><td class="n">' + (isOut ? '—' : RM(basic * R.deferPct / E.deferN({ date: ui.date })) + ' × ' + E.deferN({ date: ui.date })) + '</td></tr>'); });
      est = '<section><h2>Anggaran Komisyen Asas bagi jualan ini</h2><div class="scroll"><table><thead><tr><th>Penerima</th><th>Pangkat</th><th class="n">Kadar</th><th class="n">Asas</th><th class="n">Bayaran 1</th><th class="n">Ansuran 30%</th></tr></thead><tbody>' + ch.join('') + '</tbody></table></div><p class="note">Bonus Komisyen LM, Performance Allowance dan insentif berubah dikira bulanan pada tab Penyata — bergantung kepada jumlah PV bulan itu.</p></section>';
    }
    return '<div class="grid2 top"><section><h2>Pilih produk</h2><div class="form">' +
      '<label>Kategori<select id="c-cat" data-act="cat">' + Object.keys(CATN).map((k) => '<option value="' + k + '"' + (k === ui.cat ? ' selected' : '') + '>' + CATN[k] + '</option>').join('') + '</select></label>' +
      '<label>Model<select id="c-model" data-act="model">' + models.map((x, i) => '<option value="' + i + '"' + (i === ui.model ? ' selected' : '') + '>' + esc(x.model + (x.colour ? ' · ' + x.colour : '') + ' · ' + x.channel) + '</option>').join('') + '</select></label>' +
      '<label>Servis<select id="c-service" data-act="service">' + rows.map((x, i) => '<option value="' + i + '"' + (i === ui.service ? ' selected' : '') + '>' + esc(x.service) + '</option>').join('') + '</select></label>' +
      '<label>Tarikh jualan<input type="date" id="c-date" data-act="date" value="' + ui.date + '"></label></div>' +
      '<div class="result"><span>PV jualan</span><b>' + fmt(pvNet) + '</b>' + (boost ? '<small>' + fmt(p.pv) + ' + ' + boost + ' booster Water Purifier</small>' : '<small>' + (ui.cat === 'WP' ? 'Booster +300 PV hanya 1 Okt – 31 Dis 2026' : 'Tiada booster') + '</small>') + promoWarn(ui.plan, ui.date) + '</div></section>' +
      '<section><h2>Tambah ke jualan</h2><div class="form"><label>Ejen<select id="c-agent" data-act="calcAgent">' + agentOpts(ui.calcAgent) + '</select></label>' +
      '<label>Jenis<select id="c-type" data-act="sType"><option value="sub"' + (ui.sType === 'sub' ? ' selected' : '') + '>Langganan</option><option value="out"' + (ui.sType === 'out' ? ' selected' : '') + '>Outright (tunai)</option></select></label>' +
      '<label class="chk"><input type="checkbox" id="c-fresh" data-act="sFresh"' + (ui.sFresh ? ' checked' : '') + '> Jualan fresh (bukan upgrade/renewal)</label>' +
      '<button class="btn" data-act="addSale">Tambah jualan</button>' + '</div></section></div>' +
      '<section><h2>Semua pelan &amp; PV</h2><div class="scroll">' + plansT + '</div><p class="note">PV = yuran bulanan × 17 (5+0) atau × 20 (7+0). Promosi “RM OFF” mengurangkan PV; promosi 88% OFF, Trade-In 50% dan Ohsem 50% mengekalkan PV asal. Nilai dibaca terus daripada Price Card V012027.</p></section>' + est;
  }

  /* ---------- Jualan ---------- */
  function vSales() {
    const f = ui; let list = S.sales.filter((s) => (!f.fMonth || E.mkey(s.date) === f.fMonth) && (!f.fAgent || s.agent === f.fAgent) && (!f.fStatus || s.status === f.fStatus));
    const tot = list.filter(E.isNet).reduce((x, s) => x + E.salePV(s), 0);
    list = list.slice().sort((a, b) => (a.date < b.date ? 1 : -1));
    const show = list.slice(0, ui.limit);
    return '<section><h2>Lejar jualan</h2><div class="form row">' +
      '<label>Bulan<select id="f-month" data-act="fMonth"><option value="">Semua</option>' + monthOpts(f.fMonth) + '</select></label>' +
      '<label>Ejen<select id="f-agent" data-act="fAgent"><option value="">Semua</option>' + agentOpts(f.fAgent) + '</select></label>' +
      '<label>Status<select id="f-status" data-act="fStatus"><option value="">Semua</option><option value="net"' + (f.fStatus === 'net' ? ' selected' : '') + '>Bersih</option><option value="cancelled"' + (f.fStatus === 'cancelled' ? ' selected' : '') + '>Dibatalkan</option></select></label></div>' +
      '<p class="note">' + list.length + ' baris · PV bersih ' + fmt(tot) + ' (termasuk booster). Tambah jualan melalui tab Kalkulator PV.</p>' +
      '<div class="scroll"><table><thead><tr><th>Tarikh</th><th>Ejen</th><th>Produk</th><th>Pelan</th><th class="n">PV</th><th>Jenis</th><th>Fresh</th><th>Status</th><th>Bayaran pelanggan (T&amp;C 30%)</th><th></th></tr></thead><tbody>' +
      show.map((s) => '<tr class="' + (s.status === 'cancelled' ? 'dim' : '') + '"><td>' + s.date + '</td><td>' + esc(agentLabel(s.agent)) + '</td><td>' + s.cat + ' · ' + esc(s.model || '') + '</td><td>' + esc(s.planLabel || s.plan || '') + '</td><td class="n">' + fmt(E.salePV(s)) + '</td><td>' + (s.type === 'out' ? 'Outright' : 'Langganan') + '</td><td>' + (s.fresh === false ? 'Tidak' : 'Ya') + '</td><td><span class="pill ' + s.status + '">' + (s.status === 'cancelled' ? 'Batal' : 'Bersih') + '</span></td>' +
        '<td class="cust">' + [['defaultFrom', 'month', 'Default dari (≥4 bln)'], ['arrearsFrom', 'month', 'Tunggakan dari'], ['arrearsTo', 'month', 'Dijelaskan pada'], ['advanceMonths', 'number', 'Bayaran awal (bln)']].map((f) => '<label class="inl"><span>' + f[2] + '</span><input class="mini' + (f[1] === 'number' ? ' num' : '') + '" type="' + f[1] + '"' + (f[1] === 'number' ? ' min="0" max="23"' : '') + ' id="sf-' + f[0] + '-' + s.id + '" data-act="saleField" data-f="' + f[0] + '" data-v="' + s.id + '" value="' + (s[f[0]] || '') + '"></label>').join('') + '</td>' +
        '<td class="act"><button class="lnk" data-act="toggleSale" data-v="' + s.id + '">' + (s.status === 'cancelled' ? 'Aktifkan' : 'Batal') + '</button><button class="lnk del" data-act="delSale" data-v="' + s.id + '">Padam</button></td></tr>').join('') +
      '</tbody></table></div>' + (list.length > show.length ? '<button class="btn ghost" data-act="more">Papar lagi (' + (list.length - show.length) + ')</button>' : '') + '</section>' +
      '<section><h2>Import &amp; eksport</h2><div class="form"><label>Tampal CSV (ejen,tarikh,pv,kategori,jenis,fresh,status)<textarea id="imp" rows="4" placeholder="M1,2026-12-05,2040,WP,sub,1,net"></textarea></label>' +
      '<div class="btns"><button class="btn" data-act="import">Import baris</button><button class="btn ghost" data-act="copyCsv">Salin lejar sebagai CSV</button><button class="btn ghost danger" data-act="reset">Kosongkan semua data</button></div>' + (ui.copy ? '<textarea readonly rows="6" id="copybox">' + esc(ui.copy) + '</textarea>' : '') + '</div></section>';
  }

  /* ---------- Ejen ---------- */
  function vAgents() {
    const c = getCtx(), m = ui.month, st = c.stats(m), out = [];
    const walk = (id, d) => { const a = c.orgAt(ui.month).byId[id], g = c.group(m, id), s = E.statement(c, m, id); out.push({ a, d, g, s }); c.orgAt(ui.month).children[id].forEach((k) => walk(k, d + 1)); };
    S.agents.filter((a) => !a.sponsor || !c.orgAt(ui.month).byId[a.sponsor]).forEach((a) => walk(a.id, 0));
    return '<div class="bar-top"><label>Bulan <select id="s-month" data-act="month">' + monthOpts(m) + '</select></label></div>' +
      '<section><h2>Struktur organisasi</h2><div class="scroll"><table><thead><tr><th>Ejen</th><th>Pangkat</th><th>Sertai</th><th>Tamat dari</th><th class="n">PV peribadi</th><th class="n">PV kumpulan</th><th class="n">LM aktif</th><th class="n">Jumlah komisyen</th><th></th></tr></thead><tbody>' +
      out.map((x) => '<tr><td style="padding-left:' + (10 + x.d * 18) + 'px"><a href="#" data-act="open" data-v="' + x.a.id + '">' + esc(x.a.name) + '</a> <span class="muted">' + x.a.id + '</span></td><td>' + x.a.rank + '</td><td>' + x.a.join + '</td><td><input class="mini" type="month" id="tf-' + x.a.id + '" data-act="termFrom" data-v="' + x.a.id + '" value="' + (x.a.termFrom || '') + '" aria-label="Tamat dari"></td>' +
        '<td class="n">' + fmt(st[x.a.id].pv) + '</td><td class="n">' + (x.a.rank === 'LM' ? '—' : fmt(x.g.pv)) + '</td><td class="n">' + (x.a.rank === 'LM' ? '—' : x.g.activeLM) + '</td><td class="n strong">' + RM(x.s.total) + '</td>' +
        '<td class="act"><button class="lnk del" data-act="delAgent" data-v="' + x.a.id + '">Padam</button></td></tr>').join('') + '</tbody></table></div></section>' +
      '<section><h2>Tambah ejen</h2><div class="form row"><label>Nama<input id="n-name" type="text"></label><label>Pangkat<select id="n-rank">' + E.RANKS.map((r) => '<option>' + r + '</option>').join('') + '</select></label>' +
      '<label>Penaja<select id="n-sp"><option value="">— tiada —</option>' + agentOpts('') + '</select></label><label>Tarikh sertai<input id="n-join" type="date" value="' + TODAY + '"></label>' +
      '<button class="btn" data-act="addAgent">Tambah</button></div>' + '<p class="note">Kumpulan seseorang pemimpin = dirinya + keturunan sehingga bertemu ejen berpangkat sama atau lebih tinggi (breakaway dikecualikan).</p></section>' + vPromotion() + vAgentImport();
  }


  function vPromotion() {
    const c = getCtx(), m = ui.month, og = c.orgAt(m);
    const rows = S.agents.filter((a) => og.byId[a.id].rank !== 'LSGM' && !(a.termFrom && E.mnum(a.termFrom) <= E.mnum(m))).map((a) => ({ a: og.byId[a.id], p: E.promotionCheck(c, a.id, m) }))
      .filter((x) => x.p && (x.p.streak > 0 || x.p.rows.every((r) => r.value >= r.need * 0.5))).sort((x, y) => (y.p.streak - x.p.streak) || (y.p.rows[1].value - x.p.rows[1].value)).slice(0, 15);
    const hist = S.agents.filter((a) => (a.rankHistory || []).length).map((a) => '<tr><td>' + esc(a.name) + '</td><td>' + a.rank + ' (asal)</td><td>' + a.rankHistory.map((h) => h.rank + ' mulai ' + mlabel(h.from)).join(', ') + '</td><td class="act"><button class="lnk del" data-act="undoRank" data-v="' + a.id + '">Batalkan</button></td></tr>').join('');
    return '<section><h2>Kelayakan naik pangkat — ' + mlabel(m) + '</h2>' +
      (rows.length ? '<div class="scroll"><table><thead><tr><th>Ejen</th><th>Pangkat</th><th>Kriteria bulan ini</th><th class="n">Berturut-turut</th><th>Status</th></tr></thead><tbody>' + rows.map((x) => '<tr><td>' + esc(x.a.name) + '</td><td>' + x.a.rank + ' → ' + x.p.to + '</td><td>' + x.p.rows.map((r) => '<span class="pill ' + (r.ok ? 'net' : 'cancelled') + '">' + esc(r.label) + ': ' + r.value + '/' + r.need + '</span>').join(' ') + '</td><td class="n">' + x.p.streak + ' / 3</td><td>' + (x.p.eligible ? '<span class="pill net">Layak dinilai</span>' : '<span class="muted">Belum</span>') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Tiada ejen hampir layak bulan ini.</p>') +
      '<p class="note">Syarat naik pangkat: 3 bulan berturut-turut memenuhi kriteria, kemudian temu duga oleh LGEML. Sistem hanya menyemak kriteria; tekan “Simpan” selepas kelulusan.</p>' +
      '<h3>Naikkan / turunkan pangkat</h3><div class="form row"><label>Ejen<select id="pr-agent">' + agentOpts('') + '</select></label><label>Pangkat baharu<select id="pr-rank">' + E.RANKS.map((r) => '<option>' + r + '</option>').join('') + '</select></label><label>Berkuat kuasa<input type="month" id="pr-from" value="' + m + '"></label><button class="btn" data-act="promote">Simpan</button></div>' +
      (hist ? '<div class="scroll"><table><thead><tr><th>Ejen</th><th>Pangkat asal</th><th>Perubahan</th><th></th></tr></thead><tbody>' + hist + '</tbody></table></div>' : '') + '</section>';
  }
  function vAgentImport() {
    return '<section><h2>Import ejen &amp; mula dengan data sebenar</h2><div class="form"><label>Tampal CSV ejen (id,nama,pangkat,id_penaja,tarikh_sertai)<textarea id="imp-agents" rows="4" placeholder="A001,Ali Bin Abu,LSGM,,2022-03-01&#10;A002,Siti,LGM,A001,2023-02-01"></textarea></label>' +
      '<div class="btns"><button class="btn" data-act="importAgents">Import ejen</button><button class="btn ghost danger" data-act="clearAll">Kosongkan semua data</button></div>' +
      '<p class="note">Susun baris supaya penaja muncul sebelum downline. Selepas ejen siap, import jualan melalui tab Jualan (ejen,tarikh,pv,kategori,jenis,fresh,status).</p></div></section>';
  }

  /* ---------- Penyata ---------- */
  function lineRows(lines) { return lines.map((l) => '<tr class="' + (l.info ? 'dim' : '') + '"><td>' + esc(l.label) + '<div class="muted sm">' + esc(l.detail || '') + '</div></td><td class="n strong">' + (l.info ? '—' : RM(l.amount)) + '</td></tr>').join(''); }
  function statementText(s, a) {
    const L = ['Penyata Komisyen — ' + a.name + ' (' + a.rank + ') — ' + mlabel(s.month), 'PV peribadi: ' + fmt(s.personal.pv) + ' | PV kumpulan: ' + fmt(s.group.pv) + ' | LM aktif: ' + s.group.activeLM, '', 'KOMISYEN TETAP'];
    s.fixed.forEach((l) => L.push(' - ' + l.label + ': ' + (l.info ? '(ditahan)' : RM(l.amount)))); L.push('Jumlah tetap: ' + RM(s.totalFixed), '', 'INSENTIF BERUBAH');
    s.vari.forEach((l) => L.push(' - ' + l.label + ': ' + RM(l.amount))); L.push('Jumlah berubah: ' + RM(s.totalVar), '', 'JUMLAH BAYARAN: ' + RM(s.total)); return L.join('\n');
  }
  function vStatement() {
    const c = getCtx(); if (!c.orgAt(ui.month).byId[ui.agent]) ui.agent = S.agents[0].id;
    const a = c.orgAt(ui.month).byId[ui.agent], s = E.statement(c, ui.month, a.id);
    const trend = MONTHS.slice(0, 12).map((m) => { const st = c.stats(m)[a.id], g = c.group(m, a.id); return '<tr class="' + (m === ui.month ? 'sel' : '') + '"><td>' + mlabel(m) + '</td><td class="n">' + st.units + '</td><td class="n">' + fmt(st.pv) + '</td>' + (a.rank === 'LM' ? '' : '<td class="n">' + fmt(g.pv) + '</td><td class="n">' + g.activeLM + '</td>') + '</tr>'; }).join('');
    let lmq = '', promo = '';
    const pc = E.promotionCheck(c, a.id, ui.month);
    if (pc) promo = '<section><h2>Kelayakan naik pangkat ke ' + pc.to + '</h2><div class="scroll"><table><tbody>' + pc.rows.map((r) => '<tr><td>' + esc(r.label) + '</td><td class="n">' + r.value + ' / ' + r.need + '</td><td><span class="pill ' + (r.ok ? 'net' : 'cancelled') + '">' + (r.ok ? 'Capai' : 'Belum') + '</span></td></tr>').join('') + '</tbody></table></div><p class="note">Berturut-turut ' + pc.streak + ' / 3 bulan' + (pc.eligible ? ' — layak dinilai (temu duga LGEML).' : '.') + '</p></section>';
    if (a.rank === 'LM') { const q = E.lmQuarterly(c, a.id, '2026-12'); lmq = '<section><h2>LM Quarterly &amp; Annual Bonus 2026</h2><div class="scroll"><table><thead><tr><th>Suku</th><th class="n">Unit fresh bersih</th><th class="n">Bulanan</th><th>Status</th><th class="n">Bonus</th></tr></thead><tbody>' + q.quarters.map((x) => '<tr><td>S' + x.q + (x.complete ? '' : ' (belum tamat)') + '</td><td class="n">' + x.qNet + ' / 25</td><td class="n">' + x.units.join(' · ') + '</td><td>' + x.status + '</td><td class="n">' + RM(x.pay) + '</td></tr>').join('') + '</tbody></table></div><p class="note">Bonus tahunan dibayar Disember: ' + RM(q.annual) + '</p></section>'; }
    return '<div class="bar-top"><label>Ejen <select id="p-agent" data-act="agent">' + agentOpts(a.id) + '</select></label><label>Bulan <select id="s-month" data-act="month">' + monthOpts(ui.month) + '</select></label><button class="btn ghost" data-act="copyStmt">Salin penyata</button></div>' +
      '<div class="tiles"><div class="tile"><span>PV peribadi</span><b>' + fmt(s.personal.pv) + '</b><small>' + s.personal.units + ' unit bersih</small></div>' +
      (a.rank === 'LM' ? '' : '<div class="tile"><span>PV kumpulan</span><b>' + fmt(s.group.pv) + '</b><small>' + s.group.activeLM + ' LM aktif</small></div>') +
      '<div class="tile"><span>Komisyen tetap</span><b>' + RM(s.totalFixed) + '</b></div><div class="tile"><span>Insentif berubah</span><b>' + RM(s.totalVar) + '</b></div><div class="tile accent"><span>Jumlah bayaran</span><b>' + RM(s.total) + '</b></div></div>' +
      (ui.copy ? '<textarea readonly rows="10" id="copybox">' + esc(ui.copy) + '</textarea>' : '') +
      '<div class="grid2"><section><h2>Komisyen tetap</h2><div class="scroll"><table><tbody>' + (lineRows(s.fixed) || '<tr><td class="muted">Tiada komisyen bulan ini</td><td></td></tr>') + '</tbody><tfoot><tr><td>Jumlah</td><td class="n">' + RM(s.totalFixed) + '</td></tr></tfoot></table></div></section>' +
      '<section><h2>Insentif berubah</h2><div class="scroll"><table><tbody>' + (lineRows(s.vari) || '<tr><td class="muted">Tiada insentif layak bulan ini</td><td></td></tr>') + '</tbody><tfoot><tr><td>Jumlah</td><td class="n">' + RM(s.totalVar) + '</td></tr></tfoot></table></div></section></div>' + lmq + promo +
      '<section><h2>Trend PV 2026</h2><div class="scroll"><table><thead><tr><th>Bulan</th><th class="n">Unit</th><th class="n">PV peribadi</th>' + (a.rank === 'LM' ? '' : '<th class="n">PV kumpulan</th><th class="n">LM aktif</th>') + '</tr></thead><tbody>' + trend + '</tbody></table></div></section>';
  }

  /* ---------- Semua ejen ---------- */
  function vPayroll() {
    const c = getCtx(), pr = E.payroll(c, ui.month).filter((x) => !ui.pfRank || c.orgAt(ui.month).byId[x.id].rank === ui.pfRank);
    pr.sort((a, b) => (E.rIdx(c.orgAt(ui.month).byId[b.id].rank) - E.rIdx(c.orgAt(ui.month).byId[a.id].rank)) || (b.total - a.total));
    const T = (k) => pr.reduce((s, x) => s + x[k], 0);
    return '<div class="bar-top"><label>Bulan <select id="s-month" data-act="month">' + monthOpts(ui.month) + '</select></label><label>Pangkat <select id="g-rank" data-act="pfRank"><option value="">Semua</option>' + E.RANKS.map((r) => '<option' + (r === ui.pfRank ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label><button class="btn ghost" data-act="copyPay">Salin sebagai CSV</button></div>' +
      (ui.copy ? '<textarea readonly rows="8" id="copybox">' + esc(ui.copy) + '</textarea>' : '') +
      '<section><h2>Bayaran komisyen semua ejen — ' + mlabel(ui.month) + '</h2><div class="scroll"><table><thead><tr><th>Ejen</th><th>Pangkat</th><th class="n">PV peribadi</th><th class="n">PV kumpulan</th><th class="n">Tetap</th><th class="n">Berubah</th><th class="n">Jumlah</th></tr></thead><tbody>' +
      pr.map((x) => { const a = c.orgAt(ui.month).byId[x.id]; return '<tr><td><a href="#" data-act="open" data-v="' + a.id + '">' + esc(a.name) + '</a> <span class="muted">' + a.id + '</span></td><td>' + a.rank + '</td><td class="n">' + fmt(x.personal.pv) + '</td><td class="n">' + (a.rank === 'LM' ? '—' : fmt(x.group.pv)) + '</td><td class="n">' + RM(x.totalFixed) + '</td><td class="n">' + RM(x.totalVar) + '</td><td class="n strong">' + RM(x.total) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="4">Jumlah (' + pr.length + ' ejen)</td><td class="n">' + RM(T('totalFixed')) + '</td><td class="n">' + RM(T('totalVar')) + '</td><td class="n">' + RM(T('total')) + '</td></tr></tfoot></table></div></section>';
  }

  /* ---------- Ranking ---------- */
  function vRanking() {
    const c = getCtx(), conf = R.periodic[ui.rkRank] || R.periodic.LM;
    const keys = ui.rkPeriod === 'M' ? MONTHS.slice(0, 12) : ui.rkPeriod === 'Q' ? ['2026-Q1', '2026-Q2', '2026-Q3', '2026-Q4'] : ['2026'];
    if (!keys.includes(ui.rkKey)) ui.rkKey = keys[keys.length - 1];
    const rk = E.periodRanking(c, ui.rkRank, ui.rkPeriod, ui.rkKey);
    const cmp = (rank) => { const camp = E.newLMs(c, R.campaign.from, R.campaign.to), cnt = {}; camp.forEach((x) => { const am = E.activationMonth(c, x, 1500, false, R.campaign.to); if (!am) return;
      c.orgAt(ui.month).owners[x.id].forEach((o) => { if (c.orgAt(ui.month).byId[o].rank === rank && o !== x.id) { cnt[o] = (cnt[o] || 0) + 1; } }); });
      return Object.keys(cnt).map((id) => [id, cnt[id]]).sort((a, b) => b[1] - a[1]).slice(0, 5); };
    const lst = (rank) => { const l = cmp(rank); return l.length ? '<table><tbody>' + l.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(agentLabel(x[0])) + '</td><td class="n">' + x[1] + ' LM baharu aktif</td></tr>').join('') + '</tbody></table>' : '<p class="muted">Belum ada data.</p>'; };
    const lmRec = (() => { const camp = E.newLMs(c, R.campaign.from, R.campaign.to), cnt = {}; camp.forEach((x) => { if (E.activationMonth(c, x, R.recruitRise.minPV, true, R.campaign.to) && x.sponsor) cnt[x.sponsor] = (cnt[x.sponsor] || 0) + 1; }); const l = Object.keys(cnt).map((id) => [id, cnt[id]]).sort((a, b) => b[1] - a[1]).slice(0, 5); return l.length ? '<table><tbody>' + l.map((x, i) => '<tr><td>' + (i + 1) + '</td><td>' + esc(agentLabel(x[0])) + '</td><td class="n">' + x[1] + '</td></tr>').join('') + '</tbody></table>' : '<p class="muted">Belum ada data.</p>'; })();
    return '<section><h2>Periodic Challenge (berdasarkan unit bersih)</h2><div class="form row"><label>Pangkat<select id="r-rank" data-act="rkRank">' + ['LM', 'LSM', 'LGM'].map((r) => '<option' + (r === ui.rkRank ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>' +
      '<label>Tempoh<select id="r-per" data-act="rkPeriod">' + [['M', 'Bulanan'], ['Q', 'Suku tahunan'], ['Y', 'Tahunan']].map((p) => '<option value="' + p[0] + '"' + (p[0] === ui.rkPeriod ? ' selected' : '') + '>' + p[1] + '</option>').join('') + '</select></label>' +
      '<label>Bila<select id="r-key" data-act="rkKey">' + keys.map((k) => '<option value="' + k + '"' + (k === ui.rkKey ? ' selected' : '') + '>' + (k.length === 7 && k[4] === '-' && k[5] !== 'Q' ? mlabel(k) : k) + '</option>').join('') + '</select></label></div>' +
      '<p class="note">Syarat minimum ' + conf.min[ui.rkPeriod] + ' unit · ' + (conf.unit === 'group' ? 'unit kumpulan' : 'unit peribadi') + ' · hadiah tempat 1–' + conf.pay[ui.rkPeriod].length + ': ' + conf.pay[ui.rkPeriod].map((x) => 'RM' + fmt(x)).join(' / ') + '. Seri diputuskan dengan PV (andaian).</p>' +
      (rk.length ? '<div class="scroll"><table><thead><tr><th>#</th><th>Ejen</th><th class="n">Unit</th><th class="n">PV</th><th class="n">Hadiah</th></tr></thead><tbody>' + rk.map((x) => '<tr><td>' + x.pos + '</td><td>' + esc(agentLabel(x.id)) + '</td><td class="n">' + fmt(x.units) + '</td><td class="n">' + fmt(x.pv) + '</td><td class="n strong">' + RM(x.amount) + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Tiada ejen mencapai syarat minimum.</p>') + '</section>' +
      '<div class="grid2"><section><h2>Top recruiter LM — Recruit &amp; Rise</h2>' + lmRec + '<p class="note">Hadiah akhir: grand prize (4 bulan) &amp; baucar pelancongan Top 5 bulanan — bukan tunai.</p></section>' +
      '<section><h2>Top recruiter LSM — Growth Incentive</h2>' + lst('LSM') + '</section></div><section><h2>Top recruiter LGM — Leadership Fund</h2>' + lst('LGM') + '</section>';
  }

  /* ---------- Program khas ---------- */
  function vProgram() {
    const c = getCtx(), spM = ['2026-09', '2026-10', '2026-11', '2026-12'], mgM = E.MIGM || ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02'];
    const sp = S.salesPoints.map((p) => '<tr><td>' + esc(agentLabel(p.agent)) + '</td><td>' + (p.kind === 'kiosk' ? 'Kiosk' : 'Kedai/Store') + '</td><td><input class="mini" type="month" id="sp-from-' + p.id + '" data-act="spField" data-f="from" data-v="' + p.id + '" value="' + p.from + '"></td>' +
      '<td><input class="mini num" type="number" min="0" id="sp-rent-' + p.id + '" data-act="spField" data-f="rent" data-v="' + p.id + '" value="' + (p.rent || 0) + '"></td>' +
      spM.map((m) => '<td><input class="mini num" type="number" min="0" id="sp-pv-' + p.id + '-' + m + '" data-act="spPV" data-m="' + m + '" data-v="' + p.id + '" value="' + ((p.pv && p.pv[m]) || '') + '" aria-label="PV ' + m + '"></td>').join('') +
      '<td class="act"><button class="lnk del" data-act="delSP" data-v="' + p.id + '">Padam</button></td></tr>').join('');
    const mg = S.migration.map((e) => '<tr><td>' + esc(agentLabel(e.agent)) + '</td><td>' + (e.mentor ? esc(agentLabel(e.mentor)) : '—') + '</td><td><input class="mini" type="month" id="mg-from-' + e.id + '" data-act="mgField" data-f="from" data-v="' + e.id + '" value="' + e.from + '"></td>' +
      mgM.map((m) => '<td><input class="mini num" type="number" min="0" max="3" id="mg-rs-' + e.id + '-' + m + '" data-act="mgRS" data-m="' + m + '" data-v="' + e.id + '" value="' + ((e.roadshows && e.roadshows[m]) || '') + '" aria-label="Roadshow ' + m + '"></td>').join('') +
      '<td class="act"><button class="lnk del" data-act="delMG" data-v="' + e.id + '">Padam</button></td></tr>').join('');
    return '<section><h2>Sales Point Start-Up &amp; Rental Support (LSM)</h2><div class="scroll"><table><thead><tr><th>LSM</th><th>Jenis</th><th>Mula</th><th class="n">Sewa 1 bln (RM)</th>' + spM.map((m) => '<th class="n">PV ' + mlabel(m) + '</th>').join('') + '<th></th></tr></thead><tbody>' + (sp || '<tr><td colspan="9" class="muted">Tiada sales point</td></tr>') + '</tbody></table></div>' +
      '<div class="form row"><label>LSM<select id="sp-agent">' + agentOpts('', (a) => a.rank === 'LSM') + '</select></label><label>Jenis<select id="sp-kind"><option value="kiosk">Kiosk</option><option value="shop">Kedai/Store</option></select></label><label>Mula<input type="month" id="sp-nfrom" value="2026-10"></label><button class="btn" data-act="addSP">Tambah sales point</button></div>' +
      '<p class="note">PV sales point bulanan dimasukkan manual. Tolakan PV (45,000 / 75,000) dikenakan pada PV kumpulan sebelum BDF. Maks 3 sales point & 12 bulan sokongan.</p></section>' +
      '<section><h2>Leadership Migration Program (LSM &amp; LGM)</h2><div class="scroll"><table><thead><tr><th>Peserta</th><th>Mentor</th><th>Bulan nilai pertama</th>' + mgM.map((m) => '<th class="n">Roadshow dilancar ' + mlabel(m) + '</th>').join('') + '<th></th></tr></thead><tbody>' + (mg || '<tr><td colspan="10" class="muted">Tiada peserta</td></tr>') + '</tbody></table></div>' +
      '<div class="form row"><label>Peserta<select id="mg-agent">' + agentOpts('', (a) => a.rank === 'LSM' || a.rank === 'LGM') + '</select></label><label>Mentor<select id="mg-mentor"><option value="">— tiada —</option>' + agentOpts('', (a) => a.rank === 'LSM' || a.rank === 'LGM') + '</select></label><label>Bulan nilai pertama<input type="month" id="mg-nfrom" value="2026-09"></label><button class="btn" data-act="addMG">Daftar peserta</button></div>' +
      '<p class="note">Selepas 1 bulan persediaan, penilaian 6 bulan. Sokongan sewa roadshow RM3,000 / roadshow / bulan, maks 3 bulan setiap roadshow dan tidak melebihi hak roadshow mengikut tier bulan itu.</p></section>';
  }

  /* ---------- Skim & andaian ---------- */
  function tbl(head, rows) { return '<div class="scroll"><table><thead><tr>' + head.map((h) => '<th>' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr>' + r.map((x, i) => '<td' + (i ? ' class="n"' : '') + '>' + x + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>'; }
  function vRules() {
    const tiers = (t, u) => t.slice().reverse().map((x) => [fmt(x[0]) + (u || '') + ' ke atas', 'RM' + fmt(x[1])]);
    return '<section><h2>Tetapan andaian</h2><div class="form"><label class="chk"><input type="checkbox" id="cfg-personal" data-act="cfg" data-v="personalAtLM"' + (S.config.personalAtLM ? ' checked' : '') + '> Jualan peribadi LSM/LGM/LSGM dikira pada kadar LM 15% (lalai: kadar pangkat sendiri atas PV kumpulan)</label>' +
      '<label class="chk"><input type="checkbox" id="cfg-spons" data-act="cfg" data-v="sponsorshipOnce"' + (S.config.sponsorshipOnce ? ' checked' : '') + '> Sponsorship Bonus RM300 dibayar sekali sahaja bagi setiap penerima (lalai: setiap bulan layak)</label></div></section>' +
      '<section><h2>Perkara yang memo tidak jelas dan perlu disahkan</h2><ol class="ask"><li>Jualan peribadi LSM/LGM/LSGM: adakah 15% (kadar LM) atau kadar pangkat sendiri sahaja atas PV kumpulan?</li><li>Komisyen Bonus LM: kadar tier dikenakan atas seluruh PV peribadi (cara kini), bukan atas komisyen asas atau secara berperingkat.</li><li>Sponsorship Bonus: RM300 sebulan bagi setiap penerima layak, atau sekali sepanjang kempen?</li><li>“Aktif” dalam 12 bulan termasuk bulan semasa; LM aktif = LM dalam kumpulan dengan sekurang-kurangnya 1 jualan bersih bulan itu.</li><li>Performance Allowance LSM/LGM/LSGM dibayar 80% jika LM aktif kurang daripada syarat (10 / 50 / 150).</li><li>Seri ranking tidak dinyatakan: sistem guna PV lebih tinggi.</li><li>Performance Allowance LSGM (RM8,000 bagi 0–1,189,999 PV) hanya dibayar jika kumpulan ada sekurang-kurangnya satu jualan bersih bulan itu.</li><li>Promosi RAC Combo 2+ unit RM15 OFF: PV dikira (harga asal − RM15) × 17; tiada pada kad harga.</li><li>Naik pangkat direkod manual (tab Ejen) dengan bulan berkuat kuasa; sistem menyemak kriteria 3 bulan berturut-turut sahaja. “Jualan bersih kumpulan” dikira daripada seluruh downline.</li><li>Memo tidak menyatakan clawback untuk jualan dibatalkan selepas komisyen dibayar: jualan dibatalkan dikecualikan daripada PV, unit dan komisyen, dan ansurannya berhenti.</li></ol></section>' +
      '<section><h2>Komisyen tetap (PV Fixed Commission V202610)</h2>' + tbl(['Pangkat', 'Komisyen asas', 'Sumber PV'], [['LM', '15%', 'PV peribadi'], ['LSM', '5%', 'PV kumpulan'], ['LGM', '2%', 'PV kumpulan'], ['LSGM', '1%', 'PV kumpulan']]) +
      '<p class="note">Langganan: 70% bayaran pertama, 30% dibayar ansuran bulanan sama rata (23 bulan untuk jualan sebelum Okt 2026; 11 bulan untuk jualan bersih Okt 2026 ke atas — MEMO-DST-202612-043) jika ejen aktif (jualan bersih dalam 12 bulan) dan pelanggan tidak default (tunggakan 4 bulan ke atas). Hangus jika ejen ditamatkan. Outright dibayar 100% serta-merta.</p>' +
      '<h3>Syarat 30% baki komisyen asas (T&amp;C)</h3><ol class="ask"><li>Ejen mesti aktif: sekurang-kurangnya 1 jualan bersih dalam 12 bulan lepas.</li><li>Bergantung kepada bayaran bulanan pelanggan.</li><li>Tunggakan 3 bulan atau kurang yang kemudian dijelaskan: ansuran yang sepadan dibayar serentak (isi “Tunggakan dari” dan “Dijelaskan pada”).</li><li>Tunggakan 4 bulan atau lebih = default: baki 30% tidak dibayar lagi (isi “Default dari”).</li><li>Bayaran awal wajib (kelulusan kredit) tidak menjejaskan hak 30%, dan bukan penyelesaian awal ansuran.</li><li>Bayaran awal sukarela pelanggan: hak ansuran dijamin mengikut bilangan bulan dibayar awal (isi “Bayaran awal (bln)”), tetapi hangus jika ejen ditamatkan.</li></ol>' +
      '<h3>Kriteria naik pangkat (3 bulan berturut-turut + temu duga)</h3>' + tbl(['Daripada → Kepada', 'Jualan', 'Syarat aktif'], [['LM → LSM', '1 jualan peribadi; 40 jualan bersih kumpulan sebulan', '10 LM aktif (penaja terus)'], ['LSM → LGM', '200 jualan bersih kumpulan sebulan', '3 LSM aktif'], ['LGM → LSGM', '1,000 jualan bersih kumpulan sebulan', '4 LGM aktif']]) + +
      '<h3>Bonus Komisyen LM (PV peribadi)</h3>' + tbl(['PV', 'Kadar'], R.lmBonus.slice().reverse().map((x) => [fmt(x[0]) + ' ke atas', x[1] * 100 + '%'])) +
      '<h3>Performance Allowance</h3>' + ['LM', 'LSM', 'LGM', 'LSGM'].map((r) => '<h4>' + r + '</h4>' + tbl(['PV ' + (r === 'LM' ? 'peribadi' : 'kumpulan'), 'Elaun'], tiers(R.pa[r]))).join('') + '</section>' +
      '<section><h2>Insentif berubah (MEMO-DST-202609-031, 202612-042 &amp; 202612-043)</h2>' + tbl(['Program', 'Tempoh', 'Ringkasan'], [
        ['LM Quarterly & Annual Bonus', 'Jan–Dis 2026', '25 unit fresh bersih / suku; bulanan ≥5 hanya S2–S3 (S1 & S4 tiada min bulanan — MEMO-043); RM1,000 × blok berturut; bonus tahunan sama jumlah jika tidak gagal'],
        ['LM Sponsorship Bonus', 'Sep–Dis 2026', 'RM300 bagi setiap LM sponsee level-1 jika kedua-dua ≥5,000 PV bersih'],
        ['LM Recruit & Rise', 'Sep–Dis 2026', 'LM baharu aktif (≥1,500 PV, penaja ≥1,500 PV): 1→200, 2→500, 3→900, 4+→1,500'],
        ['LM Performance Support Fund', 'Okt 2026–Mac 2027', '7,500–14,999 PV→RM500; ≥15,000→RM1,000'],
        ['Year-End Incentive (LM)', 'Dis 2026–Feb 2027', 'PV fresh bersih ≥4,500→250; ≥10,500→550; ≥18,000→1,050'],
        ['LM / LSM / LGM Periodic Challenge', 'hingga Dis 2026', 'Ranking unit bulanan / suku / tahunan — lihat tab Ranking'],
        ['LSM Sales Point', 'Sep–Dis 2026', 'Kiosk 45,000→RM3,000; 75,000→RM5,000; Kedai 75,000→RM5,000; tolak PV'],
        ['LSM Business Development Fund', 'Sep–Dis 2026', 'Jadual 75,000–230,000+ PV (RM5,000–15,000) × pengganda LM aktif (30%–120%)'],
        ['LSM Mentorship', 'Sep–Dis 2026', 'LSM breakaway level-1, kedua-dua ≥45,000 PV; 500 / 1,500 / 2,500 / 4,000 mengikut tier terendah'],
        ['LSM Growth Incentive', 'Sep–Dis 2026', '5–10 LM baharu→2,000; 11–15→4,000; 16+→7,000 (PV kumpulan ≥45,000)'],
        ['LGM Leadership Fund', 'Sep–Dis 2026', 'Bahagian 1: RM50–500 setiap LM baharu (maks RM25,000); Bahagian 2: PV kumpulan 375,000+→2,000 hingga 12,000'],
        ['LGM Mentorship', 'Sep–Dis 2026', 'Kedua-dua ≥300,000 PV: 2,000 / 3,000 / 4,000'],
        ['Leadership Migration (LSM & LGM)', 'Sep 2026–Feb 2027', 'Insentif bulanan, Quarterly Retention, sokongan sewa roadshow, mentorship']
      ]) + '<h3>Booster Water Purifier</h3><p class="note">+300 PV bagi setiap jualan Water Purifier (langganan &amp; outright), 1 Okt – 31 Dis 2026. Terpakai pada komisyen tetap dan insentif PV; tidak terpakai pada program berasaskan unit.</p></section>' +
      '<section class="warn"><h2>Kerahsiaan</h2><p>Memo dan kad harga bertanda “LGE Internal Use Only”. Jangan kongsi halaman ini secara awam atau di media sosial.</p></section>';
  }

  /* ---------- Tindakan ---------- */
  const csvEsc = (x) => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"';
  async function copyText(t) {
    ui.copy = t;
    try { await navigator.clipboard.writeText(t); ui.msg = 'Disalin ke papan klip.'; } catch (e) { ui.msg = 'Salin gagal; teks dipaparkan di bawah — salin secara manual.'; }
    render();
  }
  function act(el, ev) {
    const a = el.dataset.act, v = el.dataset.v;
    const val = () => (el.type === 'checkbox' ? el.checked : el.value);
    switch (a) {
      case 'tab': ui.tab = v; ui.msg = ''; ui.copy = ''; break;
      case 'month': ui.month = val(); ui.copy = ''; break;
      case 'agent': ui.agent = val(); ui.copy = ''; break;
      case 'open': ev.preventDefault(); ui.agent = v; ui.tab = 'penyata'; ui.copy = ''; break;
      case 'cat': ui.cat = val(); ui.model = 0; ui.service = 0; ui.plan = 'orig5'; break;
      case 'model': ui.model = +val(); ui.service = 0; ui.plan = 'orig5'; break;
      case 'service': ui.service = +val(); break;
      case 'plan': ui.plan = v; if (v === 'outright') ui.sType = 'out'; else if (ui.sType === 'out') ui.sType = 'sub'; break;
      case 'date': ui.date = val() || TODAY; break;
      case 'calcAgent': ui.calcAgent = val(); break;
      case 'sType': ui.sType = val(); break;
      case 'sFresh': ui.sFresh = val(); break;
      case 'fMonth': ui.fMonth = val(); ui.limit = 60; break;
      case 'fAgent': ui.fAgent = val(); ui.limit = 60; break;
      case 'fStatus': ui.fStatus = val(); ui.limit = 60; break;
      case 'pfRank': ui.pfRank = val(); break;
      case 'more': ui.limit += 100; break;
      case 'rkRank': ui.rkRank = val(); break;
      case 'rkPeriod': ui.rkPeriod = val(); ui.rkKey = ''; break;
      case 'rkKey': ui.rkKey = val(); break;
      case 'addSale': {
        const rows = prodRows(ui.cat, ui.model), row = rows[ui.service]; if (!row) break; const p = row.plans[ui.plan]; if (!p) break;
        const type = (ui.plan === 'outright' || ui.sType === 'out') ? 'out' : 'sub';
        S.sales.push({ id: nextSale++, agent: ui.calcAgent, date: ui.date, cat: ui.cat, model: row.model, service: row.service, plan: ui.plan, planLabel: p.l, price: p.p, pv: p.pv, qty: 1, type, fresh: ui.sFresh, status: 'net' });
        ui.msg = 'Jualan ditambah: ' + fmt(p.pv) + ' PV untuk ' + agentLabel(ui.calcAgent) + '.'; touch(); break; }
      case 'toggleSale': { const s = S.sales.find((x) => x.id === +v); if (s) { s.status = s.status === 'cancelled' ? 'net' : 'cancelled'; touch(); } break; }
      case 'delSale': S.sales = S.sales.filter((x) => x.id !== +v); touch(); break;
      case 'saleField': { const s = S.sales.find((x) => x.id === +v); if (s) { const f = el.dataset.f, x = el.value; if (!x || (f === 'advanceMonths' && !(+x > 0))) delete s[f]; else s[f] = f === 'advanceMonths' ? Math.min(23, Math.floor(+x)) : x; touch(); } break; }
      case 'defaultFrom': { const s = S.sales.find((x) => x.id === +v); if (s) { if (val()) s.defaultFrom = val(); else delete s.defaultFrom; touch(); } break; }
      case 'termFrom': { const g = S.agents.find((x) => x.id === v); if (g) { if (val()) g.termFrom = val(); else delete g.termFrom; touch(); } break; }
      case 'import': {
        const lines = ($('#imp').value || '').split(/\n/).map((x) => x.trim()).filter(Boolean); let n = 0, bad = 0;
        lines.forEach((l) => { const c = l.split(/[,;\t]/).map((x) => x.trim()); if (c.length < 3 || !getCtx().org.byId[c[0]] || !/^\d{4}-\d{2}-\d{2}$/.test(c[1]) || !(+c[2] > 0)) { bad++; return; }
          S.sales.push({ id: nextSale++, agent: c[0], date: c[1], cat: c[3] || 'AP', model: 'Import', service: '', plan: 'import', planLabel: 'Import', pv: +c[2], qty: 1, type: c[4] === 'out' ? 'out' : 'sub', fresh: c[5] !== '0', status: c[6] === 'cancelled' ? 'cancelled' : 'net' }); n++; });
        ui.msg = n + ' baris diimport' + (bad ? ', ' + bad + ' baris ditolak (semak ID ejen, tarikh, PV).' : '.'); if (n) touch(); break; }
      case 'copyCsv': { const l = ['id,agent,date,cat,model,plan,pv,qty,type,fresh,status,defaultFrom'].concat(S.sales.map((s) => [s.id, s.agent, s.date, s.cat, csvEsc(s.model), csvEsc(s.planLabel || s.plan), s.pv, s.qty, s.type, s.fresh === false ? 0 : 1, s.status, s.defaultFrom || ''].join(','))); copyText(l.join('\n')); return false; }
      case 'copyPay': { const c = getCtx(), l = ['id,nama,pangkat,pv_peribadi,pv_kumpulan,tetap,berubah,jumlah'].concat(E.payroll(c, ui.month).map((x) => { const g = c.orgAt(ui.month).byId[x.id]; return [g.id, csvEsc(g.name), g.rank, Math.round(x.personal.pv), Math.round(x.group.pv), E.round2(x.totalFixed), E.round2(x.totalVar), E.round2(x.total)].join(','); })); copyText(l.join('\n')); return false; }
      case 'copyStmt': { const c = getCtx(); copyText(statementText(E.statement(c, ui.month, ui.agent), c.orgAt(ui.month).byId[ui.agent])); return false; }
      case 'reset': S.agents = []; S.sales = []; S.salesPoints = []; S.migration = []; nextSale = 1; ui.tab = 'ejen'; ui.msg = 'Semua data dikosongkan.'; touch(); break;
      case 'addAgent': {
        const name = $('#n-name').value.trim(); if (!name) { ui.msg = 'Masukkan nama ejen.'; break; }
        const rank = $('#n-rank').value, sp = $('#n-sp').value || null, id = 'N' + (S.agents.length + 1) + Math.floor(Math.random() * 90 + 10);
        S.agents.push({ id, name, rank, sponsor: sp, join: $('#n-join').value || TODAY }); ui.msg = 'Ejen ' + name + ' ditambah (' + id + ').'; touch(); break; }
      case 'delAgent': { const c = getCtx(); if (c.orgAt(ui.month).children[v].length || S.sales.some((s) => s.agent === v)) { ui.msg = 'Tidak boleh padam: ejen ada downline atau jualan.'; break; } S.agents = S.agents.filter((x) => x.id !== v); touch(); break; }
      case 'promote': { const id = $('#pr-agent').value, rank = $('#pr-rank').value, from = $('#pr-from').value; const g = S.agents.find((x) => x.id === id); if (!g || !from) break;
        g.rankHistory = (g.rankHistory || []).filter((h) => h.from !== from).concat([{ from, rank }]).sort((x, y) => (x.from < y.from ? -1 : 1)); ui.msg = g.name + ' → ' + rank + ' mulai ' + mlabel(from) + '.'; touch(); break; }
      case 'undoRank': { const g = S.agents.find((x) => x.id === v); if (g) { delete g.rankHistory; touch(); } break; }
      case 'importAgents': {
        const lines = ($('#imp-agents').value || '').split(/\n/).map((x) => x.trim()).filter(Boolean); let n = 0, bad = 0;
        lines.forEach((l) => { const c = l.split(/[,;\t]/).map((x) => x.trim()); const ok = c.length >= 5 && c[0] && c[1] && E.RANKS.includes(c[2]) && /^\d{4}-\d{2}-\d{2}$/.test(c[4]) && !S.agents.some((x) => x.id === c[0]) && (!c[3] || S.agents.some((x) => x.id === c[3]));
          if (!ok) { bad++; return; } S.agents.push({ id: c[0], name: c[1], rank: c[2], sponsor: c[3] || null, join: c[4] }); n++; });
        ui.msg = n + ' ejen diimport' + (bad ? ', ' + bad + ' baris ditolak (semak pangkat, ID duplikat, penaja belum wujud, format tarikh).' : '.'); if (n) touch(); break; }
      case 'clearAll': S.agents = []; S.sales = []; S.salesPoints = []; S.migration = []; S.demo = false; ui.msg = 'Semua data dikosongkan. Import ejen untuk bermula.'; ui.tab = 'ejen'; touch(); break;
      case 'cfg': S.config[v] = el.checked; touch(); break;
      case 'addSP': S.salesPoints.push({ id: nextId++, agent: $('#sp-agent').value, kind: $('#sp-kind').value, from: $('#sp-nfrom').value || '2026-10', rent: 0, pv: {} }); touch(); break;
      case 'delSP': S.salesPoints = S.salesPoints.filter((x) => x.id !== +v); touch(); break;
      case 'spField': { const p = S.salesPoints.find((x) => x.id === +v); if (p) { p[el.dataset.f] = el.dataset.f === 'rent' ? +val() : val(); touch(); } break; }
      case 'spPV': { const p = S.salesPoints.find((x) => x.id === +v); if (p) { p.pv = p.pv || {}; p.pv[el.dataset.m] = +val() || 0; touch(); } break; }
      case 'addMG': S.migration.push({ id: nextId++, agent: $('#mg-agent').value, mentor: $('#mg-mentor').value || null, from: $('#mg-nfrom').value || '2026-09', roadshows: {} }); touch(); break;
      case 'delMG': S.migration = S.migration.filter((x) => x.id !== +v); touch(); break;
      case 'mgField': { const p = S.migration.find((x) => x.id === +v); if (p) { p[el.dataset.f] = val(); touch(); } break; }
      case 'mgRS': { const p = S.migration.find((x) => x.id === +v); if (p) { p.roadshows = p.roadshows || {}; p.roadshows[el.dataset.m] = +val() || 0; touch(); } break; }
      default: return false;
    }
    return true;
  }
  const INPUT_ACTS = /^(saleField|month|agent|cat|model|service|date|calcAgent|sType|sFresh|fMonth|fAgent|fStatus|pfRank|rkRank|rkPeriod|rkKey|defaultFrom|termFrom|cfg|spField|spPV|mgField|mgRS)$/;
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act]'); if (!el) return;
    const a = el.dataset.act;
    if (INPUT_ACTS.test(a) || a === 'plan') { if (a !== 'plan') return; }
    if (act(el, ev) !== false) { if (a !== 'addSale' && a !== 'import' && a !== 'addAgent' && a !== 'delAgent') ui.msg = ui.msg; render(); }
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target.closest('[data-act]'); if (!el || !INPUT_ACTS.test(el.dataset.act)) return;
    if (act(el, ev) !== false) { if (/^(spField|spPV|mgField|mgRS|defaultFrom|termFrom)$/.test(el.dataset.act)) { render(); } else render(); }
  });

  function start(d) { loadUi(d); render(); }
  window.__app = { S: () => S, E };
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
})();
