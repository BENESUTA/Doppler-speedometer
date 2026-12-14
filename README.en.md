# Doppler Speedometer

[日本語](README.md)

A browser tool that measures how fast a sound source or the microphone moves, and how far, from the tiny pitch shift of the Doppler effect. It branched off from the [Harmonic Beat Frequency Meter (Tuner-v2)](https://github.com/BENESUTA/Tuner-v2) and applies its high-resolution frequency measurement (a complex beat for every harmonic) to sounds that move.

**Live page: <https://benesuta.github.io/Doppler-speedometer/>**
(This repository is published with GitHub Pages; open it in a browser and it works.)

## What it does

- **Approach / recede**: measure a reference at rest, then move the source or this device. The line-of-sight speed is shown to millimetres per second, and the distance moved to millimetres.
- **Pass-by**: the speed and the closest distance of something that passes while sounding a steady tone (a car, a bicycle, a person), from the curve of the frequency. The emitted frequency need not be known.
- **Ambulance**: the speed and closest distance of a passing Japanese ambulance, from its "pee-poh" siren. Sirens differ from vehicle to vehicle (pitch, length, gaps, vibrato, timbre), so the nominal 960 / 770 Hz are never assumed: each vehicle's own pee and poh are found along with the speed. The "woo" used at crossings is left out automatically, and if the ambulance was speeding up or slowing down, its acceleration is found as well.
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

### Ambulance

1. Choose "Ambulance" and press Start with "Microphone" (a video or recording of an ambulance loaded as an "Audio file" works too).
2. About a second after an ambulance has gone past, it is analysed automatically: the speed at the moment of closest approach (km/h), the closest distance, the acceleration and that vehicle's pee and poh appear, and each pass is added to the table.
3. Enter the real air temperature in the measurement settings (the speed changes by about 0.18% per °C).

The pee-poh must be heard a few times both before and after it passes. Stand still by a straight road (this device must not move). **Measure from a safe place such as the pavement, and never get in an ambulance's way.**

## Accuracy (synthetic signals)

`test/mc.js` builds synthetic signals with 50 different random seeds and measures them with the same code as the page. With z = error / shown 1σ, **an RMS of z between 0.8 and 1.25 means the ± shown matches the real error**. A condition passes when every measured quantity has its z RMS in that range and nothing is missed or reported that is not there. "Pass-by" and "Ambulance" have three passes per run, so 150 each; "Approach / recede" counts every value (one per 0.05 s) of 50 runs of 15 s, the first 3 s being the reference at rest. Errors and shown ± are RMS values.

**Pass-by** (150 passes each)

| Condition | Speed error | Shown ±1σ | z | Closest-distance error | Shown ±1σ | z | Result |
|---|---|---|---|---|---|---|---|
| 54 km/h, 5 m, 400 Hz ×8, SNR 20 dB | 0.0025 km/h | 0.0031 km/h | 0.84 | 0.11 cm | 0.10 cm | 1.11 | pass |
| 100 km/h, 8 m, 500 Hz ×6, SNR 20 dB | 0.0025 km/h | 0.0028 km/h | 0.87 | 0.08 cm | 0.08 cm | 1.06 | pass |
| Bicycle 14.4 km/h, 2 m, 800 Hz ×4 | 0.0010 km/h | 0.0011 km/h | 0.98 | 0.04 cm | 0.05 cm | 0.90 | pass |
| 54 km/h, 5 m, ground reflection | 0.073 km/h | 0.020 km/h | 3.50 | 8.9 cm | 1.3 cm | 9.98 | fail (note 1) |

**Ambulance** (150 vehicles each, every one with its own siren)

| Condition | Speed error | Shown ±1σ | z | Closest-distance error | Shown ±1σ | z | z of pee, poh | Result |
|---|---|---|---|---|---|---|---|---|
| 50 km/h, 6 m, standard siren, SNR 25 dB | 0.0012 km/h | 0.0012 km/h | 1.08 | 0.07 cm | 0.08 cm | 1.04 | 1.02, 0.98 | pass |
| 50 km/h, sirens very different per vehicle, SNR 15 dB | 0.0046 km/h | 0.0052 km/h | 1.08 | 0.27 cm | 0.38 cm | 1.10 | 1.19, 1.13 | pass |
| Slowing (−1.5 m/s²) at 40 km/h, with "woo" | 0.014 km/h | 0.019 km/h | 1.15 | 0.62 cm | 1.6 cm | 1.04 | 1.01, 1.09 | pass |
| 80 km/h, 12 m, ground reflection | 0.12 km/h | 0.28 km/h | 1.32 | 7.7 cm | 13 cm | 3.43 | 0.92, 0.84 | fail (note 1; 1 extra) |
| Every note off pitch by about 0.05% | 0.26 km/h | 0.23 km/h | 1.38 | 25 cm | 31 cm | 1.22 | 1.29, 1.68 | fail (note 2) |
| Strong echo from a wall 10 m across the road | 0.46 km/h | 0.30 km/h | 7.51 | 31 cm | 69 cm | 2.30 | 1.64, 2.03 | fail (note 1; 5 missed) |

**Approach / recede** (50 runs each)

| Condition | Values | Speed error | Shown ±1σ | z | Result |
|---|---|---|---|---|---|
| Hand back and forth, 1 kHz ×4, SNR 30 dB | 11150 | 0.25 mm/s | 0.27 mm/s | 1.05 | pass |
| The same, the microphone moving | 11150 | 0.25 mm/s | 0.27 mm/s | 1.04 | pass |
| Walk and back, 2 kHz sine, SNR 20 dB, clock +40 ppm | 11150 | 0.32 mm/s | 0.38 mm/s | 1.02 | pass |
| Run and back, 440 Hz ×12, SNR 10 dB | 11150 | 3.2 mm/s | 3.4 mm/s | 1.05 | pass |
| Run and back, SNR 0 dB | 10020 | 11 mm/s | 12 mm/s | 1.04 | pass (note 3) |
| Swing, 300 Hz ×16, SNR 10 dB (microphone moves) | 11150 | 3.8 mm/s | 4.0 mm/s | 1.04 | pass |
| 4 kHz ×2, SNR 0 dB | 11150 | 2.1 mm/s | 2.3 mm/s | 1.02 | pass |
| Heavy noise, 600 Hz ×8, SNR −5 dB | 10653 | 23 mm/s | 26 mm/s | 1.02 | pass (note 3) |

**Weak spots inherited from Tuner-v2**

| Condition | Outcome | Result |
|---|---|---|
| Pass-by, the source's pitch wobbles (±0.3%, 5 Hz, like an engine's rpm) | All 150 found. Speed z 0.98; closest distance error 2.6 cm against ± 3.9 cm (z 0.66): the ± is on the large, safe side | fail (distance ± too large) |
| Pass-by, another steady sound close by (+12 Hz, −10 dB: a car standing nearby) | 30 of 150 missed; the 120 found have speed z 1.38, distance z 1.36 | fail (note 4) |
| Approach / recede, the source's pitch wobbles (±0.3%, 5 Hz) | Speed error 206 mm/s against ± 40 mm/s (z 7.99) | fail (note 5) |
| Approach / recede after the sound stops (3 s silence, 4 s claps, 6 s speech) | 20 runs, 0 frames showing a speed that is not there | pass |

- Note 1: sound reflected off the ground or a wall reaches the microphone with a slightly different Doppler shift and adds to the direct sound, so the frequency curve wavers slowly. The model has no reflections, so this becomes a bias the ± cannot fully cover. In pass-by mode, 88% of such passes show the warning that the curve misses the data in slow waves.
- Note 2: the distance and the time of passing rest mostly on the one or two notes around the pass. The ± comes from the scatter between notes, so with few notes the estimate itself varies. It is widened for that (degrees of freedom), yet still 1.2–1.7 times too small.
- Note 3: in 5 of 50 runs at SNR 0 dB and 2 at −5 dB the reference at rest could not be measured, and no speed was shown (no wrong values).
- Note 4: when the two pitches cross, the tracker may switch to the other sound.
- Note 5: in this mode a change of the source's pitch cannot be told from motion: a 0.3% wobble sounds exactly like moving back and forth at ±1 m/s. Use a steady tone (electronic, tuning fork); the ± covers noise only.

Real measurements add the error of the speed of sound (temperature) and wind (see Cautions). The page's "Accuracy test" is a quick version that runs some of these conditions once.

## How it works

- **Doppler effect**: a source approaching at speed v gives f = f₀·c/(c − v); an approaching microphone gives f = f₀·(c + v)/c. Inverted: v = c(1 − f₀/f) and v = c(f/f₀ − 1). 1 m/s shifts the frequency by 0.29% (about 5 cents); 1 mm/s by 2.9 ppm (0.003 Hz on a 1 kHz tone).
- **Complex beats**: as in Tuner-v2, every harmonic gets a reference sine; the input is mixed with it, narrowly low-passed, and the phase of the beat is read.
- **Moving references**: here all references move together on one time base and follow the pitch as the Doppler effect shifts it. The reference phase is known exactly; passed through the same filters and added back to the beat phase, it restores the received phase itself.
- **Phase is distance**: from the source's own time τ, combined over all harmonics, the change of distance is ΔR = −c·Δ(τ − t), whichever side moves.
- **A reference per harmonic**: the rate of phase at rest is measured for each harmonic, which also cancels tiny frequency differences between harmonics and the clock difference between two devices.
- **Pass-by**: from the approaching and receding frequencies, v = c(f_a − f_r)/(f_a + f_r). In practice the whole frequency curve is fitted by least squares for the speed, the closest distance, the emitted frequency and the time of passing. The values every 0.05 s are smoothed by a 0.2 s window and filters, so the model is smoothed the same way before comparing, with a 3-point rule that matches the moments (mean, 2nd, 4th) of that window's weight (overstating the bend near the pass by 14% had moved the closest distance by about 3σ).
- **Error bars**: the ± comes from the residuals of the fit. Neighbouring values share noise through their overlapping windows, so correlations up to 0.3 s (6 values) apart are included (Newey–West). For the ambulance the residuals are grouped note by note (clusters) with the CR2 correction for what the fit has pulled in; when whole notes scatter more than the noise, the ± is also widened for resting on few notes (Satterthwaite degrees of freedom).

- **Ambulance**: Japan's siren is "high tone roughly 960 Hz, low tone roughly 770 Hz, 0.65 s each" (Fire and Disaster Management Agency notice, 1970), and "roughly" means each vehicle differs. Notes whose pitch stays nearly constant for 0.2–1.6 s are cut out one by one (a sweeping "woo" is left out); each note is measured every 0.05 s from the complex-beat phase (a vibrato is fitted as a sine and so removed); and the notes are sorted into pee and poh by comparing neighbours. Pee and poh share one Doppler effect, so both curves are fitted at once with a common speed, closest distance, time of passing and (when needed) acceleration, plus that vehicle's own emitted pee and poh frequencies. Notes that do not fit are dropped and the fit repeated; scatter from note to note beyond the noise goes into the weights and the error bars.

More in "How it works" on the page; the complex beat itself is explained in [Tuner-v2's explainer](https://benesuta.github.io/Tuner-v2/how.html#en).

## Cautions

- The speed of sound changes with temperature (about 0.18% per °C), and every measured speed scales with it: enter the real temperature in the measurement settings.
- Only the component along the line between source and microphone (the line-of-sight speed) is measured.
- Room echoes, wind and the source's own frequency wobble (engine sound follows the rpm) add error. Outdoors or a large space and a steady tone (electronic, tuning fork) work best. In "Approach / recede" above all, a change of the source's pitch cannot be told from motion (a 0.3% wobble looks like moving back and forth at ±1 m/s).
- In pass-by mode, when the curve misses the data clearly beyond the noise in slow waves (an echo off the ground or a wall), the page warns that the ± shown may be smaller than the real error: the bias of a reflection is not fully inside the ± (note 1 above).
- Another steady sound within the range the pitch sweeps through during a pass (a car standing nearby) can make a pass go unnoticed (1 in 5 in the table above).
- The microphone needs the browser's permission. Echo cancellation, noise suppression and automatic gain are turned off.
- Ambulance mode has been checked with synthesised sirens (pitch, length, gaps, vibrato and timbre varied per vehicle, plus "woo", echoes, noise and a car horn), not yet with recordings of real ambulances. A bending road, a lane change, or a siren whose own pitch slowly drifts all add error.

## Files

- `index.html`: the published page, a single file, generated from `src/`.
- `src/`
  - `page.html` (structure), `style.css` (look), `dsp.js` (measurement engine; runs in the browser and in Node), `app.js` (interface)
  - `build.py`: assembles `index.html`
  - `make_icons.py`, `icon.svg`: favicons
  - `bench.json`: precomputed accuracy table
- `test/`
  - `sim.js`, `pass.js`, `known.js`, `siren.js`: accuracy tests in Node (`siren.js`: ambulance mode)
  - `mc.js`: Monte Carlo test that measures many times with different seeds and judges whether the ± shown matches the real error (the accuracy tables above)
  - `make_wavs.js`: recordings played in place of the microphone
  - `browser.py` … `browser4.py`: checks in headless Chrome (`browser4.py`: ambulance mode)

```sh
pip install latex2mathml   # converts the formulas to MathML
python3 src/build.py       # generates index.html
node test/sim.js           # approach / recede accuracy
node test/pass.js          # pass-by accuracy
node test/siren.js         # ambulance accuracy
node test/mc.js            # Monte Carlo test (all conditions, 50 seeds; about 25 min on 2 threads)
node test/mc.js pass amb --seeds 20   # only some groups (pass, amb, ref, weak)
```

## Origin

This repository branched off from [BENESUTA/Tuner-v2](https://github.com/BENESUTA/Tuner-v2) and keeps its history. The idea of measuring frequency finely through beats comes from [BENESUTA/High-resolution-tuner](https://github.com/BENESUTA/High-resolution-tuner).
