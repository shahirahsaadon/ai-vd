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
console.log('\n' + pass + ' ujian lulus' + (process.exitCode ? ' — ADA YANG GAGAL' : ''));
