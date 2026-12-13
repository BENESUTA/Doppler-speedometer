// Ambulance mode: passes of simulated ambulances, each vehicle with its own siren.
// node test/siren.js        (prints speed / distance / tone errors per case)
const DP = require('../src/dsp.js');
const fs = +(process.argv[2] || 48000), c = DP.soundSpeed(20);
function run(label, gp, opt) {
  opt = opt || {};
  const g = new DP.SirenGen(fs, Object.assign({ c, seed: 11 }, gp)), S = new DP.Siren(fs), W = new DP.SirenWatch(), b = new Float32Array(960);
  const P = g.p.period, nPass = opt.n || 4, dur = nPass * P; let next = 0.5;
  for (let n = 0; n < dur * fs; n += b.length) { g.fill(b); S.push(b); if (S.t >= next) { next += 0.5; W.check(S, c); } }
  const rows = [];
  for (let k = 0; k < nPass; k++) {
    const tr = g.truth((k + 0.5) * P), f = W.found.filter(p => Math.abs(p.tc - tr.tc) < 1.5);
    rows.push(f.length ? { ok: true, acc: f[0].acc, a: f[0].a, dv: (f[0].v - tr.v) * 3.6, sv: f[0].sv * 3.6, dd: f[0].d - tr.d, dfh: f[0].F[0] - tr.fh, dfl: f[0].F[1] - tr.fl, fh: tr.fh, fl: tr.fl, chi: f[0].chi, dup: f.length - 1 } : { ok: false, fh: tr.fh, fl: tr.fl });
  }
  const extra = W.found.filter(p => !rows.some((r, k) => Math.abs(p.tc - g.truth((k + 0.5) * P).tc) < 1.5)).length;
  const okr = rows.filter(r => r.ok), rms = a => Math.sqrt(a.reduce((s, x) => s + x * x, 0) / Math.max(1, a.length));
  console.log(label.padEnd(44), `found ${okr.length}/${nPass}${extra ? ' extra ' + extra : ''}`.padEnd(13),
    okr.length ? `v err ${okr.map(r => (r.dv >= 0 ? '+' : '') + r.dv.toFixed(2)).join(' ')} km/h (rms ${rms(okr.map(r => r.dv)).toFixed(2)}, shown ±${DP.median(okr.map(r => r.sv)).toFixed(2)})  d err rms ${rms(okr.map(r => r.dd)).toFixed(2)} m  tones err ${rms(okr.map(r => r.dfh)).toFixed(2)}/${rms(okr.map(r => r.dfl)).toFixed(2)} Hz${okr.some(r => r.acc) ? '  a ' + okr.map(r => r.acc ? r.a.toFixed(2) : '-').join(' ') : ''}` : '',
    opt.tones ? ' tones ' + rows.map(r => r.fh.toFixed(0) + '/' + r.fl.toFixed(0)).join(' ') : '');
  return { rows, extra };
}
const t0 = Date.now();
run('standard 960/770, 50 km/h, 6 m, SNR 25', { v: 50 / 3.6, d: 6, vary: 0, snr: 25 });
run('vehicles differ (vary 1), 50 km/h, 6 m', { v: 50 / 3.6, d: 6, vary: 1, snr: 25 }, { tones: 1 });
run('vehicles differ a lot (vary 2), 50 km/h', { v: 50 / 3.6, d: 6, vary: 2, snr: 25 }, { tones: 1 });
run('vary 1, 30 km/h, 4 m', { v: 30 / 3.6, d: 4, vary: 1, snr: 25 });
run('vary 1, 80 km/h, 10 m', { v: 80 / 3.6, d: 10, vary: 1, snr: 25 });
run('vary 1, 60 km/h, 25 m', { v: 60 / 3.6, d: 25, vary: 1, snr: 25 });
run('vary 1, 15 km/h, 3 m', { v: 15 / 3.6, d: 3, vary: 1, snr: 25 });
run('vary 1, SNR 10', { v: 50 / 3.6, d: 6, vary: 1, snr: 10 });
run('vary 1, SNR 0', { v: 50 / 3.6, d: 6, vary: 1, snr: 0 });
run('vary 1, wail ("woo") before passing', { v: 40 / 3.6, d: 6, vary: 1, snr: 25, wail: true });
run('vary 1, ground echo 0.5', { v: 50 / 3.6, d: 6, vary: 1, snr: 25, ground: 0.5 });
run('vary 1, slowing down 1.5 m/s2 (40 km/h at pass)', { v: 40 / 3.6, d: 6, vary: 1, snr: 25, a: -1.5 });
run('vary 1, speeding up 1.0 m/s2 (30 km/h at pass)', { v: 30 / 3.6, d: 5, vary: 1, snr: 25, a: 1.0 });
run('vary 1, SNR 5', { v: 50 / 3.6, d: 6, vary: 1, snr: 5 });
// imperfect conditions: the error grows, and the shown error bar should grow with it (z = error / shown sigma)
for (const [label, gp] of [['wall across the road (10 m, strong echo)', { wall: 0.9, wallAt: 10 }], ['each note off pitch by ~0.05%', { jit: 0.0005 }], ['wall + ground + notes off 0.1% + SNR 15', { vary: 2, snr: 15, wall: 0.6, wallAt: 15, ground: 0.5, jit: 0.001 }]]) {
  const r = run(label, Object.assign({ v: 50 / 3.6, d: 6, vary: 1, snr: 25 }, gp), { n: 6 }), ok = r.rows.filter(q => q.ok);
  console.log(''.padEnd(44), 'z rms', Math.sqrt(ok.reduce((a, q) => a + (q.dv / q.sv) ** 2, 0) / ok.length).toFixed(2), '(about 1 means honest error bars)');
}
// no siren at all: nothing may be reported
{ const g = new DP.SirenGen(fs, { c, snr: 0 }), S = new DP.Siren(fs), W = new DP.SirenWatch(), b = new Float32Array(960); g.src = () => ({ ph: 0, g: 0 }); let next = 0.5;
  for (let n = 0; n < 90 * fs; n += b.length) { g.fill(b); S.push(b); if (S.t >= next) { next += 0.5; W.check(S, c); } }
  console.log('noise only, 90 s'.padEnd(44), 'bursts', S.bursts.length, 'passes', W.found.length); }
// a steady horn (500 Hz) sounding between the siren's notes for 0.8 s every 5 s
run('vary 1, car horn 500 Hz every 5 s', { v: 50 / 3.6, d: 6, vary: 1, snr: 25, horn: true });
console.log('fs', fs, 'cpu', ((Date.now() - t0) / 1000).toFixed(1), 's');
