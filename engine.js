/* ==========================================================================
   Enjin pengiraan PV & Komisyen — LG Subscribe (SAMPEL)
   Sumber: Price Card V012027, MEMO-DST-202609-031, MEMO-DST-202612-042,
           PV Fixed Commission Scheme V202610, MEMO Q1 Dual Festive (085/086/087)
   Tiada kebergantungan; berjalan di pelayar & Node (module.exports).
   ========================================================================== */
(function (root) {
  'use strict';

  /* ---------- Utiliti bulan ---------- */
  const mkey = (d) => d.slice(0, 7);
  const mnum = (m) => { const p = m.split('-'); return +p[0] * 12 + (+p[1] - 1); };
  const mfrom = (n) => Math.floor(n / 12) + '-' + String((n % 12) + 1).padStart(2, '0');
  const madd = (m, k) => mfrom(mnum(m) + k);
  const inRange = (m, a, b) => mnum(m) >= mnum(a) && mnum(m) <= mnum(b);
  const quarterOf = (m) => Math.floor((+m.slice(5, 7) - 1) / 3) + 1;

  const RANKS = ['LM', 'LSM', 'LGM', 'LSGM'];
  const rIdx = (r) => RANKS.indexOf(r);

  /* ---------- Jadual peraturan ---------- */
  const R = {
    /* Komisyen tetap (PV Fixed Commission Scheme V202610) */
    basicRate: { LM: 0.15, LSM: 0.05, LGM: 0.02, LSGM: 0.01 },
    lmBonus: [[22100, 0.12], [17000, 0.10], [10200, 0.08], [5100, 0.06], [0, 0.05]],      // [min PV, kadar]
    pa: {
      LM:   [[30000, 4000], [20000, 3000], [15000, 2500], [12000, 1500], [8500, 1000], [5000, 800]],
      LSM:  [[170000, 11000], [136000, 8000], [102000, 6000], [85000, 5000], [68000, 4000], [51000, 3000], [34000, 1000]],
      LGM:  [[850000, 17000], [680000, 14000], [510000, 12000], [425000, 10000], [340000, 8000], [255000, 6000], [170000, 5000], [85000, 4000]],
      LSGM: [[2550000, 18000], [2040000, 15000], [1700000, 12000], [1190000, 10000], [0, 8000]]
    },
    paActiveLM: { LSM: 10, LGM: 50, LSGM: 150 },   // < ini => bayaran 80%
    firstPct: 0.70, deferPct: 0.30, deferMonths: 23,
    deferMonthsNew: 11, deferNewFrom: '2026-10',   // MEMO-DST-202612-043: jualan bersih Okt 2026 ke atas — baki 30% dibayar 11 bulan
    /* Booster Water Purifier */
    boost: { amount: 300, from: '2026-10', to: '2026-12', cat: 'WP' },

    /* Insentif berubah (MEMO-DST-202609-031) */
    campaign: { from: '2026-09', to: '2026-12' },
    lmQuarterly: { year: 2026, minNet: 25, minMonthly: 5, perBlock: 1000, noMonthlyMinQ: [1, 4] },   // S4: min bulanan dimansuhkan (MEMO-DST-202612-043)
    sponsorship: { from: '2026-09', to: '2026-12', minPV: 5000, amount: 300 },
    recruitRise: { from: '2026-09', to: '2026-12', minPV: 1500, pay: [[4, 1500], [3, 900], [2, 500], [1, 200]] },
    psf: { from: '2026-10', to: '2027-03', joinBefore: '2026-10-01', tiers: [[15000, 1000], [7500, 500]] },
    yearEnd: { from: '2026-12', to: '2027-02', tiers: [[18000, 1050], [10500, 550], [4500, 250]] },
    salesPoint: { from: '2026-09', to: '2026-12', startupMax: 5000, maxPoints: 3, maxMonths: 12 },
    bdf: {
      from: '2026-09', to: '2026-12', minPV: 75000, minLM: 10,
      tiers: [[230000, 15000], [215000, 14000], [200000, 13000], [183000, 12000], [168000, 11000], [153000, 10000],
              [137000, 9000], [122000, 8000], [107000, 7000], [92000, 6000], [75000, 5000]],
      mult: [[31, 1.2], [21, 1.0], [16, 0.6], [10, 0.3]]
    },
    lsmMentor: { from: '2026-09', to: '2026-12', minPV: 45000, tiers: [[150000, 4000], [120000, 2500], [75000, 1500], [45000, 500]] },
    lsmGrowth: { from: '2026-09', to: '2026-12', minGroupPV: 45000, minLMPV: 1500, tiers: [[16, 7000], [11, 4000], [5, 2000]] },
    lgmFund1: { from: '2026-09', to: '2026-12', minLMPV: 1500, tiers: [[50, 500], [30, 300], [10, 200], [1, 50]], cap: 25000 },
    lgmFund2: { from: '2026-09', to: '2026-12', tiers: [[1500000, 12000], [1125000, 8000], [750000, 5000], [375000, 2000]] },
    lgmMentor: { from: '2026-09', to: '2026-12', minPV: 300000, tiers: [[450000, 4000], [375000, 3000], [300000, 2000]] },
    migration: {
      from: '2026-09', to: '2027-02', evalMonths: 6,
      LSM: [ // [minLM, minPV, bulanan, retention, roadshow, mentorship]
        [21, 90000, 6000, 3000, 2, 2500], [15, 60000, 4500, 2250, 1, 1500], [10, 30000, 3000, 1500, 1, 1000]],
      LGM: [
        [70, 300000, 20000, 10000, 2, 4500], [60, 150000, 15000, 7500, 1, 3000], [50, 75000, 10000, 5000, 1, 1500]],
      roadshowRent: 3000, roadshowMonths: 3
    },
    promo: {   // Kriteria naik pangkat (maklumat) — PV Fixed Commission Scheme V202610
      LM:  { to: 'LSM',  personal: 1, groupUnits: 40,   active: 10, activeRank: 'LM',  streak: 3 },
      LSM: { to: 'LGM',  groupUnits: 200,  active: 3,  activeRank: 'LSM', streak: 3 },
      LGM: { to: 'LSGM', groupUnits: 1000, active: 4,  activeRank: 'LGM', streak: 3 }
    },
    periodic: {
      to: '2026-12',
      LM:  { unit: 'personal', top: [[1, 'M'], [2, 'M'], [3, 'M']], min: { M: 10, Q: 40, Y: 150 }, pay: { M: [1000, 700, 500], Q: [2000, 1500, 1000], Y: [5000, 4000, 3000] } },
      LSM: { unit: 'group', min: { M: 30, Q: 100, Y: 500 }, pay: { M: [2000, 1000, 500], Q: [3000, 2000, 1000], Y: [7000, 5000, 3000] } },
      LGM: { unit: 'group', min: { M: 100, Q: 400, Y: 1500 }, pay: { M: [3000, 2000], Q: [5000, 3000], Y: [10000, 7000] } }
    }
  };

  const tierOf = (tiers, v) => { for (const t of tiers) if (v >= t[0]) return t; return null; };
  const round2 = (x) => Math.round(x * 100) / 100;

  /* ---------- Katalog / PV ---------- */
  // PV mengikut kad harga: bulanan x 17 (5+0) atau x 20 (7+0). Promosi "harga OFF" mengurangkan PV;
  // promosi % / Trade-in / Ohsem mengekalkan PV asal (nilai PV terus dari kad harga).
  function planPV(plan) { return plan.pv; }
  function saleBoost(s) {
    const b = R.boost;
    if (s.cat === b.cat && inRange(mkey(s.date), b.from, b.to)) return b.amount * (s.qty || 1);
    return 0;
  }
  const isNet = (s) => s.status !== 'cancelled';
  const salePV = (s) => (s.pv * (s.qty || 1)) + saleBoost(s);   // PV bersih termasuk booster
  const saleUnits = (s) => (s.qty || 1);
  // Bilangan ansuran baki 30%: 23 bulan sebelum Okt 2026, 11 bulan untuk jualan Okt 2026 ke atas
  const deferN = (s) => (mnum(mkey(s.date)) >= mnum(R.deferNewFrom) ? R.deferMonthsNew : R.deferMonths);

  /* ---------- Struktur organisasi ---------- */
  function buildOrg(agents) {
    const byId = {}; agents.forEach((a) => { byId[a.id] = a; });
    const children = {}; agents.forEach((a) => { children[a.id] = []; });
    agents.forEach((a) => { if (a.sponsor && children[a.sponsor]) children[a.sponsor].push(a.id); });
    // owners[a] = [a, ...pemimpin kumpulan yang a berada dalam kumpulannya]
    // Kumpulan X = X + keturunan sehingga bertemu ejen berpangkat sama/lebih tinggi (breakaway dikecualikan).
    const owners = {}, members = {};
    agents.forEach((a) => { members[a.id] = []; });
    agents.forEach((a) => {
      const list = [a.id];
      let maxBelow = rIdx(a.rank), cur = a, guard = 0;
      while (cur.sponsor && byId[cur.sponsor] && guard++ < 50) {
        const up = byId[cur.sponsor];
        if (rIdx(up.rank) > maxBelow) list.push(up.id);
        maxBelow = Math.max(maxBelow, rIdx(up.rank));
        cur = up;
      }
      owners[a.id] = list;
      list.forEach((x) => members[x].push(a.id));
    });
    // breakaway level-1: pemimpin Y berpangkat >= r yang ancestor terdekat berpangkat >= r ialah X berpangkat r
    function breakawayParent(id) {
      const a = byId[id]; let cur = a, guard = 0;
      while (cur.sponsor && byId[cur.sponsor] && guard++ < 50) {
        cur = byId[cur.sponsor];
        if (rIdx(cur.rank) >= rIdx(a.rank)) return cur.rank === a.rank ? cur.id : null;
      }
      return null;
    }
    return { agents, byId, children, owners, members, breakawayParent };
  }

  /* ---------- Konteks pengiraan ---------- */
  function prepare(state) {
    const rankAt = (a, m) => { let r = a.rank; (a.rankHistory || []).slice().sort((x, y) => (x.from < y.from ? -1 : 1)).forEach((h) => { if (h.from <= m) r = h.rank; }); return r; };
    const orgCache = {};
    function orgAt(m) {            // struktur organisasi mengikut pangkat pada bulan m
      if (!orgCache[m]) orgCache[m] = buildOrg(state.agents.map((a) => Object.assign({}, a, { rank: rankAt(a, m) })));
      return orgCache[m];
    }
    const org = orgAt('2099-12');
    const sales = state.sales;
    const byMonth = {};
    sales.forEach((s) => { const m = mkey(s.date); (byMonth[m] = byMonth[m] || []).push(s); });
    const stCache = {};
    function stats(m) {            // statistik peribadi tiap ejen untuk bulan m
      if (stCache[m]) return stCache[m];
      const st = {};
      state.agents.forEach((a) => { st[a.id] = { pv: 0, pvSub: 0, pvOut: 0, units: 0, freshPV: 0, freshUnits: 0, n: 0 }; });
      (byMonth[m] || []).forEach((s) => {
        if (!isNet(s) || !st[s.agent]) return;
        const x = st[s.agent], pv = salePV(s), u = saleUnits(s);
        x.pv += pv; x.units += u; x.n += 1;
        if (s.type === 'out') x.pvOut += pv; else x.pvSub += pv;
        if (s.fresh !== false) { x.freshPV += pv; x.freshUnits += u; }
      });
      stCache[m] = st; return st;
    }
    const gCache = {};
    function group(m, id) {        // statistik kumpulan (termasuk sendiri)
      const k = m + '|' + id; if (gCache[k]) return gCache[k];
      const st = stats(m); let pv = 0, units = 0, activeLM = 0;
      const og = orgAt(m);
      og.members[id].forEach((x) => {
        pv += st[x].pv; units += st[x].units;
        if (og.byId[x].rank === 'LM' && st[x].n > 0) activeLM++;
      });
      return (gCache[k] = { pv, units, activeLM });
    }
    function activeWithin12(m, id) {   // ada jualan bersih dalam 12 bulan (termasuk bulan semasa)
      const og = orgAt(m), a = og.byId[id], n = mnum(m);
      for (let i = 0; i < 12; i++) {
        const mm = mfrom(n - i), st = stats(mm);
        if (a.rank === 'LM') { if (st[id].n > 0) return true; }
        else if (og.members[id].some((x) => st[x].n > 0)) return true;
      }
      return false;
    }
    return { state, org, orgAt, rankAt, byMonth, stats, group, activeWithin12, months: Object.keys(byMonth).sort() };
  }

  /* ---------- Komisyen tetap ---------- */
  function lmBonusRate(pv) { return tierOf(R.lmBonus, pv)[1]; }

  function paFor(ctx, m, id) {
    const a = ctx.orgAt(m).byId[id], st = ctx.stats(m);
    const basis = a.rank === 'LM' ? st[id].pv : ctx.group(m, id).pv;
    const t = (a.rank === 'LSGM' && !(basis > 0)) ? null : tierOf(R.pa[a.rank], basis);   // LSGM wajib aktif berjualan: tiada PV kumpulan = tiada elaun
    if (!t) return { amount: 0, basis, pct: 1 };
    let pct = 1;
    if (a.rank !== 'LM') { const act = ctx.group(m, id).activeLM; if (act < R.paActiveLM[a.rank]) pct = 0.8; }
    return { amount: t[1] * pct, gross: t[1], basis, pct, tier: t[0] };
  }

  // Asas komisyen bagi satu jualan kepada satu pemilik kumpulan
  function basicRateFor(ctx, ownerId, sale) {
    const o = ctx.orgAt(mkey(sale.date)).byId[ownerId];
    if (ownerId === sale.agent && o.rank !== 'LM' && ctx.state.config.personalAtLM) return R.basicRate.LM;
    return R.basicRate[o.rank];
  }
  // Bulan (nombor) ansuran ke-j yang matang pada bulan d benar-benar dibayar; null = tidak dibayar.
  //  - Bayaran awal sukarela pelanggan (advanceMonths): j pertama dijamin, dibayar mengikut jadual.
  //  - Tunggakan ≤3 bulan (arrearsFrom..arrearsTo) kemudian dijelaskan: ansuran ditunda dan dibayar serentak pada arrearsTo.
  //  - Default (defaultFrom, tunggakan ≥4 bulan): baki 30% tidak dibayar lagi.
  function payMonth(s, j, d) {
    if (j <= (s.advanceMonths || 0)) return d;
    if (s.defaultFrom && mnum(s.defaultFrom) <= d) return null;
    if (s.arrearsFrom && d >= mnum(s.arrearsFrom)) {
      if (!s.arrearsTo) return null;
      const len = mnum(s.arrearsTo) - mnum(s.arrearsFrom);
      if (len > 3) return null;
      return d < mnum(s.arrearsTo) ? mnum(s.arrearsTo) : d;
    }
    return d;
  }

  function fixedCommission(ctx, m, id) {
    const org = ctx.orgAt(m), a = org.byId[id], st = ctx.stats(m), cfg = ctx.state.config;
    const lines = [];
    const sales = (ctx.byMonth[m] || []).filter((s) => isNet(s) && org.owners[s.agent] && org.owners[s.agent].includes(id));
    // --- Komisyen asas (bulan ini)
    let basicSub = 0, basicOut = 0, ownPVsub = 0, ownPVout = 0;
    sales.forEach((s) => {
      const pv = salePV(s), v = pv * basicRateFor(ctx, id, s);
      if (s.type === 'out') basicOut += v; else basicSub += v;
      if (s.type === 'out') ownPVout += pv; else ownPVsub += pv;
    });
    if (basicSub > 0) {
      lines.push({ k: 'basic1', label: 'Komisyen Asas — bayaran pertama (Langganan 70%)', amount: basicSub * R.firstPct,
        detail: 'PV langganan ' + fmt(ownPVsub) + ' × kadar asas ' + (R.basicRate[a.rank] * 100) + '% = RM' + fmt2(basicSub) + ' → 70%' });
    }
    if (basicOut > 0) lines.push({ k: 'basicOut', label: 'Komisyen Asas — Outright (100%, tiada tangguh)', amount: basicOut,
      detail: 'PV outright ' + fmt(ownPVout) + ' × ' + (R.basicRate[a.rank] * 100) + '%' });
    // --- Bonus komisyen LM
    if (a.rank === 'LM' && st[id].pv > 0) {
      const rate = lmBonusRate(st[id].pv), v = st[id].pv * rate;
      lines.push({ k: 'bonus', label: 'Komisyen Bonus LM', amount: v, detail: 'PV peribadi ' + fmt(st[id].pv) + ' → kadar ' + (rate * 100) + '%' });
    }
    // --- Performance Allowance
    const pa = paFor(ctx, m, id);
    if (pa.amount > 0) lines.push({ k: 'pa', label: 'Performance Allowance (' + (a.rank === 'LM' ? 'PV peribadi' : 'PV kumpulan') + ' ' + fmt(pa.basis) + ')',
      amount: pa.amount, detail: pa.pct < 1 ? 'RM' + fmt(pa.gross) + ' × 80% (LM aktif kurang daripada ' + R.paActiveLM[a.rank] + ')' : 'Tier ≥ ' + fmt(pa.tier) + ' PV' });
    // --- Ansuran tertangguh 30% (23 bulan) — T&C slaid "Remaining 30% Basic Commission"
    const n = mnum(m);
    let inst = 0, instCount = 0, withheld = 0, catchup = 0, secured = 0;
    if (!(a.termFrom && mnum(a.termFrom) <= n)) {
      const activeNow = ctx.activeWithin12(m, id);
      for (let k = 1; k <= R.deferMonths + 3; k++) {
        const sm = mfrom(n - k), og = ctx.orgAt(sm);
        (ctx.byMonth[sm] || []).forEach((s) => {
          if (!isNet(s) || s.type === 'out') return;
          if (!og.owners[s.agent] || !og.owners[s.agent].includes(id)) return;
          const dn = deferN(s), unit = salePV(s) * basicRateFor(ctx, id, s) * R.deferPct / dn;
          for (let j = 1; j <= dn; j++) {
            const d = mnum(sm) + j;
            if (d > n || d < n - 3) continue;            // hanya ansuran matang dalam 4 bulan terakhir (untuk catch-up)
            const p = payMonth(s, j, d);
            if (p === n) {
              if (!activeNow) withheld += unit;
              else { inst += unit; instCount++; if (d < n) catchup++; if (j <= (s.advanceMonths || 0)) secured++; }
            } else if (d === n && p === null) withheld += unit;
          }
        });
      }
    }
    if (inst > 0) lines.push({ k: 'defer', label: 'Ansuran Komisyen Asas tertangguh (baki 30%: 23 bulan / 11 bulan untuk jualan ≥ Okt 2026)', amount: inst,
      detail: instCount + ' ansuran jualan bulan terdahulu' + (catchup ? ' · ' + catchup + ' ansuran tunggakan dibayar serentak (pelanggan menjelaskan)' : '') + (secured ? ' · ' + secured + ' dijamin bayaran awal sukarela' : '') });
    if (withheld > 0) lines.push({ k: 'withheld', label: 'Ansuran ditahan (ejen tidak aktif / pelanggan default / tunggakan)', amount: 0, info: true, detail: 'RM' + fmt2(withheld) + ' tidak dibayar bulan ini' });
    return lines;
  }

  /* ---------- Insentif berubah ---------- */
  function lmQuarterly(ctx, id, upTo) {   // state machine suku tahunan & bonus tahunan
    const Q = R.lmQuarterly, res = []; let started = false, disq = false, blocks = 0, annual = 0;
    for (let q = 1; q <= 4; q++) {
      const ms = [0, 1, 2].map((i) => Q.year + '-' + String(q * 3 - 2 + i).padStart(2, '0'));
      if (mnum(ms[0]) > mnum(upTo)) break;
      const complete = mnum(ms[2]) <= mnum(upTo);
      const u = ms.map((mm) => ctx.stats(mm)[id].freshUnits);
      const qNet = u.reduce((x, y) => x + y, 0);
      const monthlyOK = Q.noMonthlyMinQ.includes(q) ? true : u.every((x) => x >= Q.minMonthly);
      const r = { q, units: u, qNet, complete, pay: 0, status: '' };
      if (disq) { r.status = 'Hilang kelayakan'; }
      else if (qNet >= Q.minNet && monthlyOK) { started = true; blocks++; r.pay = blocks * Q.perBlock; annual += r.pay; r.status = 'Layak blok ' + blocks; }
      else if (started) { disq = true; annual = 0; r.status = 'Gagal — hilang kelayakan, bonus tahunan hangus'; }
      else { r.status = q === 1 ? 'Belum layak (' + qNet + '/' + Q.minNet + ')' : 'Belum bermula'; }
      res.push(r);
    }
    return { quarters: res, started, disq, annual: (started && !disq) ? annual : 0 };
  }

  function sumPVs(ctx, m, ids) { const st = ctx.stats(m); return ids.reduce((s, x) => s + st[x].pv, 0); }

  function newLMs(ctx, from, to) {   // LM baharu yang menyertai tempoh kempen
    return ctx.state.agents.filter((a) => a.rank === 'LM' && a.join >= from + '-01' && mkey(a.join) <= to);
  }
  // Bulan pengaktifan pertama LM baharu (PV >= minPV); jika perlu, penaja juga >= minPV
  function activationMonth(ctx, a, minPV, needSponsor, to) {
    for (let n = mnum(mkey(a.join)); n <= mnum(to); n++) {
      const m = mfrom(n), st = ctx.stats(m);
      if (st[a.id].pv >= minPV && (!needSponsor || (a.sponsor && st[a.sponsor] && st[a.sponsor].pv >= minPV))) return m;
    }
    return null;
  }

  function migrationFor(ctx, id) {   // keputusan bulanan program migrasi
    const e = (ctx.state.migration || []).find((x) => x.agent === id);
    if (!e) return null;
    const a = ctx.orgAt(e.from).byId[id], table = R.migration[a.rank === 'LGM' ? 'LGM' : 'LSM'];
    const months = [], launches = Object.assign({}, e.roadshows || {});
    for (let i = 0; i < R.migration.evalMonths; i++) months.push(madd(e.from, i));
    const rows = months.map((m, i) => {
      const g = ctx.group(m, id);
      const tLM = table.findIndex((t) => g.activeLM >= t[0]), tPV = table.findIndex((t) => g.pv >= t[1]);
      const ti = (tLM < 0 || tPV < 0) ? -1 : Math.max(tLM, tPV);   // tier terendah (indeks lebih besar = tier lebih rendah)
      return { m, i, activeLM: g.activeLM, pv: g.pv, tier: ti };
    });
    return { entry: e, rows, table, launches };
  }

  function roadshowActive(launches, m) {
    let c = 0;
    Object.keys(launches).forEach((lm) => {
      const d = mnum(m) - mnum(lm);
      if (d >= 0 && d < R.migration.roadshowMonths) c += (launches[lm] || 0);
    });
    return c;
  }

  function periodRanking(ctx, rank, period, key) {   // senarai kedudukan unit untuk cabaran berkala
    const conf = R.periodic[rank];
    const ms = [];
    if (period === 'M') ms.push(key);
    else if (period === 'Q') { const y = key.slice(0, 4), q = +key.slice(6); for (let i = 0; i < 3; i++) ms.push(y + '-' + String(q * 3 - 2 + i).padStart(2, '0')); }
    else { for (let i = 1; i <= 12; i++) ms.push(key + '-' + String(i).padStart(2, '0')); }
    const list = ctx.orgAt(ms[ms.length - 1]).agents.filter((a) => a.rank === rank && !(a.termFrom && mnum(a.termFrom) <= mnum(ms[ms.length - 1]))).map((a) => {
      let units = 0, pv = 0;
      ms.forEach((m) => {
        if (conf.unit === 'personal') { const x = ctx.stats(m)[a.id]; units += x.units; pv += x.pv; }
        else { const g = ctx.group(m, a.id); units += g.units; pv += g.pv; }
      });
      return { id: a.id, units, pv };
    }).filter((x) => x.units >= conf.min[period]);
    list.sort((x, y) => (y.units - x.units) || (y.pv - x.pv));
    return list.slice(0, conf.pay[period].length).map((x, i) => Object.assign(x, { pos: i + 1, amount: conf.pay[period][i] }));
  }

  function variableIncentives(ctx, m, id) {
    const org = ctx.orgAt(m), a = org.byId[id], st = ctx.stats(m), lines = [], cfg = ctx.state.config, n = mnum(m);
    const g = ctx.group(m, id);
    const add = (code, label, amount, detail, extra) => lines.push(Object.assign({ k: code, label, amount, detail }, extra || {}));
    const isCamp = inRange(m, R.campaign.from, R.campaign.to);
    const retired = a.termFrom && mnum(a.termFrom) <= n;
    if (retired) return lines;

    if (a.rank === 'LM') {
      /* 1. Bonus suku tahunan & tahunan */
      if (R.lmQuarterly.year === +m.slice(0, 4)) {
        const qr = lmQuarterly(ctx, id, m), lastMonthOfQ = (+m.slice(5, 7)) % 3 === 0;
        const cur = qr.quarters[qr.quarters.length - 1];
        if (cur && lastMonthOfQ && cur.pay > 0) add('lmq', 'LM Quarterly Bonus (S' + cur.q + ')', cur.pay, 'Unit fresh bersih suku ini ' + cur.qNet + ' (min 25) — ' + cur.status);
        if (m.slice(5) === '12' && qr.annual > 0) add('lma', 'LM Annual Bonus 2026', qr.annual, 'Semua suku layak berturut-turut tanpa gagal');
      }
      /* 2. Sponsorship bonus */
      if (isCamp && st[id].pv >= R.sponsorship.minPV) {
        org.children[id].forEach((cid) => {
          const c = org.byId[cid];
          if (c.rank !== 'LM' || st[cid].pv < R.sponsorship.minPV) return;
          if (cfg.sponsorshipOnce) {      // sekali sahaja bagi setiap penerima
            for (let k = mnum(R.sponsorship.from); k < n; k++) { const mm = mfrom(k), s2 = ctx.stats(mm); if (s2[id].pv >= R.sponsorship.minPV && s2[cid].pv >= R.sponsorship.minPV) return; }
          }
          add('spons', 'LM Sponsorship Bonus — ' + c.name, R.sponsorship.amount, 'Penaja & penerima ≥ ' + fmt(R.sponsorship.minPV) + ' PV bersih');
        });
      }
      /* 3. Recruit & Rise */
      if (isCamp) {
        const cnt = newLMs(ctx, R.campaign.from, R.campaign.to).filter((x) => x.sponsor === id && activationMonth(ctx, x, R.recruitRise.minPV, true, R.campaign.to) === m);
        if (cnt.length) {
          const t = tierOf(R.recruitRise.pay, cnt.length);
          add('rr', 'LM Recruit & Rise (' + cnt.length + ' LM baharu aktif)', t[1], cnt.map((x) => x.name).join(', '));
        }
      }
      /* 4. Performance Support Fund */
      if (inRange(m, R.psf.from, R.psf.to) && a.join < R.psf.joinBefore) {
        const t = tierOf(R.psf.tiers, st[id].pv);
        if (t) add('psf', 'LM Performance Support Fund', t[1], 'PV bersih ' + fmt(st[id].pv));
      }
      /* 6. Year-End Incentive */
      if (inRange(m, R.yearEnd.from, R.yearEnd.to)) {
        const t = tierOf(R.yearEnd.tiers, st[id].freshPV);
        if (t) add('ye', '2026 Special Year-End Incentive', t[1], 'PV fresh bersih ' + fmt(st[id].freshPV));
      }
    }

    if (a.rank === 'LSM') {
      /* 7. Sales Point */
      const sps = (ctx.state.salesPoints || []).filter((p) => p.agent === id).slice(0, R.salesPoint.maxPoints);
      let deduct = 0;
      sps.forEach((p, idx) => {
        if (p.from === m && p.rent) add('sp0', 'Dana permulaan Sales Point #' + (idx + 1), Math.min(p.rent, R.salesPoint.startupMax), 'Sewa 1 bulan (maks RM5,000), tanpa tolak PV');
        if (!inRange(m, R.salesPoint.from, R.salesPoint.to) || mnum(m) < mnum(p.from) || mnum(m) >= mnum(p.from) + R.salesPoint.maxMonths) return;
        const pv = (p.pv && p.pv[m]) || 0; let pay = 0, ded = 0;
        if (p.kind === 'kiosk') { if (pv >= 75000) { pay = 5000; ded = 75000; } else if (pv >= 45000) { pay = 3000; ded = 45000; } }
        else if (pv >= 75000) { pay = 5000; ded = 75000; }
        if (pay) { deduct += ded; add('sp', (p.kind === 'kiosk' ? 'Sokongan sewa Kiosk' : 'Sokongan sewa Kedai/Store') + ' #' + (idx + 1), pay, 'PV sales point ' + fmt(pv) + ' → tolak ' + fmt(ded) + ' PV daripada PV kumpulan'); }
      });
      /* 8. BDF */
      if (isCamp && g.pv >= R.bdf.minPV && g.activeLM >= R.bdf.minLM) {
        const adj = g.pv - deduct, t = tierOf(R.bdf.tiers, adj), mu = tierOf(R.bdf.mult, g.activeLM);
        if (t && mu) add('bdf', 'LSM Business Development Fund', t[1] * mu[1], 'PV terlaras ' + fmt(adj) + (deduct ? ' (PV kumpulan ' + fmt(g.pv) + ' − ' + fmt(deduct) + ')' : '') + ' → RM' + fmt(t[1]) + ' × ' + (mu[1] * 100) + '% (' + g.activeLM + ' LM aktif)');
      }
      /* 9. Mentorship */
      if (isCamp && g.pv >= R.lsmMentor.minPV) {
        org.agents.filter((y) => y.rank === 'LSM' && org.breakawayParent(y.id) === id).forEach((y) => {
          const gy = ctx.group(m, y.id);
          if (gy.pv < R.lsmMentor.minPV) return;
          const t = tierOf(R.lsmMentor.tiers, Math.min(g.pv, gy.pv));
          if (t) add('lsmM', 'LSM Mentorship — ' + y.name, t[1], 'PV terendah antara dua kumpulan: ' + fmt(Math.min(g.pv, gy.pv)));
        });
      }
      /* 10. Growth */
      if (isCamp && g.pv >= R.lsmGrowth.minGroupPV) {
        const cnt = newLMs(ctx, R.campaign.from, R.campaign.to).filter((x) => org.members[id].includes(x.id) && activationMonth(ctx, x, R.lsmGrowth.minLMPV, false, R.campaign.to) === m);
        const t = tierOf(R.lsmGrowth.tiers, cnt.length);
        if (t) add('lsmG', 'LSM Growth Incentive (' + cnt.length + ' LM baharu aktif)', t[1], 'PV kumpulan ' + fmt(g.pv));
      }
    }

    if (a.rank === 'LGM') {
      if (isCamp) {
        const cnt = newLMs(ctx, R.campaign.from, R.campaign.to).filter((x) => org.members[id].includes(x.id) && activationMonth(ctx, x, R.lgmFund1.minLMPV, false, R.campaign.to) === m);
        const t = tierOf(R.lgmFund1.tiers, cnt.length);
        if (t) add('lgmF1', 'LGM Leadership Fund Bahagian 1 (' + cnt.length + ' LM baharu × RM' + t[1] + ')', Math.min(cnt.length * t[1], R.lgmFund1.cap), 'LM baharu aktif ≥ ' + fmt(R.lgmFund1.minLMPV) + ' PV');
        const t2 = tierOf(R.lgmFund2.tiers, g.pv);
        if (t2) add('lgmF2', 'LGM Leadership Fund Bahagian 2', t2[1], 'PV kumpulan ' + fmt(g.pv));
        if (g.pv >= R.lgmMentor.minPV) {
          org.agents.filter((y) => y.rank === 'LGM' && org.breakawayParent(y.id) === id).forEach((y) => {
            const gy = ctx.group(m, y.id); if (gy.pv < R.lgmMentor.minPV) return;
            const t3 = tierOf(R.lgmMentor.tiers, Math.min(g.pv, gy.pv));
            if (t3) add('lgmM', 'LGM Mentorship — ' + y.name, t3[1], 'PV terendah antara dua kumpulan: ' + fmt(Math.min(g.pv, gy.pv)));
          });
        }
      }
    }

    /* 11/16. Program Migrasi — peserta & mentor */
    if (a.rank === 'LSM' || a.rank === 'LGM') {
      const mg = migrationFor(ctx, id);
      if (mg) {
        const row = mg.rows.find((r) => r.m === m);
        if (row && row.tier >= 0) {
          const t = mg.table[row.tier];
          add('mig', 'Migration Program — Insentif Bulanan (tier ' + (mg.table.length - row.tier) + ')', t[2], row.activeLM + ' LM aktif, PV ' + fmt(row.pv) + ' — tier mengikut kriteria terendah');
          const ent = t[4], act = Math.min(roadshowActive(mg.launches, m), ent);
          if (act > 0) add('migR', 'Migration — Sokongan Sewa Roadshow (' + act + ' aktif)', act * R.migration.roadshowRent, 'Hak ' + ent + ' roadshow; RM3,000 / roadshow / bulan, maks 3 bulan setiap roadshow');
        }
        if (row && (row.i + 1) % 3 === 0) {   // hujung suku penilaian
          const qrows = mg.rows.slice(row.i - 2, row.i + 1);
          if (qrows.every((r) => r.tier >= 0)) { const low = Math.max.apply(null, qrows.map((r) => r.tier)); add('migQ', 'Migration — Quarterly Retention Bonus', mg.table[low][3], 'Tier terendah dalam suku: ' + (mg.table.length - low)); }
        }
      }
      // mentor (LSM/LGM sedia ada yang menaja peserta)
      (ctx.state.migration || []).filter((e) => e.mentor === id).forEach((e) => {
        const mg2 = migrationFor(ctx, e.agent); if (!mg2) return;
        const row = mg2.rows.find((r) => r.m === m);
        if (row && row.tier >= 0) add('migM', 'Migration — Insentif Mentorship (' + org.byId[e.agent].name + ')', mg2.table[row.tier][5], 'Tier peserta bulan ini');
      });
    }

    /* 5/12/17. Cabaran berkala (unit) */
    if (R.periodic[a.rank] && mnum(m) <= mnum(R.periodic.to)) {
      const conf = R.periodic[a.rank], lab = { M: 'Bulanan', Q: 'Suku Tahunan', Y: 'Tahunan' };
      const checks = [['M', m]];
      if (+m.slice(5, 7) % 3 === 0) checks.push(['Q', m.slice(0, 4) + '-Q' + quarterOf(m)]);
      if (m.slice(5) === '12') checks.push(['Y', m.slice(0, 4)]);
      checks.forEach((c) => {
        const r = periodRanking(ctx, a.rank, c[0], c[1]).find((x) => x.id === id);
        if (r) add('per' + c[0], a.rank + ' Periodic Challenge ' + lab[c[0]] + ' — Kedudukan #' + r.pos, r.amount, fmt(r.units) + ' unit (min ' + conf.min[c[0]] + ')');
      });
    }
    return lines;
  }


  /* ---------- Kelayakan naik pangkat (maklumat; kelulusan akhir melalui temu duga) ---------- */
  function promoMonth(ctx, m, id) {
    const org = ctx.orgAt(m), a = org.byId[id], P = R.promo[a.rank];
    if (!P) return null;
    const st = ctx.stats(m), desc = [];
    (function w(x) { org.children[x].forEach((c) => { desc.push(c); w(c); }); })(id);
    const dUnits = desc.reduce((t, x) => t + st[x].units, 0);
    const rows = [];
    if (P.personal) rows.push({ label: 'Jualan peribadi bulanan', value: st[id].n, need: P.personal });
    if (a.rank === 'LM') rows.push({ label: 'Jualan bersih kumpulan (penaja terus & downline)', value: dUnits, need: P.groupUnits });
    else rows.push({ label: 'Jualan bersih kumpulan', value: dUnits + st[id].units, need: P.groupUnits });
    let act;
    if (a.rank === 'LM') act = org.children[id].filter((c) => org.byId[c].rank === 'LM' && st[c].n > 0).length;
    else act = desc.filter((x) => org.byId[x].rank === P.activeRank && org.breakawayParent(x) === id && ctx.group(m, x).units > 0).length;
    rows.push({ label: P.activeRank + ' aktif (penaja terus' + (a.rank === 'LM' ? '' : ' / breakaway level-1') + ')', value: act, need: P.active });
    rows.forEach((r) => { r.ok = r.value >= r.need; });
    return { to: P.to, rows, ok: rows.every((r) => r.ok) };
  }
  function promotionCheck(ctx, id, m) {
    const cur = promoMonth(ctx, m, id);
    if (!cur) return null;
    let streak = 0;
    for (let i = 0; i < 3; i++) { const r = promoMonth(ctx, madd(m, -i), id); if (r && r.ok) streak++; else break; }
    return Object.assign(cur, { streak, need: 3, eligible: streak >= 3 });
  }

  /* ---------- Penyata bulanan ---------- */
  function statement(ctx, m, id) {
    const fixed = fixedCommission(ctx, m, id), vari = variableIncentives(ctx, m, id);
    const tf = fixed.reduce((s, l) => s + (l.info ? 0 : l.amount), 0), tv = vari.reduce((s, l) => s + l.amount, 0);
    const st = ctx.stats(m)[id], g = ctx.group(m, id);
    return { id, month: m, fixed, vari, totalFixed: tf, totalVar: tv, total: tf + tv, personal: st, group: g };
  }
  function payroll(ctx, m) {
    return ctx.state.agents.map((a) => statement(ctx, m, a.id));
  }

  /* ---------- Format ---------- */
  function fmt(x) { return Math.round(x).toLocaleString('en-US'); }
  function fmt2(x) { return (Math.round(x * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  const API = {
    R, RANKS, rIdx, mkey, mnum, mfrom, madd, inRange, quarterOf, tierOf, round2,
    isNet, salePV, saleBoost, saleUnits, deferN, planPV, buildOrg, prepare, fixedCommission, variableIncentives, statement, payroll,
    lmQuarterly, periodRanking, promotionCheck, migrationFor, roadshowActive, newLMs, activationMonth, paFor, lmBonusRate, fmt, fmt2
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.Engine = API;
})(typeof window !== 'undefined' ? window : globalThis);
