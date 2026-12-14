// Monte Carlo check of the error bars. Every condition is run with many random seeds; z = error / shown 1-sigma.
// A condition passes when the RMS of z is between 0.8 and 1.25 for every reported quantity and nothing is missed
// or reported that is not there.
//
//   node test/mc.js                      all groups, 50 seeds
//   node test/mc.js pass amb --seeds 60  only some groups (pass, amb, ref, weak)
//   node test/mc.js --dsp other/dsp.js   test another copy of the engine
//   node test/mc.js --json out.json      also write the numbers (used for the README table)
'use strict';
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const path = require('path'), os = require('os');
const TAU = 2 * Math.PI, FS = 48000;

// ---------------- conditions ----------------
// pass: a sound passing on a straight line (tracker + PassWatch every 0.5 s, as the page runs it); 3 passes a seed
// amb:  an ambulance siren (Siren + SirenWatch every 0.5 s); 3 vehicles a seed, each with its own siren
// ref:  approach / recede after a reference measured at rest (first 3 s); every trace point is a sample
// weak: weak spots inherited from Tuner-v2: a wobbling source, a second steady sound, sounds that are not the source
const C = [
  { id: 'p54', g: 'pass', label: 'すれ違い 54 km/h・5 m・400 Hz×8・SNR 20', p: { F0: 400, nh: 8, snr: 20, v: 15, d: 5, period: 12 } },
  { id: 'p100', g: 'pass', label: 'すれ違い 100 km/h・8 m・500 Hz×6・SNR 20', p: { F0: 500, nh: 6, snr: 20, v: 27.8, d: 8, period: 14 } },
  { id: 'pbike', g: 'pass', label: 'すれ違い 自転車 14.4 km/h・2 m・800 Hz×4', p: { F0: 800, nh: 4, snr: 20, v: 4, d: 2, period: 14 } },
  { id: 'pground', g: 'pass', label: 'すれ違い 54 km/h・地面の反射あり', p: { F0: 400, nh: 8, snr: 20, v: 15, d: 5, period: 12, ground: 0.6 } },
  { id: 'astd', g: 'amb', label: '救急車 50 km/h・6 m・標準のサイレン・SNR 25', p: { v: 50 / 3.6, d: 6, vary: 0, snr: 25, period: 18 } },
  { id: 'avary', g: 'amb', label: '救急車 50 km/h・車ごとに大きく違うサイレン・SNR 15', p: { v: 50 / 3.6, d: 6, vary: 2, snr: 15, period: 18 } },
  { id: 'aslow', g: 'amb', label: '救急車 40 km/h で減速中・ウー音あり', p: { v: 40 / 3.6, d: 8, vary: 1, snr: 20, period: 18, a: -1.5, wail: true } },
  { id: 'aecho', g: 'amb', label: '救急車 80 km/h・12 m・地面の反射あり', p: { v: 80 / 3.6, d: 12, vary: 1, snr: 20, period: 18, ground: 0.5 } },
  { id: 'ajit', g: 'amb', label: '救急車 1 音ごとに高さが 0.05% ばらつく', p: { v: 50 / 3.6, d: 6, vary: 1, snr: 25, period: 18, jit: 0.0005 } },
  { id: 'awall', g: 'amb', label: '救急車 道の向こう 10 m の壁で強く反射', p: { v: 50 / 3.6, d: 6, vary: 1, snr: 25, period: 18, wall: 0.9, wallAt: 10 } },
  { id: 'rosc', g: 'ref', label: '近づく・遠ざかる 手で往復 1 kHz×4・SNR 30', p: { F0: 1000, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3 } },
  { id: 'rosco', g: 'ref', label: '近づく・遠ざかる 手で往復（マイクが動く）', p: { F0: 1000, nh: 4, snr: 30, mover: 'obs', motion: 'osc', A: 0.5, P: 3 } },
  { id: 'rwalk', g: 'ref', label: '近づく・遠ざかる 歩いて往復 2 kHz 正弦波・+40 ppm', p: { F0: 2000, nh: 1, snr: 20, mover: 'obs', motion: 'shuttle', vmax: 1.4, L: 2, ppm: 40 } },
  { id: 'rrun', g: 'ref', label: '近づく・遠ざかる 走って往復 440 Hz×12・SNR 10', p: { F0: 440, nh: 12, snr: 10, mover: 'src', motion: 'shuttle', vmax: 3, L: 3, R0: 6 } },
  { id: 'rrun0', g: 'ref', label: '近づく・遠ざかる 走って往復・SNR 0', p: { F0: 440, nh: 12, snr: 0, mover: 'src', motion: 'shuttle', vmax: 3, L: 3, R0: 6 } },
  { id: 'rswing', g: 'ref', label: '近づく・遠ざかる 大きく振る 300 Hz×16・SNR 10', p: { F0: 300, nh: 16, snr: 10, mover: 'obs', motion: 'osc', A: 1.2, P: 1.6, R0: 4 } },
  { id: 'r4k', g: 'ref', label: '近づく・遠ざかる 4 kHz×2・SNR 0', p: { F0: 4000, nh: 2, snr: 0, mover: 'src', motion: 'osc', A: 0.2, P: 1.5 } },
  { id: 'r600', g: 'ref', label: '近づく・遠ざかる 雑音が強い 600 Hz×8・SNR −5', p: { F0: 600, nh: 8, snr: -5, mover: 'obs', motion: 'osc', A: 0.3, P: 2 } },
  { id: 'wfm', g: 'weak', kind: 'pass', label: '弱点 すれ違い 音源の高さが揺れる（±0.3%・5 Hz）', p: { F0: 400, nh: 8, snr: 20, v: 15, d: 5, period: 12, fm: { dep: 0.003, rate: 5 } } },
  { id: 'wtone', g: 'weak', kind: 'pass', label: '弱点 すれ違い 近くに別の一定の音（+12 Hz、−10 dB）', p: { F0: 400, nh: 8, snr: 20, v: 15, d: 5, period: 12, other: { df: 12, db: -10 } } },
  { id: 'wreffm', g: 'weak', kind: 'ref', label: '弱点 近づく・遠ざかる 音源の高さが揺れる（±0.3%・5 Hz）', p: { F0: 1000, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3, fm: { dep: 0.003, rate: 5 } } },
  { id: 'wghost', g: 'weak', kind: 'ghost', label: '弱点 近づく・遠ざかる 音が止まったあと・手拍子・話し声', p: { F0: 1000, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3 } },
];

// ---------------- signals ----------------
function mods(DP, g, p, seed) {   // wobble of the source's pitch (phase offset in cycles of the fundamental, at source time)
  const R = DP.rng(seed * 101 + 7);
  if (p.fm) { const ph0 = R(); return te => -p.fm.dep / (TAU * p.fm.rate) * Math.cos(TAU * (p.fm.rate * te + ph0)); }
  return null;
}
function passGen(DP, p, seed, c) {
  const g = new DP.PassGen(FS, Object.assign({ c, seed: seed * 17 + 3, mover: 'src' }, p)), m = mods(DP, g, p, seed), o = p.other;
  if (!m && !o) return g;
  const P = g.p, F = P.F0, parts = g.parts, nr = g.nr, sc = g.sc;
  const oth = o ? { f: F + o.df, a: sc * Math.pow(10, o.db / 20), ph: DP.rng(seed + 991)() } : null;
  g.fill = function (out) {
    for (let i = 0; i < out.length; i++) {
      const t = this.n / FS, tc = this.tc(t), s = t - tc; let y = 0;
      for (const path of this.paths) {
        const d = path.d, c2 = c * c, v2 = P.v * P.v, u = (c2 * s - Math.sqrt(c2 * (d * d + v2 * s * s) - v2 * d * d)) / (c2 - v2), R = Math.sqrt(d * d + v2 * u * u), te = tc + u;
        const ph = te + (m ? m(te) : 0); let q = 0; for (const h of parts) q += h.a * Math.sin(TAU * (h.k * F * ph + h.ph)); y += path.g * sc * P.d / Math.max(R, 0.05) * q;
      }
      if (oth) y += oth.a * Math.sin(TAU * (oth.f * t + oth.ph));
      out[i] = y + (nr ? nr * this.nz.g() : 0); this.n++;
    }
    return out;
  };
  return g;
}
function moveGen(DP, p, seed, c) {
  const g = new DP.MoveGen(FS, Object.assign({ c, seed: seed * 31 + 5 }, p)), m = mods(DP, g, p, seed);
  if (!m) return g;
  g.fill = function (out) {
    const P = this.p, F = P.F0 * (1 + P.ppm * 1e-6);
    for (let i = 0; i < out.length; i++) { const t = this.n / FS, st = this.state(t), gg = this.sc * P.R0 / Math.max(0.05, st.R), ph = st.ph + m(st.ph);
      let s = 0; for (const q of this.parts) s += q.a * Math.sin(TAU * (q.k * F * ph + q.ph)); out[i] = gg * s + (this.nr ? this.nr * this.nz.g() : 0); this.n++; }
    return out;
  };
  return g;
}
// after 9 s the source stops: 3 s of room noise, 4 s of hand claps, 6 s of speech-like sound (pitch gliding 90-260 Hz)
function ghostGen(DP, p, seed, c) {
  const g = moveGen(DP, p, seed, c), base = g.fill.bind(g), R = DP.rng(seed * 7 + 1), nz = () => g.nz.g(), sc = g.sc;
  const claps = []; for (let t = 12.2; t < 16; t += 0.35 + 0.3 * R()) claps.push(t);
  const vow = [[700, 1200, 2600], [300, 2300, 3000], [500, 900, 2500], [350, 800, 2400], [450, 1700, 2500]];
  let vph = 0, form = vow[0];
  g.fill = function (out) {
    base(out);
    for (let i = 0; i < out.length; i++) {
      const t = (this.n - out.length + i) / FS; if (t < 9) continue;
      let y = (this.nr || sc * 0.01) * nz();
      if (t >= 12 && t < 16) for (const tc of claps) { const u = t - tc; if (u >= 0 && u < 0.05) y += 3 * sc * Math.exp(-u / 0.008) * nz(); }
      if (t >= 16) { const syl = Math.floor((t - 16) / 0.28), u = (t - 16) - syl * 0.28; form = vow[syl % vow.length];
        const f0 = 90 + 170 * (0.5 + 0.5 * Math.sin(TAU * 0.37 * t + syl)) + 30 * Math.sin(TAU * 5 * t), env = u < 0.22 ? Math.sin(Math.PI * u / 0.22) : 0;
        vph += f0 / FS; let v = 0; for (let k = 1; k * f0 < 5000; k++) { const f = k * f0; let a = 0; for (const F of form) a += 1 / (1 + ((f - F) / 120) ** 2); v += a / k * Math.sin(TAU * k * vph); }
        y += sc * 0.8 * env * v; }
      out[i] = y;
    }
    return out;
  };
  return g;
}

// ---------------- one trial ----------------
function trial(DP, cond, seed) {
  const c = DP.soundSpeed(20), p = cond.p, kind = cond.kind || cond.g, b = new Float32Array(960);
  if (kind === 'pass') {
    const g = passGen(DP, p, seed, c), E = new DP.Tracker(FS, { Wv: 0.2 }), W = new DP.PassWatch(), per = g.p.period; let next = 0;
    for (let n = 0; n < (3 * per + 3) * FS; n += b.length) { g.fill(b); E.push(b); if (E.t >= next) { next = E.t + 0.5; W.check(E, c, 'src'); } }
    const out = { rows: [], extra: 0 }, tcs = [0, 1, 2].map(k => (k + 0.5) * per);
    for (const tc of tcs) { const f = W.found.filter(q => Math.abs(q.tc - tc) < 1.5)[0];
      out.rows.push(f ? { ok: 1, zv: (f.v - p.v) / f.sv, zd: (f.d - p.d) / f.sd, ev: f.v - p.v, ed: f.d - p.d, sv: f.sv, sd: f.sd, chi: f.chi, slow: f.slow, rho2: f.rho2 } : { ok: 0 }); }
    out.extra = W.found.filter(q => !tcs.some(tc => Math.abs(q.tc - tc) < 1.5)).length;
    return out;
  }
  if (kind === 'amb') {
    const g = new DP.SirenGen(FS, Object.assign({ c, seed: seed * 13 + 11 }, p)), S = new DP.Siren(FS), W = new DP.SirenWatch(), per = g.p.period; let next = 0.5;
    for (let n = 0; n < 3 * per * FS; n += b.length) { g.fill(b); S.push(b); if (S.t >= next) { next += 0.5; W.check(S, c); } }
    const out = { rows: [], extra: 0 }, tcs = [0, 1, 2].map(k => (k + 0.5) * per);
    for (const tc of tcs) { const f = W.found.filter(q => Math.abs(q.tc - tc) < 1.5)[0], tr = g.truth(tc);
      out.rows.push(f ? { ok: 1, zv: (f.v - tr.v) / f.sv, zd: (f.d - tr.d) / f.sd, zh: (f.F[0] - tr.fh) / f.sF[0], zl: (f.F[1] - tr.fl) / f.sF[1], ev: f.v - tr.v, ed: f.d - tr.d, sv: f.sv, sd: f.sd, chi: f.chi } : { ok: 0 }); }
    out.extra = W.found.filter(q => !tcs.some(tc => Math.abs(q.tc - tc) < 1.5)).length;
    return out;
  }
  // approach / recede: reference at rest from 1.2-2.8 s, then every calibrated trace point after 3.3 s
  const ghost = kind === 'ghost', g = ghost ? ghostGen(DP, p, seed, c) : moveGen(DP, p, seed, c), E = new DP.Tracker(FS, {}), secs = ghost ? 22 : 15;
  let cal = null; const shown = [];
  for (let n = 0; n < secs * FS; n += b.length) { g.fill(b); E.push(b);
    if (!cal && E.t >= 2.9) { cal = E.calibrate(1.2, 2.8); if (cal && E.setFollow) E.setFollow(cal.F, false); }
    if (ghost && E.t >= 9 && cal && E.locked && E.tn) { // what the page would show now (readRef / speedOf in app.js)
      const j = (E.tn - 1) % E.tcap; let v = null;
      if (E.t - E.tT[j] > 0.45 || E.tSeg[j] !== E.seg || E.tT[j] < 9.05) continue;   // stale, or measured (mostly) while the source still sounded
      if (E.tCc[j] > 0) v = DP.vFromRatio(E.tRc[j], c, p.mover);
      else if (!E.prof) { const q = E.tF[j] * E.tR[j] / cal.F; let M = 1; for (const m of [1, 2, 3, 4, 1 / 2, 1 / 3, 1 / 4]) if (Math.abs(Math.log(q / m)) < Math.abs(Math.log(q / M))) M = m; if (Math.abs(q / M - 1) <= 0.15) v = DP.vFromRatio(q / M, c, p.mover); }   // the old page's fallback
      if (v !== null) shown.push({ t: E.t, v, ph: E.tT[j] < 12 ? 'silence' : E.tT[j] < 16 ? 'claps' : 'speech' }); }
  }
  if (ghost) return { ghost: shown, cal: !!cal };
  const out = { z2: 0, n: 0, e2: 0, s2: 0, big: 0, gaps: 0, cal: !!cal }, N = Math.min(E.tn, E.tcap), Wv = E.o.Wv;
  for (let i = E.tn - N; i < E.tn; i++) { const j = i % E.tcap, t = E.tT[j]; if (t < 3.3) continue; if (!(E.tCc[j] > 0)) { out.gaps++; continue; }
    const r = E.tRc[j], v = DP.vFromRatio(r, c, p.mover), s = DP.dvdr(r, c, p.mover) * E.tSRc[j], tv = g.truth(t - Wv / 2, t + Wv / 2).v, z = (v - tv) / s;
    out.z2 += z * z; out.n++; out.e2 += (v - tv) ** 2; out.s2 += s * s; if (Math.abs(z) > 4) out.big++; }
  return out;
}

// ---------------- workers ----------------
if (!isMainThread) {
  const DP = require(workerData.dsp);
  parentPort.on('message', job => { if (!job) { process.exit(0); } const cond = C.find(q => q.id === job.id); let r; try { r = trial(DP, cond, job.seed); } catch (e) { r = { error: String(e && e.stack || e) }; } parentPort.postMessage({ job, r }); });
} else {
  const args = process.argv.slice(2), opt = { seeds: 50, dsp: path.join(__dirname, '..', 'src', 'dsp.js'), json: null, jobs: Math.max(1, Math.min(os.cpus().length, 8)), only: [] };
  for (let i = 0; i < args.length; i++) { const a = args[i]; if (a === '--seeds') opt.seeds = +args[++i]; else if (a === '--dsp') opt.dsp = path.resolve(args[++i]); else if (a === '--json') opt.json = args[++i]; else if (a === '--jobs') opt.jobs = +args[++i]; else opt.only.push(a); }
  const conds = C.filter(q => !opt.only.length || opt.only.includes(q.g) || opt.only.includes(q.id));
  const jobs = []; for (const cond of conds) for (let s = 1; s <= (cond.kind === 'ghost' ? Math.min(opt.seeds, 20) : opt.seeds); s++) jobs.push({ id: cond.id, seed: s });
  const res = new Map(); conds.forEach(q => res.set(q.id, []));
  const t0 = Date.now(); let k = 0, done = 0;
  const workers = Array.from({ length: Math.min(opt.jobs, jobs.length) }, () => new Worker(__filename, { workerData: { dsp: opt.dsp } }));
  const feed = w => { if (k < jobs.length) w.postMessage(jobs[k++]); else w.postMessage(null); };
  workers.forEach(w => { w.on('message', m => { if (m.r.error) { console.error(m.job, m.r.error); process.exitCode = 1; } else res.get(m.job.id).push(m.r); done++; feed(w); }); feed(w); });
  let alive = workers.length; workers.forEach(w => w.on('exit', () => { if (--alive === 0) report(); }));
  function report() {
    const rms = a => a.length ? Math.sqrt(a.reduce((s, x) => s + x * x, 0) / a.length) : NaN, ok = z => z >= 0.8 && z <= 1.25;
    const summary = []; let fails = 0;
    console.log(`dsp: ${opt.dsp}  seeds: ${opt.seeds}  ${((Date.now() - t0) / 1000).toFixed(0)} s on ${workers.length} threads\n`);
    for (const cond of conds) {
      const R = res.get(cond.id), kind = cond.kind || cond.g, row = { id: cond.id, label: cond.label, g: cond.g, kind, seeds: R.length };
      if (kind === 'pass' || kind === 'amb') {
        const rows = R.flatMap(r => r.rows), got = rows.filter(r => r.ok);
        row.n = rows.length; row.miss = rows.length - got.length; row.extra = R.reduce((s, r) => s + r.extra, 0);
        row.zv = rms(got.map(r => r.zv)); row.zd = rms(got.map(r => r.zd)); row.ev = rms(got.map(r => r.ev)) * 3.6; row.ed = rms(got.map(r => r.ed));
        row.sv = rms(got.map(r => r.sv)) * 3.6; row.sd = rms(got.map(r => r.sd));
        if (kind === 'amb') { row.zh = rms(got.map(r => r.zh)); row.zl = rms(got.map(r => r.zl)); }
        const zs = kind === 'amb' ? [row.zv, row.zd, row.zh, row.zl] : [row.zv, row.zd];
        row.pass = zs.every(ok) && !row.miss && !row.extra;
        // the page warns when the pass-by curve misses the data by more than the noise allows, in slow waves (app.js misfit)
        const flag = r => kind === 'pass' && r.chi > 3 && r.slow, fl = got.filter(flag), un = got.filter(r => !flag(r)); row.flagged = fl.length;
        row.zvU = rms(un.map(r => r.zv)); row.zdU = rms(un.map(r => r.zd));
        console.log(`${row.pass ? 'PASS' : 'FAIL'}  ${cond.label}\n      ${row.n} passes (missed ${row.miss}, extra ${row.extra})  speed: err RMS ${row.ev.toFixed(4)} km/h, shown ±${row.sv.toFixed(4)}, z RMS ${row.zv.toFixed(2)}  closest distance: err RMS ${(row.ed * 100).toFixed(2)} cm, shown ±${(row.sd * 100).toFixed(2)}, z RMS ${row.zd.toFixed(2)}` + (kind === 'amb' ? `  pee/poh: z RMS ${row.zh.toFixed(2)} / ${row.zl.toFixed(2)}` : '')
          + (row.flagged ? `\n      the page's "curve does not fit" warning: ${row.flagged} of ${got.length} passes; without them z RMS speed ${row.zvU.toFixed(2)}, distance ${row.zdU.toFixed(2)}` : ''));
      } else if (kind === 'ref') {
        const n = R.reduce((s, r) => s + r.n, 0); row.n = n; row.z = Math.sqrt(R.reduce((s, r) => s + r.z2, 0) / n); row.ev = Math.sqrt(R.reduce((s, r) => s + r.e2, 0) / n); row.sv = Math.sqrt(R.reduce((s, r) => s + r.s2, 0) / n);
        row.big = R.reduce((s, r) => s + r.big, 0); row.gaps = R.reduce((s, r) => s + r.gaps, 0); row.nocal = R.filter(r => !r.cal).length;
        row.perSeed = R.map(r => Math.sqrt(r.z2 / Math.max(1, r.n)));
        row.pass = ok(row.z);   // a run whose reference at rest failed shows no speed at all: counted, not failed
        console.log(`${row.pass ? 'PASS' : 'FAIL'}  ${cond.label}\n      ${R.length} runs (reference at rest failed in ${row.nocal}), ${n} speed points (without reference: ${row.gaps}, |z|>4: ${row.big})  speed: err RMS ${(row.ev * 1000).toFixed(2)} mm/s, shown ±${(row.sv * 1000).toFixed(2)}, z RMS ${row.z.toFixed(2)} (per run ${Math.min(...row.perSeed).toFixed(2)}-${Math.max(...row.perSeed).toFixed(2)})`);
      } else if (kind === 'ghost') {
        const all = R.flatMap(r => r.ghost), by = ph => all.filter(q => q.ph === ph);
        row.silence = by('silence').length; row.claps = by('claps').length; row.speech = by('speech').length; row.vmax = all.length ? Math.max(...all.map(q => Math.abs(q.v))) : 0;
        row.pass = !all.length;
        console.log(`${row.pass ? 'PASS' : 'FAIL'}  ${cond.label}\n      ${R.length} runs: speeds shown after the source stopped: silence ${row.silence}, claps ${row.claps}, speech ${row.speech} (largest ${row.vmax.toFixed(2)} m/s; one count = 1 frame of the page)`);
      }
      if (!row.pass) fails++; summary.push(row);
    }
    console.log(`\n${conds.length - fails} of ${conds.length} conditions pass`);
    if (opt.json) require('fs').writeFileSync(opt.json, JSON.stringify({ seeds: opt.seeds, rows: summary }, null, 1));
    if (fails) process.exitCode = 1;
  }
}
