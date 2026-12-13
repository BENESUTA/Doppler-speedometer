// A reference entered as a number (known rest frequency): speed and distance at once, carried across dropouts.
const DP = require('../src/dsp.js');
const fs = 48000, c = DP.soundSpeed(20);
function run(label, p, opt) {
  const g = new DP.MoveGen(fs, p), E = new DP.Tracker(fs, {}), b = new Float32Array(960), gap = opt.gap || null; let cal = null;
  if (opt.f0) E.setFollow(opt.f0, true);
  for (let n = 0; n < 15 * fs; n += b.length) {
    g.fill(b); const t = n / fs;
    if (gap) for (let i = 0; i < b.length; i++) { const ti = t + i / fs; if (ti >= gap[0] && ti < gap[1]) b[i] = 0; }
    E.push(b);
    if (opt.measure && !cal && E.t >= 2.9) { cal = E.calibrate(0.9, 2.85); E.setFollow(cal.F, false); }
  }
  // distance stretches, speed error over the moving part, distance error at the end
  const ids = new Set(); let first = null;
  for (let i = Math.max(0, E.om - E.ocap); i < E.om; i++) { const j = i % E.ocap; if (E.oDC[j]) { ids.add(E.oDC[j]); if (first === null) first = E.oT[j]; } }
  let e2 = 0, n = 0, eo = 0; const N = Math.min(E.tn, E.tcap);
  for (let i = E.tn - N; i < E.tn; i++) { const j = i % E.tcap, t = E.tT[j]; if (t < 3.3 || !(E.tCc[j] > 0)) continue; const v = DP.vFromRatio(E.tRc[j], c, p.mover), tv = g.truth(t - 0.1, t + 0.1).v; e2 += (v - tv) ** 2; eo += v - tv; n++; }
  const j = (E.om - 1) % E.ocap, tEnd = E.oT[j], x = c * E.oD[j], xt = g.xAt(tEnd) - g.xAt(first);
  const moved = gap ? g.xAt(gap[1]) - g.xAt(gap[0]) : 0;
  console.log(`${label.padEnd(44)} D from t=${first === null ? '-' : first.toFixed(2)} s, stretches ${ids.size} | v rms ${(Math.sqrt(e2 / Math.max(1, n)) * 1000).toFixed(2)} mm/s (mean ${(eo / Math.max(1, n) * 1000).toFixed(2)}) | distance ${(x * 1000).toFixed(1)} mm vs true ${(xt * 1000).toFixed(1)} mm (diff ${((x - xt) * 1000).toFixed(1)}${gap ? `, moved during gap ${(moved * 1000).toFixed(1)}` : ''}) | M=${E.calib ? E.calib.M : '-'} miss=${E.followMiss ? E.followMiss.toFixed(3) : 0}`);
  return E;
}
const hand = { F0: 1000, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3, c, rest: 3 };
run('number 1000 Hz, clock 0 ppm', Object.assign({}, hand, { ppm: 0 }), { f0: 1000 });
run('number 1000 Hz, source clock +40 ppm', Object.assign({}, hand, { ppm: 40 }), { f0: 1000 });
run('number 1000 Hz, 0.4 s dropout at 7.0 s', Object.assign({}, hand, { ppm: 0 }), { f0: 1000, gap: [7.0, 7.4] });
run('measured at rest, 0.4 s dropout at 7.0 s', Object.assign({}, hand, { ppm: 40 }), { measure: true, gap: [7.0, 7.4] });
run('walking observer, number 2000 Hz', { F0: 2000, nh: 1, snr: 20, mover: 'obs', motion: 'shuttle', vmax: 1.4, L: 2, c, ppm: 0 }, { f0: 2000 });
run('440 Hz x4 but 220 entered (octave)', { F0: 440, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3, c, ppm: 0 }, { f0: 220 });
run('440 Hz x4 but 300 entered (wrong)', { F0: 440, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3, c, ppm: 0 }, { f0: 300 });
