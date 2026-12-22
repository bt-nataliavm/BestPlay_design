// ───────────────────────── live player: film(t) on the sound's clock ─────────────────────────
const $ = id => document.getElementById(id), root = document.documentElement;
const big = $('big'), bar = $('bar'), playBtn = $('play'), seek = $('seek'), time = $('time'), mute = $('mute'), full = $('full'), END = FILM.DUR;
let t = 0, playing = false, raf = 0, startAt = 0, ctx = null, gain = null, sound = null, source = null, still = 0;

const AC = window.AudioContext || window.webkitAudioContext;
if (AC) try {
  ctx = new AC(); gain = ctx.createGain(); gain.connect(ctx.destination);
  const raw = atob($('snd').textContent), bytes = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  sound = await ctx.decodeAudioData(bytes.buffer);
} catch (e) { console.warn('The film plays without sound:', e); sound = null; }
$('snd').remove();

// the clock: what is heard, so picture and sound stay together; without sound, the computer's own
const live = () => sound && ctx.state === 'running';
let byAudio = false;
const now = () => byAudio ? ctx.currentTime - (ctx.outputLatency || 0) : performance.now() / 1000;

// motion blur costs one drawing of the scene per subframe: as many as this computer can keep up with, 2 to 8
let sub = 4, last = 0, slow = 0, fast = 0;
function pace(ms) {
  if (ms > 21) { fast = 0; if (++slow >= 3 && sub > 2) { sub--; slow = 0; } }
  else { slow = 0; if (++fast >= 45 && sub < 8) { sub++; fast = 0; } }
}

function show() {
  seek.value = t; seek.setAttribute('aria-valuetext', t.toFixed(1) + ' seconds'); time.textContent = t.toFixed(1) + ' / ' + END.toFixed(1) + ' s';
}
// a still frame gets the blur and edges of the MP4 (16 subframes), once the scrubbing stops
function drawStill() {
  renderFrame(t, 2); show(); clearTimeout(still);
  still = setTimeout(() => { if (!playing) renderFrame(t, 16); }, 120);
}
function tick(ts) {
  if (!playing) return;
  if (last) pace(ts - last); last = ts;
  t = clamp(now() - startAt, 0, END); renderFrame(t, sub); show();
  if (t >= END) { pause(); return; }
  raf = requestAnimationFrame(tick);
}
function stopSound() { if (source) { try { source.stop(); } catch (e) {} source.disconnect(); source = null; } }
function run() {                                         // play from t
  stopSound(); byAudio = !!live();
  if (byAudio) { source = ctx.createBufferSource(); source.buffer = sound; source.connect(gain); source.start(0, t); startAt = ctx.currentTime - t; }
  else startAt = performance.now() / 1000 - t;
  last = slow = fast = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
}
const resume = () => sound && ctx.state !== 'running' ? Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]) : Promise.resolve();
async function play() {
  if (playing) return;
  playing = true; clearTimeout(still); if (t >= END - .01) t = 0;
  root.classList.add('playing'); playBtn.setAttribute('aria-label', 'Pause'); big.hidden = true;
  await resume(); if (playing) run();
}
function pause() {
  playing = false; cancelAnimationFrame(raf); stopSound();
  root.classList.remove('playing'); playBtn.setAttribute('aria-label', 'Play'); drawStill();
}
const toggle = () => playing ? pause() : play();
function go(to) { t = clamp(to, 0, END); big.hidden = true; if (playing) run(); else drawStill(); }

function setMute(m) { root.classList.toggle('muted', m); mute.setAttribute('aria-pressed', m); if (gain) gain.gain.value = m ? 0 : 1; }
big.onclick = () => { play(); playBtn.focus({ preventScroll: true }); }; playBtn.onclick = canvas.onclick = toggle;
seek.oninput = () => go(+seek.value);
mute.onclick = () => setMute(!root.classList.contains('muted'));
if (document.fullscreenEnabled) { full.hidden = false; full.onclick = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen().catch(() => {}); }
if (!sound) mute.disabled = true;
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === ' ' && e.target.tagName !== 'BUTTON') toggle();
  else if (k === 'arrowright' || k === 'arrowleft') go(t + (k === 'arrowright' ? .5 : -.5));
  else if (k === 'm' && sound) mute.click(); else if (k === 'f' && !full.hidden) full.click(); else return;
  e.preventDefault();
});
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
canvas.addEventListener('webglcontextlost', () => { if (playing) pause(); msg.textContent = 'The film stopped. Reload the page to play it again.'; msg.hidden = false; });

// every scene once, so no shader is compiled in the middle of the film
for (const s of [0, 1.2, 2.6, 3.5, 4.6, 5, 6.1, 7, 9, 9.2, 10, 10.7, 12]) { renderFrame(s, 1); await new Promise(r => setTimeout(r)); }
drawStill(); msg.hidden = true; bar.inert = false; big.hidden = false;
window.film = { play, pause, go, state: () => ({ t, playing, sub, sound: !!sound, audioClock: byAudio, width: W }) };
// the phone version's Play (?play=auto). A browser that will not start sound without a tap in this page keeps the big Play button.
if (Q.get('play') === 'auto') { await resume(); if (!sound || live()) play(); }
