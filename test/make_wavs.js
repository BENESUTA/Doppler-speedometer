// Test recordings for test/browser2.py (Chrome's fake microphone plays them):
// a 1.5 kHz tone swung by hand after 3 s / 6 s of rest, a 450 Hz tone passing at 54 km/h every 12 s,
// and (for test/browser4.py) two different ambulances passing at 60 km/h, 16 s apart.
const DP = require('../src/dsp.js'), fs = require('fs');
function wav(path, gen, secs) {
  const sr = 48000, n = secs * sr, buf = new Float32Array(n); gen.fill(buf); const b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVE', 8); b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(buf[i] * 65534))), 44 + i * 2);
  fs.writeFileSync(path, b);
}
const c = DP.soundSpeed(20), dir = process.argv[2] || '/tmp';
wav(dir + '/move.wav', new DP.MoveGen(48000, { F0: 1500, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3, c, rest: 3 }), 14);
wav(dir + '/move6.wav', new DP.MoveGen(48000, { F0: 1500, nh: 4, snr: 30, mover: 'src', motion: 'osc', A: 0.5, P: 3, c, rest: 6 }), 16);
wav(dir + '/pass.wav', new DP.PassGen(48000, { F0: 450, nh: 8, snr: 25, mover: 'src', v: 15, d: 5, period: 12, c }), 24);
wav(dir + '/amb.wav', new DP.SirenGen(48000, { v: 60 / 3.6, d: 7, vary: 1, snr: 25, period: 16, c, seed: 23 }), 32);
console.log('wrote', dir + '/{move,move6,pass,amb}.wav');
