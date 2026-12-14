// Doppler speedometer: signal processing (pure JS, no DOM; runs in the browser and in Node).
//
// The idea comes from Tuner-v2 (harmonic beat-comb frequency meter): every partial of the sound gets its own
// reference sine, the input is mixed with it (a complex "beat"), low-passed and decimated, and the phase of the
// beat is read. Here the references are not fixed: all of them follow one common time base W (an NCO whose rate
// is steered by a small tracking loop), so a sound whose pitch is being shifted by the Doppler effect stays inside
// every narrow band. Because the reference phase is known exactly, the received phase of each partial is
//     reference phase (delayed by the filter) + beat phase,
// and dividing it by the partial's frequency gives the source's "time" tau(t). All partials share the same tau,
// so they are combined. Then
//     dtau/dt = f_received / f_rest            (Doppler ratio)
//     c * (t - tau)  = distance to the source   (up to a constant, exactly, for a moving source or observer)
const DP = (() => {
'use strict';
const TAU = 2 * Math.PI;
const np2 = n => { let p = 1; while (p < n) p <<= 1; return p; };
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;

// ---------------- FFT (radix-2, in place, forward e^{-j}) ----------------
const plans = new Map();
function plan(n) {
  let p = plans.get(n); if (p) return p;
  const rev = new Uint32Array(n), bits = Math.round(Math.log2(n));
  for (let i = 0; i < n; i++) { let r = 0, x = i; for (let b = 0; b < bits; b++) { r = (r << 1) | (x & 1); x >>= 1; } rev[i] = r; }
  const cs = new Float64Array(n >> 1), sn = new Float64Array(n >> 1);
  for (let i = 0; i < n >> 1; i++) { cs[i] = Math.cos(TAU * i / n); sn[i] = -Math.sin(TAU * i / n); }
  p = { rev, cs, sn }; plans.set(n, p); return p;
}
function fft(re, im) {
  const n = re.length, p = plan(n), rev = p.rev, cs = p.cs, sn = p.sn;
  for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < half; j++, k += step) {
      const a = i + j, b = a + half, wr = cs[k], wi = sn[k];
      const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}

// ---------------- helpers ----------------
function rng(seed) { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// speed of sound in dry air (m/s) from the temperature (°C)
const soundSpeed = T => 331.3 * Math.sqrt(1 + T / 273.15);

class Ring {
  constructor(cap) { this.cap = cap; this.buf = new Float32Array(cap); this.n = 0; }
  push(x) { const cap = this.cap, b = this.buf; let i = this.n % cap; for (let j = 0; j < x.length; j++) { b[i] = x[j]; if (++i === cap) i = 0; } this.n += x.length; }
  get(a, len, dst) { const cap = this.cap, b = this.buf; let i = a % cap; for (let j = 0; j < len; j++) { dst[j] = b[i]; if (++i === cap) i = 0; } return dst; }
  oldest() { return Math.max(0, this.n - this.cap); }
}

// RBJ low-pass biquad -> [b0,b1,b2,a1,a2]  (y = b0 x + b1 x1 + b2 x2 - a1 y1 - a2 y2)
function lpq(f, fs, Q) { const w = TAU * f / fs, c = Math.cos(w), al = Math.sin(w) / (2 * Q), a0 = 1 + al; return [(1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, -2 * c / a0, (1 - al) / a0]; }
// group delay of a biquad at DC, in samples
const gd0 = c => (c[1] + 2 * c[2]) / (c[0] + c[1] + c[2]) - (c[3] + 2 * c[4]) / (1 + c[3] + c[4]);
// 4th-order Bessel low-pass (-3 dB at fc): the most constant delay, so a slowly moving beat keeps a known delay
const bessel4 = (fc, fs) => [lpq(1.4192 * fc, fs, 0.5219), lpq(1.5912 * fc, fs, 0.8055)];
// impulse response of a biquad cascade (for noise statistics)
function impulse(B, n) {
  const h = new Float64Array(n), z = new Float64Array(B.length * 2);
  for (let i = 0; i < n; i++) { let x = i === 0 ? 1 : 0;
    for (let s = 0; s < B.length; s++) { const b = B[s], y = b[0] * x + z[2 * s]; z[2 * s] = b[1] * x - b[3] * y + z[2 * s + 1]; z[2 * s + 1] = b[2] * x - b[4] * y; x = y; }
    h[i] = x; }
  return h;
}

// ---------------- coarse pitch: spectral harmonic sieve with a whitened noise floor (from Tuner-v2) ----------------
function movavg(src, n, W, dst) {
  const c = new Float64Array(n + 1); for (let i = 0; i < n; i++) c[i + 1] = c[i] + src[i];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - W), b = Math.min(n, i + W + 1); dst[i] = (c[b] - c[a]) / (b - a); }
}
function fitH(L) { let A = 0, Bn = 0; for (const h of L) { const w = 1 / (h.s * h.s); A += w * h.k * h.k; Bn += w * h.k * h.f; } return { f1: Bn / A, B: 0 }; }
function fitI(L) { // f_k = k f1 sqrt(1 + B k^2)  <=>  (f_k/k)^2 = f1^2 + f1^2 B k^2
  let S = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0;
  for (const h of L) { const y = (h.f / h.k) ** 2, x = h.k * h.k, sy = 2 * (h.f / h.k) * h.s / h.k, w = 1 / (sy * sy); S += w; Sx += w * x; Sy += w * y; Sxx += w * x * x; Sxy += w * x * y; }
  const det = S * Sxx - Sx * Sx; if (!(det > 0)) return null;
  const a = (Sxx * Sy - Sx * Sxy) / det, b = (S * Sxy - Sx * Sy) / det; if (!(a > 0)) return null;
  let chi = 0; for (const h of L) { const y = (h.f / h.k) ** 2, x = h.k * h.k, sy = 2 * (h.f / h.k) * h.s / h.k; chi += ((y - a - b * x) / sy) ** 2; }
  return { f1: Math.sqrt(a), B: b / a, sB: Math.sqrt(S / det) / a, chi, dof: L.length - 2 };
}

// ---------------- the tracker ----------------
const DEF = { fmin: 50, fmax: 8000, K: 12, fc: 20, model: 'auto', Wv: 0.2, step: 0.05 };

class Chan { // one partial: reference sine (NCO on the common time base) + mixer + low-pass + decimation
  constructor(k, nu) {
    this.k = k; this.nu = nu; this.mu = nu;       // nu: reference frequency at rate 1, mu: refined partial frequency
    this.p = new Float64Array(8); this.z = new Float64Array(8); this.yr = 0; this.yi = 0;
    this.n = 0; this.ph = 0; this.psi = 0; this.tj = 0; this.t1 = 0; this.t2 = 0; this.t3 = 0; this.v2 = 0; this.v2s = 0; this.nv = 0;
    this.off = 0; this.md = 0; this.dm = 0; this.alive = false; this.align = true; this.w = 0; this.sp = 9; this.a2 = 0; this.slips = 0;
    this.trust = false; this.dev = null;          // trust: frequency checked against the anchor partial
    this.ep = 0; this.cal = null; this.ddev = null; // ep: alignment epoch; cal: this partial's own rest rate
    this.hm = []; this.he = [];                    // recent (output index, aligned time) for refinement
  }
  st2(I, Q, B) { // 4th-order Bessel (two biquads, transposed DF-II) on I and Q at the 1 kHz rate
    const z = this.z; let b = B[0];
    let yI = b[0] * I + z[0]; z[0] = b[1] * I - b[3] * yI + z[1]; z[1] = b[2] * I - b[4] * yI;
    let yQ = b[0] * Q + z[2]; z[2] = b[1] * Q - b[3] * yQ + z[3]; z[3] = b[2] * Q - b[4] * yQ;
    b = B[1]; const uI = yI, uQ = yQ;
    yI = b[0] * uI + z[4]; z[4] = b[1] * uI - b[3] * yI + z[5]; z[5] = b[2] * uI - b[4] * yI;
    yQ = b[0] * uQ + z[6]; z[6] = b[1] * uQ - b[3] * yQ + z[7]; z[7] = b[2] * uQ - b[4] * yQ;
    this.yr = 2 * yI; this.yi = 2 * yQ;
  }
}

class Tracker {
  constructor(fs, opt) {
    this.fs = fs; this.o = Object.assign({}, DEF, opt || {});
    this.raw = new Ring(Math.ceil(fs * 3));
    this.D1 = Math.max(1, Math.round(fs / 1000)); this.Fd1 = fs / this.D1;          // first decimation to ~1 kHz
    this.D2 = Math.max(1, Math.round(this.Fd1 / 250)); this.Fd = this.Fd1 / this.D2;  // output rate ~250 Hz
    this.a1 = 1 - Math.exp(-TAU * 120 / fs); this.gd1 = 4 * (1 - this.a1) / this.a1;  // 4 one-poles at 120 Hz
    this.Nc = np2(Math.round(0.17 * fs)); this.hop = Math.round(0.1 * fs);
    const N = this.Nc, w = new Float64Array(N);
    for (let i = 0; i < N; i++) { const x = TAU * i / N; w[i] = 0.35875 - 0.48829 * Math.cos(x) + 0.14128 * Math.cos(2 * x) - 0.01168 * Math.cos(3 * x); }
    this.win = w; this.fAna = Math.min(0.45 * fs, 16000);
    this.blk = new Float32Array(this.D1);
    this.hcap = Math.ceil(this.Fd1 * 4); this.hW = new Float64Array(this.hcap); this.hR = new Float64Array(this.hcap); this.hB = new Float64Array(this.hcap).fill(-1);
    const oc = this.ocap = Math.ceil(this.Fd * 130);
    this.oT = new Float64Array(oc); this.oTau = new Float64Array(oc); this.oS = new Float64Array(oc); this.oSeg = new Int32Array(oc); this.oN = new Uint8Array(oc);
    this.oD = new Float64Array(oc); this.oDS = new Float64Array(oc); this.oDC = new Int32Array(oc);   // calibrated combination (0 = none)
    this.om = 0;
    const tc = this.tcap = 4096;
    this.tT = new Float64Array(tc); this.tR = new Float64Array(tc); this.tSR = new Float64Array(tc); this.tSeg = new Int32Array(tc); this.tF = new Float64Array(tc);
    this.tRc = new Float64Array(tc); this.tSRc = new Float64Array(tc); this.tDc = new Float64Array(tc); this.tCc = new Int32Array(tc);
    this.tQe = new Float64Array(tc); this.tQa = new Float64Array(tc); this.tQw = new Float64Array(tc);   // window rule (see winRule)
    this.tn = 0;
    this.segN = 0; this.ver = 0; this.acc = 0;
    this.dsegN = 0; this.follow = null; this.followMiss = 0; this.lastD = 0;   // distance stretches; known rest frequency
    this.lastDt = 0; this.lastDid = 0; this.bridged = null;                    // end of the last stretch; last bridged break
    this.reset();
  }
  reset() {
    this.locked = false; this.chans = null; this.seg = 0; this.F = 0; this.co = null; this.pend = null; this.pendCnt = 0;
    this.bad = 0; this.other = 0; this.pred = null; this.gapN = 0; this.lastT = -1; this.rNow = 1;
  }
  set(opt) {
    const old = this.o; this.o = Object.assign({}, old, opt);
    if (this.locked && (old.K !== this.o.K || old.fc !== this.o.fc || old.model !== this.o.model)) { this.locked = false; this.chans = null; this.pend = null; }
  }
  get t() { return this.raw.n / this.fs; }
  push(x) {
    this.raw.push(x);
    if (this.locked) this.run();
    this.acc += x.length;
    while (this.acc >= this.hop) { this.acc -= this.hop; this.update(); if (this.locked) this.run(); }
  }
  run() { const D1 = this.D1; while (this.locked && this.raw.n - this.nProc >= D1) { this.block(this.nProc); this.nProc += D1; } }

  // ---- coarse pitch from the last ~0.17 s
  coarse() {
    const Nc = this.Nc, fs = this.fs, o = this.o;
    if (this.raw.n < Nc) return { valid: false };
    const re = new Float64Array(Nc), im = new Float64Array(Nc);
    this.raw.get(this.raw.n - Nc, Nc, re);
    let ms = 0; for (let i = 0; i < Nc; i++) { ms += re[i] * re[i]; re[i] *= this.win[i]; }
    const rms = Math.sqrt(ms / Nc), db = 20 * Math.log10(rms + 1e-12);
    fft(re, im);
    const df = fs / Nc, n = Math.min((Nc >> 1) - 1, Math.floor(this.fAna / df));
    const L = new Float64Array(n), F = new Float64Array(n), T1 = new Float64Array(n);
    for (let i = 0; i < n; i++) L[i] = 10 * Math.log10(re[i] * re[i] + im[i] * im[i] + 1e-30);
    const W = Math.max(8, Math.round(60 / df));
    movavg(L, n, W, F);
    for (let pass = 0; pass < 2; pass++) { for (let i = 0; i < n; i++) T1[i] = Math.min(L[i], F[i] + 3); movavg(T1, n, W, F); }
    const out = { valid: false, db, L, F, df, n, peaks: [] };
    if (rms < 2e-5) return out;
    const th = 10, P = [];
    for (let i = 2; i < n - 1; i++) {
      const s = L[i] - F[i]; if (s < th || L[i] <= L[i - 1] || L[i] < L[i + 1]) continue;
      const a = L[i - 1], b = L[i], c = L[i + 1], dn = a - 2 * b + c, d = dn < 0 ? 0.5 * (a - c) / dn : 0;
      const f = (i + d) * df; if (f < o.fmin * 0.9) continue;
      P.push({ f, s: Math.min(s, 45), sal: Math.min(s, 45) - th + 3 });
    }
    out.peaks = P; if (!P.length) return out;
    const tol = F0 => Math.max(2.5 * df, 0.012 * F0);
    const near = x => { let m = 0; const t = tol(x); for (const q of P) { const u = (q.f - x) / t; if (u > -1 && u < 1) { const v = q.sal * (1 - u * u); if (v > m) m = v; } } return m; };
    const score = f => { const K = Math.min(20, Math.floor(this.fAna / f)); let sc = 0; for (let k = 1; k <= K; k++) sc += near(k * f) / Math.sqrt(k); return sc; };
    const has = x => near(x) > 0;
    const hasT = x => P.some(q => Math.abs(q.f - x) < Math.max(1.5 * df, 0.005 * x));
    const lo = o.fmin, hi = o.fmax;
    const strong = P.slice().sort((a, b) => b.sal - a.sal).slice(0, 12), cands = [];
    for (const q of strong) for (let h = 1; h <= 8; h++) { const f = q.f / h; if (f >= lo && f <= hi && !cands.some(c => Math.abs(c / f - 1) < 0.004)) cands.push(f); }
    let best = 0, bs = -1e9; for (const f of cands) { const s = score(f); if (s > bs) { bs = s; best = f; } }
    const pref = this.locked ? this.F * this.rNow : 0, ps = pref && pref >= lo && pref <= hi ? score(pref) : -1;
    out.prefRatio = ps > 0 ? ps / bs : 0;
    if (ps >= 0.75 * bs && ps > 0) { best = pref; bs = ps; }
    else {
      if (best / 2 >= o.fmin && [0.5, 1.5, 2.5].filter(m => hasT(m * best)).length >= 2) { best /= 2; bs = score(best); }
      else if (!has(best)) {
        let miss = 0; for (let k = 2; k <= 7; k++) if (k * best < this.fAna && !has(k * best)) miss++;
        if (miss >= 2) { let alt = 0, as = 0;
          for (const m of [2, 3]) { const f = m * best; if (f <= o.fmax && has(f)) { const s = score(f); if (s > as) { as = s; alt = f; } } }
          if (alt && as >= 0.4 * bs) { best = alt; bs = as; } }
      }
    }
    out.score = bs; if (!(bs >= 10)) return out;
    let f1 = best, B = 0; const M = [];
    const Kc = Math.min(o.K, Math.floor(this.fAna / best));
    for (let k = 1; k <= Kc; k++) {
      const pr = k * f1 * Math.sqrt(1 + B * k * k), t = Math.max(2 * df, (M.length >= 3 ? 0.004 : 0.01) * pr);
      let q = null; for (const p of P) if (Math.abs(p.f - pr) < t && (!q || p.sal > q.sal)) q = p;
      if (!q) continue;
      M.push({ k, f: q.f, s: df * 0.15 / Math.pow(10, Math.min(q.s, 35) / 40) });
      if (M.length >= 2) {
        const R = o.model !== 'h' && M.length >= 4 ? fitI(M) : null;
        if (R && R.B > 0 && R.B < 0.02 && R.B > 2 * R.sB * Math.sqrt(Math.max(1, R.chi / Math.max(1, R.dof)))) { f1 = R.f1; B = R.B; }
        else { f1 = fitH(M).f1; B = 0; }
      } else f1 = q.f / k;
    }
    if (!M.length) return out;
    const F1 = f1 * Math.sqrt(1 + B);
    if (F1 < o.fmin || F1 > o.fmax) return out;
    Object.assign(out, { valid: true, f1, B, f0: F1, matched: M });
    return out;
  }

  lock(c) {
    const o = this.o, fs = this.fs;
    this.locked = true; this.seg = ++this.segN; this.rNow = 1; this.ver++; this.calib = null;
    const f1 = c.f1, B = o.model === 'h' ? 0 : c.B, lim = Math.min(0.45 * fs, 16000);
    this.fc = Math.max(2, Math.min(o.fc, c.f0 / 6));          // keep neighbouring partials out of each band
    this.bq = bessel4(this.fc, this.Fd1);
    this.g = this.gd1 + (gd0(this.bq[0]) + gd0(this.bq[1])) * this.D1;   // total delay in input samples
    // noise statistics of the band: second-difference factor and correlation length (for honest error bars)
    const h = impulse(this.bq, Math.ceil(this.Fd1 * 2)), R = l => { let s = 0; for (let i = 0; i + l < h.length; i++) s += h[i] * h[i + l]; return s; };
    const R0 = R(0), R1 = R(this.D2), R2 = R(2 * this.D2), R3 = R(3 * this.D2);
    this.kap = Math.max(1e-4, (20 * R0 - 30 * R1 + 12 * R2 - 2 * R3) / R0);   // third differences: blind to steady acceleration
    let sh = 0; for (const v of h) sh += v; this.enbw = this.Fd1 * R0 / (sh * sh);   // equivalent noise bandwidth (Hz, two-sided)
    // The traced phase is the true phase smoothed by these filters (delay removed): their impulse responses widen every
    // window a little. Their 2nd and 4th cumulants (s^2, s^4) are added to each window's, so the pass-by model sees
    // the same smoothing; left out, a fast pass came out about 20 ppm too gentle right at the pass.
    { let m = 0; for (let i = 0; i < h.length; i++) m += i * h[i] / sh;
      let c2 = 0, c4 = 0; for (let i = 0; i < h.length; i++) { const u = (i - m) / this.Fd1, w = h[i] / sh; c2 += w * u * u; c4 += w * u ** 4; }
      const a = this.a1, q = 1 - a, k2 = 4 * q / (a * a) / (fs * fs), k4 = 4 * q * (a * a - 6 * a + 6) / a ** 4 / fs ** 4;   // 4 one-poles (geometric)
      this.fk2 = c2 + k2; this.fk4 = c4 - 3 * c2 * c2 + k4; }
    this.chans = []; const mk = new Map(); for (const m of c.matched || []) mk.set(m.k, m);
    for (let k = 1; k <= o.K; k++) { const m = mk.get(k), nu = m ? m.f : k * f1 * Math.sqrt(1 + B * k * k); if (nu >= lim) break; const ch = new Chan(k, nu); ch.pk = m ? m.s : 0; this.chans.push(ch); }
    let an = this.chans[0]; for (const ch of this.chans) if (ch.pk > an.pk) an = ch; an.trust = true;
    this.F = an.nu / an.k;   // fundamental, taken from the anchor partial
    const start = Math.max(this.raw.oldest(), this.raw.n - this.Nc - this.hop);
    this.nProc = Math.ceil(start / this.D1) * this.D1;
    this.W = this.nProc / fs; this.pred = null; this.c2 = 0; this.mSeg = 0; this.gapN = 0;
    // the reference time base W goes through the same filters as every beat, so its smoothing is matched exactly
    const d1 = (1 - this.a1) / this.a1 / fs; this.wp = new Float64Array(4); for (let k = 0; k < 4; k++) this.wp[k] = this.W - (1 + (k + 1) * d1 * fs) / fs;
    this.wz = new Float64Array(4); this.Wf = 0;
    for (let i = -600; i < 0; i++) this.wst2(this.W - 4 * d1 + (i * this.D1 - 1) / fs);
    this.settle = Math.ceil((4 * this.g / fs + 0.04) * this.Fd);
    this.bad = 0; this.other = 0; this.lastGood = this.raw.n; this.refAt = 0; this.recent = []; this.anchor = an; this.changedAt = this.t; this.firstAt = 0;
  }
  unlock() { this.calib = null; this.locked = false; this.chans = null; this.pred = null; this.pend = null; this.pendCnt = 0; this.ver++; }

  wst2(x) { // the channels' second stage, on the (real) time base
    const z = this.wz, B = this.bq; let b = B[0];
    let y = b[0] * x + z[0]; z[0] = b[1] * x - b[3] * y + z[1]; z[1] = b[2] * x - b[4] * y;
    b = B[1]; const u = y; y = b[0] * u + z[2]; z[2] = b[1] * u - b[3] * y + z[3]; z[3] = b[2] * u - b[4] * y;
    this.Wf = y;
  }
  Wat(n) { // reference time base at (fractional) input sample n
    const D1 = this.D1, b = Math.floor(n / D1), i = ((b % this.hcap) + this.hcap) % this.hcap;
    if (this.hB[i] !== b) return NaN;
    return this.hW[i] + this.hR[i] * (n - b * D1) / this.fs;
  }

  block(nb) {
    const D1 = this.D1, fs = this.fs, a = this.a1, x = this.blk;
    this.raw.get(nb, D1, x);
    const b = nb / D1, hi = b % this.hcap;
    let rho = 1;
    if (this.pred) { const P = this.pred, tb = (nb + D1 / 2) / fs; rho = clamp(P.r + P.a * (tb - P.t) + P.corr, 0.6, 1.6); }
    this.hW[hi] = this.W; this.hR[hi] = rho; this.hB[hi] = b;
    const Wb = this.W;
    for (const ch of this.chans) {
      const cyc = ch.nu * Wb, th = TAU * (cyc - Math.floor(cyc));
      let c = Math.cos(th), s = -Math.sin(th);
      const w = TAU * ch.nu * rho / fs, cw = Math.cos(w), sw = Math.sin(w), p = ch.p;
      let p0 = p[0], p1 = p[1], p2 = p[2], p3 = p[3], q0 = p[4], q1 = p[5], q2 = p[6], q3 = p[7];
      for (let i = 0; i < D1; i++) {
        const v = x[i];
        p0 += a * (v * c - p0); p1 += a * (p0 - p1); p2 += a * (p1 - p2); p3 += a * (p2 - p3);
        q0 += a * (v * s - q0); q1 += a * (q0 - q1); q2 += a * (q1 - q2); q3 += a * (q2 - q3);
        const t = c * cw + s * sw; s = s * cw - c * sw; c = t;
      }
      p[0] = p0; p[1] = p1; p[2] = p2; p[3] = p3; p[4] = q0; p[5] = q1; p[6] = q2; p[7] = q3;
      ch.st2(p3, q3, this.bq);
    }
    { const wp = this.wp, dw = rho / fs; let w0 = wp[0], w1 = wp[1], w2 = wp[2], w3 = wp[3];
      for (let i = 0; i < D1; i++) { const v = Wb + dw * i; w0 += a * (v - w0); w1 += a * (w0 - w1); w2 += a * (w1 - w2); w3 += a * (w2 - w3); }
      wp[0] = w0; wp[1] = w1; wp[2] = w2; wp[3] = w3; this.wst2(w3); }
    this.W = Wb + rho * D1 / fs;
    if (++this.c2 === this.D2) { this.c2 = 0; this.output(nb + D1 - 1); }
  }

  output(nEnd) {
    const fs = this.fs, nRep = nEnd - this.g, Wr = this.Wf, tRep = nRep / fs, mS = this.mSeg++;
    for (const ch of this.chans) {
      const zr = ch.yr, zi = ch.yi, ph = Math.atan2(zi, zr);
      if (ch.n === 0) ch.psi = ph; else { let d = ph - ch.ph; d -= TAU * Math.round(d / TAU); ch.psi += d; }
      ch.ph = ph; ch.n++;
      ch.a2 += ((zr * zr + zi * zi) - ch.a2) * 0.05;
      const tj = (ch.nu * Wr + ch.psi / TAU) / ch.mu;
      // noise of this partial from third differences: v2 follows quickly (fades, dropouts), v2s slowly (~1 s). The
      // weights come from v2s: weights that jitter with the noise estimate move the combined time between partials
      // that differ slightly, which showed up as slow extra wander (2-3x the error bar) with several harmonics.
      if (ch.n >= 4 && mS >= this.settle - 8) { const d3 = tj - 3 * ch.t1 + 3 * ch.t2 - ch.t3, q = d3 * d3; ch.nv++; ch.v2 += (q - ch.v2) * Math.max(0.04, 1 / ch.nv); ch.v2s += (q - ch.v2s) * Math.max(0.004, 1 / ch.nv); }
      ch.t3 = ch.t2; ch.t2 = ch.t1; ch.t1 = tj; ch.tj = tj;
    }
    if (mS < this.settle) return;
    const A = [];
    for (const ch of this.chans) {
      const st2 = ch.v2 / this.kap; ch.sp = Math.sqrt(st2) * TAU * ch.mu;
      const was = ch.alive; ch.alive = ch.nv >= 6 && ch.sp < 0.6;
      if (ch.alive && !was) { ch.align = true; ch.dev = null; }
      ch.w = ch.alive ? 1 / (Math.max(ch.v2s, ch.v2 / 3) / this.kap + 1e-20) : 0;   // slow, unless the partial got clearly worse
      if (ch.alive) A.push(ch);
    }
    if (!A.length) { this.gapN++; return; }
    if (!this.om || this.oSeg[(this.om - 1) % this.ocap] !== this.seg) if (this.firstAt !== this.seg) { // nothing aligned yet in this segment: pick the most precise partial
      this.firstAt = this.seg; let an = A[0]; for (const ch of A) if (ch.w * ch.mu * ch.mu > an.w * an.mu * an.mu || ch.w > an.w) an = ch.w > an.w ? ch : an;
      for (const ch of this.chans) ch.trust = false; an.trust = true; this.anchor = an; this.F = an.mu / an.k; }
    let T = A.filter(ch => ch.trust);
    if (!T.length) { // the anchor faded: the strongest live partial becomes the new anchor (a new segment)
      let an = A[0]; for (const ch of A) if (ch.w > an.w) an = ch;
      for (const ch of this.chans) { ch.trust = false; ch.align = true; ch.hm.length = ch.he.length = 0; }
      an.trust = true; T = [an]; this.anchor = an; this.F = an.mu / an.k; this.gapN = Math.max(this.gapN, 999);
    }
    // after a gap with no usable partial, phase continuity is lost: start a new segment
    if (this.gapN > Math.round(0.08 * this.Fd) && this.om && this.oSeg[(this.om - 1) % this.ocap] === this.seg) { this.seg = ++this.segN; for (const ch of this.chans) { ch.align = true; ch.dev = null; } this.pred = null; }
    this.gapN = 0;
    // align partials that (re)joined to the current consensus of the settled ones
    const old = T.filter(ch => !ch.align);
    let ref;
    if (old.length) ref = this.robust(old).mu;
    else if (this.pred && this.lastSeg === this.seg) ref = this.pred.tau + this.pred.r * (tRep - this.pred.t) + 0.5 * this.pred.a * (tRep - this.pred.t) ** 2;
    else ref = Wr;
    for (const ch of A) if (ch.align) { ch.off = ch.tj - ref; ch.align = false; ch.dev = null; ch.md = 0; ch.hm.length = ch.he.length = 0; ch.ep++; }
    let R = this.robust(T);
    // cycle slip: a sudden whole-cycle jump of one partial against the others (slow drift is left to refine())
    if (T.length >= 2) { let fixed = false;
      for (const ch of T) {
        const sw = R.sw - ch.w; if (!(sw > 0.25 * ch.w)) { ch.dev = null; continue; }
        const muo = (R.swe - ch.w * (ch.tj - ch.off)) / sw, unc = ch.mu / Math.sqrt(sw);
        const dev = (ch.tj - ch.off - muo) * ch.mu;
        if (ch.dev !== null && unc < 0.15) { const jump = dev - ch.dev, k = Math.round(jump);
          if (k && Math.abs(jump - k) < 0.3) { ch.off += k / ch.mu; ch.slips++; fixed = true; ch.dev = dev - k; continue; } }
        ch.dev = dev;
      }
      if (fixed) R = this.robust(T); }
    const mu = R.mu, s = Math.sqrt(1 / R.sw);
    for (const ch of T) ch.md += (ch.tj - ch.off - mu - ch.md) * 0.01;
    const j = this.om % this.ocap;
    this.oT[j] = tRep; this.oTau[j] = mu; this.oS[j] = s; this.oSeg[j] = this.seg; this.oN[j] = A.length; this.oDC[j] = 0; this.om++;
    if (this.lastSeg !== this.seg) this.segAt = tRep;
    this.lastSeg = this.seg; this.lastGood = nEnd;
    for (const ch of A) { ch.hm.push(this.om - 1); ch.he.push(ch.tj - ch.off); if (ch.hm.length > 1400) { ch.hm.splice(0, 150); ch.he.splice(0, 150); } }
    this.nT = T.length;
    if (this.follow && (!this.calib || this.calib.seg !== this.seg)) this.calibrateTo(this.follow, this.lastD, true);
    if (this.calib && this.calib.seg === this.seg) this.calOut(A, tRep);
    this.loop(tRep, (nEnd + 1) / fs);
    if (tRep - this.refAt > 0.25) { this.refAt = tRep; this.refine(A); }
    if (tRep - this.lastT >= this.o.step - 1e-9) { this.lastT = tRep; this.trace(); }
  }
  // weighted mean with Huber down-weighting of partials that disagree. A partial's steady offset from the others
  // (ch.md, followed over ~0.4 s) is left out of the test: it does not move the slope as long as the weights stay
  // put, while letting it trip the test made the weights flicker, and the combined time wander.
  robust(A) {
    let sw = 0, swe = 0; for (const ch of A) { sw += ch.w; swe += ch.w * (ch.tj - ch.off); }
    let mu = swe / sw;
    for (let it = 0; it < 2 && A.length > 2; it++) {
      let a = 0, b = 0;
      for (const ch of A) { const e = ch.tj - ch.off, u = Math.abs(e - mu - ch.md) * Math.sqrt(ch.w), w = ch.w * (u > 3 ? 3 / u : 1); a += w; b += w * e; }
      mu = b / a; sw = a; swe = b;
    }
    return { mu, sw, swe };
  }
  loop(tRep, tNow) { // predict tau to "now" and steer the reference time base to it
    const L = this.recent; L.push([tRep, this.oTau[(this.om - 1) % this.ocap]]);
    const n = Math.round(0.1 * this.Fd); if (L.length > n) L.splice(0, L.length - n);
    if (L.length < 5) { this.pred = null; return; }
    const t0 = L[L.length - 1][0], y0 = L[L.length - 1][1];
    let S0 = 0, S1 = 0, S2 = 0, S3 = 0, S4 = 0, T0 = 0, T1 = 0, T2 = 0;
    for (const [t, y] of L) { const x = t - t0, v = y - y0; S0++; S1 += x; S2 += x * x; S3 += x * x * x; S4 += x * x * x * x; T0 += v; T1 += x * v; T2 += x * x * v; }
    let a0, a1, a2 = 0;
    if (L.length >= 12) { // quadratic: [S0 S1 S2; S1 S2 S3; S2 S3 S4] [a0 a1 a2] = [T0 T1 T2]
      const M = [[S0, S1, S2], [S1, S2, S3], [S2, S3, S4]], d = det3(M);
      if (Math.abs(d) > 1e-30) { a0 = det3([[T0, S1, S2], [T1, S2, S3], [T2, S3, S4]]) / d; a1 = det3([[S0, T0, S2], [S1, T1, S3], [S2, T2, S4]]) / d; a2 = det3([[S0, S1, T0], [S1, S2, T1], [S2, S3, T2]]) / d; }
    }
    if (a0 === undefined) { const d = S0 * S2 - S1 * S1; a0 = (S2 * T0 - S1 * T1) / d; a1 = (S0 * T1 - S1 * T0) / d; }
    const acc = clamp(2 * a2, -0.6, 0.6), r = a1, tau = y0 + a0;
    const dt = tNow - t0, tauNow = tau + r * dt + 0.5 * acc * dt * dt;
    this.pred = { t: t0, tau, r, a: acc, corr: (tauNow - this.W) / 0.03 };
    this.rNow = clamp(r, 0.5, 2);
  }
  refine(A) { // keep every partial's frequency consistent with the anchor (Doppler is common to all partials)
    let an = this.anchor && this.anchor.alive && this.anchor.trust ? this.anchor : null;   // sticky anchor: no ping-pong
    if (!an) { for (const ch of A) if (ch.trust && (!an || ch.w > an.w)) an = ch; this.anchor = an; }
    if (!an) return;
    const am = new Map(); for (let i = Math.max(0, an.hm.length - 400); i < an.hm.length; i++) am.set(an.hm[i], an.he[i]);
    for (const ch of A) {
      if (ch === an || ch.hm.length < 0.3 * this.Fd) continue;
      const X = [], Y = [];
      for (let i = Math.max(0, ch.hm.length - 400); i < ch.hm.length; i++) { const e = am.get(ch.hm[i]); if (e !== undefined) { X.push(e); Y.push(ch.he[i] - e); } }
      const n = X.length; if (n < 0.3 * this.Fd) continue;
      let mx = 0, my = 0; for (let i = 0; i < n; i++) { mx += X[i]; my += Y[i]; } mx /= n; my /= n;
      let sxx = 0, sxy = 0; for (let i = 0; i < n; i++) { sxx += (X[i] - mx) ** 2; sxy += (X[i] - mx) * (Y[i] - my); }
      if (!(sxx > 0)) continue;
      const eps = sxy / sxx; let rs = 0; for (let i = 0; i < n; i++) rs += (Y[i] - my - eps * (X[i] - mx)) ** 2;
      const neff = Math.max(3, n * this.enbw / this.Fd), se = Math.sqrt(rs / Math.max(1, n - 2) / sxx * n / neff);
      const span = X[n - 1] - X[0], sig = Math.abs(eps) > 4 * se;
      const fix = e => { const f = 1 + e, e0 = ch.tj - ch.off; ch.mu *= f; ch.off -= ch.tj * e / f; ch.tj /= f; ch.t1 /= f; ch.t2 /= f; ch.t3 /= f; ch.hm.length = ch.he.length = 0;
        if (ch.cal) { const rn = ch.cal.r / f; ch.cal.eref = e0 - (e0 - ch.cal.eref) * rn / ch.cal.r; ch.cal.r = rn; } };
      if (!ch.trust) {
        if (sig && Math.abs(eps) * span * ch.mu > 0.003 && Math.abs(eps) < 0.05) { fix(eps); ch.dev = null; }
        else if (se < 1.5e-6 && se * span * ch.mu < 0.02) { ch.trust = true; ch.align = true; this.changedAt = this.t; }
      } else if (sig) {   // any significant disagreement: a partial running a few ppm fast drifts many sigma away within seconds
        if (Math.abs(eps) > 3e-4) { fix(eps); ch.trust = false; ch.dev = null; this.changedAt = this.t; }   // something changed: check it again
        else fix(0.8 * eps);                                                       // small, continuous correction
      }
    }
  }
  trace() { // Doppler ratio over the last Wv seconds, every 'step' seconds
    const tE = this.oT[(this.om - 1) % this.ocap], f = this.fit(tE - this.o.Wv, tE);
    if (!f) return;
    const g = this.calib && this.oDC[(this.om - 1) % this.ocap] ? this.fit(tE - this.o.Wv, tE, undefined, 'D') : null;
    const j = this.tn % this.tcap;
    this.tT[j] = f.t; this.tR[j] = f.r; this.tSR[j] = f.sr; this.tSeg[j] = this.seg; this.tF[j] = this.F; this.tQe[j] = f.q.e; this.tQa[j] = f.q.a; this.tQw[j] = f.q.w1;
    this.tRc[j] = g ? g.r : NaN; this.tSRc[j] = g ? g.sr : NaN; this.tDc[j] = g ? g.y : NaN; this.tCc[j] = g ? g.seg : 0; this.tn++;
    this.ver++;
  }
  // straight-line fit over [t0, t1] inside the newest segment. kind 'tau': slope = Doppler ratio relative to the
  // lock-time frequency; kind 'D': calibrated, slope = ratio - 1. Error bar from the residuals of a quadratic
  // (so a steady acceleration inside the window is not counted as noise) and the noise correlation length.
  fit(t0, t1, seg, kind) {
    if (!this.om) return null;
    const D = kind === 'D', last = this.om - 1, Y = D ? this.oD : this.oTau, SG = D ? this.oDS : this.oS;
    const sg = seg === undefined ? (D ? this.oDC[last % this.ocap] : this.oSeg[last % this.ocap]) : seg, key = D ? this.oDC : this.oSeg;
    if (D && !sg) return null;
    const lo = Math.max(0, this.om - this.ocap), tr = this.oT[last % this.ocap], yr = Y[last % this.ocap];
    const xs = [], ys = [], ws = [];
    for (let i = last; i >= lo; i--) { const j = i % this.ocap, t = this.oT[j]; if (t < t0) break; if (t > t1 || key[j] !== sg) continue;
      xs.push(t - tr); ys.push(Y[j] - yr); ws.push(1 / (SG[j] * SG[j] + 1e-24)); }
    const n = xs.length; if (n < 6) return null;
    const ta = xs[n - 1] + tr, tb = xs[0] + tr; if (tb - ta < 0.6 * (t1 - t0)) return null;
    // equal weights (noise-based weights follow the motion and skew the window), except clearly worse samples (fades)
    const sm = ws.slice().sort((x, y) => y - x)[n >> 1];
    for (let i = 0; i < n; i++) ws[i] = ws[i] >= sm / 9 ? 1 : ws[i] * 9 / sm;
    let S = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0;
    for (let i = 0; i < n; i++) { const w = ws[i], x = xs[i], y = ys[i]; S += w; Sx += w * x; Sy += w * y; Sxx += w * x * x; Sxy += w * x * y; }
    const d = S * Sxx - Sx * Sx; if (!(d > 0)) return null;
    const r = (S * Sxy - Sx * Sy) / d, a = (Sy - r * Sx) / S, xm = Sx / S;
    // noise from the residuals of a cubic, so that smooth motion inside the window (acceleration and its change,
    // e.g. a hand swinging back and forth) is not counted as noise; the 4 fitted terms take 4 of only ~neff
    // independent values, which the divisor allows for
    const NP = 4, h = Math.max(1e-6, (tb - ta) / 2), q = Array.from({ length: NP }, () => new Array(NP).fill(0)), v = new Array(NP).fill(0);
    for (let i = 0; i < n; i++) { const x = (xs[i] - xm) / h, w = ws[i], b = [1, x, x * x, x * x * x]; for (let p = 0; p < NP; p++) { v[p] += w * b[p] * ys[i]; for (let o = 0; o < NP; o++) q[p][o] += w * b[p] * b[o]; } }
    const cf = solveN(q, v); let rs = 0;
    if (cf) for (let i = 0; i < n; i++) { const x = (xs[i] - xm) / h; rs += ws[i] * (ys[i] - cf[0] - x * (cf[1] + x * (cf[2] + x * cf[3]))) ** 2; }
    const neff = Math.max(3, (tb - ta) * this.enbw), chi = rs / Math.max(1, n * (1 - NP / Math.max(NP + 1, neff)));
    const sr = Math.sqrt(S / d * chi * n / neff);
    const tm = xm + tr;
    return { r: D ? 1 + r : r, sr, t: tm, n, y: a + yr + r * xm, seg: sg, q: winRule(xs.map(x => x - xm), ws, this.fk2, this.fk4) };
  }
  // Rest calibration: every live partial gets its own rest rate over [t0, t1], so later the Doppler ratio of each
  // partial is exact whatever small frequency differences remain between them.
  calibrate(t0, t1) {
    if (!this.locked || !this.om) return null;
    const seg = this.oSeg[(this.om - 1) % this.ocap], tAt = m => this.oT[m % this.ocap];
    let n = 0, an = null;
    for (const ch of this.chans) {
      ch.cal = null; ch.ddev = null; ch.dm = 0; if (!ch.alive) continue;
      let S = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0, k = 0, ta = Infinity, tb = -Infinity; const e0 = ch.he.length ? ch.he[0] : 0;
      for (let i = 0; i < ch.hm.length; i++) { const m = ch.hm[i]; if (m < this.om - this.ocap || this.oSeg[m % this.ocap] !== seg) continue; const t = tAt(m); if (t < t0 || t > t1) continue;
        const x = t - t1, y = ch.he[i] - e0; S++; Sx += x; Sy += y; Sxx += x * x; Sxy += x * y; k++; if (t < ta) ta = t; if (t > tb) tb = t; }
      if (k < 10 || tb - ta < 0.7 * (t1 - t0)) continue;
      const d = S * Sxx - Sx * Sx, r = (S * Sxy - Sx * Sy) / d, a = (Sy - r * Sx) / S;
      ch.cal = { r, eref: a + e0, ep: ch.ep, o: 0 }; n++;
      if (!an || ch.w > an.w) an = ch;
    }
    // was it really still? change of the Doppler ratio across the window, from a quadratic fit of the best partial
    let dr = 0;
    if (an) { const X = [], Y = [], e0 = an.he[0]; for (let i = 0; i < an.hm.length; i++) { const m = an.hm[i]; if (m < this.om - this.ocap || this.oSeg[m % this.ocap] !== seg) continue; const t = tAt(m); if (t >= t0 && t <= t1) { X.push(t - (t0 + t1) / 2); Y.push(an.he[i] - e0); } }
      if (X.length > 12) { const q = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0]; for (let i = 0; i < X.length; i++) { const b = [1, X[i], X[i] * X[i]]; for (let p = 0; p < 3; p++) { v[p] += b[p] * Y[i]; for (let o = 0; o < 3; o++) q[p][o] += b[p] * b[o]; } }
        const dq = det3(q); if (Math.abs(dq) > 0) dr = Math.abs(2 * det3([[q[0][0], q[0][1], v[0]], [q[1][0], q[1][1], v[1]], [q[2][0], q[2][1], v[2]]]) / dq) * (t1 - t0); } }
    if (!n) { this.calib = null; return null; }
    this.calib = { seg, tref: t1, t0, n, F: an.mu / an.k * an.cal.r, k: an.k, seg2: ++this.dsegN, dr };
    this.lastD = 0; this.lastDid = 0; this.bridged = null; this.ver++; this.prof = this.profile();
    return this.calib;
  }
  // levels of the live partials (dB, loudest = 0), by harmonic number
  profile() { const m = new Map(); let mx = -Infinity; if (!this.chans) return m;
    for (const ch of this.chans) if (ch.alive) { const db = 10 * Math.log10(ch.a2 + 1e-30); m.set(ch.k, db); if (db > mx) mx = db; }
    for (const [k, db] of m) m.set(k, db - mx); return m; }
  // After a break, is the new sound the reference source again (heard as harmonic M of it)? Every strong partial must
  // be one the source has, and the source's strong partials must be there, with similar levels; and its pitch must
  // hold steady for a quarter second (speech glides, a moving source cannot change its Doppler ratio by 2 % so fast).
  // Without this, speech near a quarter of a 1 kHz reference was taken for the source and showed 26 m/s.
  sameSource(M, tref) {
    const P = this.prof; if (!P || !P.size) return true;
    if (tref - this.segAt < 0.25) return false;
    const a = this.fit(tref - 0.25, tref - 0.125, this.seg), b = this.fit(tref - 0.125, tref, this.seg);
    if (!a || !b || Math.abs(b.r / a.r - 1) > 0.02) return false;
    const N = this.profile(); let bad = 0, n = 0, d2 = 0;
    for (const [j, db] of N) { if (db < -15) continue; const k = j * M, kr = Math.round(k);
      if (Math.abs(k - kr) > 1e-6 || !P.has(kr) || P.get(kr) < -25) { bad++; continue; } n++; d2 += (db - P.get(kr)) ** 2; }
    for (const [k, db] of P) { if (db < -15) continue; const j = k / M, jr = Math.round(j); if (Math.abs(j - jr) > 1e-6) continue; if (!N.has(jr) || N.get(jr) < -25) bad++; }
    return !bad && (!n || Math.sqrt(d2 / n) < 10);
  }
  // Reference from a known rest frequency f0 (the fundamental, Hz): every partial k gets the rest rate k*f0/mu,
  // so speed and distance start at once without a still period (the clocks' difference is then not removed).
  // D0 continues the distance from an earlier stretch. Returns null if the sound does not match f0.
  calibrateTo(f0, D0, carry) {
    if (!this.locked || !this.om || !this.chans || this.oSeg[(this.om - 1) % this.ocap] !== this.seg) return null;
    const q = this.F * this.rNow / f0;   // which harmonic of f0 the tracked fundamental is (a weak fundamental can be skipped)
    let M = 1; for (const m of [1, 2, 3, 4, 1 / 2, 1 / 3, 1 / 4]) if (Math.abs(Math.log(q / m)) < Math.abs(Math.log(q / M))) M = m;
    if (Math.abs(q / M - 1) > 0.15) { this.followMiss = q; return null; }
    const Fr = M * f0, tref = this.oT[(this.om - 1) % this.ocap]; let n = 0;
    if (carry && !this.sameSource(M, tref)) { this.followMiss = q; return null; }
    this.followMiss = 0;
    // carrying the distance across a break: add the movement during it, from the speeds just before and just after
    if (carry && this.lastDid) {
      const gap = tref - this.lastDt, f = this.fit(this.lastDt - 0.25, this.lastDt, this.lastDid, 'D'), after = this.F * this.rNow / Fr;
      const add = f && gap > 0 && gap <= 2 ? ((f.r - 1) + (after - 1)) / 2 * gap : 0;
      D0 += add; this.bridged = { gap, add, ok: !!f && gap <= 2, at: tref };
    }
    for (const ch of this.chans) {
      const r = ch.k * Fr / ch.mu; ch.ddev = null;
      ch.dm = 0; if (ch.alive && !ch.align) { ch.cal = { r, eref: ch.tj - ch.off, ep: ch.ep, o: D0 }; n++; }
      else ch.cal = { r, eref: 0, ep: -1, o: D0 };   // not heard yet: lined up with the others when it joins
    }
    if (!n) { for (const ch of this.chans) ch.cal = null; return null; }
    this.calib = { seg: this.seg, tref, t0: tref, n, F: f0, k: 1, seg2: ++this.dsegN, dr: 0, known: true, M };
    this.lastD = D0; this.ver++; if (!this.prof || !this.prof.size) this.prof = this.profile();
    return this.calib;
  }
  // f0 (Hz) or null. fresh: a new reference (distance restarts at 0) rather than the one a calibration just measured
  setFollow(f0, fresh) { this.follow = f0 || null; this.followMiss = 0; if (fresh) { this.uncalibrate(); this.lastD = 0; this.lastDid = 0; this.bridged = null; this.prof = null; } }
  uncalibrate() { this.calib = null; if (this.chans) for (const ch of this.chans) ch.cal = null; }
  calOut(A, tRep) { // D = tau_true - t relative to the calibration (approach distance = c * D), combined robustly
    const C = this.calib, L = [];
    for (const ch of A) { const k = ch.cal; if (!k) continue; L.push(ch); ch.Dj = (ch.tj - ch.off - k.eref) / k.r - (tRep - C.tref) + k.o; }
    if (!L.length) return;
    const wm = arr => { let a = 0, b = 0; for (const ch of arr) { a += ch.w; b += ch.w * ch.Dj; } return { a, b, m: b / a }; };
    const good = L.filter(ch => ch.cal.ep === ch.ep);
    if (!good.length) { // every calibrated partial restarted its phase: the distance cannot be carried across
      for (const ch of L) { ch.cal.o += this.lastD - ch.Dj; ch.Dj = this.lastD; ch.cal.ep = ch.ep; ch.ddev = null; ch.dm = 0; } C.seg2 = ++this.dsegN;
    } else { const G = wm(good); for (const ch of L) if (ch.cal.ep !== ch.ep) { ch.cal.o += G.m - ch.Dj; ch.Dj = G.m; ch.cal.ep = ch.ep; ch.ddev = null; ch.dm = 0; } } // rejoin without a jump
    // robust mean, then whole-cycle slip repair in this domain (also covers partials that are not 'trusted')
    let W = wm(L), mu = W.m;   // (a partial's steady offset ch.dm is left out of the test, as in robust())
    for (let it = 0; it < 2 && L.length > 2; it++) { let a = 0, b = 0; for (const ch of L) { const u = Math.abs(ch.Dj - mu - ch.dm) * Math.sqrt(ch.w), w = ch.w * (u > 3 ? 3 / u : 1); a += w; b += w * ch.Dj; } mu = b / a; W = { a, b, m: mu }; }
    if (L.length >= 2) { let fixed = false;
      for (const ch of L) { const sw = W.a - ch.w; if (!(sw > 0.25 * ch.w)) { ch.ddev = null; continue; }
        const cyc = ch.mu * ch.cal.r, dev = (ch.Dj - (W.b - ch.w * ch.Dj) / sw) * cyc;
        if (ch.ddev !== null && cyc / Math.sqrt(sw) < 0.15) { const j = dev - ch.ddev, k = Math.round(j); if (k && Math.abs(j - k) < 0.3) { ch.cal.o -= k / cyc; ch.Dj -= k / cyc; ch.ddev = dev - k; fixed = true; continue; } }
        ch.ddev = dev; }
      if (fixed) { W = wm(L); mu = W.m; } }
    for (const ch of L) ch.dm += (ch.Dj - mu - ch.dm) * 0.01;
    const j = (this.om - 1) % this.ocap;
    this.oD[j] = mu; this.oDS[j] = Math.sqrt(1 / W.a); this.oDC[j] = C.seg2; this.lastD = mu; this.lastDt = tRep; this.lastDid = C.seg2;
  }
  settled() { return this.locked ? this.t - this.changedAt : 0; }
  last() { if (!this.om) return null; const j = (this.om - 1) % this.ocap; return { t: this.oT[j], tau: this.oTau[j], s: this.oS[j], seg: this.oSeg[j], n: this.oN[j] }; }
  // tau at time t (interpolated) in the given segment, or null
  tauAt(t, seg, kind) {
    const lo = Math.max(0, this.om - this.ocap), D = kind === 'D', Y = D ? this.oD : this.oTau, key = D ? this.oDC : this.oSeg;
    for (let i = this.om - 1; i > lo; i--) { const j = i % this.ocap, k = (i - 1) % this.ocap;
      if (this.oT[k] <= t && this.oT[j] >= t) { if (key[j] !== seg || key[k] !== seg) return null; const u = (t - this.oT[k]) / (this.oT[j] - this.oT[k] || 1); return Y[k] + u * (Y[j] - Y[k]); }
      if (this.oT[j] < t) break; }
    return null;
  }

  update() {
    const c = this.coarse(); this.co = c; const now = this.raw.n, fs = this.fs;
    if (!this.locked) {
      if (c.valid) { if (this.pend && Math.abs(c.f0 / this.pend.f0 - 1) < 0.015) this.pendCnt++; else { this.pend = c; this.pendCnt = 1; } if (this.pendCnt >= 2) this.lock(c); }
      else { this.pend = null; this.pendCnt = 0; }
      return;
    }
    const alive = this.chans.some(ch => ch.alive), fresh = (now - this.lastGood) / fs < 0.25;
    if (alive && fresh) this.bad = 0; else this.bad++;
    if (c.valid) {
      const q = c.f0 / (this.F * this.rNow);
      const rel = [1, 2, 3, 4, 0.5, 1 / 3, 0.25, 1.5, 2 / 3].some(x => Math.abs(q / x - 1) < 0.03);
      this.other = rel ? 0 : this.other + 1;
    } else this.other = 0;
    if (this.bad >= 6 || (this.other >= 4 && this.bad >= 1) || this.other >= 12) { this.unlock(); if (c.valid) { this.pend = c; this.pendCnt = 1; } }
  }
}
function det3(m) { return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); }

// ---------------- Doppler formulas ----------------
// r = f_received / f_rest. Positive speed = approaching.
const vFromRatio = (r, c, mover) => mover === 'obs' ? c * (r - 1) : c * (1 - 1 / r);
const dvdr = (r, c, mover) => mover === 'obs' ? c : c / (r * r);

// The slope of a weighted straight-line fit of phase over a window is a weighted average of the instantaneous
// frequency f(t + u) with weight W(u) proportional to the sum of w_i x_i over the samples beyond u (x about the
// weighted mean time). Its moments are m_k = sum(w x^(k+2)) / ((k+1) sum(w x^2)). Three points matching the mean
// m1 and the central moments mu2, mu4 reproduce it exactly up to 5th-order terms of f:
//   f_window = w0 f(e) + w1 (f(e - a) + f(e + a)),  e = m1,  a^2 = mu4 / mu2,  w1 = mu2^2 / (2 mu4),  w0 = 1 - 2 w1.
// The count of samples matters: an 11-point stand-in for a 51-sample window overstates the smoothing of the curve
// near the pass by 14 %, which biased the closest distance by about -3 sigma.
// k2, k4: 2nd and 4th cumulants of any further smoothing (the tracker's filters), added to the window's.
function winRule(x, w, k2, k4) {
  let S2 = 0, S3 = 0, S4 = 0, S5 = 0, S6 = 0;
  for (let i = 0; i < x.length; i++) { const u = x[i], ww = w ? w[i] : 1, u2 = u * u; S2 += ww * u2; S3 += ww * u2 * u; S4 += ww * u2 * u2; S5 += ww * u2 * u2 * u; S6 += ww * u2 * u2 * u2; }
  if (!(S2 > 0)) return { e: 0, a: 0, w1: 0 };
  return momRule(S3 / (2 * S2), S4 / (3 * S2), S5 / (4 * S2), S6 / (5 * S2), k2, k4);
}
// the 3-point rule from the raw moments m1..m4 of a weight (total 1), widened by further smoothing (cumulants k2, k4)
function momRule(m1, m2, m3, m4, k2, k4) {
  let mu2 = m2 - m1 * m1, mu4 = m4 - 4 * m1 * m3 + 6 * m1 * m1 * m2 - 3 * m1 ** 4;
  if (k2) { const c4 = mu4 - 3 * mu2 * mu2 + (k4 || 0); mu2 += k2; mu4 = c4 + 3 * mu2 * mu2; }
  if (!(mu2 > 0 && mu4 > 0)) return { e: m1, a: 0, w1: 0 };
  return { e: m1, a: Math.sqrt(mu4 / mu2), w1: mu2 * mu2 / (2 * mu4) };
}
// the rule of a full, evenly weighted window of W seconds at the tracker's output rate (about 250 per second)
const uniRule = new Map();
function ruleOf(W) {
  let q = uniRule.get(W); if (q) return q;
  const n = Math.max(2, Math.round(W * 250) + 1), x = []; for (let i = 0; i < n; i++) x.push((i - (n - 1) / 2) / 250);
  q = winRule(x); uniRule.set(W, q); return q;
}
// pass-by model: a source (or the observer) moving on a straight line at speed v, closest distance d at time tc.
// Received phase in source seconds: moving source -> its emission time; moving observer -> t - R(t)/c.
function passPhase(t, P, c, mover) {
  const v = P[1], d = P[2], s = t - P[3];
  if (mover === 'obs') return t - Math.sqrt(d * d + v * v * s * s) / c;
  const c2 = c * c, v2 = v * v; return P[3] + (c2 * s - Math.sqrt(Math.max(0, c2 * (d * d + v2 * s * s) - v2 * d * d))) / (c2 - v2);
}
// frequency the meter would show at t. W: 0 = instantaneous; a number = an even window of W seconds; or the window
// rule {e, a, w1} that the tracker stored with the trace point
function passModel(t, P, c, mover, W) { // P = [F, v, d, tc]
  if (W) { const q = typeof W === 'number' ? ruleOf(W) : W;
    if (q.w1 > 0) return (1 - 2 * q.w1) * passModel(t + q.e, P, c, mover, 0) + q.w1 * (passModel(t + q.e - q.a, P, c, mover, 0) + passModel(t + q.e + q.a, P, c, mover, 0));
    return passModel(t + q.e, P, c, mover, 0); }
  const F = P[0], v = P[1], d = P[2], s = t - P[3];
  if (mover === 'obs') { const R = Math.sqrt(d * d + v * v * s * s); return F * (1 - v * v * s / (R * c)); }
  const c2 = c * c, v2 = v * v, D = c2 * (d * d + v2 * s * s) - v2 * d * d;
  const u = (c2 * s - Math.sqrt(Math.max(0, D))) / (c2 - v2);          // emission time relative to tc
  const R = Math.sqrt(d * d + v2 * u * u);
  return F / (1 + v2 * u / (R * c));
}
// Levenberg-Marquardt fit of the pass-by curve to (t, f, sigma)
function passFit(T, Fq, S, c, mover, guess, W) {   // W: a window length, or one window rule per point
  const n = T.length; if (n < 12) return null;
  const rw = new Float64Array(n).fill(1);   // robustness weights (sqrt), see below
  const res = P => { const r = new Float64Array(n); for (let i = 0; i < n; i++) r[i] = rw[i] * (Fq[i] - passModel(T[i], P, c, mover, Array.isArray(W) ? W[i] : W)) / S[i]; return r; };
  const cost = r => { let s = 0; for (let i = 0; i < n; i++) s += r[i] * r[i]; return s; };
  const fitFrom = P0 => {
    let P = P0.slice(), r = res(P), C = cost(r), lam = 1e-3;
    for (let it = 0; it < 80; it++) {
      // numeric Jacobian
      const J = [], h = [Math.max(1e-7 * P[0], 1e-6), Math.max(1e-5 * P[1], 1e-5), Math.max(1e-5 * P[2], 1e-5), 1e-5];
      for (let k = 0; k < 4; k++) { const Q = P.slice(); Q[k] += h[k]; const rq = res(Q); const col = new Float64Array(n); for (let i = 0; i < n; i++) col[i] = (rq[i] - r[i]) / h[k]; J.push(col); }
      const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], g = [0, 0, 0, 0];
      for (let a = 0; a < 4; a++) { for (let b = a; b < 4; b++) { let s = 0; for (let i = 0; i < n; i++) s += J[a][i] * J[b][i]; A[a][b] = A[b][a] = s; } let s = 0; for (let i = 0; i < n; i++) s += J[a][i] * r[i]; g[a] = -s; }
      let improved = false;
      for (let tries = 0; tries < 12; tries++) {
        const M = A.map((row, i) => row.map((v, j) => i === j ? v * (1 + lam) + 1e-30 : v));
        const dP = solve4(M, g); if (!dP) { lam *= 10; continue; }
        const Q = P.map((v, k) => v + dP[k]); Q[1] = Math.max(0.01, Math.min(0.9 * c, Q[1])); Q[2] = Math.max(0.01, Q[2]);
        const rq = res(Q), Cq = cost(rq);
        if (Cq < C) { const rel = (C - Cq) / C; P = Q; r = rq; C = Cq; lam = Math.max(1e-9, lam / 4); improved = true; if (rel < 1e-10) it = 999; break; }
        lam *= 6;
      }
      if (!improved) break;
    }
    return { P, C };
  };
  let best = null;
  for (const m of [0.5, 1, 2]) { const P0 = guess.slice(); P0[2] *= m; const f = fitFrom(P0); if (!best || f.C < best.C) best = f; }
  // Points far off the curve get less say (Huber, at 2.5 times the typical scatter): an echo from the ground makes
  // the heard frequency jump where the two paths cancel, and those few points pulled the closest distance by cm.
  for (let it = 0; it < 3; it++) {
    const r0 = res(best.P), a = Array.from(r0, (x, i) => Math.abs(x) / rw[i]), sc = 1.4826 * median(a);
    let ch = 0; for (let i = 0; i < n; i++) { const w = a[i] > 2.5 * sc ? Math.sqrt(2.5 * sc / a[i]) : 1; if (Math.abs(w - rw[i]) > 0.01) ch++; rw[i] = w; }
    if (!ch) break; best = fitFrom(best.P);
  }
  // covariance from J^T J at the optimum
  const P = best.P, r = res(P), h = [Math.max(1e-7 * P[0], 1e-6), Math.max(1e-5 * P[1], 1e-5), Math.max(1e-5 * P[2], 1e-5), 1e-5], J = [];
  for (let k = 0; k < 4; k++) { const Q = P.slice(); Q[k] += h[k]; const rq = res(Q), col = new Float64Array(n); for (let i = 0; i < n; i++) col[i] = (rq[i] - r[i]) / h[k]; J.push(col); }
  const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]];
  for (let a = 0; a < 4; a++) for (let b = a; b < 4; b++) { let s = 0; for (let i = 0; i < n; i++) s += J[a][i] * J[b][i]; A[a][b] = A[b][a] = s; }
  // Error bars from the residuals themselves, allowing for their correlation over 6 neighbours (0.3 s): points 0.05 s
  // apart come from overlapping 0.2 s windows and share noise. Treated as independent, the speed's error bar came out
  // too large and the distance's too small (checked over 150 passes per condition in test/mc.js).
  const Ci = inv4(A), chi = best.C / Math.max(1, n - 4), V = Ci ? hacCov(J, r, T, 6, Ci) : null;
  const sd = V ? [0, 1, 2, 3].map(i => Math.sqrt(Math.max(0, V[i][i]))) : [NaN, NaN, NaN, NaN];
  let e2 = 0; for (let i = 0; i < n; i++) e2 += (r[i] / (rw[i] || 1) * S[i]) ** 2;
  // slow: what is left over around the curve changes slowly (an echo), rather than fast (a source whose own pitch
  // wobbles at a few hertz): the correlation of residuals 2 points (0.1 s) apart
  let r0 = 0, r2 = 0; for (let i = 0; i < n; i++) { r0 += r[i] * r[i]; if (i + 2 < n) r2 += r[i] * r[i + 2]; }
  return { F: P[0], v: P[1], d: P[2], tc: P[3], sF: sd[0], sv: sd[1], sd: sd[2], stc: sd[3], chi, n, P, rmsHz: Math.sqrt(e2 / n), rho2: r2 / r0, slow: r2 / r0 > 0.3 };
}
// Covariance of fitted parameters when neighbouring residuals are correlated (Newey-West): Ai B Ai, where B sums
// g_i g_j' over pairs up to L points apart with weights 1 - l/(L+1), g_i = J_i r_i (J and r already divided by the
// point's sigma), pairs only across even spacing in T. Ai: (J'J)^-1.
function hacCov(J, r, T, L, Ai) {
  const p = J.length, n = r.length, B = Array.from({ length: p }, () => new Array(p).fill(0)), g = new Float64Array(p), h = new Float64Array(p);
  const dts = []; for (let i = 1; i < n; i++) dts.push(T[i] - T[i - 1]); const dt = median(dts);
  for (let i = 0; i < n; i++) {
    for (let a = 0; a < p; a++) g[a] = J[a][i] * r[i];
    for (let l = 0; l <= L && i + l < n; l++) {
      if (l && T[i + l] - T[i] > (l + 0.5) * dt) break;
      const w = l ? 1 - l / (L + 1) : 0.5, j = i + l;
      for (let a = 0; a < p; a++) h[a] = J[a][j] * r[j];
      for (let a = 0; a < p; a++) for (let b = 0; b < p; b++) B[a][b] += w * (g[a] * h[b] + h[a] * g[b]);
    }
  }
  const M = Ai.map(row => row.map((_, b) => row.reduce((s, x, k) => s + x * B[k][b], 0)));
  return M.map(row => Ai[0].map((_, b) => row.reduce((s, x, k) => s + x * Ai[k][b], 0) * n / Math.max(1, n - p)));
}
function solve4(A, b) { // Gaussian elimination with partial pivoting
  const M = A.map((r, i) => r.concat([b[i]])), n = 4;
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    if (!(Math.abs(M[p][i]) > 1e-300)) return null; [M[i], M[p]] = [M[p], M[i]];
    for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; } }
  const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
function inv4(A) { const I = []; for (let k = 0; k < 4; k++) { const e = [0, 0, 0, 0]; e[k] = 1; const x = solve4(A, e); if (!x) return null; I.push(x); } return I.map((_, i) => I.map(col => col[i])); }

// Find a completed pass in a frequency trace and fit it. Returns null when there is none.
// tr: { t: [], f: [], s: [] } of one continuous segment, oldest first.
function findPass(tr, c, mover, opt) {
  const o = Object.assign({ after: 1.2, before: 0.8, span: 5, minDrop: 4e-4, force: false, W: 0, from: -Infinity }, opt || {});
  const n = tr.t.length; if (n < 20) return null;
  const T = tr.t, Fq = tr.f, tEnd = T[n - 1];
  // smoothed slope over +-0.25 s
  let best = -1, bsl = 0;
  for (let i = 0; i < n; i++) {
    const t = T[i]; if (t < o.from || (!o.force && (tEnd - t < o.after || t - T[0] < o.before))) continue;
    let a = i, b = i; while (a > 0 && t - T[a - 1] <= 0.25) a--; while (b < n - 1 && T[b + 1] - t <= 0.25) b++;
    if (b - a < 4) continue;
    let S = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0; for (let k = a; k <= b; k++) { const x = T[k] - t, y = Fq[k] / Fq[i] - 1; S++; Sx += x; Sy += y; Sxx += x * x; Sxy += x * y; }
    const sl = (S * Sxy - Sx * Sy) / (S * Sxx - Sx * Sx);
    if (sl < bsl) { bsl = sl; best = i; }
  }
  if (best < 0) return null;
  const tc0 = T[best];
  // data window and plateau levels
  const sel = []; for (let i = 0; i < n; i++) if (Math.abs(T[i] - tc0) <= o.span && T[i] >= o.from - 1.5) sel.push(i);
  if (sel.length < 20) return null;
  const pre = sel.filter(i => T[i] < tc0 - 0.3).map(i => Fq[i]), post = sel.filter(i => T[i] > tc0 + 0.3).map(i => Fq[i]);
  if (pre.length < 4 || post.length < 4) return null;
  const med = a => { const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1]; };
  const fa = med(pre.slice(0, Math.max(4, pre.length >> 1))), fr = med(post.slice(-Math.max(4, post.length >> 1)));
  const drop = (fa - fr) / (fa + fr); if (!(drop > o.minDrop)) return null;
  const F0 = mover === 'obs' ? (fa + fr) / 2 : 2 * fa * fr / (fa + fr), v0 = Math.min(0.5 * c, 1.15 * c * drop);
  const d0 = clamp(F0 * v0 * v0 / (c * Math.max(1e-9, -bsl * Fq[best])), 0.05, 500);
  const t = sel.map(i => T[i]), f = sel.map(i => Fq[i]), s = sel.map(i => Math.sqrt(tr.s[i] * tr.s[i] + (2e-6 * Fq[i]) ** 2));
  const R = passFit(t, f, s, c, mover, [F0, v0, d0, tc0], tr.q ? sel.map(i => tr.q[i]) : o.W);
  if (!R) return null;
  R.t0 = t[0]; R.t1 = t[t.length - 1]; R.drop = drop;
  return R;
}

// The newest stretch of the tracker's frequency trace (one lock), the last 'span' seconds: time, frequency, its sigma
// and the window rule of every point.
function traceOf(E, span) {
  const tr = { t: [], f: [], s: [], q: [], seg: 0, tEnd: 0 }; if (!E.tn) return tr;
  const last = (E.tn - 1) % E.tcap, seg = E.tSeg[last], tEnd = E.tT[last], N = Math.min(E.tn, E.tcap); tr.seg = seg; tr.tEnd = tEnd;
  for (let i = E.tn - N; i < E.tn; i++) { const j = i % E.tcap; if (E.tSeg[j] !== seg || E.tT[j] < tEnd - span) continue;
    tr.t.push(E.tT[j]); tr.f.push(E.tF[j] * E.tR[j]); tr.s.push(E.tF[j] * E.tSR[j]); tr.q.push({ e: E.tQe[j], a: E.tQa[j], w1: E.tQw[j] }); }
  return tr;
}
// Watches the tracker's frequency trace and reports each completed pass once (later fits of the same pass refine it).
class PassWatch {
  constructor() { this.found = []; this.seg = -1; }
  check(E, c, mover) {
    if (!E.tn) return null;
    const tr = traceOf(E, 14), seg = tr.seg, tEnd = tr.tEnd;
    const prev = this.found.filter(p => p.seg === seg), lastTc = prev.length ? prev[prev.length - 1].tc : -Infinity;
    // first refine the newest pass while it is still recent, then look for a new one after it
    let upd = null;
    if (prev.length && tEnd - lastTc < 5) {
      const R = findPass(tr, c, mover, { W: E.o.Wv, from: lastTc - 1.5 }), P = prev[prev.length - 1];
      if (R && Math.abs(R.tc - P.tc) < 1.5 && this.ok(R, tr, tEnd, c)) { Object.assign(P, R, { seg, n0: P.n0 }); upd = P; }
    }
    const R = findPass(tr, c, mover, { W: E.o.Wv, from: lastTc + 2.5 });
    if (R && this.ok(R, tr, tEnd, c) && !this.found.some(p => p.seg === seg && Math.abs(p.tc - R.tc) < 2.5)) { R.seg = seg; R.n0 = this.found.length + 1; R.mover = mover; this.found.push(R); return { pass: R, isNew: true }; }
    return upd ? { pass: upd, isNew: false } : null;
  }
  // A pass must change the pitch clearly more than whatever is left over around the fitted curve (15 times its RMS):
  // a source whose own pitch wobbles otherwise produced tiny "passes" at walking pace a few cm away. How well the
  // curve fits is not judged by chi^2 itself (a wobbling source can be far above the noise and still well measured;
  // its error bars come from the residuals).
  ok(R, tr, tEnd, c) {
    return R.v > 0.1 && R.v < 0.8 * c && R.d > 0.3 && R.d < 300 && R.sv < 0.15 * R.v + 0.03 && 2 * R.v / c * R.F > 15 * R.rmsHz && R.tc > tr.t[0] + 0.3 && R.tc < tEnd - 0.8;
  }
  clear() { this.found = []; }
}

// ---------------- ambulance siren: two alternating tones ("pee-poh") ----------------
// Japan's standard (Fire and Disaster Management Agency notice, 1970): high 960 Hz and low 770 Hz, "roughly", 0.65 s
// each, 1.3 s per cycle, with a 10 Hz vibrato. Vehicles differ (pitch by a few hertz or more, timing and gaps, timbre,
// pitch or loudness vibrato), so nothing below relies on those numbers: steady bursts are found in the sound, each
// one is measured on its own (its vibrato, if any, fitted away), the bursts are sorted into the high and the low tone
// by comparing neighbours, and the pass fit learns this vehicle's own two tones together with speed and distance.
// Sweeping sounds (the "woo" used at crossings) never form a steady burst and are left out.
const median = a => { const b = Array.from(a).sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[n >> 1] : (b[n / 2 - 1] + b[n / 2]) / 2) : NaN; };
function firLP(fc, fs, n) { // windowed-sinc low-pass (Blackman), odd length, unit DC gain
  const h = new Float64Array(n), m = (n - 1) / 2; let s = 0;
  for (let i = 0; i < n; i++) { const x = i - m, w = 0.42 - 0.5 * Math.cos(TAU * i / (n - 1)) + 0.08 * Math.cos(2 * TAU * i / (n - 1));
    h[i] = (x === 0 ? 2 * fc / fs : Math.sin(TAU * fc / fs * x) / (Math.PI * x)) * w; s += h[i]; }
  for (let i = 0; i < n; i++) h[i] /= s; return h;
}
function solveN(A, b) { // Gaussian elimination with partial pivoting (small dense systems)
  const n = b.length, M = A.map((r, i) => r.concat([b[i]]));
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k;
    if (!(Math.abs(M[p][i]) > 1e-300)) return null; [M[i], M[p]] = [M[p], M[i]];
    for (let k = i + 1; k < n; k++) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; } }
  const x = new Array(n); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
  return x;
}
// A^p for a small symmetric matrix A (Jacobi eigenvalues; eigenvalues kept above 1e-6)
function symPow(A, p) {
  const n = A.length, a = A.map(r => r.slice()), V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : 0));
  for (let sweep = 0; sweep < 50; sweep++) { let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] * a[i][j]; if (off < 1e-22) break;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { if (Math.abs(a[i][j]) < 1e-300) continue;
      const th = 0.5 * Math.atan2(2 * a[i][j], a[j][j] - a[i][i]), c = Math.cos(th), s = Math.sin(th);
      for (let k = 0; k < n; k++) { const x = a[k][i], y = a[k][j]; a[k][i] = c * x - s * y; a[k][j] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = a[i][k], y = a[j][k]; a[i][k] = c * x - s * y; a[j][k] = s * x + c * y; }
      for (let k = 0; k < n; k++) { const x = V[k][i], y = V[k][j]; V[k][i] = c * x - s * y; V[k][j] = s * x + c * y; } } }
  const L = a.map((r, i) => Math.pow(Math.max(1e-6, r[i]), p));
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => { let q = 0; for (let k = 0; k < n; k++) q += V[i][k] * L[k] * V[j][k]; return q; }));
}
function invN(A) { const n = A.length, I = []; for (let k = 0; k < n; k++) { const e = new Array(n).fill(0); e[k] = 1; const x = solveN(A, e); if (!x) return null; I.push(x); } return I.map((_, i) => I.map(col => col[i])); }
// linear least squares with a design given by rows; returns coefficients, their covariance and the residual sum
function lsq(rows, y) {
  const p = rows[0].length, n = y.length, A = Array.from({ length: p }, () => new Array(p).fill(0)), b = new Array(p).fill(0);
  for (let i = 0; i < n; i++) { const r = rows[i]; for (let a = 0; a < p; a++) { b[a] += r[a] * y[i]; for (let c = a; c < p; c++) A[a][c] += r[a] * r[c]; } }
  for (let a = 0; a < p; a++) for (let c = 0; c < a; c++) A[a][c] = A[c][a];
  const beta = solveN(A, b); if (!beta) return null;
  let rss = 0; for (let i = 0; i < n; i++) { let f = 0; for (let a = 0; a < p; a++) f += rows[i][a] * beta[a]; rss += (y[i] - f) ** 2; }
  const Ai = invN(A); return Ai ? { beta, Ai, rss, n, p } : null;
}
// generic Levenberg-Marquardt with a numeric Jacobian; res(P) returns weighted residuals
function lmFit(res, P0, fix, steps) {
  const np = P0.length; let P = P0.slice(), r = res(P), C = r.reduce((s, x) => s + x * x, 0), lam = 1e-3;
  const jac = (P, r) => { const J = []; for (let k = 0; k < np; k++) { const Q = P.slice(); Q[k] += steps[k](P); const rq = res(Q), col = new Float64Array(r.length); for (let i = 0; i < r.length; i++) col[i] = (rq[i] - r[i]) / (Q[k] - P[k]); J.push(col); } return J; };
  for (let it = 0; it < 60; it++) {
    const J = jac(P, r), A = Array.from({ length: np }, () => new Array(np).fill(0)), g = new Array(np).fill(0);
    for (let a = 0; a < np; a++) { for (let b = a; b < np; b++) { let s = 0; for (let i = 0; i < r.length; i++) s += J[a][i] * J[b][i]; A[a][b] = A[b][a] = s; } let s = 0; for (let i = 0; i < r.length; i++) s += J[a][i] * r[i]; g[a] = -s; }
    let ok = false;
    for (let tries = 0; tries < 12; tries++) {
      const M = A.map((row, i) => row.map((v, j) => i === j ? v * (1 + lam) + 1e-30 : v)), dP = solveN(M, g); if (!dP) { lam *= 10; continue; }
      const Q = fix(P.map((v, k) => v + dP[k])), rq = res(Q), Cq = rq.reduce((s, x) => s + x * x, 0);
      if (Cq < C) { const rel = (C - Cq) / C; P = Q; r = rq; C = Cq; lam = Math.max(1e-9, lam / 4); ok = true; if (rel < 1e-9) it = 999; break; }
      lam *= 6;
    }
    if (!ok) break;
  }
  const J = jac(P, r), A = Array.from({ length: np }, () => new Array(np).fill(0));
  for (let a = 0; a < np; a++) for (let b = a; b < np; b++) { let s = 0; for (let i = 0; i < r.length; i++) s += J[a][i] * J[b][i]; A[a][b] = A[b][a] = s; }
  return { P, C, cov: invN(A), n: r.length };
}

class Siren {
  constructor(fs, opt) {
    this.fs = fs; this.o = Object.assign({ fmin: 300, fmax: 2500, K: 8 }, opt || {});
    this.raw = new Ring(Math.ceil(fs * 30));
    const N = this.N = np2(Math.round(0.085 * fs)); this.hop = Math.max(1, Math.round(0.02 * fs));
    const w = this.win = new Float64Array(N);
    for (let i = 0; i < N; i++) { const x = TAU * i / N; w[i] = 0.35875 - 0.48829 * Math.cos(x) + 0.14128 * Math.cos(2 * x) - 0.01168 * Math.cos(3 * x); }
    this.re = new Float64Array(N); this.im = new Float64Array(N); this.fAna = Math.min(0.45 * fs, 10000);
    this.B4 = Math.max(1, Math.round(fs / 4000)); this.Fd4 = fs / this.B4;   // ~4 kHz block sums
    this.h = firLP(300, this.Fd4, 41);   // keeps +-200 Hz of vibrato and Doppler swing, removes the next harmonic (>= ~600 Hz away)
    this.thr = 10; this.sc0 = 9;   // peak height over the noise floor (dB) and harmonic score needed for a pitch
    this.acc = 0; this.cur = null; this.nB = 0; this.bursts = []; this.now = null; this.ver = 0; this.sweep = 0;
    const pc = this.pcap = 2048; this.pT = new Float64Array(pc); this.pF = new Float32Array(pc); this.nf = 0;   // frame pitches, ~40 s
    // smoothing before the window fits (the block sums and the low-pass), as cumulants, for the window rules
    { let s0 = 0, s2 = 0, s4 = 0; const H = this.h, m = (H.length - 1) / 2; for (let i = 0; i < H.length; i++) { const u = (i - m) / this.Fd4; s0 += H[i]; s2 += H[i] * u * u; s4 += H[i] * u ** 4; }
      const b2 = (this.B4 * this.B4 - 1) / 12 / (fs * fs), b4 = -(this.B4 ** 4 - 1) / 120 / fs ** 4;   // a box of B4 samples: variance, 4th cumulant
      this.fk2 = s2 / s0 + b2; this.fk4 = s4 / s0 - 3 * (s2 / s0) ** 2 + b4; }
    const mc = this.mcap = 8192; this.mT = new Float64Array(mc); this.mF = new Float64Array(mc); this.mS = new Float64Array(mc); this.mB = new Int32Array(mc); this.mn = 0;
    this.mQe = new Float64Array(mc); this.mQa = new Float64Array(mc); this.mQw = new Float64Array(mc);   // window rule of each value
  }
  get t() { return this.raw.n / this.fs; }
  push(x) { this.raw.push(x); this.acc += x.length; while (this.acc >= this.hop) { this.acc -= this.hop; this.frame(); } }
  // pitch of the newest ~85 ms (harmonic sieve over a whitened spectrum), then burst bookkeeping
  frame() {
    const N = this.N, fs = this.fs, o = this.o; if (this.raw.n < N) return;
    const re = this.re, im = this.im; this.raw.get(this.raw.n - N, N, re); im.fill(0);
    let ms = 0; for (let i = 0; i < N; i++) { ms += re[i] * re[i]; re[i] *= this.win[i]; }
    fft(re, im);
    const df = fs / N, n = Math.min((N >> 1) - 1, Math.floor(this.fAna / df));
    const L = new Float64Array(n), F = new Float64Array(n), T1 = new Float64Array(n);
    for (let i = 0; i < n; i++) L[i] = 10 * Math.log10(re[i] * re[i] + im[i] * im[i] + 1e-30);
    const W = Math.max(8, Math.round(150 / df)); movavg(L, n, W, F);
    for (let pass = 0; pass < 2; pass++) { for (let i = 0; i < n; i++) T1[i] = Math.min(L[i], F[i] + 3); movavg(T1, n, W, F); }
    const tc = (this.raw.n - N / 2) / fs;
    let f = 0;
    if (Math.sqrt(ms / N) > 2e-5) {
      const P = [];
      for (let i = 2; i < n - 1; i++) { const s = L[i] - F[i]; if (s < this.thr || L[i] <= L[i - 1] || L[i] < L[i + 1]) continue;
        const a = L[i - 1], b = L[i], c = L[i + 1], dn = a - 2 * b + c, d = dn < 0 ? 0.5 * (a - c) / dn : 0; P.push({ f: (i + d) * df, s: Math.min(s, 45) }); }
      if (P.length) {
        const tol = x => Math.max(2.5 * df, 0.015 * x);
        const near = x => { let m = 0; const t = tol(x); for (const q of P) { const u = (q.f - x) / t; if (u > -1 && u < 1) { const v = (q.s - this.thr + 3) * (1 - u * u); if (v > m) m = v; } } return m; };
        const score = x => { const K = Math.min(12, Math.floor(this.fAna / x)); let s = 0; for (let k = 1; k <= K; k++) s += near(k * x) / Math.sqrt(k); return s; };
        const strong = P.slice().sort((a, b) => b.s - a.s).slice(0, 8), cands = [];
        for (const q of strong) for (let h = 1; h <= 6; h++) { const x = q.f / h; if (x >= o.fmin && x <= o.fmax && !cands.some(c => Math.abs(c / x - 1) < 0.004)) cands.push(x); }
        let best = 0, bs = 0; for (const x of cands) { const s = score(x); if (s > bs) { bs = s; best = x; } }
        if (bs >= this.sc0) { // refine with the matched harmonics
          let A = 0, B = 0; for (let k = 1; k <= Math.min(8, Math.floor(this.fAna / best)); k++) { let q = null; for (const p of P) if (Math.abs(p.f - k * best) < tol(k * best) && (!q || p.s > q.s)) q = p; if (q) { const w = Math.pow(10, q.s / 20) * k; A += w * k; B += w * q.f; } }
          f = A > 0 ? B / A : best;
        }
      }
    }
    this.track(tc, f);
  }
  // consecutive frames near the running mean of the last five (~0.1 s, about one vibrato cycle) form a burst;
  // a jump to the other tone, a gap, or more than 25 % of travel ends it
  track(t, f) {
    const q = this.nf % this.pcap; this.pT[q] = t; this.pF[q] = f; this.nf++;
    const c = this.cur;
    if (f && c && t - c.t1 < 0.07) {
      const k = c.fs.length, m = Math.min(5, k); let ref = 0; for (let i = k - m; i < k; i++) ref += c.fs[i]; ref /= m;
      const lo = Math.min(c.lo, f), hi = Math.max(c.hi, f);
      if (Math.abs(Math.log(f / ref)) < 0.045 && hi / lo < 1.25) { c.t1 = t; c.ts.push(t); c.fs.push(f); c.lo = lo; c.hi = hi; this.now = { t, f: (ref * m + f) / (m + 1), b: c }; return; }
    }
    if (!f && c && t - c.t1 < 0.045) return;   // one or two missed frames inside a burst are fine
    if (c) this.close(c);
    this.cur = f ? { id: ++this.nB, t0: t, t1: t, ts: [t], fs: [f], lo: f, hi: f } : null;
    this.now = f ? { t, f, b: this.cur } : null;
  }
  // a burst is steady (pitch within 6 %, vibrato averaged out), or falling as a pass would make it (one way,
  // at most 25 %; kept only if the tone jumps at both ends, see sirenTones), or a sweep ("woo"), which is dropped
  close(b) {
    const n = b.fs.length, dur = b.t1 - b.t0, sm = new Float64Array(n);
    for (let i = 0; i < n; i++) { let a = 0, q = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { a += b.fs[j]; q++; } sm[i] = a / q; }
    let lo = Infinity, hi = 0, up = 0; for (let i = 0; i < n; i++) { if (sm[i] < lo) lo = sm[i]; if (sm[i] > hi) hi = sm[i]; if (i >= 3) up = Math.max(up, sm[i] / sm[i - 3] - 1); }
    const fall = sm[0] - sm[n - 1];
    b.kind = hi / lo <= 1.06 ? 'S' : (up < 0.006 && fall > 0.7 * (hi - lo) && dur <= 1.2) ? 'F' : 'W';
    if (b.kind === 'W') { if (dur > 0.12) this.sweep = b.t1; return; }
    if (dur < 0.2 || dur > 1.6) return;
    b.fm = median(b.fs); b.tm = (b.t0 + b.t1) / 2; b.fa = sm[0]; b.fz = sm[n - 1]; b.m0 = this.mn; b.fv = 0;
    this.refine(b); b.m1 = this.mn; b.nm = b.m1 - b.m0;
    this.bursts.push(b); while (this.bursts.length && this.bursts[0].t1 < this.t - 40) this.bursts.shift();
    this.ver++;
  }
  // what is sounding now: 'pp' (a steady tone; tone 0 = high, 1 = low, -1 = not yet known) or 'woo' (a sweep)
  state() {
    const t = this.t, nw = this.now;
    if (this.sweep && t - this.sweep < 0.6) return { kind: 'woo', f: nw && t - nw.t < 0.2 ? nw.f : 0 };
    if (!nw || t - nw.t > 0.2 || !nw.b || nw.b.ts.length < 6) return { kind: null, f: 0 };
    const last = this.bursts[this.bursts.length - 1]; let tone = -1;
    if (last && nw.b !== last && nw.b.t0 - last.t1 < 0.3) { const r = Math.log(nw.f / last.fz); tone = r > 0.06 ? 0 : r < -0.06 ? 1 : -1; }
    return { kind: 'pp', f: nw.f, tone };
  }
  // precise frequency of a burst every 50 ms: each harmonic is mixed down with a reference that follows the frame
  // pitches (a straight line in time), low-passed and decimated to 1 kHz; reference + beat phase = received phase.
  // Its slope over 0.2 s windows (with the vibrato, if found, fitted as sine terms) is the frequency.
  refine(b) {
    const fs = this.fs, n0 = Math.ceil((b.t0 + 0.025) * fs), n1 = Math.floor((b.t1 - 0.025) * fs);
    if (n0 < this.raw.oldest() || n1 - n0 < 0.15 * fs) return;
    const tm = b.tm; let S = 0, Sx = 0, Sy = 0, Sxx = 0, Sxy = 0;
    for (let i = 0; i < b.ts.length; i++) { const x = b.ts[i] - tm, y = b.fs[i]; S++; Sx += x; Sy += y; Sxx += x * x; Sxy += x * y; }
    const den = S * Sxx - Sx * Sx, sl = den > 0 ? (S * Sxy - Sx * Sy) / den : 0, fa = (Sy - sl * Sx) / S;
    const B = this.B4, nb = Math.floor((n1 - n0) / B), x = new Float32Array(nb * B); this.raw.get(n0, nb * B, x);
    const H = this.h, hm = (H.length - 1) / 2, chans = [];
    for (let k = 1; k <= this.o.K && k * fa * 1.06 < this.fAna; k++) {
      const ur = new Float64Array(nb), ui = new Float64Array(nb);
      for (let j = 0; j < nb; j++) {
        const nS = n0 + j * B, tau0 = nS / fs - tm, cyc = k * (fa * tau0 + 0.5 * sl * tau0 * tau0), th = TAU * (cyc - Math.floor(cyc));
        let c = Math.cos(th), s = -Math.sin(th); const tauC = (nS + (B - 1) / 2) / fs - tm, w = TAU * k * (fa + sl * tauC) / fs, cw = Math.cos(w), sw = Math.sin(w);
        let sr = 0, si = 0; for (let i = 0; i < B; i++) { const v = x[j * B + i]; sr += v * c; si += v * s; const t2 = c * cw + s * sw; s = s * cw - c * sw; c = t2; }
        ur[j] = sr; ui[j] = si;
      }
      const T = [], ph = [], am = []; let prev = 0, acc = 0;
      for (let j = hm; j + hm < nb; j += 4) {
        let a = 0, q = 0; for (let i = -hm; i <= hm; i++) { a += H[i + hm] * ur[j + i]; q += H[i + hm] * ui[j + i]; }
        const p = Math.atan2(q, a); if (T.length) { let d = p - prev; d -= TAU * Math.round(d / TAU); acc += d; } else acc = p; prev = p;
        const t = (n0 + j * B + (B - 1) / 2) / fs, tau = t - tm;
        T.push(t); ph.push(fa * tau + 0.5 * sl * tau * tau + acc / (TAU * k)); am.push(Math.hypot(a, q));
      }
      if (T.length < 20) continue;
      chans.push({ k, T, ph, am, amed: median(am) });
    }
    if (!chans.length) return;
    // vibrato: periodogram of what a cubic leaves in the strongest harmonic's phase, 4-18 Hz
    let best = chans[0]; for (const ch of chans) if (ch.amed > best.amed) best = ch;
    let fv = 0;
    { const rows = best.T.map(t => { const u = t - tm; return [1, u, u * u, u * u * u]; }), R = lsq(rows, best.ph);
      if (R) { const r = best.ph.map((y, i) => y - rows[i].reduce((s, v, a) => s + v * R.beta[a], 0));
        const pw = []; for (let f = 4; f <= 18.0001; f += 0.05) { let a = 0, q = 0; for (let i = 0; i < r.length; i++) { const ang = TAU * f * best.T[i]; a += r[i] * Math.cos(ang); q += r[i] * Math.sin(ang); } pw.push([f, a * a + q * q]); }
        let ip = 0; for (let i = 1; i < pw.length; i++) if (pw[i][1] > pw[ip][1]) ip = i;
        const pk = pw[ip], amp = 2 * Math.sqrt(pk[1]) / r.length;   // vibrato size in cycles of the fundamental
        if (pk[1] > 25 * median(pw.map(q => q[1])) && amp > 0.003 && b.t1 - b.t0 > 0.3) {
          fv = pk[0]; if (ip > 0 && ip < pw.length - 1) { const a = Math.sqrt(pw[ip - 1][1]), m = Math.sqrt(pk[1]), c = Math.sqrt(pw[ip + 1][1]), dn = a - 2 * m + c; if (dn < 0) fv += 0.05 * 0.5 * (a - c) / dn; } } } }
    b.fv = fv;
    // windows
    const Lw = fv ? Math.max(0.2, 2 / fv) : 0.2, tA = chans[0].T[0], tB = chans[0].T[chans[0].T.length - 1];
    const centres = []; if (tB - tA < Lw) centres.push((tA + tB) / 2); else for (let c = tA + Lw / 2; c <= tB - Lw / 2 + 1e-9; c += 0.05) centres.push(c);
    const half = tB - tA < Lw ? (tB - tA) / 2 + 1e-6 : Lw / 2;
    for (const tc of centres) {
      const est = [];
      for (const ch of chans) {
        const rows = [], y = [], lim = 0.2 * ch.amed;
        for (let i = 0; i < ch.T.length; i++) { const u = ch.T[i] - tc; if (Math.abs(u) > half || ch.am[i] < lim) continue;
          const r = [1, u, u * u]; if (fv) { const a = TAU * fv * ch.T[i]; r.push(Math.sin(a), Math.cos(a), Math.sin(2 * a), Math.cos(2 * a)); } rows.push(r); y.push(ch.ph[i]); }
        if (rows.length < Math.max(12, rows[0] ? rows[0].length * 3 : 12)) continue;
        const R = lsq(rows, y); if (!R) continue;
        // noise from the residuals of the same model plus a cubic (the Doppler curve bends inside a window near the pass)
        const R3 = lsq(rows.map(r => r.concat([r[1] * r[1] * r[1]])), y), rs = R3 ? R3.rss : R.rss, s2 = rs / Math.max(1, R.n - R.p - 1), rmsRad = Math.sqrt(s2) * TAU * ch.k; if (rmsRad > 0.6) continue;
        // how this slope weights the instantaneous frequency around tc: sum c_i u_i^(k+1), c = the slope's row of the fit
        const mom = [0, 0, 0, 0, 0]; for (let i = 0; i < rows.length; i++) { let ci = 0; for (let a = 0; a < R.p; a++) ci += R.Ai[1][a] * rows[i][a]; const u = rows[i][1]; let up = u; for (let k = 0; k < 5; k++) { mom[k] += ci * up; up *= u; } }
        est.push({ f: R.beta[1], s: Math.sqrt(Math.max(1e-30, s2 * R.Ai[1][1])), k: ch.k, mom });
      }
      if (!est.length) continue;
      let w = 0, m = 0; for (const e of est) { e.ww = 1 / (e.s * e.s); w += e.ww; m += e.f * e.ww; } m /= w;
      for (let it = 0; it < 2 && est.length > 2; it++) { let a = 0, q = 0; for (const e of est) { const u = Math.abs(e.f - m) / e.s; e.ww = (u > 3 ? 3 / u : 1) / (e.s * e.s); a += e.ww; q += e.ww * e.f; } m = q / a; w = a; }
      let chi = 0; for (const e of est) chi += ((e.f - m) / e.s) ** 2; chi /= Math.max(1, est.length - 1);
      const M = [0, 0, 0, 0, 0]; for (const e of est) for (let k = 0; k < 5; k++) M[k] += e.ww / w * e.mom[k];
      const q = momRule(M[1] / 2 / M[0], M[2] / 3 / M[0], M[3] / 4 / M[0], M[4] / 5 / M[0], this.fk2, this.fk4);
      const j = this.mn % this.mcap; this.mT[j] = tc; this.mF[j] = m; this.mS[j] = Math.sqrt(1 / w) * Math.sqrt(Math.max(1, chi)); this.mB[j] = b.id;
      this.mQe[j] = q.e; this.mQa[j] = q.a; this.mQw[j] = q.w1; this.mn++;
    }
  }
  // frame pitches of the last 'span' seconds: [{t, f}] (f = 0: no pitch)
  frames(span) { const out = [], t0 = this.t - span; for (let i = Math.max(0, this.nf - this.pcap); i < this.nf; i++) { const j = i % this.pcap; if (this.pT[j] >= t0) out.push({ t: this.pT[j], f: this.pF[j] }); } return out; }
  // measurements of the last 'span' seconds: [{t, f, s, b}] oldest first
  recent(span) { const out = [], t0 = this.t - span; for (let i = Math.max(0, this.mn - this.mcap); i < this.mn; i++) { const j = i % this.mcap; if (this.mT[j] >= t0) out.push({ t: this.mT[j], f: this.mF[j], s: this.mS[j], b: this.mB[j], q: { e: this.mQe[j], a: this.mQa[j], w1: this.mQw[j] } }); } return out; }
}
// tone of each burst: a high burst sits between two lower ones (the tones alternate; Doppler drifts far more slowly)
// (a falling burst counts only between two others that it meets with a jump at both ends: a pass caught mid-burst,
// not part of a sweep)
function sirenTones(B) {
  B.forEach((b, i) => { const p = B[i - 1], q = B[i + 1];
    b.ok = b.kind === 'S' || !!(p && q && b.t0 - p.t1 < 0.3 && q.t0 - b.t1 < 0.3 && Math.abs(Math.log(b.fa / p.fz)) > 0.06 && Math.abs(Math.log(q.fa / b.fz)) > 0.06); });
  const V = B.filter(b => b.ok);
  for (const b of B) b.tone = -1;
  for (let i = 0; i < V.length; i++) {
    const b = V[i], nb = [V[i - 1], V[i + 1]].filter(x => x && Math.abs(x.tm - b.tm) < 1.9);
    if (!nb.length) continue;
    const r = nb.map(x => Math.log(b.fm / x.fm));
    b.tone = r.every(x => x > 0.06) ? 0 : r.every(x => x < -0.06) ? 1 : -1;   // 0 = high ("pee"), 1 = low ("poh")
  }
  return B;
}
// Emission time (relative to tc, the moment of closest approach) of the sound heard at tc + s, from a source that
// passes along a straight line at distance d with speed v + a*tau (a = 0: closed form; otherwise Newton from it)
function sirenTau(s, v, d, a, c) {
  const c2 = c * c, v2 = v * v;
  let u = (c2 * s - Math.sqrt(Math.max(0, c2 * (d * d + v2 * s * s) - v2 * d * d))) / (c2 - v2);
  if (a) for (let it = 0; it < 8; it++) { const x = u * (v + 0.5 * a * u), R = Math.sqrt(d * d + x * x), du = (u + R / c - s) / (1 + x * (v + a * u) / (R * c)); u -= du; if (Math.abs(du) < 1e-11) break; }
  return u;
}
// heard / emitted frequency at t (P = [F high, F low, v, d, tc, a]); with W > 0, as a straight-line fit of the
// phase over W seconds sees it: that slope is the instantaneous value averaged with a parabolic weight, done here
// with the 3-point Gauss rule for that weight (exact up to 5th-order terms)
function sirenG(t, P, c, W) {   // W: 0, a window length (s), or the rule {e, a, w1} stored with the value
  const v = P[2], d = P[3], tc = P[4], a = P[5] || 0;
  const g = s => { const u = sirenTau(s, v, d, a, c), x = u * (v + 0.5 * a * u), R = Math.sqrt(d * d + x * x); return 1 / (1 + x * (v + a * u) / (R * c)); };
  if (W && typeof W === 'object') { const s = t - tc + W.e; return W.w1 > 0 ? (1 - 2 * W.w1) * g(s) + W.w1 * (g(s - W.a) + g(s + W.a)) : g(s); }
  if (W > 0) { const h = 0.3273268354 * W; return 0.5333333333 * g(t - tc) + 0.2333333333 * (g(t - tc - h) + g(t - tc + h)); }
  return g(t - tc);
}
// fit of both tones at once: P = [F high, F low, v, d, tc] at constant speed, then with an acceleration a as well;
// the acceleration is kept only when it fits clearly better (ambulances slow down and speed up at crossings)
function sirenFit(T, Fq, S, G, c, guess, Wd, accel, warm, Bid, few) {
  const n = T.length; if (n < 16) return null;
  const res = P => { const r = new Float64Array(n); for (let i = 0; i < n; i++) r[i] = (Fq[i] - P[G[i]] * sirenG(T[i], P, c, Wd ? Wd[i] : 0)) / S[i]; return r; };
  // the speed must stay positive over the whole recording (it may not stop and reverse inside it)
  const fix = P => { P[2] = Math.max(0.05, Math.min(0.9 * c, P[2])); P[3] = Math.max(0.05, P[3]);
    if (P.length > 5) P[5] = clamp(P[5], -0.9 * P[2] / Math.max(0.5, T[n - 1] - P[4] + 0.5), 0.9 * P[2] / Math.max(0.5, P[4] - T[0] + 0.5)); return P; };
  const steps = [P => Math.max(1e-7 * P[0], 1e-6), P => Math.max(1e-7 * P[1], 1e-6), P => Math.max(1e-5 * P[2], 1e-5), P => Math.max(1e-5 * P[3], 1e-5), () => 1e-5, () => 1e-4];
  let best = null;
  for (const m of warm ? [1] : [0.5, 1, 2]) { const P0 = guess.slice(0, 5); P0[3] *= m; const R = lmFit(res, P0, fix, steps.slice(0, 5)); if (!best || R.C < best.C) best = R; }
  let acc = false;
  if (accel) { let b6 = null;
    for (const a0 of warm ? [guess[5] || 0] : [0, -0.6, 0.6]) { const R = lmFit(res, fix(best.P.concat([a0])), fix, steps); if (!b6 || R.C < b6.C) b6 = R; }
    const chi6 = b6.C / Math.max(1, n - 6);
    if ((best.C - b6.C) / Math.max(1, chi6) > 25) { best = b6; acc = true; } }
  // Error bars from the residuals, note by note (cluster-robust, with the small-sample correction "CR2"): the values
  // of one note share their noise (0.2 s windows every 0.05 s) and whatever moves a whole note (an echo, notes not
  // all exactly alike); different notes are independent. Each note's residuals are first scaled up by
  // (I - H_gg)^(-1/2), since the fit has already pulled them in, most for the few notes near the pass that decide
  // the distance. The plain J'J with a common factor made the pee/poh error bars twice too large and the distance's
  // too small; without that scaling they came out ~30 % small (test/mc.js). G/(G-1) as usual for few notes.
  const np = best.P.length, chi = best.C / Math.max(1, n - np), P = best.P, r = res(P);
  const J = []; for (let k = 0; k < np; k++) { const Q = P.slice(), h = steps[k](P); Q[k] += h; const rq = res(Q), col = new Float64Array(n); for (let i = 0; i < n; i++) col[i] = (rq[i] - r[i]) / h; J.push(col); }
  let V = null;
  if (best.cov && Bid) { const Ai = best.cov, by = new Map(); for (let i = 0; i < n; i++) { let g = by.get(Bid[i]); if (!g) by.set(Bid[i], g = []); g.push(i); }
    const G = by.size;
    if (G > np + 2) { const B = Array.from({ length: np }, () => new Array(np).fill(0)), Ba = Array.from({ length: np }, () => []), Bb = Array.from({ length: np }, () => []);
      for (const idx of by.values()) { const m = idx.length, H = Array.from({ length: m }, () => new Array(m).fill(0));
        for (let x = 0; x < m; x++) for (let y = x; y < m; y++) { let q = 0; for (let a = 0; a < np; a++) for (let b = 0; b < np; b++) q += J[a][idx[x]] * Ai[a][b] * J[b][idx[y]]; H[x][y] = H[y][x] = (x === y ? 1 : 0) - q; }
        const rt = symPow(H, -0.5), rr = idx.map((_, x) => rt[x].reduce((q, v, y) => q + v * r[idx[y]], 0)), g = new Float64Array(np);
        for (let a = 0; a < np; a++) for (let x = 0; x < m; x++) g[a] += J[a][idx[x]] * rr[x];
        for (let a = 0; a < np; a++) for (let b = 0; b < np; b++) B[a][b] += g[a] * g[b];
        if (few) { const JA = idx.map(i => Ai.map((_, k) => Ai.reduce((q, row, b) => q + J[b][i] * row[k], 0)));
          for (let k = 0; k < np; k++) { const a = idx.map((_, x) => rt[x].reduce((q, v, y) => q + v * JA[y][k], 0)), bg = new Array(np).fill(0);
            for (let b = 0; b < np; b++) for (let x = 0; x < m; x++) bg[b] += J[b][idx[x]] * a[x];
            Ba[k].push(a.reduce((q, x) => q + x * x, 0)); Bb[k].push(bg); } } }
      const M = Ai.map(row => row.map((_, b) => row.reduce((q, x, k) => q + x * B[k][b], 0)));
      V = M.map(row => Ai[0].map((_, b) => row.reduce((q, x, k) => q + x * Ai[k][b], 0) * G / (G - 1)));
      // When whole notes scatter (few), an error bar rests on the few notes that carry that parameter (for the distance,
      // the one or two near the pass), and the estimate of it is itself uncertain: error / sigma then has heavier tails
      // than a normal distribution. Each sigma is widened by sqrt(nu / (nu - 2)), nu the Satterthwaite degrees of
      // freedom of its estimate (Bell & McCaffrey 2002), so that error / sigma keeps an RMS of about 1.
      if (few) for (let k = 0; k < np; k++) { const aa = Ba[k], bb = Bb[k], q = bb.map(b => Ai.map((row, x) => row.reduce((w, y, z) => w + y * b[z], 0)));
        let t1 = 0, t2 = 0;
        for (let g = 0; g < aa.length; g++) for (let h = 0; h < aa.length; h++) { const e = (g === h ? aa[g] : 0) - bb[g].reduce((w, x, z) => w + x * q[h][z], 0); if (g === h) t1 += e; t2 += e * e; }
        const nu = t1 * t1 / t2, f = nu > 2.3 ? nu / (nu - 2) : 2.3 / 0.3; V[k][k] *= f; } } }
  const sd = V ? V.map((row, i) => Math.sqrt(Math.max(0, row[i]))) : best.cov ? best.cov.map((row, i) => Math.sqrt(Math.max(0, row[i]) * Math.max(1, chi))) : new Array(np).fill(NaN);
  let e2 = 0; for (let i = 0; i < n; i++) e2 += (r[i] * S[i]) ** 2;
  return { F: [P[0], P[1]], v: P[2], d: P[3], tc: P[4], a: acc ? P[5] : 0, sF: [sd[0], sd[1]], sv: sd[2], sd: sd[3], stc: sd[4], sa: acc ? sd[5] : 0, acc, chi, n, P, r, rmsHz: Math.sqrt(e2 / n) };
}
// watches the siren measurements and reports each completed pass once (later fits of the same pass refine it)
class SirenWatch {
  constructor() { this.found = []; this.accel = true; this.ver = -1; this.floor = -Infinity; }
  clear(t) { this.found = []; this.ver = -1; this.floor = isFinite(t) ? t : -Infinity; }   // passes before t are not looked for again
  data(S, span) {
    const B = sirenTones(S.bursts.filter(b => b.t1 > S.t - span - 2 && b.nm > 0)), tone = new Map();
    // a note far from the other notes of its tone (more than any Doppler shift could explain) is some other sound
    for (let it = 0; it < 2; it++) for (const g of [0, 1]) { const m = median(B.filter(b => b.tone === g).map(b => b.fm)); for (const b of B) if (b.tone === g && Math.abs(Math.log(b.fm / m)) > 0.12) b.tone = -1; }
    for (const b of B) tone.set(b.id, b.tone);
    const M = S.recent(span).filter(m => tone.get(m.b) >= 0);
    return { B, T: M.map(m => m.t), F: M.map(m => m.f), Sg: M.map(m => m.s), G: M.map(m => tone.get(m.b)), Bid: M.map(m => m.b), Wd: M.map(m => m.q) };
  }
  analyse(S, c, from, lo, force, prev) {
    const D = this.data(S, 16), n = D.T.length; if (n < 16) return null;
    const lv = [0, 1].map(g => median(D.F.filter((_, i) => D.G[i] === g)));
    if (!(lv[0] > 0 && lv[1] > 0) || !(lv[0] / lv[1] > 1.06 && lv[0] / lv[1] < 1.8)) return null;
    const nz = D.F.map((f, i) => f / lv[D.G[i]]), tEnd = D.T[n - 1];
    // steepest fall of the normalised trace (both tones together), smoothed over +-0.4 s
    let bi = -1, bsl = 0;
    for (let i = 0; i < n; i++) { const t = D.T[i]; if (t < from || (!force && (tEnd - t < 1.2 || t - D.T[0] < 0.8))) continue;
      let s0 = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; for (let k = 0; k < n; k++) { const x = D.T[k] - t; if (Math.abs(x) > 0.4) continue; s0++; sx += x; sy += nz[k]; sxx += x * x; sxy += x * nz[k]; }
      if (s0 < 6) continue; const sl = (s0 * sxy - sx * sy) / (s0 * sxx - sx * sx); if (sl < bsl) { bsl = sl; bi = i; } }
    if (bi < 0) return null;
    const tc0 = D.T[bi]; let sel = []; for (let i = 0; i < n; i++) if (Math.abs(D.T[i] - tc0) <= 6 && D.T[i] >= lo) sel.push(i);
    const pre = sel.filter(i => D.T[i] < tc0 - 0.6).map(i => nz[i]), post = sel.filter(i => D.T[i] > tc0 + 0.6).map(i => nz[i]);
    if (pre.length < 4 || post.length < 4 || !sel.some(i => D.G[i] === 0) || !sel.some(i => D.G[i] === 1)) return null;
    const na = median(pre.slice(0, Math.max(4, pre.length >> 1))), nr = median(post.slice(-Math.max(4, post.length >> 1))), drop = (na - nr) / (na + nr);
    if (!(drop > 4e-4)) return null;
    const rest = 2 * na * nr / (na + nr), v0 = Math.min(0.5 * c, 1.15 * c * drop), d0 = clamp(v0 * v0 / (c * Math.max(1e-9, -bsl)), 0.3, 300);
    let R = null, guess = [lv[0] * rest, lv[1] * rest, v0, d0, tc0], warm = false, off2 = 0;
    if (prev && Math.abs(prev.tc - tc0) < 1.5) { guess = prev.P.slice(); warm = true; }
    const fit = few => { const nb = new Map(); for (const i of sel) nb.set(D.Bid[i], (nb.get(D.Bid[i]) || 0) + 1);
      return sirenFit(sel.map(i => D.T[i]), sel.map(i => D.F[i]), sel.map(i => Math.sqrt(D.Sg[i] ** 2 + (5e-6 * D.F[i]) ** 2 + nb.get(D.Bid[i]) * off2)), sel.map(i => D.G[i]), c, guess, sel.map(i => D.Wd[i]), this.accel, warm, sel.map(i => D.Bid[i]), few); };
    for (let pass = 0; pass < 3; pass++) {   // a burst that does not fit (another sound, a wrong tone) is dropped and the fit repeated
      R = fit(); if (!R) return null;
      const per = new Map(); sel.forEach((i, j) => { const id = D.Bid[i], e = per.get(id) || [0, 0]; e[0] += R.r[j] * R.r[j]; e[1]++; per.set(id, e); });
      const rms = new Map(); for (const [id, e] of per) rms.set(id, Math.sqrt(e[0] / e[1]));
      const lim = Math.max(5, 4 * median(Array.from(rms.values()))), bad = new Set(Array.from(rms).filter(([, x]) => x > lim).map(([id]) => id));
      if (!bad.size) break;
      const keep = sel.filter(i => !bad.has(D.Bid[i])); if (keep.length < 16) return null;
      sel = keep; guess = R.P.slice(); warm = true;
    }
    // Scatter from note to note beyond the noise (echoes, notes that are not all exactly alike) is shared by every value
    // of a note. Its size is estimated from the note averages of the residuals, and the fit repeated with it added:
    // each note then counts about once, so a few loud notes near the pass cannot dominate, and the error bars widen.
    // The averages are weighted by 1/sigma^2: a single uncertain value (at the edge of a note) once made the expected
    // noise look so large that a real scatter of 0.05 % between notes went unnoticed in half the passes.
    { const by = new Map(), ovl = 4;   // 0.2 s windows every 0.05 s
      sel.forEach((i, j) => { const e = by.get(D.Bid[i]) || [0, 0, 0], s = Math.sqrt(D.Sg[i] ** 2 + (5e-6 * D.F[i]) ** 2), w = 1 / (s * s); e[0] += w * R.r[j] * s; e[1] += w; e[2]++; by.set(D.Bid[i], e); });
      const B = by.size, np = R.P.length; let q = 0, v = 0; for (const e of by.values()) { q += (e[0] / e[1]) ** 2; v += Math.min(ovl, e[2]) / e[1]; }
      if (B > np + 2) { off2 = Math.max(0, (q * B / (B - np) - v) / B); if (off2 > 0) { guess = R.P.slice(); warm = true; const R2 = fit(true); if (R2) R = R2; } } }
    R.off = Math.sqrt(off2);
    const ts = sel.map(i => D.T[i]); R.t0 = ts[0]; R.t1 = ts[ts.length - 1]; R.drop = drop; R.nb = new Set(sel.map(i => D.Bid[i])).size; R.c = c;
    return R;
  }
  // analysis on request: also a pass that has only just happened
  force(S, c) {
    const np = this.found.length, lastTc = np ? this.found[np - 1].tc : -Infinity, R = this.analyse(S, c, Math.max(lastTc + 4, this.floor), lastTc + 1, true);
    if (!R || !(R.v > 1.4 && R.v < 0.8 * c && R.d > 0.5 && R.d < 300 && R.F[0] > R.F[1] && R.sv < 0.3 * R.v)) return null;
    R.n0 = np + 1; R.manual = true; this.found.push(R); this.ver = -1; return R;
  }
  // an ambulance passing at walking pace or slower, or closer than half a metre, is not one (small wiggles from echoes can
  // look like a tiny pass)
  ok(R, tEnd, c) { return R.v > 1.4 && R.v < 0.8 * c && R.d > 0.5 && R.d < 300 && R.sv < 0.1 * R.v + 0.2 && R.rmsHz < 0.15 * R.F[1] * 2 * R.v / c && R.tc > R.t0 + 0.6 && R.tc < tEnd - 0.8 && R.F[0] > R.F[1]; }
  check(S, c) {
    if (S.ver === this.ver && c === this.c) return null;   // nothing new since the last look
    this.ver = S.ver; this.c = c;
    const prev = this.found, np = prev.length, lastTc = np ? prev[np - 1].tc : -Infinity, tEnd = S.t; let upd = null;
    if (np && tEnd - lastTc < 5) { const R = this.analyse(S, c, lastTc - 1.5, np > 1 ? prev[np - 2].tc + 1 : -Infinity, false, prev[np - 1]), P = prev[np - 1];
      if (R && Math.abs(R.tc - P.tc) < 1.5 && this.ok(R, tEnd, c)) { Object.assign(P, R, { n0: P.n0 }); upd = P; } }
    const R = this.analyse(S, c, Math.max(lastTc + 4, this.floor), lastTc + 1);
    if (R && this.ok(R, tEnd, c) && !prev.some(p => Math.abs(p.tc - R.tc) < 4)) { R.n0 = prev.length + 1; prev.push(R); return { pass: R, isNew: true }; }
    return upd ? { pass: upd, isNew: false } : null;
  }
}

// ---------------- test signals ----------------
function partials(nh, tilt, R) { const a = []; let p = 0; for (let k = 1; k <= nh; k++) { const amp = Math.pow(10, -tilt * Math.log2(k) / 20); a.push({ k, a: amp, ph: R() }); p += amp * amp / 2; } const s = 1 / Math.sqrt(p); a.forEach(q => q.a *= s); return a; }
class Noise { constructor(seed) { this.r = rng(seed); this.spare = null; }
  g() { if (this.spare !== null) { const v = this.spare; this.spare = null; return v; } let u = 0; while (u === 0) u = this.r(); const v = this.r(), m = Math.sqrt(-2 * Math.log(u)); this.spare = m * Math.sin(TAU * v); return m * Math.cos(TAU * v); } }

// Motion along the line of sight. x = how far the moving thing has come toward the other one (m).
function motion(p, t) {
  const t0 = p.rest; if (t < t0) return { x: 0, v: 0 };
  const u = t - t0;
  if (p.motion === 'osc') { const w = TAU / p.P; return { x: p.A * (1 - Math.cos(w * u)) / 2, v: p.A * w * Math.sin(w * u) / 2 }; }
  // shuttle: speed up (raised cosine, Ta), cruise, slow down, pause, then the same way back
  const vm = p.vmax, Ta = Math.min(0.6, p.L / vm / 2), Tc = Math.max(0, p.L / vm - Ta), Tp = 1.5, leg = 2 * Ta + Tc, cyc = 2 * (leg + Tp);
  const k = Math.floor(u / cyc), w = u - k * cyc, back = w >= leg + Tp, q = back ? w - leg - Tp : w;
  let x, v;
  if (q < Ta) { v = vm * (1 - Math.cos(Math.PI * q / Ta)) / 2; x = vm * (q / 2 - Ta * Math.sin(Math.PI * q / Ta) / (2 * Math.PI)); }
  else if (q < Ta + Tc) { v = vm; x = vm * Ta / 2 + vm * (q - Ta); }
  else if (q < leg) { const r = q - Ta - Tc; v = vm * (1 + Math.cos(Math.PI * r / Ta)) / 2; x = vm * Ta / 2 + vm * Tc + vm * (r / 2 + Ta * Math.sin(Math.PI * r / Ta) / (2 * Math.PI)); }
  else { v = 0; x = vm * (Ta + Tc); }
  if (q >= leg) x = vm * (Ta + Tc);
  return back ? { x: vm * (Ta + Tc) - x, v: -v } : { x, v };
}
class MoveGen { // a steady tone; the source or the microphone moves toward / away from the other
  constructor(fs, p) { this.fs = fs; this.n = 0; this.set(p || {}); }
  set(p) {
    const keep = this.p && this.parts;
    this.p = Object.assign({ F0: 1000, nh: 4, tilt: 6, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3, vmax: 1.2, L: 1.5, R0: 3, c: 343.2, ppm: 0, rest: 3, level: -20, seed: 1 }, p);
    if (!keep) this.parts = partials(this.p.nh, this.p.tilt, rng(this.p.seed));
    else if (this.parts.length !== this.p.nh) this.parts = partials(this.p.nh, this.p.tilt, rng(this.p.seed));
    this.nz = new Noise(this.p.seed * 7919 + 13); this.sc = Math.pow(10, this.p.level / 20); this.nr = isFinite(this.p.snr) ? this.sc * Math.pow(10, -this.p.snr / 20) : 0;
  }
  emit(t) { const p = this.p, c = p.c; let te = t - (p.R0 - motion(p, t).x) / c; for (let i = 0; i < 3; i++) te = t - (p.R0 - motion(p, te).x) / c; return te; }
  // phase (cycles of the fundamental) and distance at observer time t
  state(t) { const p = this.p; if (p.mover === 'obs') { const m = motion(p, t), R = p.R0 - m.x; return { ph: t - R / p.c, R }; } const te = this.emit(t); return { ph: te, R: p.R0 - motion(p, te).x }; }
  fill(out) {
    const fs = this.fs, p = this.p, F = p.F0 * (1 + p.ppm * 1e-6), P = this.parts, nr = this.nr;
    for (let i = 0; i < out.length; i++) {
      const t = this.n / fs, st = this.state(t), g = this.sc * p.R0 / Math.max(0.05, st.R);
      let s = 0; for (const q of P) s += q.a * Math.sin(TAU * (q.k * F * st.ph + q.ph));
      out[i] = g * s + (nr ? nr * this.nz.g() : 0); this.n++;
    }
    return out;
  }
  // true line-of-sight speed (mean over [t0, t1]) and approach distance at t, as the measurement sees them
  xAt(t) { const p = this.p; return p.mover === 'obs' ? motion(p, t).x : motion(p, this.emit(t)).x; }   // true approach distance at observer time t
  // (least-squares slope of the true approach distance over the same window the meter uses)
  truth(t0, t1) {
    // a moving source's own speed is measured in its own time (the emission time)
    const p = this.p, xAt = t => p.mover === 'obs' ? motion(p, t).x : motion(p, this.emit(t)).x, tAt = t => p.mover === 'obs' ? t : this.emit(t), n = 41;
    let sx = 0, sy = 0, sxx = 0, sxy = 0, sn = 0;
    for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * i / (n - 1), x = tAt(t), y = xAt(t); sx += x; sy += y; sxx += x * x; sxy += x * y; sn++; }
    return { v: (sn * sxy - sx * sy) / (sn * sxx - sx * sx), x: xAt(t1) };
  }
}
class PassGen { // a steady tone passing by on a straight line, again and again
  constructor(fs, p) { this.fs = fs; this.n = 0; this.set(p || {}); }
  set(p) {
    this.p = Object.assign({ F0: 400, nh: 8, tilt: 6, snr: 30, mover: 'src', v: 15, d: 5, period: 12, c: 343.2, ppm: 0, ground: 0, hs: 0.6, ho: 1.2, level: -20, seed: 2 }, p);
    this.parts = partials(this.p.nh, this.p.tilt, rng(this.p.seed));
    this.nz = new Noise(this.p.seed * 7919 + 13); this.sc = Math.pow(10, this.p.level / 20); this.nr = isFinite(this.p.snr) ? this.sc * Math.pow(10, -this.p.snr / 20) : 0;
    const P = this.p, dz = P.hs - P.ho, dg = P.hs + P.ho;
    this.paths = [{ d: P.d, g: 1 }];
    if (P.ground) { const dh = Math.sqrt(Math.max(0, P.d * P.d - dz * dz)); this.paths.push({ d: Math.sqrt(dh * dh + dg * dg), g: P.ground }); }
  }
  tc(t) { const P = this.p.period; return (Math.floor(t / P) + 0.5) * P; }
  fill(out) {
    const fs = this.fs, p = this.p, F = p.F0 * (1 + p.ppm * 1e-6), c = p.c, v = p.v, P = this.parts, nr = this.nr;
    for (let i = 0; i < out.length; i++) {
      const t = this.n / fs, tc = this.tc(t), s = t - tc; let y = 0;
      for (const path of this.paths) {
        const d = path.d; let ph, R;
        if (p.mover === 'obs') { R = Math.sqrt(d * d + v * v * s * s); ph = t - R / c; }
        else { const c2 = c * c, v2 = v * v, u = (c2 * s - Math.sqrt(c2 * (d * d + v2 * s * s) - v2 * d * d)) / (c2 - v2); R = Math.sqrt(d * d + v2 * u * u); ph = tc + u; }
        const g = path.g * this.sc * p.d / Math.max(R, 0.05);
        let q = 0; for (const h of P) q += h.a * Math.sin(TAU * (h.k * F * ph + h.ph));
        y += g * q;
      }
      out[i] = y + (nr ? nr * this.nz.g() : 0); this.n++;
    }
    return out;
  }
  truth(t) { const p = this.p; return { v: p.v, d: p.d, F: p.F0 * (1 + p.ppm * 1e-6), tc: this.tc(t) }; }
}


// A passing ambulance, again and again; every pass is a different vehicle with its own siren
// (vary 0: exactly the standard 960/770 Hz, 0.65 s; 1: a little different per vehicle; 2: very different).
class SirenGen {
  constructor(fs, p) { this.fs = fs; this.n = 0; this.set(p || {}); }
  set(p) {
    this.p = Object.assign({ v: 50 / 3.6, d: 6, a: 0, period: 18, snr: 25, vary: 1, wail: false, ground: 0, hs: 1.9, ho: 1.2, c: 343.2, level: -20, seed: 11 }, p);
    this.cars = new Map(); this.nz = new Noise(this.p.seed * 7919 + 13); this.sc = Math.pow(10, this.p.level / 20); this.nr = isFinite(this.p.snr) ? this.sc * Math.pow(10, -this.p.snr / 20) : 0;
    const P = this.p, dz = P.hs - P.ho, dg = P.hs + P.ho;
    this.paths = [{ d: P.d, g: 1 }];
    if (P.ground) { const dh = Math.sqrt(Math.max(0, P.d * P.d - dz * dz)); this.paths.push({ d: Math.sqrt(dh * dh + dg * dg), g: P.ground }); }
    if (P.wall) this.paths.push({ d: 2 * P.wallAt - P.d, g: P.wall });   // reflection from a wall across the road, wallAt m away
  }
  car(k) {
    let s = this.cars.get(k); if (s) return s;
    const R = rng(this.p.seed * 1000 + k * 17 + 1), u = () => 2 * R() - 1, V = this.p.vary | 0;
    const df = [0, 0.012, 0.04][V], dt = [0, 0.05, 0.15][V];
    const fh = 960 * (1 + df * u()), fl = 770 * (1 + df * u()), th = 0.65 * (1 + dt * u()), tl = 0.65 * (1 + dt * u()), gap = V && R() < 0.4 ? 0.07 : 0;
    const fm = V === 0 || R() < 0.7, fv = 10 * (1 + [0, 0.08, 0.2][V] * u()), dep = fm ? (V === 0 ? 0.008 : 0.003 + 0.015 * R()) : 0.2 + 0.5 * R();
    const rich = V === 0 ? 0.7 : R(), parts = []; let pw = 0;
    for (let h = 1; h <= 12; h++) { const a = h === 1 ? 1 : (h % 2 ? 1 : 0.6) * Math.pow(h, -1 - 2 * (1 - rich)) * (V ? 0.6 + 0.8 * R() : 1); parts.push({ h, a, ph: R() }); pw += a * a / 2; }
    parts.forEach(q => q.a /= Math.sqrt(pw));
    s = { fh, fl, th, tl, gap, fm, fv, dep, parts, off: R() * (th + tl + 2 * gap), segPh: R() };
    this.cars.set(k, s); return s;
  }
  // siren at source time te: phase (cycles), gain; wail ("woo") over [tc - 3.4, tc - 1.0] when enabled
  src(car, te, tc) {
    const p = this.p;
    if (p.wail && te > tc - 3.4 && te < tc - 1.0) { const P = 2.0, f0 = 650, f1 = 1500, u = te - (tc - 3.4), k = Math.floor(u / P), w = u - k * P, h = P / 2;
      const ph = k * (f0 + f1) * h + (w < h ? f0 * w + (f1 - f0) * w * w / P : f0 * h + (f1 - f0) * h * h / P + f1 * (w - h) - (f1 - f0) * (w - h) ** 2 / P);
      return { ph, g: 1 }; }
    const cyc = car.th + car.tl + 2 * car.gap, u = te + car.off, kc = Math.floor(u / cyc); let w = u - kc * cyc, F, a;
    if (w < car.th) { F = car.fh; a = te - w; } else if (w < car.th + car.gap) return { ph: 0, g: 0 };
    else if (w < car.th + car.gap + car.tl) { F = car.fl; a = te - (w - car.th - car.gap); } else return { ph: 0, g: 0 };
    if (p.jit) { const r = rng(kc * 2 + (F === car.fh ? 0 : 1) + 7919 * this.p.seed); F *= 1 + p.jit * (r() + r() + r() - 1.5) * 2; }   // each note a little off
    let ph = F * (te - a) + car.segPh, g = 1;
    if (car.fm) ph -= F * car.dep / (TAU * car.fv) * (Math.cos(TAU * car.fv * te) - Math.cos(TAU * car.fv * a));
    else g = 1 - car.dep / 2 + car.dep / 2 * Math.sin(TAU * car.fv * te);
    return { ph, g };
  }
  tc(t) { const P = this.p.period; return (Math.floor(t / P) + 0.5) * P; }
  fill(out) {
    const fs = this.fs, p = this.p, c = p.c, v = p.v, nr = this.nr;
    for (let i = 0; i < out.length; i++) {
      const t = this.n / fs, tc = this.tc(t), s = t - tc, car = this.car(Math.round(tc / p.period - 0.5)), e = p.period / 2 - Math.abs(s);
      const fade = e > 1.2 ? 1 : e < 0.2 ? 0 : 0.5 - 0.5 * Math.cos(Math.PI * (e - 0.2)); let y = 0;
      for (const path of this.paths) {
        const d = path.d, u = sirenTau(s, v, d, p.a, c), x = u * (v + 0.5 * p.a * u), R = Math.sqrt(d * d + x * x), te = tc + u;
        const S = this.src(car, te, tc); if (!S.g) continue;
        let q = 0; for (const h of car.parts) q += h.a * Math.sin(TAU * (h.h * S.ph + h.ph));
        y += fade * path.g * S.g * this.sc * p.d / Math.max(R, 0.05) * q;
      }
      if (p.horn) { const u = t % 5; if (u > 2 && u < 2.8) y += 0.5 * this.sc * (Math.sin(TAU * 500 * t) + 0.5 * Math.sin(TAU * 1000 * t) + 0.3 * Math.sin(TAU * 1500 * t)); }
      out[i] = y + (nr ? nr * this.nz.g() : 0); this.n++;
    }
    return out;
  }
  truth(t) { const p = this.p, tc = this.tc(t), car = this.car(Math.round(tc / p.period - 0.5)); return { v: p.v, d: p.d, a: p.a, fh: car.fh, fl: car.fl, tc, car }; }
}

// ---------------- accuracy test (used by the page and by the build) ----------------
const bench = {
  cases: [
    { k: 'ref', p: { F0: 1000, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3 } },
    { k: 'ref', p: { F0: 2000, nh: 1, snr: 20, mover: 'obs', motion: 'shuttle', vmax: 1.4, L: 2, ppm: 40 } },
    { k: 'ref', p: { F0: 440, nh: 12, snr: 10, mover: 'src', motion: 'shuttle', vmax: 3, L: 3, R0: 6 } },
    { k: 'ref', p: { F0: 300, nh: 16, snr: 10, mover: 'obs', motion: 'osc', A: 1.2, P: 1.6, R0: 4 } },
    { k: 'ref', p: { F0: 600, nh: 8, snr: -5, mover: 'obs', motion: 'osc', A: 0.3, P: 2 } },
    { k: 'pass', p: { F0: 400, nh: 8, snr: 20, mover: 'src', v: 15, d: 5, period: 12 } },
    { k: 'pass', p: { F0: 500, nh: 6, snr: 20, mover: 'src', v: 27.78, d: 8, period: 14 } },
    { k: 'pass', p: { F0: 800, nh: 4, snr: 20, mover: 'src', v: 4, d: 2, period: 14 } },
    { k: 'pass', p: { F0: 400, nh: 8, snr: 20, mover: 'src', v: 15, d: 5, period: 12, ground: 0.6 } },
    { k: 'amb', p: { v: 50 / 3.6, d: 6, vary: 0, snr: 25, period: 18 } },
    { k: 'amb', p: { v: 50 / 3.6, d: 6, vary: 2, snr: 15, period: 18 } },
    { k: 'amb', p: { v: 40 / 3.6, d: 8, vary: 1, snr: 20, period: 18, a: -1.5, wail: true } },
    { k: 'amb', p: { v: 80 / 3.6, d: 12, vary: 1, snr: 20, period: 18, ground: 0.5 } },
  ],
  // 'ref': 15 s, reference from 0.9-2.85 s, RMS speed error (m/s) with a 0.2 s window, mean shown sigma, distance error at the end (m)
  // 'pass': three passes, mean |speed error| (km/h), mean shown sigma (km/h), mean |closest-distance error| (m)
  // 'amb': three ambulances (each with its own siren), the same three numbers; the speed is the one at closest approach
  run(i) {
    const b = this.cases[i], fs = 48000, c = soundSpeed(20), p = Object.assign({ c }, b.p), buf = new Float32Array(960);
    if (b.k === 'amb') {
      const g = new SirenGen(fs, p), S = new Siren(fs), W = new SirenWatch(); let next = 0.5;
      for (let n = 0; n < 3 * p.period * fs; n += buf.length) { g.fill(buf); S.push(buf); if (S.t >= next) { next += 0.5; W.check(S, c); } }
      const F = W.found.filter(q => Math.abs(q.tc - g.truth(q.tc).tc) < 1.5); if (!F.length) return { v: NaN, s: NaN, x: NaN, unit: 'km/h', n: 0 };
      const ev = F.reduce((a, q) => a + Math.abs(q.v - p.v), 0) / F.length, es = F.reduce((a, q) => a + q.sv, 0) / F.length, ed = F.reduce((a, q) => a + Math.abs(q.d - p.d), 0) / F.length;
      return { v: ev * 3.6, s: es * 3.6, x: ed, unit: 'km/h', n: F.length };
    }
    if (b.k === 'ref') {
      const g = new MoveGen(fs, p), En = new Tracker(fs, { Wv: 0.2 }); let done = false;
      for (let n = 0; n < 15 * fs; n += buf.length) { g.fill(buf); En.push(buf); if (!done && En.t >= 2.9) { done = true; En.calibrate(0.9, 2.85); } }
      let e2 = 0, s2 = 0, n = 0; const N = Math.min(En.tn, En.tcap);
      for (let k = En.tn - N; k < En.tn; k++) { const j = k % En.tcap, tt = En.tT[j]; if (tt < 3.3 || !(En.tCc[j] > 0)) continue; const tr = g.truth(tt - 0.1, tt + 0.1), r = En.tRc[j];
        e2 += (vFromRatio(r, c, p.mover) - tr.v) ** 2; s2 += (dvdr(r, c, p.mover) * En.tSRc[j]) ** 2; n++; }
      const j = (En.om - 1) % En.ocap, dx = En.oDC[j] ? c * En.oD[j] - g.truth(En.oT[j] - 0.01, En.oT[j]).x : NaN;
      return { v: Math.sqrt(e2 / Math.max(1, n)), s: Math.sqrt(s2 / Math.max(1, n)), x: dx, unit: 'mm/s' };
    }
    const g = new PassGen(fs, p), En = new Tracker(fs, { Wv: 0.2 }), W = new PassWatch(); let next = 0.5;
    for (let n = 0; n < 3 * p.period * fs; n += buf.length) { g.fill(buf); En.push(buf); if (En.t >= next) { next += 0.5; W.check(En, c, p.mover); } }
    const F = W.found; if (!F.length) return { v: NaN, s: NaN, x: NaN, unit: 'km/h', n: 0 };
    const ev = F.reduce((a, q) => a + Math.abs(q.v - p.v), 0) / F.length, es = F.reduce((a, q) => a + q.sv, 0) / F.length, ed = F.reduce((a, q) => a + Math.abs(q.d - p.d), 0) / F.length;
    return { v: ev * 3.6, s: es * 3.6, x: ed, unit: 'km/h', n: F.length };
  },
};

return { bench, Siren, SirenWatch, SirenGen, sirenFit, sirenTones, sirenG, sirenTau, median, Tracker, MoveGen, PassGen, PassWatch, motion, passModel, passPhase, passFit, findPass, traceOf, winRule, vFromRatio, dvdr, soundSpeed, fft, rng, bessel4, gd0 };
})();
if (typeof module !== 'undefined') module.exports = DP;
