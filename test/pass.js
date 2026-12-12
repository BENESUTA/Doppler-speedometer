// Pass-by checks: a tone driving past on a straight line; speed and closest distance from the frequency curve.
const DP = require('../src/dsp.js');
const fs = 48000;
function passTest(p, label) {
  const g = new DP.PassGen(fs, p), E = new DP.Tracker(fs, { Wv: p.Wv || 0.2 }), b = new Float32Array(960), c = p.c;
  const per = g.p.period, res = []; let next = per / 2 + 3;  // analyse 3 s after each closest approach
  const t0 = Date.now();
  for (let n = 0; n < (per * 3) * fs; n += b.length) { g.fill(b); E.push(b);
    if (E.t >= next) { next += per;
      const tr = { t: [], f: [], s: [] }, N = Math.min(E.tn, E.tcap), seg = E.tSeg[(E.tn - 1) % E.tcap];
      for (let i = E.tn - N; i < E.tn; i++) { const j = i % E.tcap; if (E.tSeg[j] !== seg || E.tT[j] < E.t - per + 1) continue; tr.t.push(E.tT[j]); tr.f.push(E.tF[j] * E.tR[j]); tr.s.push(E.tF[j] * E.tSR[j]); }
      const R = DP.findPass(tr, c, p.mover, { W: E.o.Wv }); const tru = g.truth(E.t - 3);
      res.push(R ? { v: R.v, sv: R.sv, d: R.d, sd: R.sd, F: R.F, tc: R.tc, chi: R.chi, tv: tru.v, td: tru.d, tF: tru.F, ttc: tru.tc, n: tr.t.length } : { none: true, n: tr.t.length });
    } }
  const ms = Date.now() - t0;
  const out = res.map(r => r.none ? `none(n=${r.n})` : `v ${(r.v * 3.6).toFixed(3)}±${(r.sv * 3.6).toFixed(3)} km/h (err ${((r.v - r.tv) * 3.6).toFixed(3)}) d ${r.d.toFixed(2)}±${r.sd.toFixed(2)} m (true ${r.td}) F ${r.F.toFixed(3)} (err ${(r.F - r.tF).toFixed(3)}) χ²ν ${r.chi.toFixed(1)}`).join(' | ');
  console.log(label.padEnd(30), out, `| ${ms} ms`);
}
const c = DP.soundSpeed(20);
passTest({ F0: 400, nh: 8, snr: 30, mover: 'src', v: 15, d: 5, period: 12, c }, '54 km/h d5 400x8 SNR30');
passTest({ F0: 400, nh: 8, snr: 10, mover: 'src', v: 15, d: 5, period: 12, c }, '54 km/h d5 400x8 SNR10');
passTest({ F0: 500, nh: 6, snr: 20, mover: 'src', v: 27.8, d: 8, period: 14, c }, '100 km/h d8 500x6 SNR20');
passTest({ F0: 800, nh: 4, snr: 20, mover: 'src', v: 4, d: 2, period: 14, c }, '14.4 km/h d2 800x4 SNR20 (bike)');
passTest({ F0: 600, nh: 6, snr: 20, mover: 'obs', v: 12, d: 6, period: 12, c }, 'observer 43 km/h d6 600x6');
passTest({ F0: 400, nh: 8, snr: 20, mover: 'src', v: 15, d: 5, period: 12, ground: 0.6, c }, '54 km/h d5 ground echo');
