/* Data CONTOH (rekaan) untuk demo — bukan data sebenar. Dijana secara deterministik. */
(function (root) {
  'use strict';
  function rng(seed) {
    return function () { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const NAMES = ['Ahmad Faiz', 'Nurul Huda', 'Mohd Hafiz', 'Siti Aisyah', 'Lim Wei Jie', 'Kavitha Nair', 'Tan Mei Ling', 'Razak Ibrahim', 'Farah Nabila', 'Syafiq Aziz',
    'Zulaikha Roslan', 'Muthu Krishnan', 'Amirul Hakim', 'Nadia Rahim', 'Chong Kok Wai', 'Hajar Salleh', 'Imran Yusof', 'Suriani Ali', 'Daniel Wong', 'Puteri Balqis',
    'Khairul Anuar', 'Wan Azlina', 'Jasmine Lee', 'Fadzil Omar', 'Rosnah Hamid', 'Arjun Singh', 'Intan Syazwani', 'Hazwan Zakaria', 'Maria Abdullah', 'Faridah Kassim',
    'Syed Danial', 'Norhayati Din', 'Ong Chee Keong', 'Aina Sofea', 'Rizal Mahmud', 'Sarah Tan', 'Hakimi Jalil', 'Leong Xin Yi', 'Shamsul Bahri', 'Nazirah Latif',
    'Ravi Chandran', 'Liyana Ahmad', 'Zainal Abidin', 'Adriana Chew', 'Mazlan Sulaiman', 'Fatin Najwa', 'Kamal Hashim', 'Yap Sook Fun', 'Haikal Rosli', 'Dina Marzuki',
    'Azlan Shah', 'Cheryl Ng', 'Firdaus Mansor', 'Qistina Mohd', 'Benjamin Yeo', 'Salmah Daud', 'Hanif Rahman', 'Elyana Roslee', 'Taufik Hidayat', 'Mei Yee',
    'Noraini Hussin', 'Zaid Karim', 'Sharifah Rina', 'Joshua Tay', 'Anis Qamarina', 'Fikri Ramli', 'Vijay Kumar', 'Balqis Nasir', 'Izzat Aiman', 'Wong Siew Lan'];

  root.makeSeed = function () {
    const r = rng(20261217);
    const agents = []; let ni = 0;
    const add = (id, rank, sponsor, join, o) => { agents.push(Object.assign({ id, name: NAMES[ni++ % NAMES.length], rank, sponsor, join }, o || {})); };
    add('G0', 'LSGM', null, '2022-03-01');
    add('G1', 'LGM', 'G0', '2023-02-01'); add('G2', 'LGM', 'G0', '2023-06-01');
    add('S1', 'LSM', 'G1', '2023-09-01'); add('S2', 'LSM', 'G1', '2024-01-01'); add('S3', 'LSM', 'G1', '2024-04-01');
    add('S4', 'LSM', 'G2', '2023-11-01'); add('S5', 'LSM', 'G2', '2024-02-01');
    add('S6', 'LSM', 'S1', '2025-03-01');                       // breakaway di bawah S1
    add('S7', 'LSM', 'G2', '2026-09-01');                       // peserta Program Migrasi (rekrut luar)
    const plan = { S1: 7, S2: 8, S3: 6, S4: 9, S5: 7, S6: 6, S7: 10, G1: 3, G2: 2, G0: 1 };
    const lmMeta = {};
    Object.keys(plan).forEach((sp) => {
      for (let i = 0; i < plan[sp]; i++) {
        const id = 'M' + (agents.filter((a) => a.rank === 'LM').length + 1);
        let join = (2024 + Math.floor(r() * 2)) + '-' + String(1 + Math.floor(r() * 12)).padStart(2, '0') + '-' + String(1 + Math.floor(r() * 27)).padStart(2, '0');
        const isNew = sp === 'S7' || (i >= plan[sp] - 2 && ['S1', 'S2', 'S4', 'S5'].includes(sp));
        if (isNew) join = (sp === 'S7' ? '2026-09-' : '2026-' + ['09', '10', '10', '11'][Math.floor(r() * 4)] + '-') + String(1 + Math.floor(r() * 12)).padStart(2, '0');
        add(id, 'LM', sp, join);
        lmMeta[id] = { f: i === 0 ? 1.7 : 0.35 + r() * 1.2 };
      }
    });
    // beberapa LM berhenti / tidak aktif
    const lms = agents.filter((a) => a.rank === 'LM' && a.join < '2026-01-01');
    lms[3].termFrom = '2026-08'; lms[11].termFrom = '2026-11';

    const cat = window.CATALOG || [];
    const subKeys = (o) => Object.keys(o.plans).filter((k) => k !== 'outright');
    const isPromoQ1 = (k) => /^(q88|off|early|special|rac)/.test(k);
    const sales = []; let sid = 0;
    const lastDay = (m) => (m === '2026-12' ? 17 : 28);
    for (let mo = 1; mo <= 12; mo++) {
      const m = '2026-' + String(mo).padStart(2, '0');
      agents.forEach((a) => {
        if (a.join > m + '-28') return;
        if (a.termFrom && a.termFrom <= m) return;
        const f = a.rank === 'LM' ? lmMeta[a.id].f : (a.rank === 'LSM' ? 0.7 : a.rank === 'LGM' ? 0.45 : 0.3);
        const season = 1 + 0.12 * Math.sin(mo);
        let n = Math.max(0, Math.round(f * 6 * season + (r() - 0.5) * 4));
        if (a.rank === 'LM' && a.join.startsWith('2026-' + m.slice(5))) n = Math.max(n, 2);
        if (a.rank === 'LM' && mo === 11 && a.id === 'M12') n = 0;       // LM 'terlepas' bulan, untuk uji syarat suku
        for (let k = 0; k < n; k++) {
          const day = 1 + Math.floor(r() * lastDay(m));
          const date = m + '-' + String(day).padStart(2, '0');
          if (date < a.join) continue;
          let o = cat[Math.floor(r() * cat.length)], type = 'sub', key;
          const out = r() < 0.08 && o.plans.outright;
          if (out) { type = 'out'; key = 'outright'; }
          else {
            let ks = subKeys(o).filter((x) => !isPromoQ1(x) || date >= '2026-12-17');
            ks = ks.filter((x) => !/^ohsem/.test(x) || date <= '2026-12-31');
            if (!ks.length) continue;
            key = ks[Math.floor(r() * ks.length)];
          }
          const p = o.plans[key];
          const s = { id: ++sid, agent: a.id, date, cat: o.cat, model: o.model, service: o.service, plan: key, planLabel: p.l, price: p.p, pv: p.pv, qty: 1, type,
            fresh: r() > 0.07, status: r() < 0.05 ? 'cancelled' : 'net' };
          if (type === 'sub' && r() < 0.03 && mo <= 8) s.defaultFrom = '2026-' + String(mo + 4).padStart(2, '0');
          sales.push(s);
        }
      });
    }
    sales.sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : x.id - y.id));
    return {
      v: 1, demo: true, agents, sales,
      salesPoints: [
        { id: 1, agent: 'S2', kind: 'kiosk', from: '2026-10', rent: 3500, pv: { '2026-10': 46000, '2026-11': 47000, '2026-12': 45500 } },
        { id: 2, agent: 'S4', kind: 'shop', from: '2026-11', rent: 6000, pv: { '2026-11': 76000, '2026-12': 80000 } }
      ],
      migration: [{ id: 1, agent: 'S7', mentor: 'G2', from: '2026-09', roadshows: { '2026-10': 1, '2026-12': 1 } }],
      config: { personalAtLM: false, sponsorshipOnce: false }
    };
  };
})(window);
