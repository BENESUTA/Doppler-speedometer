// Accuracy checks of the tracker against exact simulated Doppler signals (moving source / moving microphone).
const DP = require('../src/dsp.js');
const fs = 48000;
function moveTest(p, label, opt) {
  const secs = p.secs || 15, g = new DP.MoveGen(fs, p), E = new DP.Tracker(fs, opt || {}), b = new Float32Array(960), c = p.c;
  const t0 = Date.now(); let cal = null;
  for (let n = 0; n < secs * fs; n += b.length) { g.fill(b); E.push(b); if (!cal && E.t >= 2.9) cal = E.calibrate(1.2, 2.8); }
  const ms = Date.now() - t0;
  // speeds from the calibrated trace
  let e2 = 0, n = 0, emax = 0, vmax = 0, s2 = 0, bad = 0;
  const N = Math.min(E.tn, E.tcap);
  for (let i = E.tn - N; i < E.tn; i++) { const j = i % E.tcap, t = E.tT[j]; if (t < 3.3 || !(E.tCc[j] > 0)) { if (t >= 3.3) bad++; continue; }
    const W = E.o.Wv, tt = g.truth(t - W / 2, t + W / 2), r = E.tRc[j], v = DP.vFromRatio(r, c, p.mover), e = v - tt.v;
    e2 += e * e; n++; emax = Math.max(emax, Math.abs(e)); vmax = Math.max(vmax, Math.abs(tt.v)); s2 += (DP.dvdr(r, c, p.mover) * E.tSRc[j]) ** 2; }
  const L = E.last(), dj = (E.om - 1) % E.ocap, D = E.oD[dj], tt = g.truth(L.t - 0.01, L.t);
  const disp = E.oDC[dj] ? c * D : NaN;
  const segs = new Set(); for (let i = Math.max(0, E.om - E.ocap); i < E.om; i++) segs.add(E.oSeg[i % E.ocap]);
  console.log(`${label.padEnd(32)} segs=${segs.size} cal=${cal ? cal.n : 0}ch f0=${cal ? cal.F.toFixed(4) : '-'} | v rms ${(Math.sqrt(e2 / Math.max(1, n)) * 1000).toFixed(2)} mm/s (max ${(emax * 1000).toFixed(1)}, |v|<=${vmax.toFixed(2)} m/s, shown ±${(Math.sqrt(s2 / Math.max(1, n)) * 1000).toFixed(2)}, gaps ${bad}) | distance ${(disp * 1000).toFixed(2)} mm (true ${(tt.x * 1000).toFixed(2)}) | ${ms} ms/${secs} s`);
  return { rms: Math.sqrt(e2 / Math.max(1, n)), disp: disp - tt.x };
}
const c = DP.soundSpeed(20);
moveTest({ F0: 1000, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3, c }, 'src osc 1 kHz x4 SNR30');
moveTest({ F0: 1000, nh: 4, snr: 30, mover: 'obs', motion: 'osc', A: 0.5, P: 3, c }, 'obs osc 1 kHz x4 SNR30');
moveTest({ F0: 2000, nh: 1, snr: 20, mover: 'obs', motion: 'shuttle', vmax: 1.4, L: 2, c, ppm: 40 }, 'obs walk 2 kHz sine SNR20 +40ppm');
moveTest({ F0: 440, nh: 12, snr: 10, mover: 'src', motion: 'shuttle', vmax: 3, L: 3, R0: 6, c }, 'src shuttle 440 x12 SNR10');
moveTest({ F0: 440, nh: 12, snr: 0, mover: 'src', motion: 'shuttle', vmax: 3, L: 3, R0: 6, c }, 'src shuttle 440 x12 SNR0');
moveTest({ F0: 300, nh: 16, snr: 10, mover: 'obs', motion: 'osc', A: 1.2, P: 1.6, R0: 4, c }, 'obs swing 300 x16 SNR10 fast');
moveTest({ F0: 4000, nh: 2, snr: 0, mover: 'src', motion: 'osc', A: 0.2, P: 1.5, c }, 'src osc 4 kHz x2 SNR0');
moveTest({ F0: 600, nh: 8, snr: -5, mover: 'obs', motion: 'osc', A: 0.3, P: 2, c }, 'obs osc 600 x8 SNR-5');
