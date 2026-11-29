export function buildStandaloneNapHtml(): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#c9a45c">
  <title>Google Nap by JAE Custom</title>
  <style>
    :root {
      --bg: #f4efe6;
      --card: rgba(255, 250, 242, .86);
      --ink: #3b3a36;
      --mute: #8a8578;
      --acc: #8b9a7b;
      --acc2: #6f7f60;
      --line: #e4dccd;
      color-scheme: light;
      box-sizing: border-box;
      padding-top: env(safe-area-inset-top, 0px);
      padding-bottom: env(safe-area-inset-bottom, 0px);
    }
    @media (prefers-color-scheme: dark) {
      :root:not([data-theme="light"]) {
        --bg: #1d1c19;
        --card: rgba(42, 40, 36, .84);
        --ink: #efe9dc;
        --mute: #a39d8d;
        --acc: #9fb08e;
        --acc2: #b9c9a8;
        --line: #3b3832;
        color-scheme: dark;
      }
    }
    :root[data-theme="dark"] {
      --bg: #1d1c19;
      --card: rgba(42, 40, 36, .84);
      --ink: #efe9dc;
      --mute: #a39d8d;
      --acc: #9fb08e;
      --acc2: #b9c9a8;
      --line: #3b3832;
      color-scheme: dark;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--ink); font-family: Georgia, 'Times New Roman', serif; }
    body::before { content: ""; position: fixed; inset: 0; background: radial-gradient(circle at 50% 25%, rgba(201, 164, 92, 0.28), transparent 65%); filter: blur(20px); z-index: -1; }
    main { position: relative; max-width: 480px; margin: 0 auto; padding: 16px; }
    .hero { position: relative; border-radius: 24px; overflow: hidden; height: 220px; background: linear-gradient(160deg, rgba(201, 164, 92, 0.35), rgba(111, 127, 96, 0.35)); box-shadow: 0 10px 30px rgba(120, 90, 30, .2); }
    .hero .art { position: absolute; inset: 0; background: radial-gradient(circle at 50% 35%, rgba(255, 232, 175, 0.45), transparent 70%); }
    .hero h1 { position: absolute; left: 0; right: 0; bottom: 0; margin: 0; padding: 40px 16px 14px; color: #fff; font-size: 26px; background: linear-gradient(transparent, rgba(0, 0, 0, .65)); }
    .hero small { display: block; font-size: 13px; font-weight: normal; opacity: .9; }
    .card { backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 16px; margin-top: 14px; }
    .lbl { font-size: 12px; color: var(--mute); text-transform: uppercase; letter-spacing: .08em; margin: 10px 0 6px; }
    .lbl:first-child { margin-top: 0; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; }
    .chip { padding: 8px 13px; border: 1px solid var(--line); border-radius: 999px; background: none; color: var(--ink); font: inherit; font-size: 14px; cursor: pointer; }
    .chip.sel { background: var(--acc); border-color: var(--acc); color: #fff; }
    button { font: inherit; cursor: pointer; }
    .go { margin-top: 14px; width: 100%; padding: 16px; border: 0; border-radius: 16px; background: var(--acc2); color: #fff; font-size: 18px; }
    .sec { background: none; border: 1px solid var(--line); color: var(--ink); padding: 12px; border-radius: 14px; width: 100%; margin-top: 10px; }
    input[type=range] { width: 100%; accent-color: var(--acc2); }
    .c { text-align: center; }
    #clock { font-size: 50px; font-variant-numeric: tabular-nums; margin: 6px 0; }
    #loc { color: var(--mute); font-size: 14px; }
    .stars { font-size: 34px; letter-spacing: 6px; }
    .stars span { cursor: pointer; opacity: .35; }
    .stars span.on { opacity: 1; }
    ul { list-style: none; margin: 0; padding: 0; }
    li { display: flex; justify-content: space-between; align-items: center; gap: 8px; padding: 10px 0; border-bottom: 1px solid var(--line); font-size: 14px; }
    li:last-child { border: 0; }
    li b { font-weight: normal; }
    li .m { color: var(--mute); font-size: 12px; }
    li button { background: none; border: 0; color: var(--mute); font-size: 18px; }
    .hide { display: none; }
    footer { text-align: center; color: var(--mute); font-size: 12px; margin: 22px 0 10px; line-height: 1.5; }
  </style>
</head>
<body>
  <main>
    <div class="hero">
      <div class="art" role="img" aria-label="Bebé durmiendo entre destellos dorados"></div>
      <h1>Google Nap<small>Rest in peace with Google Nap · by JAE Custom</small></h1>
    </div>

    <section id="setup">
      <div class="card">
        <div class="lbl">Duración</div><div class="chips" id="dur"></div>
        <div class="lbl">Sonido ambiente</div><div class="chips" id="amb"></div>
        <div class="lbl">Música para dormir</div><div class="chips" id="mus"></div>
        <div class="lbl">Música para despertar</div><div class="chips" id="wake"></div>
        <div class="lbl">Volumen</div><input type="range" id="vol" min="5" max="100" value="50">
        <button class="go" id="start">😴 Empezar siesta</button>
      </div>
    </section>

    <section id="run" class="hide">
      <div class="card c">
        <div id="loc">📍 Buscando ubicación…</div>
        <div id="clock">00:00</div>
        <div id="info" style="color:var(--mute);font-size:14px"></div>
        <button class="sec" id="stop">☀️ Despertar ahora</button>
      </div>
    </section>

    <section id="done" class="hide">
      <div class="card c">
        <div style="font-size:20px" id="sum"></div>
        <div class="lbl" style="margin-top:14px">¿Cómo dormiste?</div>
        <div class="stars" id="stars"></div>
        <button class="go" id="share">📤 Compartir mi siesta</button>
        <button class="sec" id="again">Nueva siesta</button>
      </div>
    </section>

    <div class="card">
      <div class="lbl">Mis siestas</div>
      <ul id="list"></ul>
    </div>

    <footer>Created by Jason Dal Bon<br>All rights reserved · JAE Custom</footer>
  </main>
  <script>
    const $ = i => document.getElementById(i), p = n => String(n).padStart(2, '0');
    const K = 'gnap';
    let H = [], S = { dur: 30, amb: 'rain', mus: 'lull', wake: 'soft' };
    try {
      H = JSON.parse(localStorage.getItem(K + 'h') || '[]');
      Object.assign(S, JSON.parse(localStorage.getItem(K + 's') || '{}'));
    } catch (e) {}
    const sv = () => {
      try {
        localStorage.setItem(K + 'h', JSON.stringify(H));
        localStorage.setItem(K + 's', JSON.stringify(S));
      } catch (e) {}
    };
    const opts = {
      dur: [[15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1 h 30']],
      amb: [['none', 'Ninguno'], ['rain', '🌧 Lluvia'], ['ocean', '🌊 Océano'], ['white', '☁️ Ruido blanco']],
      mus: [['none', 'Ninguna'], ['lull', '🎵 Nana suave']],
      wake: [['soft', '🌅 Melodía suave'], ['bells', '🔔 Campanas'], ['alarm', '⏰ Alarma']]
    };
    function chips(k) {
      const e = $(k);
      e.innerHTML = '';
      opts[k].forEach(([v, t]) => {
        const b = document.createElement('button');
        b.className = 'chip' + (S[k] === v ? ' sel' : '');
        b.textContent = t;
        b.onclick = () => { S[k] = v; sv(); chips(k); };
        e.append(b);
      });
    }
    ['dur', 'amb', 'mus', 'wake'].forEach(chips);

    let ctx, master, nodes = [], timers = [], cur = null;
    function ac() {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      master.gain.value = $('vol').value / 100;
    }
    function noise(type) {
      const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      let l = 0;
      for (let i = 0; i < n; i++) {
        const w = Math.random() * 2 - 1;
        if (type === 'ocean') { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; }
        else d[i] = w;
      }
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.loop = true;
      const f = ctx.createBiquadFilter(), g = ctx.createGain();
      if (type === 'rain') { f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = .4; g.gain.value = .5; }
      else if (type === 'white') { f.type = 'lowpass'; f.frequency.value = 6000; g.gain.value = .25; }
      else {
        f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = .9;
        const o = ctx.createOscillator(), og = ctx.createGain();
        o.frequency.value = .1; og.gain.value = .35;
        o.connect(og).connect(g.gain);
        o.start();
        nodes.push(o);
      }
      s.connect(f).connect(g).connect(master);
      s.start();
      nodes.push(s);
    }
    function tone(f, t, dur, type, v) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(v || .2, t + .04);
      g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + dur + .05);
    }
    const pent = [261.6, 293.7, 329.6, 392, 440, 523.3];
    function lullaby() {
      const go = () => { tone(pent[Math.floor(Math.random() * 6)] / (Math.random() < .4 ? 2 : 1), ctx.currentTime, 3, 'sine', .12); };
      go();
      timers.push(setInterval(go, 2200));
    }
    function wakeSound() {
      ac();
      master.gain.value = $('vol').value / 100;
      const w = S.wake;
      const play = () => {
        const t = ctx.currentTime;
        if (w === 'soft') pent.forEach((f, i) => tone(f, t + i * .6, 2, 'sine', .22));
        else if (w === 'bells') [523.3, 659.3, 784, 1046.5].forEach((f, i) => {
          tone(f, t + i * .5, 2.5, 'triangle', .25);
          tone(f * 2, t + i * .5, 1.2, 'sine', .06);
        });
        else for (let i = 0; i < 4; i++) tone(880, t + i * .3, .18, 'square', .12);
      };
      play();
      const r = setInterval(play, w === 'alarm' ? 1800 : 4500);
      timers.push(r);
      setTimeout(() => clearInterval(r), 30000);
    }
    function stopAudio() {
      timers.forEach(clearInterval);
      timers = [];
      nodes.forEach(n => { try { n.stop(); } catch (e) {} });
      nodes = [];
    }

    const show = id => ['setup', 'run', 'done'].forEach(s => $(s).classList.toggle('hide', s !== id));
    function render() {
      const L = $('list');
      L.innerHTML = '';
      if (!H.length) { L.innerHTML = '<li style="color:var(--mute)">Todavía no hay siestas</li>'; return; }
      H.slice().reverse().slice(0, 30).forEach(n => {
        const li = document.createElement('li'), d = document.createElement('div');
        const b = document.createElement('b');
        b.textContent = new Date(n.s).toLocaleDateString('es', { day: 'numeric', month: 'short' }) + ' · ' + n.min + ' min' + (n.q ? ' · ' + '⭐'.repeat(n.q) : '');
        const m = document.createElement('div');
        m.className = 'm';
        m.textContent = n.loc || 'Sin ubicación';
        d.append(b, m);
        const x = document.createElement('button');
        x.textContent = '✕';
        x.setAttribute('aria-label', 'Borrar');
        x.onclick = () => { H = H.filter(h => h.s !== n.s); sv(); render(); };
        li.append(d, x);
        L.append(li);
      });
    }
    function start() {
      ac();
      stopAudio();
      cur = { s: Date.now(), end: Date.now() + S.dur * 60000, loc: '' };
      if (S.amb !== 'none') noise(S.amb);
      if (S.mus === 'lull') lullaby();
      show('run');
      $('loc').textContent = '📍 Buscando ubicación…';
      $('info').textContent = 'Sonido: ' + (opts.amb.find(a => a[0] === S.amb)?.[1] || 'Ninguno') + ' · Despertar: ' + (opts.wake.find(a => a[0] === S.wake)?.[1] || 'Melodía suave');
      try {
        navigator.geolocation.getCurrentPosition(
          r => { cur.loc = r.coords.latitude.toFixed(3) + ', ' + r.coords.longitude.toFixed(3); $('loc').textContent = '📍 ' + cur.loc; },
          () => { $('loc').textContent = '📍 Ubicación no disponible'; },
          { timeout: 8000 }
        );
      } catch (e) {
        $('loc').textContent = '📍 Ubicación no disponible';
      }
      tick();
      timers.push(setInterval(tick, 500));
    }
    function tick() {
      if (!cur) return;
      const left = cur.end - Date.now();
      if (left <= 0) { finish(true); return; }
      const s = Math.ceil(left / 1000);
      $('clock').textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + p(Math.floor(s % 3600 / 60)) + ':' + p(s % 60);
    }
    function finish(ring) {
      if (!cur) return;
      const c = cur, e = Math.min(Date.now(), c.end);
      cur = null;
      stopAudio();
      const min = Math.max(1, Math.round((e - c.s) / 60000));
      if (ring) wakeSound();
      const rec = { s: c.s, min, loc: c.loc, q: 0 };
      H.push(rec);
      sv();
      render();
      show('done');
      $('sum').textContent = 'Dormiste ' + min + ' min' + (c.loc ? ' · 📍 ' + c.loc : '');
      const st = $('stars');
      st.innerHTML = '';
      for (let i = 1; i <= 5; i++) {
        const x = document.createElement('span');
        x.textContent = '⭐';
        x.onclick = () => { rec.q = i; sv(); render(); [...st.children].forEach((y, j) => y.classList.toggle('on', j < i)); };
        st.append(x);
      }
      $('share').onclick = async () => {
        const t = '😴 Dormí ' + rec.min + ' min con Google Nap' + (rec.q ? ' · ' + '⭐'.repeat(rec.q) : '') + '. Rest in peace with Google Nap — by JAE Custom';
        try {
          if (navigator.share) await navigator.share({ text: t });
          else { await navigator.clipboard.writeText(t); $('share').textContent = '✅ Copiado'; }
        } catch (e) {
          try { await navigator.clipboard.writeText(t); $('share').textContent = '✅ Copiado'; }
          catch (_) { $('share').textContent = t; }
        }
      };
    }
    $('start').onclick = start;
    $('stop').onclick = () => finish(false);
    $('again').onclick = () => { stopAudio(); $('share').textContent = '📤 Compartir mi siesta'; show('setup'); };
    $('vol').oninput = () => { if (master) master.gain.value = $('vol').value / 100; };
    render();
  </script>
</body>
</html>
`;
}

export function downloadStandaloneNapHtml(): void {
  const html = buildStandaloneNapHtml();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'google-nap-by-jae-custom-standalone.html';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
