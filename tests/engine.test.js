'use strict';
// Ujian pengesahan enjin terhadap contoh dalam memo. Jalankan: node tests/engine.test.js
const assert = require('assert');
const E = require('../engine.js');
let pass = 0;
const t = (name, fn) => { try { fn(); pass++; console.log('  ok  ', name); } catch (e) { console.error('  FAIL', name, '\n      ', e.message); process.exitCode = 1; } };

let sid = 0;
function sale(agent, date, pv, o) { return Object.assign({ id: ++sid, agent, date, cat: 'AP', pv, qty: 1, type: 'sub', fresh: true, status: 'net' }, o || {}); }
function mk(agents, sales, extra) { return E.prepare(Object.assign({ agents, sales, config: {}, salesPoints: [], migration: [] }, extra || {})); }
const A = (id, rank, sponsor, join, o) => Object.assign({ id, name: id, rank, sponsor: sponsor || null, join: join || '2025-01-01' }, o || {});

console.log('PV & komisyen asas');
t('Komisyen asas LM = 15% + bonus + PA (PV 12,000)', () => {
  const ctx = mk([A('a', 'LM')], [sale('a', '2026-05-10', 12000)]);
  const st = E.statement(ctx, '2026-05', 'a');
  const get = (k) => (st.fixed.find((l) => l.k === k) || {}).amount;
  assert.strictEqual(get('basic1'), 12000 * 0.15 * 0.7);
  assert.strictEqual(get('bonus'), 12000 * 0.08);
  assert.strictEqual(get('pa'), 1500);
});
t('Outright dibayar 100%, tiada ansuran', () => {
  const ctx = mk([A('a', 'LM')], [sale('a', '2026-05-10', 2040, { type: 'out' })]);
  const st = E.statement(ctx, '2026-05', 'a');
  assert.strictEqual(st.fixed.find((l) => l.k === 'basicOut').amount, 2040 * 0.15);
  assert.ok(!st.fixed.find((l) => l.k === 'basic1'));
  assert.ok(!E.statement(mk([A('a', 'LM')], [sale('a', '2026-05-10', 2040, { type: 'out' })]), '2026-06', 'a').fixed.find((l) => l.k === 'defer'));
});
t('Ansuran 30%/23 bulan, berhenti jika pelanggan default', () => {
  const s1 = sale('a', '2026-01-10', 10000);
  let ctx = mk([A('a', 'LM')], [s1, sale('a', '2026-03-05', 100)]);
  let d = E.statement(ctx, '2026-03', 'a').fixed.find((l) => l.k === 'defer');
  assert.ok(Math.abs(d.amount - 10000 * 0.15 * 0.3 / 23) < 1e-9);
  s1.defaultFrom = '2026-03';
  ctx = mk([A('a', 'LM')], [s1, sale('a', '2026-03-05', 100)]);
  assert.ok(!E.statement(ctx, '2026-03', 'a').fixed.find((l) => l.k === 'defer'));
});
t('Ansuran hangus jika ejen ditamatkan', () => {
  const ctx = mk([A('a', 'LM', null, '2025-01-01', { termFrom: '2026-03' })], [sale('a', '2026-01-10', 10000), sale('a', '2026-02-10', 100)]);
  assert.ok(!E.statement(ctx, '2026-03', 'a').fixed.find((l) => l.k === 'defer'));
});
t('Booster Water Purifier +300 PV (Okt–Dis 2026), tidak bagi unit', () => {
  const ctx = mk([A('a', 'LM')], [sale('a', '2026-10-10', 2040, { cat: 'WP' }), sale('a', '2026-09-10', 2040, { cat: 'WP' })]);
  assert.strictEqual(ctx.stats('2026-10').a.pv, 2340);
  assert.strictEqual(ctx.stats('2026-09').a.pv, 2040);
  assert.strictEqual(ctx.stats('2026-10').a.units, 1);
});
t('Kumpulan: breakaway dikecualikan', () => {
  const ag = [A('g', 'LSGM'), A('l1', 'LSM', 'g'), A('m1', 'LM', 'l1'), A('l2', 'LSM', 'l1'), A('m2', 'LM', 'l2')];
  const org = E.buildOrg(ag);
  assert.deepStrictEqual(org.members.l1.sort(), ['l1', 'm1'].sort());
  assert.deepStrictEqual(org.members.l2.sort(), ['l2', 'm2'].sort());
  assert.ok(org.members.g.includes('m2') && org.members.g.includes('l2'));
  assert.strictEqual(org.breakawayParent('l2'), 'l1');
});

console.log('LM Quarterly & Annual Bonus (simulasi memo)');
function quarterly(unitsByMonth) {   // 12 nombor unit fresh bulanan
  const sales = []; unitsByMonth.forEach((u, i) => { for (let k = 0; k < u; k++) sales.push(sale('a', '2026-' + String(i + 1).padStart(2, '0') + '-05', 100)); });
  const ctx = mk([A('a', 'LM')], sales);
  let tot = 0;
  for (let q = 3; q <= 12; q += 3) {
    const m = '2026-' + String(q).padStart(2, '0');
    const st = E.statement(ctx, m, 'a'); tot += st.vari.filter((l) => l.k === 'lmq' || l.k === 'lma').reduce((s, l) => s + l.amount, 0);
  }
  return tot;
}
t('Semua 4 suku layak = RM10,000 + RM10,000 = 20,000', () => assert.strictEqual(quarterly([9, 8, 8, 9, 8, 8, 9, 8, 8, 9, 8, 8]), 20000));
t('Mula S2, S2–S4 layak = 6,000 + 6,000 = 12,000', () => assert.strictEqual(quarterly([2, 2, 2, 9, 8, 8, 9, 8, 8, 9, 8, 8]), 12000));
t('Layak S1,S2 lalu gagal S3 = 3,000 sahaja (tahunan hangus)', () => assert.strictEqual(quarterly([9, 8, 8, 9, 8, 8, 1, 1, 1, 9, 8, 8]), 3000));
t('Suku tanpa jualan bulanan ≥5 gagal walau jumlah ≥25', () => assert.strictEqual(quarterly([9, 8, 8, 20, 2, 2, 0, 0, 0, 0, 0, 0]), 1000));

console.log('LSM Business Development Fund (contoh memo: 13,200 / 8,000 / 6,000 / 3,000)');
function lsmGroup(pvs, lms, months, sps) {
  const ag = [A('x', 'LSM')]; const sales = [];
  months.forEach((m, i) => {
    const n = lms[i], each = pvs[i] / n;
    for (let k = 0; k < n; k++) { const id = 'lm' + k; if (!ag.find((a) => a.id === id)) ag.push(A(id, 'LM', 'x')); sales.push(sale(id, m + '-10', each, { cat: 'AP' })); }
  });
  return mk(ag, sales, { salesPoints: sps || [] });
}
const ms = ['2026-09', '2026-10', '2026-11', '2026-12'];
t('BDF Sep–Dis', () => {
  const sps = [{ agent: 'x', kind: 'kiosk', from: '2026-10', pv: { '2026-10': 45000, '2026-11': 45000, '2026-12': 45000 } },
               { agent: 'x', kind: 'shop', from: '2026-11', pv: { '2026-11': 75000, '2026-12': 75000 } }];
  const ctx = lsmGroup([170000, 168000, 215000, 210000], [33, 25, 23, 19], ms, sps);
  const exp = [13200, 8000, 6000, 3000];
  ms.forEach((m, i) => { const l = E.statement(ctx, m, 'x').vari.find((x) => x.k === 'bdf'); assert.strictEqual(l && l.amount, exp[i], m); });
});

console.log('Program Migrasi LSM (contoh memo)');
t('LSM Migration Sep–Feb: 4,500 / 6,000 / 10,500 / 12,000 / 9,000 / 12,000', () => {
  const mm = ['2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02'];
  const ctx0 = lsmGroup([65000, 80000, 95000, 130000, 125000, 140000], [15, 14, 22, 25, 24, 26], mm);
  ctx0.state.migration = [{ agent: 'x', from: '2026-09', roadshows: { '2026-10': 1, '2026-12': 1 } }];
  const exp = [4500, 6000, 10500, 12000, 9000, 12000];
  mm.forEach((m, i) => {
    const st = E.statement(ctx0, m, 'x');
    const tot = st.vari.filter((l) => l.k.startsWith('mig')).reduce((s, l) => s + l.amount, 0);
    assert.strictEqual(tot, exp[i], m);
  });
});

console.log('Insentif perekrutan');
t('LGM Leadership Fund P1: 6 LM baharu = RM300; 18 = RM3,600', () => {
  for (const [n, exp] of [[6, 300], [18, 3600]]) {
    const ag = [A('g', 'LGM')], sales = [];
    for (let k = 0; k < n; k++) { ag.push(A('n' + k, 'LM', 'g', '2026-09-02')); sales.push(sale('n' + k, '2026-09-15', 1600)); }
    const ctx = mk(ag, sales);
    assert.strictEqual(E.statement(ctx, '2026-09', 'g').vari.find((l) => l.k === 'lgmF1').amount, exp);
  }
});
t('LM Recruit & Rise: 3 LM baharu (penaja & LM ≥1,500) = RM900', () => {
  const ag = [A('s', 'LM')], sales = [sale('s', '2026-10-02', 2000)];
  for (let k = 0; k < 3; k++) { ag.push(A('n' + k, 'LM', 's', '2026-10-01')); sales.push(sale('n' + k, '2026-10-12', 1500)); }
  const ctx = mk(ag, sales);
  assert.strictEqual(E.statement(ctx, '2026-10', 's').vari.find((l) => l.k === 'rr').amount, 900);
});
t('Sponsorship Bonus RM300 bagi penaja & penerima ≥5,000 PV', () => {
  const ctx = mk([A('s', 'LM'), A('e', 'LM', 's')], [sale('s', '2026-10-02', 5000), sale('e', '2026-10-03', 5200)]);
  assert.strictEqual(E.statement(ctx, '2026-10', 's').vari.find((l) => l.k === 'spons').amount, 300);
});
t('Year-End & PSF tier LM', () => {
  const ctx = mk([A('a', 'LM')], [sale('a', '2026-12-03', 10600)]);
  const v = E.statement(ctx, '2026-12', 'a').vari;
  assert.strictEqual(v.find((l) => l.k === 'ye').amount, 550);
  assert.strictEqual(v.find((l) => l.k === 'psf').amount, 500);
});

console.log('Bayaran awal, tunggakan, naik pangkat');
const instAmt = (ctx, m, id) => { const l = E.statement(ctx, m, id).fixed.find((x) => x.k === 'defer'); return l ? l.amount : 0; };
t('Bayaran awal sukarela 2 bulan: ansuran 1–2 dijamin walau default', () => {
  const u = 10000 * 0.15 * 0.3 / 23;
  const s1 = sale('a', '2026-01-10', 10000, { defaultFrom: '2026-03', advanceMonths: 2 });
  const ctx = mk([A('a', 'LM')], ['2026-02', '2026-03', '2026-04'].map((m) => sale('a', m + '-05', 0.00001)).concat([s1]));
  assert.ok(Math.abs(instAmt(ctx, '2026-03', 'a') - u) < 1e-4);                 // ansuran ke-2 dijamin
  const ctx2 = mk([A('a', 'LM')], ['2026-02', '2026-03', '2026-04'].map((m) => sale('a', m + '-05', 0.00001)).concat([s1]));
  assert.ok(Math.abs(instAmt(ctx2, '2026-04', 'a') - 0) < 1e-4);                // ke-3 tidak dibayar (default)
});
t('Tunggakan 2 bulan lalu dijelaskan: 3 ansuran dibayar serentak pada bulan penyelesaian', () => {
  const u = 10000 * 0.15 * 0.3 / 23;
  const s1 = sale('a', '2026-01-10', 10000, { arrearsFrom: '2026-03', arrearsTo: '2026-05' });
  const ctx = mk([A('a', 'LM')], ['2026-02', '2026-03', '2026-04', '2026-05'].map((m) => sale('a', m + '-05', 0.00001)).concat([s1]));
  assert.ok(instAmt(ctx, '2026-04', 'a') < 1e-4);
  assert.ok(Math.abs(instAmt(ctx, '2026-05', 'a') - 3 * u) < 1e-4);
});
t('Sejarah pangkat: LM → LSM mulai Julai guna kadar 5% atas PV kumpulan', () => {
  const ag = [A('a', 'LM', null, '2025-01-01', { rankHistory: [{ from: '2026-07', rank: 'LSM' }] }), A('d', 'LM', 'a')];
  const ctx = mk(ag, [sale('a', '2026-06-05', 1000), sale('a', '2026-07-05', 1000), sale('d', '2026-07-06', 1000)]);
  const g = (m, k) => (E.statement(ctx, m, 'a').fixed.find((x) => x.k === k) || {}).amount;
  assert.strictEqual(g('2026-06', 'basic1'), 1000 * 0.15 * 0.7);
  assert.strictEqual(g('2026-07', 'basic1'), 2000 * 0.05 * 0.7);
});
t('Kelayakan LM→LSM: 10 LM aktif, 40 jualan kumpulan, 3 bulan berturut', () => {
  const ag = [A('a', 'LM')], sales = [];
  for (let k = 0; k < 10; k++) ag.push(A('d' + k, 'LM', 'a'));
  ['2026-09', '2026-10', '2026-11'].forEach((m) => { sales.push(sale('a', m + '-03', 100)); for (let k = 0; k < 10; k++) for (let j = 0; j < 4; j++) sales.push(sale('d' + k, m + '-04', 100)); });
  const ctx = mk(ag, sales);
  const r = E.promotionCheck(ctx, 'a', '2026-11');
  assert.ok(r.eligible && r.streak === 3 && r.to === 'LSM');
  assert.ok(!E.promotionCheck(ctx, 'a', '2026-10').eligible);
});

console.log('MEMO-DST-202612-043 (pindaan)');
t('Jualan Okt 2026: baki 30% dibayar 11 bulan; jualan Sep 2026 kekal 23 bulan', () => {
  const ctx = mk([A('a', 'LM')], [sale('a', '2026-10-10', 10000), sale('a', '2026-09-10', 10000), sale('a', '2026-11-05', 100)]);
  const l = E.statement(ctx, '2026-11', 'a').fixed.find((x) => x.k === 'defer');
  const exp = 10000 * 0.15 * 0.3 / 11 + 10000 * 0.15 * 0.3 / 23;
  assert.ok(Math.abs(l.amount - exp) < 1e-9, l.amount + ' vs ' + exp);
});
t('Ansuran ke-11 dibayar, ke-12 tidak (jualan Okt 2026)', () => {
  const ms = []; for (let n = 0; n < 14; n++) ms.push(E.madd('2026-10', n));
  const ctx = mk([A('a', 'LM')], [sale('a', '2026-10-10', 10000)].concat(ms.slice(1).map((m) => sale('a', m + '-02', 0.00001))));
  const u = 10000 * 0.15 * 0.3 / 11, amt = (m) => { const l = E.statement(ctx, m, 'a').fixed.find((x) => x.k === 'defer'); return l ? l.amount : 0; };
  assert.ok(Math.abs(amt('2027-09') - u) < 1e-4);   // ansuran ke-11
  assert.ok(amt('2027-10') < 1e-4);                  // ke-12: tamat
});
t('LM Quarterly S4: tiada min 5 unit bulanan (S2–S3 masih ada)', () => {
  const mu = (u) => u.flatMap((n, i) => Array.from({ length: n }, () => sale('a', E.madd('2026-01', i) + '-05', 100)));
  // S1 25, S2 25 (8/9/8), S3 25 (8/9/8), S4 25 dengan Okt 0 unit => tetap layak blok 4
  const ctx = mk([A('a', 'LM')], mu([25, 0, 0, 8, 9, 8, 8, 9, 8, 0, 0, 25]));
  const q = E.lmQuarterly(ctx, 'a', '2026-12');
  assert.strictEqual(q.quarters[3].pay, 4000); assert.strictEqual(q.annual, 10000);
  const ctx2 = mk([A('a', 'LM')], mu([25, 0, 0, 8, 9, 8, 0, 25, 0, 0, 0, 25]));   // S3 Jul 0 unit => gagal
  assert.ok(E.lmQuarterly(ctx2, 'a', '2026-12').disq);
});

console.log('\n' + pass + ' ujian lulus' + (process.exitCode ? ' — ADA YANG GAGAL' : ''));
