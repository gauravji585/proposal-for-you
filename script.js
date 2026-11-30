/* ========= helpers ========= */
const $ = (s) => document.querySelector(s);

/* ========= music (Web Audio) ========= */
let audioCtx = null, musicPlaying = false, musicMuted = false;
let bassTimer = null, arpTimer = null, melodyTimer = null;
let bassStep = 0, arpStep = 0, melodyStep = 0;

const N = { C3:130.81,D3:146.83,E3:164.81,F3:174.61,G3:196.00,A3:220.00,B3:246.94,
            C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392.00,A4:440.00,B4:493.88,
            C5:523.25,D5:587.33,E5:659.26,F5:698.46,G5:783.99,A5:880.00 };

function note(n, t, dur, vol, type) {
  if (!audioCtx || musicMuted) return;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  o.type = type || 'sine';
  o.frequency.value = n;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(audioCtx.destination);
  o.start(t); o.stop(t + dur + 0.05);
}

/* Canon in D — bass line (one chord per beat of ~0.75s) */
const BASS = [N.D3,N.A3,N.B3,N.F3,N.G3,N.D3,N.A3,N.A3];
/* Canon in D — main melody, 2 bars of 8 eighth-notes per chord */
const MEL = [
  N.F5,N.E5,N.D5,N.C5, N.B4,N.A4,N.B4,N.C5,
  N.D5,N.C5,N.B4,N.A4, N.G4,N.F4,N.G4,N.E4,
  0,0,N.F4,N.G4, N.A4,N.B4,N.A4,N.G4,
  N.F4,N.G4,N.E4,N.F4, N.D4,N.E4,N.C4,N.D4
];
const ARP = [N.D4,N.F4,N.A4,N.D5, N.F4,N.A4,N.D5,N.F5];

const STEP = 0.375; /* seconds per eighth note */

function scheduleBass() {
  const beat = STEP * 2;
  const tick = () => {
    if (!musicPlaying) return;
    const t = audioCtx.currentTime + 0.05;
    note(BASS[bassStep % 8], t, beat * 0.95, 0.16, 'sine');
    bassStep++;
  };
  bassTimer = setInterval(tick, beat * 1000);
}

function scheduleArp() {
  const tick = () => {
    if (!musicPlaying) return;
    const t = audioCtx.currentTime + 0.05;
    note(ARP[arpStep % 8], t, STEP * 0.9, 0.045, 'triangle');
    arpStep++;
  };
  arpTimer = setInterval(tick, STEP * 1000);
}

function scheduleMelody() {
  const tick = () => {
    if (!musicPlaying) return;
    const t = audioCtx.currentTime + 0.05;
    const n = MEL[melodyStep % MEL.length];
    if (n) note(n, t, STEP * 1.8, 0.09, 'sine');
    melodyStep++;
  };
  melodyTimer = setInterval(tick, STEP * 1000);
}

function startMusic() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  musicMuted = false; musicPlaying = true;
  if (!bassTimer) { scheduleBass(); scheduleArp(); scheduleMelody(); }
  $('#musicBtn').classList.add('playing');
  $('#musicIcon').textContent = '🎵';
}

function toggleMusic() {
  musicMuted = !musicMuted;
  $('#musicBtn').classList.toggle('playing', !musicMuted);
  $('#musicIcon').textContent = musicMuted ? '🔇' : '🎵';
  if (!musicMuted && !musicPlaying) startMusic();
}

/* ========= floating hearts ========= */
const FLOAT_EMOJI = ['💗','💖','💕','🩷','✨','🤍','💘'];
function spawnFloater() {
  const f = document.createElement('span');
  f.className = 'fh';
  f.textContent = FLOAT_EMOJI[Math.floor(Math.random() * FLOAT_EMOJI.length)];
  f.style.left = Math.random() * 100 + '%';
  const s = 13 + Math.random() * 16;
  f.style.fontSize = s + 'px';
  f.style.animationDuration = 6 + Math.random() * 7 + 's';
  f.style.animationDelay = Math.random() * 4 + 's';
  $('#floaters').appendChild(f);
  setTimeout(() => f.remove(), 18000);
}

/* ========= burst / confetti ========= */
function burst(x, y, count) {
  const layer = $('#fireworks');
  for (let i = 0; i < count; i++) {
    const sp = document.createElement('span');
    sp.className = 'spark';
    const colors = ['#ff5d8f','#ffd1e3','#ffe9a8','#a8e6ff','#c9a8ff'];
    sp.style.background = colors[i % colors.length];
    sp.style.left = x + 'px'; sp.style.top = y + 'px';
    const ang = Math.random() * Math.PI * 2, d = 50 + Math.random() * 110;
    sp.style.setProperty('--dx', Math.cos(ang) * d + 'px');
    sp.style.setProperty('--dy', Math.sin(ang) * d + 'px');
    layer.appendChild(sp);
    setTimeout(() => sp.remove(), 1100);
  }
}

function burstAtElement(el, count) {
  const r = el.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, count);
}

const CONF_COLORS = ['#ff5d8f','#ffd1e3','#ffe9a8','#a8e6ff','#c9a8ff','#fff'];
function confettiShower(total, durMs) {
  const layer = $('#fireworks');
  const start = performance.now();
  (function drop() {
    if (performance.now() - start > durMs) return;
    for (let i = 0; i < 6; i++) {
      const c = document.createElement('span');
      c.className = 'confetti';
      c.style.left = Math.random() * 100 + 'vw';
      c.style.width = 6 + Math.random() * 6 + 'px';
      c.style.height = 10 + Math.random() * 8 + 'px';
      c.style.background = CONF_COLORS[Math.floor(Math.random() * CONF_COLORS.length)];
      c.style.animationDuration = 2.4 + Math.random() * 2.4 + 's';
      layer.appendChild(c);
      setTimeout(() => c.remove(), 5200);
    }
    setTimeout(drop, 130);
  })();
}

function fireworksShow(ms) {
  const start = performance.now();
  (function boom() {
    if (performance.now() - start > ms) return;
    burst(Math.random() * window.innerWidth, Math.random() * window.innerHeight * 0.6, 26);
    setTimeout(boom, 420);
  })();
}

/* ========= starfield ========= */
const canvas = $('#sky');
const ctx = canvas.getContext('2d');
let stars = [], shooting = [];

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  stars = Array.from({ length: 150 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: Math.random() * 1.5 + 0.4,
    tw: Math.random() * Math.PI * 2,
    sp: 0.008 + Math.random() * 0.03
  }));
}

function shootStar() {
  shooting.push({
    x: Math.random() * canvas.width * 0.8,
    y: Math.random() * canvas.height * 0.3,
    len: 130, vx: 9, vy: 5, life: 1
  });
}

function drawSky() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (const s of stars) {
    s.tw += s.sp;
    const a = 0.35 + Math.abs(Math.sin(s.tw)) * 0.65;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const sh of shooting) {
    sh.x += sh.vx; sh.y += sh.vy; sh.life -= 0.02;
    if (sh.life > 0) {
      ctx.globalAlpha = Math.max(sh.life, 0);
      const grad = ctx.createLinearGradient(sh.x, sh.y, sh.x - sh.len, sh.y - sh.len * 0.55);
      grad.addColorStop(0, '#fff'); grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x - sh.len, sh.y - sh.len * 0.55);
      ctx.stroke();
    }
  }
  shooting = shooting.filter(s => s.life > 0);
  ctx.globalAlpha = 1;
  requestAnimationFrame(drawSky);
}

setInterval(shootStar, 4200);

/* ========= scenes ========= */
const scenes = {
  setup: $('#scene-setup'),
  envelope: $('#scene-envelope'),
  letter: $('#scene-letter'),
  question: $('#scene-question'),
  party: $('#scene-party')
};

function show(name) {
  Object.values(scenes).forEach(s => s.classList.remove('active'));
  scenes[name].classList.add('active');
}

/* ========= scene 1 : envelope ========= */
function openEnvelope() {
  const env = $('#envelope');
  if (env.classList.contains('open')) return;
  env.classList.add('open');
  burstAtElement(env, 16);
  setTimeout(() => {
    $('#envelopeWrap').classList.add('gone');
    show('letter');
    startTyping();
  }, 1500);
}
$('#envelope').addEventListener('click', openEnvelope);
$('#envelope').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEnvelope(); } });

/* ========= scene 2 : typewriter ========= */
const MESSAGE =
  'Every love story is beautiful…\n\n' +
  'but ours is my favorite — the stolen glances, the endless chats,\n' +
  'the way your laugh makes the whole world softer.\n\n' +
  'Some feelings are too big for words,\n' +
  'so I built you a tiny corner of the internet instead.\n\n' +
  'Every star up there tonight?\n' +
  'One of them is me, still thinking about you. ✨';

let typing = null, typeDone = false;

function startTyping() {
  const el = $('#typed');
  el.textContent = ''; el.classList.remove('done');
  typeDone = false;
  $('#letterNext').classList.add('hidden');
  let i = 0;
  typing = setInterval(() => {
    el.textContent = MESSAGE.slice(0, ++i);
    if (i >= MESSAGE.length) finishTyping();
  }, 42);
}

function finishTyping() {
  clearInterval(typing); typing = null;
  typeDone = true;
  const el = $('#typed');
  el.textContent = MESSAGE; el.classList.add('done');
  $('#letterNext').classList.remove('hidden');
  $('#skipType').classList.add('hidden');
}

$('#skipType').addEventListener('click', finishTyping);
$('#letterNext').addEventListener('click', () => show('question'));

/* ========= scene 3 : question ========= */
const NO_LINES = [
  'Are you sure? 🥺',
  'Really really sure? 😢',
  'The button seems shy… try Yes? 😉',
  'Nope, it ran away again! 💨',
  'You cannot catch it, it is too fast! 😆',
  'Okay okay… Yes is right there 💖'
];
let noCount = 0;

function dodge() {
  const no = $('#noBtn'), yes = $('#yesBtn');
  noCount++;
  const note = $('#noTease');
  if (noCount <= NO_LINES.length) note.textContent = NO_LINES[noCount - 1];

  const card = no.closest('.q-card');
  const cr = card.getBoundingClientRect(), nr = no.getBoundingClientRect();
  const maxX = cr.width - nr.width - 8, maxY = cr.height - nr.height - 8;
  let nx, ny;
  if (noCount < 6) {
    nx = Math.floor(Math.random() * maxX);
    ny = Math.floor(Math.random() * maxY);
  } else {
    nx = 8; ny = maxY; /* give up in the corner */
  }
  no.style.position = 'absolute';
  no.style.left = nx + 'px'; no.style.top = ny + 'px';

  const cur = parseFloat(getComputedStyle(yes).fontSize);
  yes.style.fontSize = Math.min(cur * 1.13, 34) + 'px';
  yes.style.padding = '14px ' + Math.min(30 + noCount * 4, 54) + 'px';

  burstAtElement(no, 8);
}

$('#noBtn').addEventListener('mouseenter', dodge);
$('#noBtn').addEventListener('click', dodge);
$('#noBtn').addEventListener('touchstart', (e) => { e.preventDefault(); dodge(); }, { passive: false });

$('#yesBtn').addEventListener('click', () => {
  document.body.classList.add('party');
  show('party');
  confettiShower(220, 7000);
  fireworksShow(7000);
  burstAtElement($('#yesBtn'), 40);
});

/* ========= scene 4 : party ========= */
$('#moreLove').addEventListener('click', (e) => {
  confettiShower(120, 3200);
  fireworksShow(3200);
  burstAtElement(e.currentTarget, 20);
});

$('#replay').addEventListener('click', () => {
  document.body.classList.remove('party');
  const env = $('#envelope');
  env.classList.remove('open');
  $('#envelopeWrap').classList.remove('gone');
  $('#noTease').textContent = '';
  $('#noBtn').style.position = ''; $('#noBtn').style.left = ''; $('#noBtn').style.top = '';
  $('#yesBtn').style.fontSize = ''; $('#yesBtn').style.padding = '';
  noCount = 0;
  $('#skipType').classList.remove('hidden');
  show('envelope');
});

/* ========= personalization ========= */
function cleanName(raw, max) {
  let s = String(raw || '').replace(/[\u0000-\u001f<>]/g, '').trim();
  return s.slice(0, max || 40);
}
function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
let crushName = cleanName(new URLSearchParams(location.search).get('to'));
let senderName = cleanName(new URLSearchParams(location.search).get('from'));

function applyPersonalization() {
  if (crushName) {
    $('#envAddr').innerHTML = 'To: ' + esc(crushName) + '<br>the most wonderful person in my world';
    $('#letterGreeting').textContent = 'My Dearest ' + crushName + ',';
    document.title = 'For ' + crushName + ' 💖';
  }
  if (senderName) {
    $('#letterSign').textContent = '— always yours, ' + senderName;
  }
}

$('#applyBtn').addEventListener('click', () => {
  crushName = cleanName($('#inCrush').value);
  senderName = cleanName($('#inSender').value);
  if (!crushName) {
    const inp = $('#inCrush');
    inp.placeholder = 'please enter their name 💕';
    inp.focus();
    return;
  }
  applyPersonalization();
  const p = new URLSearchParams();
  p.set('to', crushName);
  if (senderName) p.set('from', senderName);
  const url = location.href.split('?')[0] + '?' + p.toString();
  try { history.replaceState(null, '', url); } catch (e) { /* file:// */ }
  $('#shareUrl').value = url;
  $('#shareBox').classList.remove('hidden');
  $('#applyBtn').classList.add('hidden');
  burstAtElement($('#shareBox'), 16);
});

$('#copyBtn').addEventListener('click', () => {
  const input = $('#shareUrl');
  const done = () => {
    $('#copyBtn').textContent = 'copied ✓';
    setTimeout(() => { $('#copyBtn').textContent = 'copy'; }, 2000);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(input.value).then(done).catch(() => {
      input.select();
      try { document.execCommand('copy'); } catch (e) {}
      done();
    });
  } else {
    input.select();
    try { document.execCommand('copy'); } catch (e) {}
    done();
  }
});

$('#editNames').addEventListener('click', () => {
  $('#applyBtn').classList.remove('hidden');
  $('#shareBox').classList.add('hidden');
});

$('#previewBtn').addEventListener('click', () => show('envelope'));

/* ========= boot ========= */
if (crushName) {
  applyPersonalization();
} else {
  show('setup');
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();
drawSky();
setInterval(spawnFloater, 900);
for (let i = 0; i < 6; i++) setTimeout(spawnFloater, i * 250);

const musicBtn = $('#musicBtn');
musicBtn.addEventListener('click', () => {
  if (!audioCtx || musicMuted) startMusic(); else toggleMusic();
});
document.addEventListener('click', function once() {
  document.removeEventListener('click', once);
  if (!audioCtx) startMusic();
}, { once: true });

// end of script
