// EDIT YOUR MESSAGE HERE
const LETTER = {
  greeting: "Dear Zila,",
  photo: "./assets/photos/zila-sticker.png", // Swap filename here anytime
  body: "Happy birthday my love! Selamat udah mencapai umur 22 yang umurnya lebih tua dari aku 🫢 Semoga hal-hal baik selalu datang ke kamu, diberkahi selalu, dilindungi oleh Allah, dan berbakti kepada orang tua.\n\nAku mau ngucapin, makasih udah trusting me menjadi pacar kamu dan teman hidup kamu walau baru beberapa bulan deket sama kamu. Segala hal yang kamu berikan kepadaku dan sekitarmu, itu sangat berharga sayang. Aku berharap kamu selalu bisa menghadirkan itu kepadaku dan orang-orang sekitar kamu. Walau kamu ngerasa ngga ada yang kamu kasih ke orang-orang, tapi itu justru berharga buat orang lain sayang. Thank you for survive for 21 years. Kamu selalu berkembang kok saying, jangan ngerasa kalo kamu ngga berkembang yaaa🩷🩷\n\nIni aku nulis pure from my heart ya😠 codenya pake AI, tapi ini semua made with love (anjaaayyy) Maaf yaa ngga banyak yang bisa kulakuin buat ulang tahun kamu sekarang. Love u sayanggg🩷🩷🩷",
  signature: "With Love: Rifqi"
};

const REQUIRED_TAPS = 10;

(() => {
  const cakeBtn = document.getElementById('cake-btn');
  const cakeLid = document.getElementById('cake-lid');
  const flame = document.getElementById('flame');
  const smoke = document.getElementById('smoke');
  const tapPill = document.getElementById('tap-pill');
  const caption = document.getElementById('caption');
  const envelopeWrap = document.getElementById('envelope-wrap');
  const envelope = document.getElementById('envelope');
  const charLeft = document.getElementById('char-left');
  const charRight = document.getElementById('char-right');
  const btnReplay = document.getElementById('btn-replay');

  const modal = document.getElementById('letter-modal');
  const backdrop = document.getElementById('modal-backdrop');
  const btnClose = document.getElementById('btn-close');
  const letterGreeting = document.getElementById('letter-greeting');
  const letterPhoto = document.getElementById('letter-photo');
  const letterScroll = document.getElementById('letter-scroll');
  const letterBody = document.getElementById('letter-body');
  const letterSignature = document.getElementById('letter-signature');

  const canvas = document.getElementById('fx-canvas');
  if (!cakeBtn || !canvas) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#F7B2CC', '#F28BB2', '#E56B9A', '#FFFFFF', '#FFD6E7', '#FFF7F2'];
  const particles = [];
  let rafId = null;

  let taps = 0;
  let burstDone = false;

  // Populate letter safely
  letterGreeting.textContent = LETTER.greeting;
  if (letterPhoto && LETTER.photo) letterPhoto.src = LETTER.photo;
  letterBody.textContent = LETTER.body;
  letterSignature.textContent = LETTER.signature;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnBurst(x, y, count, speedMax = 6) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * speedMax;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2.6,
        s: 4.5 + Math.random() * 5,
        c: COLORS[i % COLORS.length],
        alpha: 1,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.16,
        kind: i % 3 === 0 ? 'heart' : i % 3 === 1 ? 'confetti' : 'crumb'
      });
    }
    if (!rafId) loopParticles();
  }

  function loopParticles() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.14;
      p.rot += p.vr;
      p.alpha -= 0.016;
      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.c;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.kind === 'heart') {
        const s = p.s;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(-s * 0.6, -s * 0.25, -s * 0.55, -s * 0.85, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.55, -s * 0.85, s * 0.6, -s * 0.25, 0, s * 0.35);
        ctx.fill();
      } else if (p.kind === 'confetti') {
        ctx.fillRect(-p.s * 0.5, -p.s * 0.3, p.s, p.s * 0.6);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.s * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    rafId = particles.length ? requestAnimationFrame(loopParticles) : null;
  }

  function updateCrackStage() {
    const ratio = taps / REQUIRED_TAPS;
    if (ratio >= 0.75) {
      cakeBtn.dataset.cracks = '3';
      cakeBtn.classList.add('is-tremor');
    } else if (ratio >= 0.45) {
      cakeBtn.dataset.cracks = '2';
    } else if (ratio >= 0.2) {
      cakeBtn.dataset.cracks = '1';
    } else {
      delete cakeBtn.dataset.cracks;
    }
  }

  function triggerBoom() {
    burstDone = true;
    window.SFX?.cakeBoom();
    setTimeout(() => window.SFX?.sparkle(3), 260);
    cakeBtn.classList.remove('is-tremor');
    flame.classList.add('is-out');
    smoke.classList.add('is-puff');
    cakeLid.classList.add('is-popped');
    envelopeWrap.classList.add('is-revealed');

    charLeft.classList.add('is-excited');
    charRight.classList.add('is-excited');

    const rect = cakeBtn.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.45, 70, 7.5);
    caption.textContent = 'Tap the letter to read it 💌';
  }

  function openLetter() {
    window.SFX?.envelopeOpen();
    envelope.classList.add('is-open');
    setTimeout(() => {
      modal.hidden = false;
      if (letterScroll) letterScroll.scrollTop = 0;
    }, reducedMotion ? 40 : 320);
  }

  function closeLetter() {
    modal.hidden = true;
    envelope.classList.remove('is-open');
  }

  function resetAll() {
    taps = 0;
    burstDone = false;
    tapPill.textContent = `0 / ${REQUIRED_TAPS}`;
    caption.textContent = 'Tap Tap to see the surprise';
    delete cakeBtn.dataset.cracks;
    cakeBtn.classList.remove('is-tremor', 'is-squish');
    cakeLid.classList.remove('is-popped');
    flame.classList.remove('is-out');
    smoke.classList.remove('is-puff');
    envelopeWrap.classList.remove('is-revealed');
    envelope.classList.remove('is-open');
    charLeft.classList.remove('is-excited');
    charRight.classList.remove('is-excited');
    modal.hidden = true;
  }

  cakeBtn.addEventListener('click', () => {
    if (burstDone) {
      openLetter();
      return;
    }

    taps = Math.min(REQUIRED_TAPS, taps + 1);
    tapPill.textContent = `${taps} / ${REQUIRED_TAPS}`;

    cakeBtn.classList.remove('is-squish');
    cakeBtn.offsetWidth;
    cakeBtn.classList.add('is-squish');

    const rect = cakeBtn.getBoundingClientRect();
    spawnBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.4, 10, 3.6);

    if (taps >= REQUIRED_TAPS) {
      triggerBoom();
    } else {
      window.SFX?.cakeTap(taps);
      updateCrackStage();
    }
  });

  envelopeWrap.addEventListener('click', (e) => {
    e.stopPropagation();
    if (burstDone) openLetter();
  });

  btnClose.addEventListener('click', closeLetter);
  backdrop.addEventListener('click', closeLetter);
  btnReplay.addEventListener('click', resetAll);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) closeLetter();
  });

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
})();
