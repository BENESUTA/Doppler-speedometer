(() => {
'use strict';
// ---------- language: static text (Japanese source text -> English) ----------
const ST = {
  'ドップラー速度計': 'Doppler Speedometer', '仕組み': 'How it works', 'テスト信号': 'Test signal', 'マイク': 'Microphone', '音声ファイル': 'Audio file',
  '@入力': 'Input', '@測り方': 'Method',
  '近づく・遠ざかる': 'Approach / recede', '止まった状態で基準を測ってから動かす': 'measure a reference at rest, then move',
  'すれ違い': 'Pass-by', '通り過ぎる音のカーブから速さを出す': 'speed from the curve of a sound going past',
  '視線方向の速さ': 'Line-of-sight speed', '（近づく向きが＋）': '(approaching is +)',
  '動いた距離': 'Distance moved', '基準 f₀': 'Reference f₀', 'いまの f': 'f now', 'f のずれ': 'Shift of f', '倍音': 'Harmonics', 'いまの周波数': 'Frequency now',
  '音速 c': 'Speed of sound c',
  '通過した速さ': 'Speed when passing', '最接近距離': 'Closest distance', '元の周波数 f₀': 'Emitted f₀', '近づく音': 'Approaching', '遠ざかる音': 'Receding',
  '@測定値の推移': 'Measurements over time',
  '各項目は見出しを押すと開閉できます': 'Tap a heading to open or close it', 'すべて開く': 'Open all', 'すべて閉じる': 'Close all', '入力の条件': 'input settings',
  '動き': 'Movement', '手でゆっくり往復（±25 cm・3 秒）': 'Hand, slowly back and forth (±25 cm, 3 s)', '歩いて近づき、戻る（1.4 m/s・2 m）': 'Walk closer and back (1.4 m/s, 2 m)',
  '走って近づき、戻る（3 m/s・3 m）': 'Run closer and back (3 m/s, 3 m)', '大きく振る（±60 cm・1.6 秒）': 'Swing widely (±60 cm, 1.6 s)',
  '周波数 (Hz)': 'Frequency (Hz)', '倍音の数': 'Harmonics', '雑音 SNR': 'Noise SNR', '音源の時計のずれ': 'Source clock error',
  '最初の 3 秒は止まっていて、そのあいだに自動で基準を測ります。動いているのは「測定の設定」で選んだ側（音源かこの端末）です。': 'It stands still for the first 3 s while the reference is measured automatically. What moves is the side chosen in "Measurement settings" (the source or this device).',
  '速さ (km/h)': 'Speed (km/h)', '最接近距離 (m)': 'Closest distance (m)', '通過の間隔': 'Interval', '10 秒': '10 s', '12 秒': '12 s', '16 秒': '16 s', '地面の反射あり': 'Ground reflection',
  '音を出しながら直線上を一定の速さで通り過ぎる音源を、遅れ時間まで含めて正確に合成します（距離による音の減衰も入っています）。': 'A source sounding a steady tone passes on a straight line at constant speed, synthesised exactly, travel time included (with the fall-off of loudness with distance).',
  'スピーカーで鳴らす': 'Play through the speaker', '使うマイク': 'Microphone to use',
  '開始を押すとマイクの使用許可を求めます。許可するとマイクの名前が一覧に出ます。エコー除去・雑音抑制・自動音量はオフにして取り込みます。': 'Start asks for microphone permission; once allowed, the microphones are listed by name. Echo cancellation, noise suppression and automatic gain are turned off.',
  'ここに音声ファイルをドロップ': 'Drop an audio file here',
  '測定の設定': 'Measurement settings', '気温・動いているもの・窓・倍音・帯域': 'temperature, what moves, window, harmonics, band',
  '気温 (°C)': 'Air temperature (°C)', '動いているもの': 'What moves', '音源': 'Sound source', 'この端末（マイク）': 'This device (microphone)',
  '速さを出す窓': 'Speed window', '0.1 秒': '0.1 s', '0.2 秒': '0.2 s', '0.5 秒': '0.5 s', '1 秒': '1 s', '2 秒': '2 s', '4 秒': '4 s',
  '基準を測る時間': 'Reference time', '基準の周波数を数値で': 'Reference frequency', '使う倍音の上限': 'Highest harmonic', '1（基本波のみ）': '1 (fundamental only)', 'うなりの帯域': 'Beat bandwidth',
  '@動いた距離の推移': 'Distance moved over time',
  '時刻': 'Time', '±1σ': '±1σ', '元の周波数 (Hz)': 'Emitted (Hz)',
  '発信': 'Tone out', 'この端末から一定の音を出す（もう1台の音源に）': 'a steady tone from this device (a source for a second one)',
  '音色': 'Sound', '正弦波': 'Sine', '倍音つき（8本）': 'With harmonics (8)', '音量': 'Volume',
  'ドップラー効果を、うなりの位相で読む': 'reading the Doppler effect from beat phases',
  '誤差の原因': 'Source of error', '目安と対策': 'Size and remedy',
  '音速': 'Speed of sound', '気温（1 °C で 0.18%）、湿度（0.1〜0.3%）': 'temperature (0.18% per °C), humidity (0.1–0.3%)', '気温を入れる。速さは音速に比例してずれる': 'enter the temperature; speeds scale with it',
  '風': 'Wind', '音を運ぶ空気そのものが動く': 'the air carrying the sound moves', '風のない日や室内で': 'on a calm day or indoors',
  '反射': 'Echoes', '壁や床からの反射音は別の向きのドップラーを持つ': 'sound reflected by walls and floor has its own Doppler shift', '屋外や広い場所、倍音の多い音で': 'outdoors or in a large space, with a sound rich in harmonics',
  '音源自身の周波数のゆらぎも速さに見える': "the source's own frequency wobble looks like speed", '電子音や音叉など安定した音で。エンジン音は回転数で変わる': 'use a steady tone (electronic, tuning fork); engine sound follows the rpm',
  '向き': 'Direction', '視線方向の成分だけが測れる': 'only the line-of-sight component is measured', 'まっすぐ近づける・遠ざける': 'move straight toward or away',
  '時計': 'Clocks', '端末どうしの時計のずれ（±20 ppm 程度）': 'the clocks of two devices differ (about ±20 ppm)', '止まった状態で基準を測ると消える': 'gone once a reference is measured at rest',
  '精度テスト': 'Accuracy test', '真の値が分かっている合成信号で確かめる': 'checked against synthetic signals with a known truth',
  '条件': 'Condition', '速さの誤差': 'Speed error', '表示した ±1σ': 'Shown ±1σ', '距離の誤差': 'Distance error',
  '救急車': 'Ambulance', 'ピーポー音から走行速度を出す': 'its speed from the pee-poh siren',
  '救急車の速さ': 'Ambulance speed', '加速度': 'Acceleration', 'ピー（元の音）': 'Pee (emitted)', 'ポー（元の音）': 'Poh (emitted)', 'いまの音': 'Sound now',
  '速さの変化': 'Change of speed', '一定': 'Constant', '減速（−1.5 m/s²）': 'Slowing (−1.5 m/s²)', '加速（+1.0 m/s²）': 'Speeding up (+1.0 m/s²)',
  'サイレンの個体差': 'Differences between sirens', '標準どおり（960 / 770 Hz・0.65 秒ずつ）': 'Standard (960 / 770 Hz, 0.65 s each)',
  '少し違う（高さ ±1%・長さ ±5%・すき間やビブラートも車ごと）': 'A little different (pitch ±1%, length ±5%, gaps and vibrato per vehicle)', '大きく違う（高さ ±4%・長さ ±15%）': 'Very different (pitch ±4%, length ±15%)',
  '14 秒': '14 s', '18 秒': '18 s', '24 秒': '24 s', '交差点のウー音を入れる': 'Add the "woo" used at crossings',
  '加速度 (m/s²)': 'Acceleration (m/s²)', 'ピー (Hz)': 'Pee (Hz)', 'ポー (Hz)': 'Poh (Hz)',
  'サイレンの高さ・長さ・音色が車ごとに違う': "each vehicle's siren differs in pitch, length and timbre", '決まった値は使わず、車ごとのピー・ポーの高さも当てはめで求める': "no fixed values: each vehicle's pee and poh are fitted too",
  '加減速': 'Speed changes', '交差点の前後では速さが変わる': 'the speed changes around crossings', '加速度も当てはめ、最接近の瞬間の速さを出す': 'the acceleration is fitted too; the speed at closest approach is shown',
  '道の形': 'Road shape', '曲がった道や車線変更は、直線を通るモデルから外れる': 'a bend or a lane change departs from the straight-line model', 'まっすぐな道の、見通しのよい場所で': 'on a straight road with a clear view',
};
// ---------- language: text written by the script ----------
const TX = {
  ja: {
    title: 'ドップラー速度計', langBtn: 'English', start: '開始', stop: '停止',
    src_gen: 'テスト信号', src_mic: 'マイク', src_file: '音声ファイル',
    st_ready: '準備中', st_gen: 'テスト信号を測定中', st_mic: (n, r) => `マイク：${n}（${r} Hz）`, st_mic_ng: 'マイクを使えませんでした', st_stopped: '停止中',
    st_file: 'ファイルを再生しながら測定中', st_file_pick: '音声ファイルを選んでください', st_file_end: 'ファイルの最後まで測りました',
    hint_gen: '開始を押すとテスト信号で測ります', hint_mic: '開始を押すとマイクで測ります', hint_file: 'ファイルを選ぶと測定を始めます',
    mic_default: '既定のマイク', mic_n: n => `マイク ${n}`, mic_saved: '前回のマイク', mic_err: m => `マイクを開けませんでした：${m}`, mic_api: 'このブラウザではマイクを使えません',
    file_hint: 'ファイルは実時間で読み込み、マイク入力と同じ処理で測ります。', file_loading: '読み込み中…', file_ok: (n, s, r) => `${n}（${s} 秒・${r} Hz）`, file_ng: m => `読み込めませんでした：${m}`,
    snr_none: 'なし',
    wait: '音を待っています', track: n => `追いかけています（倍音 ${n} 本）`,
    need_cal: '止まった状態で「静止して基準を測る」を押してください', need_lock: '音を捉えると基準を測れます',
    cal_btn: '静止して基準を測る', cal_again: 'もう一度基準を測る', cal_run: s => `止まったまま測っています… あと ${s} 秒`, cal_auto: '最初の静止区間で自動的に基準を測ります',
    cal_ok: (f, n) => `基準：${f} Hz（倍音 ${n} 本で測定）`, cal_ng: '基準を測れませんでした。音が安定しているか確かめて、もう一度押してください',
    cal_lost: '音が途切れた間の動きは、前後の速さから推定して距離に足しています',
    f0_miss: f => `入力した基準が、聞こえている音（いま ${f} Hz）と合いません`,
    f0_miss_s: '入力した基準の周波数が音と合いません',
    cal_moved: v => `基準を測っている間に動いていたようです（速さが ${v} cm/s ほど変化）。止まった状態でもう一度測ってください`,
    cal_manual: f => `入力した基準 ${f} Hz を使っています。時計のずれの分、距離は少しずつずれます`, zero: '距離を 0 に',
    approach: '近づいている', recede: '遠ざかっている', still: '止まっている',
    pm_val: (s, k) => `± ${s}（1σ） ・ ${k}`, sec: ' 秒',
    pass_wait: '通過を待っています', pass_when: (n, s) => `（${n} 回目・${s} 秒前）`, pass_pm: (s, m) => `± ${s} km/h（1σ） ・ ${m} m/s`,
    pass_now: 'いまの記録で解析', pass_clear: '記録を消す', pass_none: '解析できる通過が見つかりませんでした（音が途切れていないか、速さが変わる区間があるか確かめてください）',
    pass_manual: '最後の通過を手動で解析しました', pass_hint: '音源が通り過ぎて 1 秒ほどすると、自動で解析します',
    main_ref: '速さの推移', main_freq: '周波数の推移', main_pass: '周波数の推移', main_sub: '直近20秒',
    cap_ref: '朱色の線が測った速さ（帯は ±1σ）、点線はテスト信号の真の値です。近づく向きが＋です。',
    cap_freq: '基準を測る前なので、届いた音の周波数を表示しています。基準を測ると速さに変わります。',
    cap_pass: '細い線が届いた音の周波数、朱色の線は通過ごとに当てはめたドップラーのカーブです。縦の点線が最接近の時刻。',
    sub_ref: '動いた距離', sub_ref_s: '位相から（基準が決まった時点が 0）', sub_pass: '通過の記録', sub_pass_s: '自動で検出した通過',
    cap_dist: '朱色の線が位相から求めた距離（近づいた向きが＋）、点線はテスト信号の真の値です。',
    pt_cap: '左端の朱色の印は最新の通過です。',
    v_main: (v, s) => `最新：${v} ± ${s}`, f_main: f => `いま：${f} Hz`,
    ax_v: '速さ (m/s)', ax_f: '周波数 (Hz)', ax_x: '距離', ax_t: '秒前', idle: '開始すると表示します', run: '音を待っています',
    truth_ref: 'テスト信号の真の速さ', truth_pass: 'テスト信号の真の値', err: e => `誤差 ${e}`, tr_pass: (v, d) => `${v} km/h ・ ${d} m`,
    c_val: c => `音速 ${c} m/s`, n_used: (n, m) => `${n} / ${m} 本`,
    tone_go: '鳴らす', tone_stop: '止める', tone_now: f => `${f} Hz を再生中`,
    bt_run: (n, i) => `計算中：${n}（${i}）…`, bt_done: s => `このブラウザで再計算しました（${s} 秒）。`, bt_info: '表は事前にこのページと同じコードで計算した結果です。ボタンでこのブラウザでも再計算できます（30 秒ほど）。', bt_go: 'このブラウザで再計算',
    f0_ph: '空欄：止まって測る', passes: n => `${n} 回`, ago: s => `${s} 秒前`,
    bench: ['手でゆっくり往復 1 kHz・倍音4・SNR 30 dB', '歩いて往復 2 kHz 正弦波・SNR 20 dB・時計 +40 ppm', '走って往復 440 Hz・倍音12・SNR 10 dB', '大きく振る 300 Hz・倍音16・SNR 10 dB（マイクが動く）', '雑音が強い 600 Hz・倍音8・SNR −5 dB', 'すれ違い 54 km/h・5 m・400 Hz・SNR 20 dB', 'すれ違い 100 km/h・8 m・500 Hz・SNR 20 dB', 'すれ違い 自転車 14.4 km/h・2 m', 'すれ違い 54 km/h・地面の反射あり',
      '救急車 50 km/h・6 m・標準のサイレン・SNR 25 dB', '救急車 50 km/h・車ごとに大きく違うサイレン（±4%）・SNR 15 dB', '救急車 40 km/h で減速中（−1.5 m/s²）・ウー音あり', '救急車 80 km/h・12 m・地面の反射あり'],
    misfit: n => `曲線とのずれが雑音の約 ${n} 倍あり、ゆっくりうねっています（地面や壁の反射など）。表示の ± は実際の誤差より小さいかもしれません。`,
    hint_ref: '止まった状態で基準を測ってから動かす', hint_pass: '通り過ぎる音のカーブから速さを出す', hint_amb: 'ピーポー音から走行速度を出す',
    amb_wait: 'サイレンを待っています', amb_listen: 'ピーポー音を聞いています', amb_woo: 'ウー音は使いません（ピーポー音で測ります）',
    pee: f => `ピー ${f} Hz`, poh: f => `ポー ${f} Hz`, tone_f: f => `${f} Hz`, woo_s: 'ウー（高さが変わり続ける音）',
    acc_none: '一定とみなした', acc_dn: a => `${a} m/s²（減速中）`, acc_up: a => `${a} m/s²（加速中）`,
    amb_tones: (h, l, dh, dl) => `この車のサイレン：ピー ${h} Hz・ポー ${l} Hz（標準の 960 / 770 Hz から ${dh}・${dl}）`,
    amb_hint: '救急車が通り過ぎて 1 秒ほどすると、自動で解析します。歩道など安全な場所から、救急車の通行を妨げないように測ってください。',
    amb_none: '解析できる通過が見つかりませんでした（通り過ぎる前後に、ピーポーが数回ずつ聞こえているか確かめてください）', amb_manual: '最後の通過を手動で解析しました',
    main_amb: 'サイレンの周波数', sub_amb: '通過した救急車', sub_amb_s: '車ごとにサイレンの高さも求めます',
    cap_amb: '細い線は 20 ミリ秒ごとの音の高さ、点は 1 音ごとに精密に測った周波数（黒丸がピー、白丸がポー。ビブラートは除いてあります）。朱色の線は通過ごとに当てはめたカーブ（上がピー、下がポー）、縦の点線が最接近の時刻です。',
    at_cap: '左端の朱色の印は最新の通過です。ピーとポーは、その車のサイレンが止まって聞いたときの高さです。',
    f_amb: s => `いま：${s}`, truth_amb: e => `テスト信号の真の値（${e}）`,
  },
  en: {
    title: 'Doppler Speedometer', langBtn: '日本語', start: 'Start', stop: 'Stop',
    src_gen: 'Test signal', src_mic: 'Microphone', src_file: 'Audio file',
    st_ready: 'Getting ready', st_gen: 'Measuring the test signal', st_mic: (n, r) => `Microphone: ${n} (${r} Hz)`, st_mic_ng: 'Could not use the microphone', st_stopped: 'Stopped',
    st_file: 'Measuring while playing the file', st_file_pick: 'Choose an audio file', st_file_end: 'Measured to the end of the file',
    hint_gen: 'Press Start to measure the test signal', hint_mic: 'Press Start to measure from the microphone', hint_file: 'Choose a file to start measuring',
    mic_default: 'Default microphone', mic_n: n => `Microphone ${n}`, mic_saved: 'Previous microphone', mic_err: m => `Could not open the microphone: ${m}`, mic_api: 'This browser cannot use a microphone',
    file_hint: 'The file is read in real time and measured exactly like microphone input.', file_loading: 'Loading…', file_ok: (n, s, r) => `${n} (${s} s, ${r} Hz)`, file_ng: m => `Could not load it: ${m}`,
    snr_none: 'none',
    wait: 'Waiting for a sound', track: n => `Following the sound (${n} harmonics)`,
    need_cal: 'Keep still and press "Measure the reference at rest"', need_lock: 'The reference can be measured once a sound is caught',
    cal_btn: 'Measure the reference at rest', cal_again: 'Measure the reference again', cal_run: s => `Measuring at rest… ${s} s to go`, cal_auto: 'The reference is taken automatically from the first still part',
    cal_ok: (f, n) => `Reference: ${f} Hz (from ${n} harmonics)`, cal_ng: 'Could not measure the reference. Check that the sound is steady and press again',
    cal_lost: 'The sound broke off; the movement meanwhile is estimated from the speeds before and after',
    f0_miss: f => `The reference you entered does not match the sound heard (now ${f} Hz)`,
    f0_miss_s: 'The reference frequency you entered does not match the sound',
    cal_moved: v => `Something seems to have moved while the reference was measured (its speed changed by about ${v} cm/s). Measure again while still`,
    cal_manual: f => `Using the reference you entered, ${f} Hz. The distance slowly drifts by the clocks' difference`, zero: 'Set distance to 0',
    approach: 'Approaching', recede: 'Receding', still: 'Still',
    pm_val: (s, k) => `± ${s} (1σ) · ${k}`, sec: ' s',
    pass_wait: 'Waiting for something to pass', pass_when: (n, s) => ` (#${n}, ${s} s ago)`, pass_pm: (s, m) => `± ${s} km/h (1σ) · ${m} m/s`,
    pass_now: 'Analyse the recording now', pass_clear: 'Clear the record', pass_none: 'No pass that can be analysed was found (check that the sound did not break off and that its pitch fell)',
    pass_manual: 'The last pass was analysed by hand', pass_hint: 'About a second after the source goes past, it is analysed automatically',
    main_ref: 'Speed over time', main_freq: 'Frequency over time', main_pass: 'Frequency over time', main_sub: 'last 20 s',
    cap_ref: 'Vermilion: the measured speed (band: ±1σ). Dotted: the true value of the test signal. Approaching is +.',
    cap_freq: 'No reference yet, so the received frequency is shown. Once the reference is measured, this becomes speed.',
    cap_pass: 'Thin line: the received frequency. Vermilion: the Doppler curve fitted to each pass. Dotted vertical line: the moment of closest approach.',
    sub_ref: 'Distance moved', sub_ref_s: 'from the phase (0 when the reference was set)', sub_pass: 'Passes', sub_pass_s: 'found automatically',
    cap_dist: 'Vermilion: the distance from the phase (toward is +). Dotted: the true value of the test signal.',
    pt_cap: 'The vermilion mark on the left is the newest pass.',
    v_main: (v, s) => `Latest: ${v} ± ${s}`, f_main: f => `Now: ${f} Hz`,
    ax_v: 'speed (m/s)', ax_f: 'frequency (Hz)', ax_x: 'distance', ax_t: 's ago', idle: 'Shown once started', run: 'Waiting for a sound',
    truth_ref: 'True speed of the test signal', truth_pass: 'True values of the test signal', err: e => `error ${e}`, tr_pass: (v, d) => `${v} km/h · ${d} m`,
    c_val: c => `speed of sound ${c} m/s`, n_used: (n, m) => `${n} of ${m}`,
    tone_go: 'Play', tone_stop: 'Stop', tone_now: f => `Playing ${f} Hz`,
    bt_run: (n, i) => `Computing: ${n} (${i})…`, bt_done: s => `Recomputed in this browser (${s} s).`, bt_info: 'The table was computed in advance with the same code as this page. The button recomputes it in this browser (about 30 s).', bt_go: 'Recompute in this browser',
    f0_ph: 'empty: measure at rest', passes: n => `${n}`, ago: s => `${s} s ago`,
    bench: ['Hand back and forth, 1 kHz, 4 harmonics, SNR 30 dB', 'Walk and back, 2 kHz sine, SNR 20 dB, clock +40 ppm', 'Run and back, 440 Hz, 12 harmonics, SNR 10 dB', 'Swing, 300 Hz, 16 harmonics, SNR 10 dB (microphone moves)', 'Heavy noise, 600 Hz, 8 harmonics, SNR −5 dB', 'Pass-by 54 km/h, 5 m, 400 Hz, SNR 20 dB', 'Pass-by 100 km/h, 8 m, 500 Hz, SNR 20 dB', 'Pass-by bicycle 14.4 km/h, 2 m', 'Pass-by 54 km/h with a ground reflection',
      'Ambulance 50 km/h, 6 m, standard siren, SNR 25 dB', 'Ambulance 50 km/h, sirens very different per vehicle (±4%), SNR 15 dB', 'Ambulance at 40 km/h slowing (−1.5 m/s²), with "woo"', 'Ambulance 80 km/h, 12 m, ground reflection'],
    misfit: n => `The fitted curve misses the data by about ${n}× the noise, in slow waves (an echo off the ground or a wall…). The ± shown may be smaller than the real error.`,
    hint_ref: 'measure a reference at rest, then move', hint_pass: 'speed from the curve of a sound going past', hint_amb: 'its speed from the pee-poh siren',
    amb_wait: 'Waiting for a siren', amb_listen: 'Listening to the pee-poh', amb_woo: 'The "woo" is not used (the pee-poh is)',
    pee: f => `Pee ${f} Hz`, poh: f => `Poh ${f} Hz`, tone_f: f => `${f} Hz`, woo_s: 'Woo (pitch keeps sweeping)',
    acc_none: 'taken as constant', acc_dn: a => `${a} m/s² (slowing)`, acc_up: a => `${a} m/s² (speeding up)`,
    amb_tones: (h, l, dh, dl) => `This vehicle's siren: pee ${h} Hz, poh ${l} Hz (${dh}, ${dl} from the standard 960 / 770 Hz)`,
    amb_hint: 'About a second after an ambulance goes past, it is analysed automatically. Measure from a safe place such as the pavement, and never get in an ambulance\'s way.',
    amb_none: 'No pass that can be analysed was found (check that the pee-poh was heard several times before and after it went past)', amb_manual: 'The last pass was analysed by hand',
    main_amb: 'Siren frequency', sub_amb: 'Ambulances that passed', sub_amb_s: "with each vehicle's own siren pitches",
    cap_amb: 'Thin line: the pitch every 20 ms. Dots: each note measured precisely (filled: pee, open: poh; vibrato removed). Vermilion: the curves fitted to each pass (upper: pee, lower: poh). Dotted vertical line: the moment of closest approach.',
    at_cap: "The vermilion mark on the left is the newest pass. Pee and poh are that vehicle's siren as it would sound standing still.",
    f_amb: s => `Now: ${s}`, truth_amb: e => `True values of the test signal (${e})`,
  },
};
let LG = (() => { const h = location.hash.slice(1); if (h === 'en' || h === 'ja') return h; try { const v = localStorage.getItem('dsm-lang'); if (v === 'en' || v === 'ja') return v; } catch (e) {} return /^ja/i.test(navigator.language || '') ? 'ja' : 'en'; })();
const t = (k, ...a) => { const v = TX[LG][k]; return typeof v === 'function' ? v(...a) : v; };
const $ = id => document.getElementById(id);
// write to the DOM only when the text actually changes (keeps layout still while scrolling on phones)
const sv = (el, s) => { if (el._t === s) return; el._t = s;
  const n = el.firstChild && el.firstChild.nodeType === 3 && !el.firstChild.nextSibling ? el.firstChild : null;
  if (n) n.data = s; else el.textContent = s; };
const sc = (el, c) => { if (el.className !== c) el.className = c; };
const SAID = new Set(), say = (el, k, ...a) => { el._say = k ? [k, a] : null; SAID.add(el); sv(el, k ? t(k, ...a) : ''); };
const sgn = (x, d) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x).toFixed(d);
const dec = s => Math.max(0, Math.min(6, Math.ceil(-Math.log10(Math.max(s, 1e-12)) + 0.3)));
const BENCH0 = /*BENCH*/null;

// ---------- state ----------
let E = null, FS = 48000, src = 'gen', mode = 'ref', running = false, gen = null, fileBuf = null, filePos = 0, timer = null;
let actx = null, nextPlay = 0, t0 = 0, produced = 0, mic = null, seen = -1;
let cal = null, calRun = null, autoCal = false, zeroD = 0, zeroTruth = 0, calLost = false, refD = null;
let watch = new DP.PassWatch(), passes = [], nextCheck = 0, truthCache = new Map();
let SE = null, SW = null;   // ambulance mode: siren analyser and pass watcher

// ---------- settings ----------
const S = () => {
  const temp = isFinite(+$('s-temp').value) && $('s-temp').value !== '' ? +$('s-temp').value : 20, f0 = +$('s-f0').value;
  return { temp, c: DP.soundSpeed(temp), mover: $('s-mv').value, W: +$('s-W').value, calT: +$('s-calT').value, f0: f0 > 0 ? f0 : null, K: +$('s-K').value, fc: +$('s-fc').value };
};
const MOVES = { hand: { motion: 'osc', A: 0.5, P: 3 }, walk: { motion: 'shuttle', vmax: 1.4, L: 2 }, run: { motion: 'shuttle', vmax: 3, L: 3, R0: 6 }, swing: { motion: 'osc', A: 1.2, P: 1.6, R0: 4 } };
const snrOf = id => +$(id).value > 40 ? Infinity : +$(id).value;
const G = () => mode === 'ref'
  ? Object.assign({ F0: Math.min(8000, Math.max(100, +$('g-f').value || 1000)), nh: +$('g-nh').value, snr: snrOf('g-snr'), ppm: +$('g-ppm').value, mover: S().mover, c: S().c, rest: 3, R0: 3, seed: 5 }, MOVES[$('g-mo').value])
  : mode === 'pass' ? { F0: Math.min(4000, Math.max(100, +$('q-f').value || 400)), nh: +$('q-nh').value, snr: snrOf('q-snr'), v: Math.max(0.5, (+$('q-v').value || 54) / 3.6), d: Math.max(0.5, +$('q-d').value || 5), period: +$('q-per').value, ground: $('q-gr').checked ? 0.6 : 0, mover: S().mover, c: S().c, seed: 7 }
  : { v: Math.min(150, Math.max(5, +$('y-v').value || 50)) / 3.6, d: Math.min(60, Math.max(1, +$('y-d').value || 6)), a: +$('y-a').value || 0, vary: +$('y-vary').value, snr: snrOf('y-snr'), period: +$('y-per').value, wail: $('y-wail').checked, ground: $('y-gr').checked ? 0.5 : 0, c: S().c, seed: 11 };
const KEEP = ['s-temp', 's-mv', 's-W', 's-calT', 's-f0', 's-K', 's-fc', 'g-mo', 'g-f', 'g-nh', 'g-snr', 'g-ppm', 'q-v', 'q-d', 'q-f', 'q-nh', 'q-snr', 'q-per', 'q-gr', 'y-v', 'y-d', 'y-a', 'y-vary', 'y-snr', 'y-per', 'y-wail', 'y-gr', 'o-f', 'o-w', 'o-v'];
try { const v = JSON.parse(localStorage.getItem('dsm') || 'null'); if (v) for (const k in v) { const el = $(k); if (el) { if (el.type === 'checkbox') el.checked = v[k]; else el.value = v[k]; } } } catch (e) {}
try { const m = localStorage.getItem('dsm-mode'); if (m === 'pass' || m === 'amb') { mode = m; $('mode-' + m).checked = true; } } catch (e) {}
const remember = () => { try { const v = {}; for (const id of KEEP) { const el = $(id); v[id] = el.type === 'checkbox' ? el.checked : el.value; } localStorage.setItem('dsm', JSON.stringify(v)); } catch (e) {} };
const snrLabel = () => { for (const id of ['g-snr', 'q-snr', 'y-snr']) sv($(id + '-v'), +$(id).value > 40 ? t('snr_none') : $(id).value + ' dB'); };
const cLabel = () => sv($('s-c'), t('c_val', S().c.toFixed(1)));

// ---------- audio out (monitor of the test signal / file) ----------
function audio() { if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } } if (actx.state === 'suspended') actx.resume().catch(() => {}); return actx; }
function play(buf) {
  const mon = src === 'gen' ? $('g-mon').checked : src === 'file' ? $('f-mon').checked : false;
  if (!mon || !actx || actx.state !== 'running') return;
  const b = actx.createBuffer(1, buf.length, FS); b.copyToChannel(buf, 0);
  const s = actx.createBufferSource(); s.buffer = b; const g = actx.createGain(); g.gain.value = 0.8; s.connect(g).connect(actx.destination);
  const tt = Math.max(nextPlay, actx.currentTime + 0.06); s.start(tt); nextPlay = tt + buf.length / FS;
}

// ---------- engine and sources ----------
function newEngine(fs) {
  const s = S(); FS = fs;
  watch = new DP.PassWatch(); passes = []; nextCheck = 0; cal = null; calRun = null; calLost = false; refD = null; zeroD = 0; zeroTruth = 0; truthCache = new Map(); seen = -1;
  if (mode === 'amb') { E = null; SE = new DP.Siren(fs); SW = new DP.SirenWatch(); autoCal = false; ambTable(); say($('amsg'), null); return; }
  SE = null; SW = null; E = new DP.Tracker(fs, { K: s.K, fc: s.fc, Wv: s.W, fmax: 8000 });
  if (s.f0) E.setFollow(s.f0, true);   // a reference entered as a number: speed and distance start as soon as the sound is caught
  autoCal = src === 'gen' && mode === 'ref' && !s.f0; passTable(); calMsg();
}
function tick() {
  const want = Math.floor((performance.now() - t0) / 1000 * FS); let need = want - produced;
  if (need > FS * 0.3) { produced = want - Math.floor(FS * 0.3); need = Math.floor(FS * 0.3); }
  while (need >= 1024) {
    const n = Math.min(need, 4096), buf = new Float32Array(n);
    if (src === 'gen') gen.fill(buf);
    else { const d = fileBuf; for (let i = 0; i < n; i++) { if (filePos >= d.length) { buf.fill(0, i); break; } buf[i] = d[filePos++]; } }
    feed(buf); play(buf); produced += n; need -= n;
    if (src === 'file' && filePos >= fileBuf.length) { stop(); setStat('st_file_end'); return; }
  }
}
function feed(buf) { if (SE) { SE.push(buf); afterAmb(); return; } if (!E) return; E.push(buf); after(); }
// ambulance mode: look for a completed pass twice a second
function afterAmb() {
  if (SE.t < nextCheck) return; nextCheck = SE.t + 0.5;
  const r = SW.check(SE, S().c); if (r) { ambTable(); ambMsg(r.pass); }
}
// work that follows the engine: calibration windows and pass detection
function after() {
  const s = S();
  if (autoCal && !cal && !calRun && E.t >= 2.9) { autoCal = false; doCal(0.9, 2.85); }
  if (calRun && E.t >= calRun.t1 + 0.1) { const r = calRun; calRun = null; doCal(r.t0, r.t1); }
  const C = E.calib; if (refD === null && C) refD = C.seg2;
  const broken = refD !== null && (!C || C.seg2 !== refD), miss = !!(s.f0 && E.followMiss);
  if (broken !== calLost || miss !== !!E._miss) { calLost = broken; E._miss = miss; calMsg(); }
  if (mode === 'pass' && E.t >= nextCheck) { nextCheck = E.t + 0.5; const r = watch.check(E, s.c, s.mover); if (r) { if (r.isNew) passes.push(r.pass); passTable(); misfit($('pmsg'), r.pass); } }
}
function doCal(a, b) {
  const r = E.calibrate(a, b);
  if (r) { cal = { F: r.F, n: r.n, seg: r.seg, t: b, moved: r.dr * S().c }; calLost = false; refD = r.seg2; zeroD = 0; zeroTruth = gen && gen.truth ? truthAt(b).x : 0; truthCache = new Map();
    E.setFollow(r.F, false); }   // after a break, the tracker re-anchors with this rest frequency and the distance carries on
  calMsg(r ? null : 'cal_ng');
}
function feedStart() { t0 = performance.now(); produced = 0; nextPlay = 0; timer = setInterval(tick, 20); }
function newGen() { gen = mode === 'ref' ? new DP.MoveGen(48000, G()) : mode === 'pass' ? new DP.PassGen(48000, G()) : new DP.SirenGen(48000, G()); }
async function start() {
  stop(true);
  if (src === 'gen') { newGen(); newEngine(48000); if ($('g-mon').checked) audio(); feedStart(); setStat('st_gen'); }
  else if (src === 'file') {
    if (!fileBuf) { setStat('st_file_pick'); $('d-src').open = true; $('fi').focus(); return; }
    filePos = 0; newEngine(FS); if ($('f-mon').checked) audio(); feedStart(); setStat('st_file');
  } else {
    say($('mic-msg'), null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error(t('mic_api'));
      const want = $('m-dev').value, base = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };
      let stream;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: want ? Object.assign({ deviceId: { exact: want } }, base) : base }); }
      catch (e) { if (!want || !/Overconstrained|NotFound/.test(e && e.name || '')) throw e; stream = await navigator.mediaDevices.getUserMedia({ audio: base }); $('m-dev').value = ''; }
      let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      await ctx.resume();
      const srcN = ctx.createMediaStreamSource(stream), mute = ctx.createGain(); mute.gain.value = 0; mute.connect(ctx.destination);
      newEngine(ctx.sampleRate); let node;
      try {
        const code = "registerProcessor('cap',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const a=i[0][0];if(a){for(let j=0;j<a.length;j++){this.b[this.n++]=a[j];if(this.n===2048){this.port.postMessage(this.b);this.b=new Float32Array(2048);this.n=0}}}return true}})";
        await ctx.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
        node = new AudioWorkletNode(ctx, 'cap'); node.port.onmessage = e => feed(e.data);
      } catch (e) {
        node = ctx.createScriptProcessor(2048, 1, 1);
        node.onaudioprocess = ev => feed(new Float32Array(ev.inputBuffer.getChannelData(0)));
      }
      srcN.connect(node); node.connect(mute);
      mic = { stream, ctx, node };
      const track = stream.getAudioTracks()[0];
      setStat('st_mic', track && track.label || t('mic_default'), Math.round(ctx.sampleRate));
      listMics();
    } catch (err) {
      $('d-src').open = true; say($('mic-msg'), 'mic_err', err && err.message || err);
      setStat('st_mic_ng'); running = false; setGo(); return;
    }
  }
  running = true; setGo(); calMsg(); draw(true);
}
function stop(quiet) {
  if (timer) clearInterval(timer); timer = null;
  if (mic) { mic.stream.getTracks().forEach(x => x.stop()); if (mic.node.port) mic.node.port.onmessage = null; else mic.node.onaudioprocess = null; mic.ctx.close(); mic = null; }
  running = false; setGo(); if (!quiet) setStat('st_stopped');
}
const setStat = (k, ...a) => say($('st'), k, ...a);
let micPref = ''; try { micPref = localStorage.getItem('dsm-mic') || ''; } catch (e) {}
async function listMics() {
  const sel = $('m-dev'), cur = sel.options.length ? sel.value : micPref;
  let all = []; try { if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) all = await navigator.mediaDevices.enumerateDevices(); } catch (e) {}
  const devs = all.filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default');
  sel.textContent = ''; sel.add(new Option(t('mic_default'), ''));
  devs.forEach((d, i) => sel.add(new Option(d.label || t('mic_n', i + 1), d.deviceId)));
  if (cur && !devs.some(d => d.deviceId === cur)) sel.add(new Option(t('mic_saved'), cur));
  sel.value = cur;
}
$('m-dev').addEventListener('change', () => { try { localStorage.setItem('dsm-mic', $('m-dev').value); } catch (e) {} if (src === 'mic' && running) start(); });
if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) navigator.mediaDevices.addEventListener('devicechange', listMics);
const setGo = () => sv($('go'), t(running ? 'stop' : 'start'));
const srcHead = () => sv($('src-h'), t('src_' + src));
$('go').addEventListener('click', () => { running ? stop() : start(); });
document.querySelectorAll('input[name=src]').forEach(r => r.addEventListener('change', () => {
  src = r.value; stop(); for (const m of ['gen', 'mic', 'file']) $('p-' + m).classList.toggle('hide', m !== src);
  srcHead(); $('d-src').open = true; $('truth').classList.toggle('hide', src !== 'gen'); setStat('hint_' + src); calMsg(); draw(true);
}));
async function loadFile(f) {
  if (!f) return; say($('file-msg'), 'file_loading');
  try {
    const ab = await f.arrayBuffer(), c = audio() || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 48000);
    const b = await c.decodeAudioData(ab);
    const d = new Float32Array(b.length); for (let ch = 0; ch < b.numberOfChannels; ch++) { const x = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] += x[i] / b.numberOfChannels; }
    fileBuf = d; FS = b.sampleRate; say($('file-msg'), 'file_ok', f.name, (d.length / FS).toFixed(1), FS);
    if (src !== 'file') { $('src-file').checked = true; $('src-file').dispatchEvent(new Event('change')); }
    start();
  } catch (e) { say($('file-msg'), 'file_ng', e && e.message || e); }
}
$('fi').addEventListener('change', () => loadFile($('fi').files[0]));
const dz = $('drop');
dz.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('on'); });
dz.addEventListener('dragleave', () => dz.classList.remove('on'));
dz.addEventListener('drop', e => { e.preventDefault(); dz.classList.remove('on'); loadFile(e.dataTransfer.files[0]); });

// ---------- settings events ----------
const restartGen = () => { if (src === 'gen' && running) start(); };
$('s-temp').addEventListener('change', () => { remember(); cLabel(); restartGen(); draw(true); });
$('s-mv').addEventListener('change', () => { remember(); restartGen(); draw(true); });
$('s-W').addEventListener('change', () => { remember(); if (E) E.set({ Wv: S().W }); draw(true); });
for (const id of ['s-K', 's-fc']) $(id).addEventListener('change', () => { remember(); if (E) { E.set({ K: S().K, fc: S().fc }); cal = null; calMsg(); } draw(true); });
$('s-calT').addEventListener('change', () => { remember(); calMsg(); draw(true); });
$('s-f0').addEventListener('change', () => {
  remember(); const f0 = S().f0;
  if (src === 'gen' && running) { start(); return; }
  if (E) { cal = null; calRun = null; calLost = false; refD = null; zeroD = 0; zeroTruth = 0; E.setFollow(f0, true); }
  calMsg(); draw(true);
});
for (const id of ['g-mo', 'g-f', 'g-nh', 'g-ppm', 'q-v', 'q-d', 'q-f', 'q-nh', 'q-per', 'q-gr', 'y-v', 'y-d', 'y-a', 'y-vary', 'y-per', 'y-wail', 'y-gr']) $(id).addEventListener('change', () => { remember(); restartGen(); });
for (const id of ['g-snr', 'q-snr', 'y-snr']) { $(id).addEventListener('input', snrLabel); $(id).addEventListener('change', () => { remember(); restartGen(); }); }
$('g-mon').addEventListener('change', () => { if ($('g-mon').checked) audio(); });
$('f-mon').addEventListener('change', () => { if ($('f-mon').checked) audio(); });
function setMode(m) {
  const was = mode; mode = m; try { localStorage.setItem('dsm-mode', m); } catch (e) {}
  for (const k of ['ref', 'pass', 'amb']) for (const p of ['read-', 'g-', 'sub-']) $(p + k).classList.toggle('hide', m !== k);
  document.body.classList.toggle('amb', m === 'amb'); say($('mode-hint'), 'hint_' + m);
  heads();
  if (src === 'gen' && running) start();
  else { if (running && (was === 'amb') !== (m === 'amb')) newEngine(FS); draw(true); }   // the microphone or file keeps going
}
document.querySelectorAll('input[name=mode]').forEach(r => r.addEventListener('change', () => setMode(r.value)));

// ---------- calibration ----------
$('cal').addEventListener('click', () => {
  if (!running || !E || !E.locked) { calMsg('need_lock'); return; }
  const T = S().calT; calRun = { t0: E.t + 0.05, t1: E.t + 0.05 + T }; autoCal = false; calMsg();
});
$('zero').addEventListener('click', () => { const L = lastD(); if (L) { zeroD = L.D; zeroTruth = gen && gen.truth && mode === 'ref' ? truthAt(L.t).x : 0; draw(true); } });
function calMsg(k) {
  const el = $('calmsg'), s = S();
  sv($('cal'), t(cal ? 'cal_again' : 'cal_btn'));
  if (k) { say(el, k); return; }
  $('cal').disabled = !!s.f0;   // with a number entered, the reference is that number
  if (calRun) { say(el, 'cal_run', Math.max(0, calRun.t1 - (E ? E.t : 0)).toFixed(1)); return; }
  if (s.f0) { if (E && E.followMiss) say(el, 'f0_miss', (E.F * E.rNow).toFixed(2)); else say(el, calLost ? 'cal_lost' : 'cal_manual', s.f0.toFixed(3)); return; }
  if (cal && calLost) { say(el, 'cal_lost'); return; }
  if (cal && cal.moved > 0.02) { say(el, 'cal_moved', (cal.moved * 100).toFixed(0)); return; }
  if (cal) { say(el, 'cal_ok', cal.F.toFixed(4), cal.n); return; }
  if (autoCal) { say(el, 'cal_auto'); return; }
  say(el, running ? 'need_cal' : null);
}

// ---------- reading the engine ----------
const lastTrace = () => { if (!E || !E.tn) return null; const j = (E.tn - 1) % E.tcap; return { j, t: E.tT[j], r: E.tR[j], sr: E.tSR[j], F: E.tF[j], rc: E.tRc[j], src: E.tSRc[j], cc: E.tCc[j], seg: E.tSeg[j] }; };
const lastD = () => { if (!E || !E.om) return null; const j = (E.om - 1) % E.ocap; return E.oDC[j] ? { t: E.oT[j], D: E.oD[j] } : null; };
// speed from a trace point: calibrated per partial when possible, else from a known rest frequency
function speedOf(j, s) {
  if (E.tCc[j] > 0) { const r = E.tRc[j]; return { v: DP.vFromRatio(r, s.c, s.mover), sv: DP.dvdr(r, s.c, s.mover) * E.tSRc[j], cal: true }; }
  // otherwise only from a number the user typed, and only while the tracker has not judged the sound to be another
  // one (after a break it waits until the new sound matches the reference: see Tracker.sameSource)
  const f0 = s.f0; if (!f0 || E.followMiss || E.prof && E.prof.size) return null;
  // the tracked fundamental may be a harmonic of f0 (weak fundamental); a sound that does not match f0 gives no speed
  const q = E.tF[j] * E.tR[j] / f0; let M = 1; for (const m of [1, 2, 3, 4, 1 / 2, 1 / 3, 1 / 4]) if (Math.abs(Math.log(q / m)) < Math.abs(Math.log(q / M))) M = m;
  if (Math.abs(q / M - 1) > 0.15) return null;
  const r = q / M; return { v: DP.vFromRatio(r, s.c, s.mover), sv: DP.dvdr(r, s.c, s.mover) * E.tF[j] * E.tSR[j] / (f0 * M), cal: false };
}
function truthAt(t1) { // test signal: true speed over the same window and true approach distance
  const key = Math.round(t1 * 1000); let v = truthCache.get(key); if (v) return v;
  const W = S().W; v = { v: gen.truth(t1 - W / 2, t1 + W / 2).v, x: gen.xAt ? gen.xAt(t1) : 0 }; truthCache.set(key, v); if (truthCache.size > 6000) truthCache.clear(); return v;
}
const fmtV = (v, s) => { const d = Math.max(1, Math.min(4, dec(s))); return sgn(v, d); };
function fmtX(x) { const a = Math.abs(x); return a < 1 ? sgn(x * 1000, a < 0.1 ? 2 : 1) + ' mm' : sgn(x, 3) + ' m'; }
const ICON = {
  approach: '<svg viewBox="0 0 26 26"><path d="M3 13h13" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M11 7l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 4v18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  recede: '<svg viewBox="0 0 26 26"><path d="M4 13h13" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M10 7l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M22 4v18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>',
  still: '<svg viewBox="0 0 26 26"><circle cx="9" cy="13" r="4.5" fill="currentColor"/><path d="M21 4v18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>' };
let dirNow = '';
function setDir(k) { if (dirNow === k) return; dirNow = k; $('vd-i').innerHTML = k ? ICON[k] : ''; say($('vd-t'), k || null); }

// ---------- readout ----------
function readRef() {
  // a speed is only shown while it is fresh: once the sound stops, the last value would otherwise stay up (and was
  // counted as a phantom speed in test/mc.js whenever the tracker later locked onto claps or speech)
  const s = S(), L0 = lastTrace(), locked = E && E.locked, L = L0 && E.t - L0.t <= 0.45 && L0.seg === E.seg ? L0 : null;
  sv($('k-c'), s.c.toFixed(1) + ' m/s');
  if (!L || !locked) {
    sv($('vv'), '--'); sv($('vu'), 'm/s'); sv($('mini').firstChild, '--'); sv($('mini').lastChild, 'm/s');
    say($('vs'), !running ? null : E && E.co && E.co.valid ? 'track' : 'wait', E && E.chans ? E.chans.length : 0); setDir('');
    for (const id of ['k-x', 'k-f', 'k-df', 'k-n']) sv($(id), '-');
    sv($('k-f0'), cal ? cal.F.toFixed(4) + ' Hz' : s.f0 ? s.f0.toFixed(3) + ' Hz' : '-');
    return;
  }
  const f = L.F * L.r, nA = E.chans.filter(c => c.alive).length;
  sv($('k-f'), f.toFixed(Math.min(6, Math.max(2, dec(L.F * L.sr) + 1))) + ' Hz'); sv($('k-n'), t('n_used', nA, E.chans.length));
  const f0 = cal ? cal.F : s.f0;
  sv($('k-f0'), f0 ? f0.toFixed(cal ? 4 : 3) + ' Hz' : '-');
  sv($('k-df'), f0 ? sgn((f / f0 - 1) * 1e6, 2) + ' ppm' : '-');
  const V = speedOf(L.j, s);
  if (!V) { sv($('vv'), '--'); sv($('mini').firstChild, '--'); say($('vs'), s.f0 ? 'f0_miss_s' : 'need_cal'); setDir(''); sv($('k-x'), '-'); return; }
  const d = Math.max(1, Math.min(4, dec(V.sv)));
  sv($('vv'), sgn(V.v, d)); sv($('vu'), 'm/s'); sv($('mini').firstChild, sgn(V.v, Math.min(3, d))); sv($('mini').lastChild, 'm/s');
  sv($('vs'), t('pm_val', V.sv.toFixed(d), sgn(V.v * 3.6, Math.max(1, d - 1)) + ' km/h'));
  setDir(Math.abs(V.v) < Math.max(2.5 * V.sv, 0.001) ? 'still' : V.v > 0 ? 'approach' : 'recede');
  const D = lastD(); sv($('k-x'), D ? fmtX(s.c * (D.D - zeroD)) : '-');
}
function readPass() {
  const s = S(), L = lastTrace();
  sv($('p-c'), s.c.toFixed(1) + ' m/s');
  sv($('p-f'), L && E.locked ? (L.F * L.r).toFixed(3) + ' Hz' : '-');
  const P = passes[passes.length - 1];
  if (!P) { sv($('pv'), '--'); sv($('mini').firstChild, '--'); sv($('mini').lastChild, 'km/h'); say($('ps'), running ? 'pass_wait' : null); sv($('p-when'), '');
    for (const id of ['p-d', 'p-f0', 'p-fa', 'p-fr']) sv($(id), '-'); return; }
  const kmh = P.v * 3.6, sk = Math.max(0.001, P.sv * 3.6), d = Math.max(1, Math.min(3, dec(sk)));
  sv($('pv'), kmh.toFixed(d)); sv($('mini').firstChild, kmh.toFixed(Math.min(2, d))); sv($('mini').lastChild, 'km/h');
  sv($('ps'), t('pass_pm', sk.toFixed(d), P.v.toFixed(Math.min(4, d + 1))));
  sv($('p-when'), t('pass_when', P.n0, Math.max(0, E.t - P.tc).toFixed(0)));
  sv($('p-d'), P.d.toFixed(P.d < 10 ? 2 : 1) + ' m'); sv($('p-f0'), P.F.toFixed(3) + ' Hz');
  const fa = P.mover === 'obs' ? P.F * (1 + P.v / s.c) : P.F * s.c / (s.c - P.v), fr = P.mover === 'obs' ? P.F * (1 - P.v / s.c) : P.F * s.c / (s.c + P.v);
  sv($('p-fa'), fa.toFixed(2) + ' Hz'); sv($('p-fr'), fr.toFixed(2) + ' Hz');
}
const toneName = st => st.tone === 0 ? t('pee', st.f.toFixed(1)) : st.tone === 1 ? t('poh', st.f.toFixed(1)) : t('tone_f', st.f.toFixed(1));
const fmtK = x => x < 0.01 ? x.toFixed(3) : x.toFixed(2);
function readAmb() {
  const s = S(), st = SE ? SE.state() : { kind: null };
  sv($('a-c'), s.c.toFixed(1) + ' m/s');
  sv($('a-now'), st.kind === 'pp' ? toneName(st) : st.kind === 'woo' ? t('woo_s') : '-');
  const F = SW ? SW.found : [], P = F[F.length - 1];
  if (!P) { sv($('av'), '--'); sv($('mini').firstChild, '--'); sv($('mini').lastChild, 'km/h'); sv($('a-when'), '');
    say($('as'), !running ? null : st.kind === 'woo' ? 'amb_woo' : st.kind === 'pp' ? 'amb_listen' : 'amb_wait');
    for (const id of ['a-d', 'a-a', 'a-fh', 'a-fl']) sv($(id), '-'); return; }
  const kmh = P.v * 3.6, sk = Math.max(0.001, P.sv * 3.6), d = Math.max(1, Math.min(2, dec(sk)));
  sv($('av'), kmh.toFixed(d)); sv($('mini').firstChild, kmh.toFixed(1)); sv($('mini').lastChild, 'km/h');
  sv($('as'), t('pass_pm', fmtK(sk), P.v.toFixed(d + 1)));
  sv($('a-when'), t('pass_when', P.n0, Math.max(0, (SE ? SE.t : P.tc) - P.tc).toFixed(0)));
  sv($('a-d'), P.d.toFixed(P.d < 10 ? 2 : 1) + ' m');
  sv($('a-a'), P.acc ? t(P.a < 0 ? 'acc_dn' : 'acc_up', sgn(P.a, 2)) : t('acc_none'));
  sv($('a-fh'), P.F[0].toFixed(2) + ' Hz'); sv($('a-fl'), P.F[1].toFixed(2) + ' Hz');
}
function ambMsg(P) {
  const pc = (x, r) => sgn(Math.round((x / r - 1) * 1000) / 10, 1) + '%';
  say($('amsg'), 'amb_tones', P.F[0].toFixed(1), P.F[1].toFixed(1), pc(P.F[0], 960), pc(P.F[1], 770));
}
// When the pass-by curve misses the data by clearly more than the noise and the misses are slow (an echo off the
// ground or a wall), the error bars do not cover what they do to the result: say so. A source whose own pitch wobbles
// fast misses the curve too, but its error bars stay right (test/mc.js), so it is not flagged. Not used for the
// ambulance, whose error bars already come from the scatter between notes.
function misfit(el, P) { if (P && P.chi > 3 && P.slow) say(el, 'misfit', Math.sqrt(P.chi).toFixed(0)); else if (el._say && el._say[0] === 'misfit') say(el, null); }
function ambTable() {
  const tb = $('at').tBodies[0], F = SW ? SW.found : [], rows = F.slice(-20).reverse(), now = SE ? SE.t : 0;
  tb.innerHTML = rows.map((p, i) => `<tr class="${i ? '' : 'new'}"><td>${p.n0}</td><td>${t('ago', Math.max(0, now - p.tc).toFixed(0))}</td><td>${(p.v * 3.6).toFixed(2)}</td><td>${fmtK(p.sv * 3.6)}</td><td>${p.d.toFixed(p.d < 10 ? 2 : 1)}</td><td>${p.acc ? sgn(p.a, 2) : '—'}</td><td>${p.F[0].toFixed(1)}</td><td>${p.F[1].toFixed(1)}</td></tr>`).join('');
  say($('at-cap'), F.length ? 'at_cap' : 'amb_hint');
}
function readTruth() {
  if (src !== 'gen' || !gen) return;
  const s = S();
  if (mode === 'amb') {
    if (!(gen instanceof DP.SirenGen)) return;
    const F = SW ? SW.found : [], P = F[F.length - 1], tr = gen.truth(P ? P.tc : SE ? SE.t : 0);
    say($('tv-l'), 'truth_amb', (tr.a ? sgn(tr.a, 1) + ' m/s²・' : '') + tr.fh.toFixed(1) + ' / ' + tr.fl.toFixed(1) + ' Hz');
    sv($('tv'), t('tr_pass', (tr.v * 3.6).toFixed(2), tr.d.toFixed(2)));
    if (P) { const e = (P.v - tr.v) * 3.6; sv($('te'), t('err', sgn(e, 3) + ' km/h')); sc($('te'), Math.abs(e) < 3 * P.sv * 3.6 + 0.05 ? 'good' : 'bad'); } else sv($('te'), '');
    return;
  }
  if (mode === 'ref' && !(gen instanceof DP.MoveGen) || mode === 'pass' && !(gen instanceof DP.PassGen)) return;
  if (mode === 'ref') {
    say($('tv-l'), 'truth_ref');
    const L = lastTrace(); if (!L) { sv($('tv'), '--'); sv($('te'), ''); return; }
    const T = truthAt(L.t), V = speedOf(L.j, s);
    sv($('tv'), sgn(T.v, 4) + ' m/s');
    if (V) { const e = V.v - T.v; sv($('te'), t('err', sgn(e * 1000, 2) + ' mm/s')); sc($('te'), Math.abs(e) < 3 * V.sv + 1e-4 ? 'good' : 'bad'); } else { sv($('te'), ''); }
  } else {
    say($('tv-l'), 'truth_pass'); const p = gen.p;
    sv($('tv'), t('tr_pass', (p.v * 3.6).toFixed(2), p.d.toFixed(2)));
    const P = passes[passes.length - 1];
    if (P) { const e = (P.v - p.v) * 3.6; sv($('te'), t('err', sgn(e, 3) + ' km/h')); sc($('te'), Math.abs(e) < 3 * P.sv * 3.6 + 0.01 ? 'good' : 'bad'); } else sv($('te'), '');
  }
}

// ---------- charts ----------
const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim() || '#888';
function colors() { const b = getComputedStyle(document.body); return { ink: b.color, bg: b.backgroundColor, mut: css('--mut'), ln: css('--ln'), acc: '#ff4a1c', band: css('--band') }; }
function prep(cv) {
  const r = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
  const c = cv.getContext('2d'); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H); c.font = '13px "Instrument Sans","Noto Sans JP",sans-serif'; c.lineJoin = 'round'; return { c, W, H };
}
function nice(x) { const p = Math.pow(10, Math.floor(Math.log10(x))), m = x / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
function fmtTick(v, st, signed) { const d = Math.max(0, -Math.floor(Math.log10(st) + 1e-9)); return (signed ? (v > 0 ? '+' : v < 0 ? '−' : '') : v < 0 ? '−' : '') + Math.abs(v).toFixed(d); }
function empty(c, W, H, C, s) { c.fillStyle = C.mut; c.textAlign = 'center'; c.fillText(s, W / 2, H / 2); c.textAlign = 'left'; }
const SPAN = 20;
// axes frame: returns mapping helpers
function frame(c, W, H, C, lo, hi, label, signed, tEnd) {
  const ml = W < 520 ? 54 : 64, mr = 14, mt = 24, mb = 28, pw = W - ml - mr, ph = H - mt - mb;
  const X = tt => ml + (tt - (tEnd - SPAN)) / SPAN * pw, Y = v => mt + (hi - v) / (hi - lo) * ph;
  const st = nice((hi - lo) / (H < 260 ? 4 : 6));
  c.strokeStyle = C.ln; c.lineWidth = 1; c.fillStyle = C.mut; c.textAlign = 'right';
  for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-12; v += st) { c.beginPath(); c.moveTo(ml, Y(v)); c.lineTo(W - mr, Y(v)); c.stroke(); c.fillText(fmtTick(Math.abs(v) < st / 1e6 ? 0 : v, st, signed), ml - 6, Y(v) + 4); }
  c.textAlign = 'center';
  for (let s = 0; s <= SPAN; s += W < 520 ? 10 : 5) c.fillText(s ? '−' + s : '0', Math.min(W - mr - 8, Math.max(ml + 8, X(tEnd - s))), H - 8);
  c.textAlign = 'left'; c.fillText(label + '   ' + '(' + t('ax_t') + ')', 4, 14);
  return { X, Y, ml, mr, mt, mb, pw, ph };
}
function rangeOf(vals, minSpan, inc0) {
  let lo = Infinity, hi = -Infinity; for (const v of vals) { if (v < lo) lo = v; if (v > hi) hi = v; }
  if (inc0) { lo = Math.min(lo, 0); hi = Math.max(hi, 0); }
  if (!isFinite(lo)) { lo = -minSpan / 2; hi = minSpan / 2; }
  if (hi - lo < minSpan) { const m = (hi + lo) / 2; lo = m - minSpan / 2; hi = m + minSpan / 2; }
  const pad = (hi - lo) * 0.1; return [lo - pad, hi + pad];
}
function tracePts(fn) { const out = []; if (!E || !E.tn) return out; const N = Math.min(E.tn, E.tcap), tE = E.tT[(E.tn - 1) % E.tcap];
  for (let i = E.tn - N; i < E.tn; i++) { const j = i % E.tcap; if (E.tT[j] < tE - SPAN) continue; const p = fn(j); if (p) out.push(p); } return out; }
function drawAmb(c, W, H, C, s) {
  if (!SE || SE.nf < 2) { empty(c, W, H, C, t(running ? 'run' : 'idle')); sv($('main-v'), ''); return; }
  const tE = SE.t, fr = SE.frames(SPAN), tone = new Map();
  for (const b of DP.sirenTones(SE.bursts.filter(b => b.t1 > tE - SPAN - 3 && b.nm > 0))) tone.set(b.id, b.tone);
  const M = SE.recent(SPAN), fits = SW.found.filter(p => p.t1 > tE - SPAN), curve = (p, g, tt) => p.F[g] * DP.sirenG(tt, p.P, p.c || s.c, 0);
  const vals = M.map(m => m.f); for (const p of fits) for (const g of [0, 1]) vals.push(curve(p, g, p.t0), curve(p, g, p.t1));
  if (!vals.length) for (const q of fr) if (q.f) vals.push(q.f);
  const st = SE.state(); sv($('main-v'), st.kind === 'pp' ? t('f_amb', toneName(st)) : st.kind === 'woo' ? t('f_amb', t('woo_s')) : '');
  if (!vals.length) { empty(c, W, H, C, t('amb_wait')); return; }
  const [lo, hi] = rangeOf(vals, 60, false), F = frame(c, W, H, C, lo, hi, t('ax_f'), false, tE), sp = hi - lo;
  c.save(); c.beginPath(); c.rect(F.ml, F.mt, F.pw, F.ph); c.clip();
  // pitch of every frame (thin), broken at gaps and jumps
  c.strokeStyle = C.mut; c.lineWidth = 1; c.beginPath(); let pen = false, pf = 0;
  for (const q of fr) { if (!q.f || q.f < lo - sp || q.f > hi + sp) { pen = false; continue; }
    const x = F.X(q.t), y = F.Y(q.f); if (pen && Math.abs(Math.log(q.f / pf)) < 0.05) c.lineTo(x, y); else c.moveTo(x, y); pen = true; pf = q.f; }
  c.stroke();
  // precise values per note: pee filled, poh open, unassigned grey
  for (const m of M) { const g = tone.get(m.b); c.beginPath(); c.arc(F.X(m.t), F.Y(m.f), 2.4, 0, 2 * Math.PI);
    if (g === 0) { c.fillStyle = C.ink; c.fill(); } else if (g === 1) { c.fillStyle = C.bg; c.fill(); c.strokeStyle = C.ink; c.lineWidth = 1.3; c.stroke(); } else { c.fillStyle = C.mut; c.fill(); } }
  for (const p of fits) {
    c.strokeStyle = C.acc; c.lineWidth = 2.5;
    for (const g of [0, 1]) { c.beginPath(); let first = true;
      for (let tt = Math.max(p.t0, tE - SPAN); tt <= p.t1 + 1e-9; tt += 0.04) { const x = F.X(tt), y = F.Y(curve(p, g, tt)); if (first) { c.moveTo(x, y); first = false; } else c.lineTo(x, y); }
      c.stroke(); }
    const xc = F.X(p.tc); c.strokeStyle = C.ink; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(xc, F.mt); c.lineTo(xc, F.mt + F.ph); c.stroke(); c.setLineDash([]);
    c.fillStyle = C.ink; c.font = '600 13px "Instrument Sans","Noto Sans JP",sans-serif'; c.fillText((p.v * 3.6).toFixed(1) + ' km/h', Math.min(xc + 6, W - F.mr - 80), F.mt + 16); c.font = '13px "Instrument Sans","Noto Sans JP",sans-serif';
  }
  c.restore();
}
function drawMain() {
  const { c, W, H } = prep($('mc')), C = colors(), s = S();
  heads();
  if (mode === 'amb') { drawAmb(c, W, H, C, s); return; }
  if (!E || !E.tn) { empty(c, W, H, C, t(running ? 'run' : 'idle')); sv($('main-v'), ''); return; }
  const tE = E.tT[(E.tn - 1) % E.tcap];
  const speedMode = mode === 'ref' && (cal || s.f0);
  if (speedMode) {
    const P = tracePts(j => { const V = speedOf(j, s); return V ? { t: E.tT[j], v: V.v, s: V.sv, seg: E.tSeg[j] } : null; });
    if (!P.length) { empty(c, W, H, C, t('need_cal')); return; }
    const tru = src === 'gen' && gen ? P.map(p => ({ t: p.t, v: truthAt(p.t).v })) : [];
    const [lo, hi] = rangeOf(P.map(p => p.v + p.s).concat(P.map(p => p.v - p.s), tru.map(q => q.v)), 0.02, true);
    const F = frame(c, W, H, C, lo, hi, t('ax_v'), true, tE);
    c.save(); c.beginPath(); c.rect(F.ml, F.mt, F.pw, F.ph); c.clip();
    c.strokeStyle = C.mut; c.lineWidth = 1; c.beginPath(); c.moveTo(F.ml, F.Y(0)); c.lineTo(W - F.mr, F.Y(0)); c.stroke();
    // band
    c.fillStyle = C.band; let k = 0;
    while (k < P.length) { let e = k; while (e + 1 < P.length && P[e + 1].seg === P[k].seg && P[e + 1].t - P[e].t < 0.3) e++;
      c.beginPath(); for (let i = k; i <= e; i++) c.lineTo(F.X(P[i].t), F.Y(P[i].v + P[i].s)); for (let i = e; i >= k; i--) c.lineTo(F.X(P[i].t), F.Y(P[i].v - P[i].s)); c.closePath(); c.fill(); k = e + 1; }
    if (tru.length) { c.strokeStyle = C.ink; c.lineWidth = 1.4; c.setLineDash([4, 4]); c.beginPath(); tru.forEach((q, i) => i ? c.lineTo(F.X(q.t), F.Y(q.v)) : c.moveTo(F.X(q.t), F.Y(q.v))); c.stroke(); c.setLineDash([]); }
    c.strokeStyle = C.acc; c.lineWidth = 2.5; c.beginPath();
    P.forEach((p, i) => { const x = F.X(p.t), y = F.Y(p.v); if (i && p.seg === P[i - 1].seg && p.t - P[i - 1].t < 0.3) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
    c.restore();
    const q = P[P.length - 1]; const d = Math.max(1, Math.min(4, dec(q.s)));
    sv($('main-v'), t('v_main', sgn(q.v, d) + ' m/s', q.s.toFixed(d)));
    return;
  }
  // frequency view (no reference yet, or pass-by)
  const P = tracePts(j => ({ t: E.tT[j], f: E.tF[j] * E.tR[j], seg: E.tSeg[j] }));
  if (!P.length) { empty(c, W, H, C, t('run')); return; }
  const fits = mode === 'pass' ? watch.found.filter(p => p.t1 > tE - SPAN) : [];
  const fv = P.map(p => p.f); for (const p of fits) { fv.push(passModelAt(p, p.tc - 3, s), passModelAt(p, p.tc + 3, s)); }
  const fm = P[P.length - 1].f, [lo, hi] = rangeOf(fv, Math.max(0.02, fm * 2e-4), false);
  const F = frame(c, W, H, C, lo, hi, t('ax_f'), false, tE);
  c.save(); c.beginPath(); c.rect(F.ml, F.mt, F.pw, F.ph); c.clip();
  c.strokeStyle = C.ink; c.globalAlpha = 0.8; c.lineWidth = 1.3; c.beginPath();
  P.forEach((p, i) => { const x = F.X(p.t), y = F.Y(p.f); if (i && p.seg === P[i - 1].seg && p.t - P[i - 1].t < 0.3) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke(); c.globalAlpha = 1;
  for (const p of fits) {
    c.strokeStyle = C.acc; c.lineWidth = 3; c.beginPath(); let first = true;
    for (let tt = Math.max(p.t0, tE - SPAN); tt <= p.t1; tt += 0.04) { const x = F.X(tt), y = F.Y(passModelAt(p, tt, s)); if (first) { c.moveTo(x, y); first = false; } else c.lineTo(x, y); }
    c.stroke();
    const xc = F.X(p.tc); c.strokeStyle = C.ink; c.lineWidth = 1; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(xc, F.mt); c.lineTo(xc, F.mt + F.ph); c.stroke(); c.setLineDash([]);
    c.fillStyle = C.ink; c.font = '600 13px "Instrument Sans","Noto Sans JP",sans-serif'; c.fillText((p.v * 3.6).toFixed(1) + ' km/h', Math.min(xc + 6, W - F.mr - 80), F.mt + 16); c.font = '13px "Instrument Sans","Noto Sans JP",sans-serif';
  }
  c.restore();
  sv($('main-v'), t('f_main', fm.toFixed(3)));
}
const passModelAt = (p, tt, s) => DP.passModel(tt, p.P, s.c, p.mover || s.mover, E ? E.o.Wv : 0);
function drawSub() {
  if (mode !== 'ref') return;
  const { c, W, H } = prep($('sc')), C = colors(), s = S();
  if (!E || !E.om) { empty(c, W, H, C, t(running ? 'run' : 'idle')); return; }
  const tE = E.oT[(E.om - 1) % E.ocap], P = [];
  const lo = Math.max(0, E.om - E.ocap), step = Math.max(1, Math.round(E.Fd * SPAN / 600));
  for (let i = lo; i < E.om; i += 1) { const j = i % E.ocap; if (E.oT[j] < tE - SPAN || !E.oDC[j]) continue; if ((i % step) && i !== E.om - 1) continue; P.push({ t: E.oT[j], x: s.c * (E.oD[j] - zeroD), k: E.oDC[j] }); }
  if (!P.length) { empty(c, W, H, C, t(cal || s.f0 ? 'run' : 'need_cal')); return; }
  const tru = src === 'gen' && gen ? P.map(p => ({ t: p.t, x: truthAt(p.t).x - zeroTruth })) : [];
  const [lo2, hi2] = rangeOf(P.map(p => p.x).concat(tru.map(q => q.x)), 0.01, true);
  const unit = Math.max(Math.abs(lo2), Math.abs(hi2)) < 1 ? 1000 : 1;
  const F = frame(c, W, H, C, lo2 * unit, hi2 * unit, t('ax_x') + (unit === 1000 ? ' (mm)' : ' (m)'), true, tE);
  c.save(); c.beginPath(); c.rect(F.ml, F.mt, F.pw, F.ph); c.clip();
  if (tru.length) { c.strokeStyle = C.ink; c.lineWidth = 1.4; c.setLineDash([4, 4]); c.beginPath(); tru.forEach((q, i) => i ? c.lineTo(F.X(q.t), F.Y(q.x * unit)) : c.moveTo(F.X(q.t), F.Y(q.x * unit))); c.stroke(); c.setLineDash([]); }
  c.strokeStyle = C.acc; c.lineWidth = 2.5; c.beginPath();
  P.forEach((p, i) => { const x = F.X(p.t), y = F.Y(p.x * unit); if (i && p.k === P[i - 1].k) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
  c.restore();
}
function passTable() {
  const tb = $('pt').tBodies[0], rows = passes.slice(-20).reverse();
  tb.innerHTML = rows.map((p, i) => `<tr class="${i ? '' : 'new'}"><td>${p.n0}</td><td>${E ? t('ago', Math.max(0, E.t - p.tc).toFixed(0)) : ''}</td><td>${(p.v * 3.6).toFixed(p.sv * 3.6 < 0.01 ? 3 : 2)}</td><td>${(p.sv * 3.6).toFixed(3)}</td><td>${p.d.toFixed(2)}</td><td>${p.F.toFixed(3)}</td></tr>`).join('');
  say($('pt-cap'), passes.length ? 'pt_cap' : 'pass_hint');
}
function heads() {
  const s = S(), speed = mode === 'ref' && (cal || s.f0), A = mode === 'amb';
  say($('main-h'), A ? 'main_amb' : mode === 'pass' ? 'main_pass' : speed ? 'main_ref' : 'main_freq'); say($('main-sub'), 'main_sub');
  say($('main-cap'), A ? 'cap_amb' : mode === 'pass' ? 'cap_pass' : speed ? 'cap_ref' : 'cap_freq');
  say($('sub-h'), A ? 'sub_amb' : mode === 'pass' ? 'sub_pass' : 'sub_ref'); say($('sub-sub'), A ? 'sub_amb_s' : mode === 'pass' ? 'sub_pass_s' : 'sub_ref_s');
  say($('sub-cap'), mode === 'ref' ? 'cap_dist' : null);
}
// pass-by buttons
$('p-now').addEventListener('click', () => {
  if (!E || !E.tn) { say($('pmsg'), 'pass_none'); return; }
  const s = S(), tr = DP.traceOf(E, 14), seg = tr.seg;
  const R = DP.findPass(tr, s.c, s.mover, { W: E.o.Wv, force: true, after: 0.3, before: 0.3 });
  if (!R || !(R.v > 0.05 && R.d > 0.02)) { say($('pmsg'), 'pass_none'); return; }
  R.seg = seg; R.n0 = (watch.found.length ? watch.found[watch.found.length - 1].n0 : 0) + 1; R.mover = s.mover; watch.found.push(R); passes.push(R);
  passTable(); say($('pmsg'), 'pass_manual'); misfit($('pmsg'), R); draw(true);
});
$('p-clr').addEventListener('click', () => { watch.clear(); passes = []; passTable(); say($('pmsg'), null); draw(true); });
// ambulance buttons
$('a-go').addEventListener('click', () => {
  const R = SE && SW ? SW.force(SE, S().c) : null;
  if (!R) { say($('amsg'), 'amb_none'); return; }
  R.c = S().c; ambTable(); say($('amsg'), 'amb_manual'); draw(true);
});
$('a-clr').addEventListener('click', () => { if (SW) SW.clear(SE ? SE.t : 0); ambTable(); say($('amsg'), null); draw(true); });

// ---------- drawing loop: only what is on screen ----------
const vis = new Set(), io = new IntersectionObserver(es => { for (const e of es) { if (e.isIntersecting) { vis.add(e.target.id); paint(e.target.id); } else vis.delete(e.target.id); } }, { rootMargin: '120px' });
const paint = id => { if (id === 'mf') drawMain(); else if (id === 'sf') drawSub(); };
let lastCalTick = 0;
function draw(force) {
  const ev = SE ? SE.nf : E ? E.ver : null;
  if (!force && (ev === null || ev === seen)) {
    if (E && calRun && performance.now() - lastCalTick > 200) { lastCalTick = performance.now(); calMsg(); $('calbar').style.width = Math.min(100, Math.max(0, (E.t - calRun.t0) / (calRun.t1 - calRun.t0) * 100)).toFixed(1) + '%'; }
    return;
  }
  if (ev !== null) seen = ev;
  if (mode === 'ref') readRef(); else if (mode === 'pass') readPass(); else readAmb();
  readTruth();
  $('calbar').style.width = calRun && E ? Math.min(100, Math.max(0, (E.t - calRun.t0) / (calRun.t1 - calRun.t0) * 100)).toFixed(1) + '%' : '0%';
  if (calRun) calMsg();
  for (const id of vis) paint(id);
}
const loop = () => { requestAnimationFrame(loop); draw(false); };
const ro = new ResizeObserver(es => { for (const e of es) if (vis.has(e.target.id)) paint(e.target.id); }); for (const id of ['mf', 'sf']) { ro.observe($(id)); io.observe($(id)); }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => draw(true));
new MutationObserver(() => draw(true)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
setInterval(() => { if (mode === 'pass' && passes.length) passTable(); if (mode === 'amb' && SW && SW.found.length) ambTable(); }, 1000);

// ---------- tone out ----------
let tone = null;
const toneVol = () => { sv($('o-v-v'), $('o-v').value + '%'); if (tone) tone.g.gain.setTargetAtTime(Math.pow(+$('o-v').value / 100, 2) * 0.9, tone.ctx.currentTime, 0.03); };
function toneStart() {
  toneStop(); let ctx; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  const f = Math.min(16000, Math.max(100, +$('o-f').value || 2000)), o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = f;
  if ($('o-w').value === 'rich') { const K = Math.max(1, Math.min(8, Math.floor(Math.min(16000, 0.45 * ctx.sampleRate) / f))), re = new Float32Array(K + 1), im = new Float32Array(K + 1);
    for (let k = 1; k <= K; k++) im[k] = 1 / Math.sqrt(k); o.setPeriodicWave(ctx.createPeriodicWave(re, im)); }
  g.gain.value = 0; o.connect(g).connect(ctx.destination); o.start(); ctx.resume();
  tone = { ctx, o, g, f }; toneVol(); sv($('o-go'), t('tone_stop')); say($('o-now'), 'tone_now', f.toFixed(0));
}
function toneStop() { if (tone) { try { tone.o.stop(); tone.ctx.close(); } catch (e) {} tone = null; } sv($('o-go'), t('tone_go')); say($('o-now'), null); }
$('o-go').addEventListener('click', () => { tone ? toneStop() : toneStart(); });
try { const v = localStorage.getItem('dsm-ovol'); if (v !== null) $('o-v').value = v; } catch (e) {}
$('o-v').addEventListener('input', () => { toneVol(); try { localStorage.setItem('dsm-ovol', $('o-v').value); } catch (e) {} });
for (const id of ['o-f', 'o-w']) $(id).addEventListener('change', () => { remember(); if (tone) toneStart(); });

// ---------- accuracy test (procedure lives in the engine, so the build and this page run the same code) ----------
const BENCH = DP.bench.cases, benchOne = i => DP.bench.run(i);
let benchRows = BENCH0 || [];
function benchTable(rows) {
  benchRows = rows;
  $('bt').tBodies[0].innerHTML = BENCH.map((b, i) => { const r = rows[i]; if (!r) return `<tr><td>${t('bench')[i]}</td><td>—</td><td>—</td><td>—</td></tr>`;
    const v = r.unit === 'km/h' ? r.v.toFixed(3) + ' km/h' : (r.v * 1000).toFixed(2) + ' mm/s', s = r.unit === 'km/h' ? r.s.toFixed(3) + ' km/h' : (r.s * 1000).toFixed(2) + ' mm/s';
    const x = !isFinite(r.x) ? '—' : r.unit === 'km/h' ? (r.x * 100).toFixed(1) + ' cm' : (Math.abs(r.x) * 1000).toFixed(2) + ' mm';
    return `<tr><td>${t('bench')[i]}</td><td>${v}</td><td>${s}</td><td>${x}</td></tr>`; }).join('');
}
$('bt-go').addEventListener('click', async () => {
  const btn = $('bt-go'); btn.disabled = true; const rows = [], tb = performance.now();
  for (let i = 0; i < BENCH.length; i++) { say($('bt-msg'), 'bt_run', t('bench')[i], (i + 1) + '/' + BENCH.length); await new Promise(r => setTimeout(r, 30)); rows.push(benchOne(i)); benchTable(rows.concat((BENCH0 || []).slice(rows.length))); }
  say($('bt-msg'), 'bt_done', ((performance.now() - tb) / 1000).toFixed(1)); btn.disabled = false;
});

// ---------- folding sections ----------
const SEC = [...document.querySelectorAll('details.sec')];
try { const st = JSON.parse(localStorage.getItem('dsm-open') || 'null'); if (st) SEC.forEach(d => { if (d.id in st) d.open = !!st[d.id]; }); } catch (e) {}
const saveOpen = () => { try { const st = {}; SEC.forEach(d => { st[d.id] = d.open; }); localStorage.setItem('dsm-open', JSON.stringify(st)); } catch (e) {} };
SEC.forEach(d => d.addEventListener('toggle', saveOpen));
$('open-all').addEventListener('click', () => SEC.forEach(d => { d.open = true; }));
$('close-all').addEventListener('click', () => SEC.forEach(d => { d.open = false; }));
document.querySelector('a[href="#how"]').addEventListener('click', () => { $('d-how').open = true; });

// ---------- language switch ----------
const JA_TXT = [], JA_ARIA = [];
{ const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const p = n.parentElement; if (!p || p.closest('script,style,[data-dyn],[data-l],math')) continue; const k = n.data.trim(); if (k && ST[k] !== undefined) JA_TXT.push([n, n.data, k]); }
  for (const e of document.querySelectorAll('[aria-label]')) { const k = '@' + e.getAttribute('aria-label'); if (ST[k] !== undefined) JA_ARIA.push([e, e.getAttribute('aria-label'), k]); } }
function applyLang() {
  document.documentElement.lang = LG; document.title = t('title');
  for (const [n, ja, k] of JA_TXT) n.data = LG === 'en' ? ja.replace(k, ST[k]) : ja;
  for (const [e, ja, k] of JA_ARIA) e.setAttribute('aria-label', LG === 'en' ? ST[k] : ja);
  const b = $('lang'); sv(b, t('langBtn')); b.lang = LG === 'ja' ? 'en' : 'ja';
  for (const a of document.querySelectorAll('a[href^="https://benesuta.github.io/Tuner-v2/how.html"]')) a.href = 'https://benesuta.github.io/Tuner-v2/how.html#' + LG;
  $('s-f0').placeholder = t('f0_ph');
  for (const el of SAID) if (el._say) sv(el, t(el._say[0], ...el._say[1]));
  setGo(); srcHead(); snrLabel(); cLabel(); heads(); calMsg(); listMics(); passTable(); ambTable(); benchTable(benchRows); toneVol();
  sv($('o-go'), t(tone ? 'tone_stop' : 'tone_go')); sv($('bt-go'), t('bt_go')); sv($('zero'), t('zero')); sv($('p-now'), t('pass_now')); sv($('p-clr'), t('pass_clear'));
  sv($('a-go'), t('pass_now')); sv($('a-clr'), t('pass_clear'));
  dirNow = '#'; draw(true);
}
$('lang').addEventListener('click', () => {
  LG = LG === 'ja' ? 'en' : 'ja';
  try { localStorage.setItem('dsm-lang', LG); } catch (e) {}
  if (location.hash === '#en' || location.hash === '#ja') { try { history.replaceState(null, '', '#' + LG); } catch (e) {} }
  applyLang();
});

// ---------- go ----------
say($('file-msg'), 'file_hint'); say($('bt-msg'), 'bt_info'); setStat('st_ready');
setMode(mode); applyLang();
$('truth').classList.toggle('hide', src !== 'gen');
window.dsEngine = () => E; window.dsSiren = () => SE; window.dsState = () => ({ mode, src, running, cal, passes, calRun, amb: SW ? SW.found : [] });
start();
loop();
})();
