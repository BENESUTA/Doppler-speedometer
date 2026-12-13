# Doppler Speedometer

[日本語](README.md)

A browser tool that measures how fast a sound source or the microphone moves, and how far, from the tiny pitch shift of the Doppler effect. It branched off from the [Harmonic Beat Frequency Meter (Tuner-v2)](https://github.com/BENESUTA/Tuner-v2) and applies its high-resolution frequency measurement (a complex beat for every harmonic) to sounds that move.

**Live page: <https://benesuta.github.io/Doppler-speedometer/>**
(This repository is published with GitHub Pages; open it in a browser and it works.)

## What it does

- **Approach / recede**: measure a reference at rest, then move the source or this device. The line-of-sight speed is shown to millimetres per second, and the distance moved to millimetres.
- **Pass-by**: the speed and the closest distance of something that passes while sounding a steady tone (a car, a bicycle, a person), from the curve of the frequency. The emitted frequency need not be known.
- **Tone out**: play a steady tone from this device as the source for a second device.
- A test signal (a moving source synthesised exactly, travel time included) and audio files work too. Japanese and English.

## How to use it

### Approach / recede

1. Get a sound source: "Tone out" on a second device, an electronic tone, a tuning fork. A steady sound rich in harmonics gives the best precision.
2. Choose "Microphone" and press Start.
3. With both the source and this device still, press "Measure the reference at rest" (2 s by default).
4. Move one of them. Set "What moves" in the measurement settings to the side you move.

If something moves while the reference is measured, a warning appears; measure again.

If you know the source frequency exactly, enter it under "Reference frequency" in the measurement settings: speed and distance then start as soon as the sound is caught, without a still period. The clock difference between the device and the source (typically ±20 ppm) becomes error, though, and the distance drifts by about 7 mm per second.

If the sound breaks off, measuring resumes with the same reference and the distance carries on; the movement during the break is estimated from the speeds just before and after it.

### Pass-by

1. Choose "Pass-by" and press Start.
2. About a second after something sounding a steady tone goes past, it is analysed automatically and the speed and closest distance appear. "Analyse the recording now" does it by hand.

## Accuracy (synthetic signals)

The same computation as the page's "Accuracy test". "Approach / recede": 15 s (reference from the first 3 s), RMS error of the speed with a 0.2 s window and the distance error at the end. "Pass-by": mean error over three passes.

| Condition | Speed error | Shown ±1σ | Distance error |
|---|---|---|---|
| Hand back and forth, 1 kHz, 4 harmonics, SNR 30 dB | 0.16 mm/s | 0.30 mm/s | 0.18 mm |
| Walk and back, 2 kHz sine, SNR 20 dB, clock +40 ppm | 0.30 mm/s | 1.20 mm/s | 0.02 mm |
| Run and back, 440 Hz, 12 harmonics, SNR 10 dB | 5.4 mm/s | 5.4 mm/s | 3.3 mm |
| Swing, 300 Hz, 16 harmonics, SNR 10 dB (microphone moves) | 4.7 mm/s | 5.3 mm/s | 4.2 mm |
| Heavy noise, 600 Hz, 8 harmonics, SNR −5 dB | 27 mm/s | 21 mm/s | 1.1 mm |
| Pass-by 54 km/h, 5 m, 400 Hz, SNR 20 dB | 0.002 km/h | 0.004 km/h | 0.6 cm (closest distance) |
| Pass-by 100 km/h, 8 m, 500 Hz, SNR 20 dB | 0.004 km/h | 0.004 km/h | 1.0 cm |
| Pass-by bicycle 14.4 km/h, 2 m | 0.002 km/h | 0.002 km/h | 0.2 cm |
| Pass-by 54 km/h with a ground reflection | 0.018 km/h | 0.011 km/h | 5.8 cm |

These are ideal conditions. Real measurements add the error of the speed of sound (temperature), wind, room echoes and the source's own frequency wobble (see Cautions).

## How it works

- **Doppler effect**: a source approaching at speed v gives f = f₀·c/(c − v); an approaching microphone gives f = f₀·(c + v)/c. Inverted: v = c(1 − f₀/f) and v = c(f/f₀ − 1). 1 m/s shifts the frequency by 0.29% (about 5 cents); 1 mm/s by 2.9 ppm (0.003 Hz on a 1 kHz tone).
- **Complex beats**: as in Tuner-v2, every harmonic gets a reference sine; the input is mixed with it, narrowly low-passed, and the phase of the beat is read.
- **Moving references**: here all references move together on one time base and follow the pitch as the Doppler effect shifts it. The reference phase is known exactly; passed through the same filters and added back to the beat phase, it restores the received phase itself.
- **Phase is distance**: from the source's own time τ, combined over all harmonics, the change of distance is ΔR = −c·Δ(τ − t), whichever side moves.
- **A reference per harmonic**: the rate of phase at rest is measured for each harmonic, which also cancels tiny frequency differences between harmonics and the clock difference between two devices.
- **Pass-by**: from the approaching and receding frequencies, v = c(f_a − f_r)/(f_a + f_r). In practice the whole frequency curve is fitted by least squares for the speed, the closest distance, the emitted frequency and the time of passing, with the smoothing of the speed window included in the model.

More in "How it works" on the page; the complex beat itself is explained in [Tuner-v2's explainer](https://benesuta.github.io/Tuner-v2/how.html#en).

## Cautions

- The speed of sound changes with temperature (about 0.18% per °C), and every measured speed scales with it: enter the real temperature in the measurement settings.
- Only the component along the line between source and microphone (the line-of-sight speed) is measured.
- Room echoes, wind and the source's own frequency wobble (engine sound follows the rpm) add error. Outdoors or a large space and a steady tone (electronic, tuning fork) work best.
- The microphone needs the browser's permission. Echo cancellation, noise suppression and automatic gain are turned off.

## Files

- `index.html`: the published page, a single file, generated from `src/`.
- `src/`
  - `page.html` (structure), `style.css` (look), `dsp.js` (measurement engine; runs in the browser and in Node), `app.js` (interface)
  - `build.py`: assembles `index.html`
  - `make_icons.py`, `icon.svg`: favicons
  - `bench.json`: precomputed accuracy table
- `test/`
  - `sim.js`, `pass.js`: accuracy tests in Node
  - `browser.py`, `browser2.py`: checks in headless Chrome

```sh
pip install latex2mathml   # converts the formulas to MathML
python3 src/build.py       # generates index.html
node test/sim.js           # approach / recede accuracy
node test/pass.js          # pass-by accuracy
```

## Origin

This repository branched off from [BENESUTA/Tuner-v2](https://github.com/BENESUTA/Tuner-v2) and keeps its history. The idea of measuring frequency finely through beats comes from [BENESUTA/High-resolution-tuner](https://github.com/BENESUTA/High-resolution-tuner).
