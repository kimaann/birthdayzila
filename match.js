(() => {
  const board = document.getElementById('board');
  const statusText = document.getElementById('status-text');
  const winOverlay = document.getElementById('win-overlay');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const confettiCanvas = document.getElementById('confetti-canvas');
  if (!board || !confettiCanvas) return;

  const cCtx = confettiCanvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Trim or add entries here to auto-adjust pair count & grid (e.g. 4->4x2, 6->4x3, 8->4x4); set optional `img` to override with a PNG
  const DESIGNS = [
    { id: 'moon', bg: '#2B2440', outfit: '#6B5B95', prop: 'moon', hood: false },
    { id: 'lantern', bg: '#24293E', outfit: '#4B6584', prop: 'lantern', hood: false },
    { id: 'ghost', bg: '#32293F', outfit: '#ECE8F3', prop: 'blush', hood: 'ghost' },
    { id: 'nightcap', bg: '#27263D', outfit: '#7B6D9E', prop: 'cap', hood: false },
    { id: 'bunny', bg: '#382A3E', outfit: '#D6A2C4', prop: 'ears', hood: 'bunny' },
    { id: 'candle', bg: '#2A2334', outfit: '#8E6C88', prop: 'candle', hood: false },
    { id: 'cloud', bg: '#232C42', outfit: '#9BB1D4', prop: 'cloud', hood: false },
    { id: 'plush', bg: '#36283B', outfit: '#C28EA8', prop: 'bear', hood: false }
  ];

  const BACK_BOW_SVG = `
    <svg class="back-motif" viewBox="0 0 80 60" aria-hidden="true">
      <path d="M40 28 L14 14 Q6 28 14 42 Z" fill="#F7B2CC" stroke="#FFFFFF" stroke-width="2.5"/>
      <path d="M40 28 L66 14 Q74 28 66 42 Z" fill="#F7B2CC" stroke="#FFFFFF" stroke-width="2.5"/>
      <path d="M36 32 L24 52 L33 48 Z" fill="#F28BB2"/>
      <path d="M44 32 L56 52 L47 48 Z" fill="#F28BB2"/>
      <circle cx="40" cy="28" r="7" fill="#E56B9A" stroke="#FFFFFF" stroke-width="2.5"/>
    </svg>`;

  function buildChibiSVG(d) {
    if (d.img) {
      return `<img src="${d.img}" alt="">`;
    }
    const propTop = d.prop === 'moon'
      ? '<path d="M74 16 A11 11 0 1 0 86 28 A8.5 8.5 0 1 1 74 16 Z" fill="#FCE7A2"/>'
      : d.prop === 'cap'
      ? '<path d="M30 34 Q50 10 72 34 Z" fill="#F28BB2"/><circle cx="72" cy="33" r="4" fill="#FFF"/>'
      : d.prop === 'ears'
      ? '<ellipse cx="38" cy="22" rx="6" ry="15" transform="rotate(-12 38 22)" fill="#FAD6E5"/><ellipse cx="62" cy="22" rx="6" ry="15" transform="rotate(12 62 22)" fill="#FAD6E5"/>'
      : '';

    const propSide = d.prop === 'lantern'
      ? '<line x1="80" y1="62" x2="80" y2="74" stroke="#FCE7A2" stroke-width="2"/><rect x="74" y="74" width="12" height="15" rx="4" fill="#FCE7A2"/>'
      : d.prop === 'candle'
      ? '<rect x="74" y="72" width="10" height="18" rx="3" fill="#FFF7F2"/><path d="M79 62 Q83 68 79 71 Q75 68 79 62 Z" fill="#FFD384"/>'
      : d.prop === 'cloud'
      ? '<path d="M22 92 Q22 82 32 82 Q38 74 48 78 Q58 74 64 82 Q74 82 74 92 Z" fill="#FFFBFD" opacity="0.9"/>'
      : d.prop === 'bear'
      ? '<circle cx="76" cy="82" r="9" fill="#EBC4B4"/><circle cx="70" cy="74" r="3.5" fill="#EBC4B4"/><circle cx="82" cy="74" r="3.5" fill="#EBC4B4"/>'
      : '';

    const hoodBg = d.hood === 'ghost'
      ? '<path d="M24 88 Q24 24 50 24 Q76 24 76 88 Z" fill="#F4EFFA"/>'
      : '';

    return `
      <svg viewBox="0 0 100 112" aria-hidden="true">
        <rect width="100" height="112" fill="${d.bg}"/>
        <circle cx="18" cy="18" r="1.5" fill="#FFF" opacity="0.6"/>
        <circle cx="84" cy="24" r="1.2" fill="#FFF" opacity="0.5"/>
        <circle cx="24" cy="46" r="1" fill="#F7B2CC" opacity="0.7"/>
        ${hoodBg}
        ${propTop}
        <path d="M32 76 Q50 68 68 76 L72 104 L28 104 Z" fill="${d.outfit}"/>
        <circle cx="50" cy="52" r="21" fill="#FCE6DC"/>
        <path d="M28 50 Q30 26 50 28 Q70 26 72 50 Q62 36 56 44 Q50 34 44 44 Q38 36 28 50 Z" fill="#2A2030"/>
        <path d="M39 54 Q42 57 45 54 M55 54 Q58 57 61 54" fill="none" stroke="#3B2B3F" stroke-width="2.3" stroke-linecap="round"/>
        <ellipse cx="36" cy="60" rx="4.5" ry="2.5" fill="#F28BB2" opacity="0.6"/>
        <ellipse cx="64" cy="60" rx="4.5" ry="2.5" fill="#F28BB2" opacity="0.6"/>
        <path d="M47 63 Q50 65 53 63" fill="none" stroke="#7D3453" stroke-width="1.8" stroke-linecap="round"/>
        ${propSide}
      </svg>`;
  }

  let cards = [];
  let flipped = [];
  let matchedPairs = 0;
  let totalPairs = DESIGNS.length;
  let isLocked = true;

  function setStatus(text) {
    statusText.textContent = text;
  }

  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function createBoard() {
    board.innerHTML = '';
    totalPairs = DESIGNS.length;
    const cols = totalPairs <= 8 ? 4 : Math.ceil(Math.sqrt(totalPairs * 2));
    board.style.setProperty('--cols', cols);

    const deck = [];
    DESIGNS.forEach((design) => {
      deck.push(design, design);
    });

    cards = deck.map((design, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'card is-flipped';
      btn.dataset.id = design.id;
      btn.dataset.idx = idx;
      btn.setAttribute('aria-label', 'Memory card');
      btn.innerHTML = `
        <span class="card-inner">
          <span class="card-face card-back">${BACK_BOW_SVG}</span>
          <span class="card-face card-front"><span class="card-front-inner">${buildChibiSVG(design)}</span></span>
        </span>
      `;
      btn.addEventListener('click', () => handleCardClick(btn));
      board.appendChild(btn);
      return btn;
    });
  }

  function visualShuffle(onDone) {
    const firstRects = new Map();
    cards.forEach((c) => firstRects.set(c, c.getBoundingClientRect()));

    shuffleArray(cards);
    cards.forEach((c) => board.appendChild(c));

    if (reducedMotion) {
      onDone();
      return;
    }

    cards.forEach((c) => {
      const first = firstRects.get(c);
      const last = c.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      const rot = (Math.random() - 0.5) * 14;
      c.style.transition = 'none';
      c.style.transform = `translate3d(${dx}px, ${dy}px, 0) rotate(${rot}deg)`;
    });

    board.offsetHeight; // force reflow

    cards.forEach((c) => {
      c.style.transition = 'transform 0.65s cubic-bezier(0.22, 1, 0.36, 1)';
      c.style.transform = '';
    });

    setTimeout(() => {
      cards.forEach((c) => { c.style.transition = ''; });
      onDone();
    }, 680);
  }

  function startRound() {
    isLocked = true;
    flipped = [];
    matchedPairs = 0;
    winOverlay.hidden = true;
    board.classList.add('is-preview');
    createBoard();
    setStatus('Memorize them~');

    const previewMs = reducedMotion ? 1000 : 2200;
    const flipCloseMs = reducedMotion ? 80 : 520;

    setTimeout(() => {
      board.classList.remove('is-preview');
      cards.forEach((c) => c.classList.remove('is-flipped'));
      window.SFX?.cardFlip();
      setTimeout(() => {
        setStatus('Shuffling...');
        window.SFX?.cardShuffle();
        visualShuffle(() => {
          setStatus(`0 / ${totalPairs} pairs`);
          isLocked = false;
        });
      }, flipCloseMs);
    }, previewMs);
  }

  function handleCardClick(card) {
    if (isLocked || card.classList.contains('is-flipped') || card.classList.contains('is-matched')) {
      return;
    }

    card.classList.add('is-flipped');
    window.SFX?.cardFlip();
    flipped.push(card);

    if (flipped.length < 2) return;

    const [a, b] = flipped;
    isLocked = true;

    if (a.dataset.id === b.dataset.id) {
      matchedPairs++;
      setTimeout(() => {
        a.classList.add('is-matched');
        b.classList.add('is-matched');
        window.SFX?.match(matchedPairs);
        setStatus(`${matchedPairs} / ${totalPairs} pairs`);
        flipped = [];
        isLocked = false;

        if (matchedPairs === totalPairs) {
          setTimeout(() => window.SFX?.fanfare(), 240);
          spawnConfetti(window.innerWidth * 0.5, window.innerHeight * 0.45, 65);
          setTimeout(() => { winOverlay.hidden = false; }, reducedMotion ? 60 : 420);
        }
      }, 240);
    } else {
      setTimeout(() => {
        window.SFX?.mismatch();
        a.classList.add('is-shake');
        b.classList.add('is-shake');
        setTimeout(() => {
          a.classList.remove('is-flipped', 'is-shake');
          b.classList.remove('is-flipped', 'is-shake');
          flipped = [];
          isLocked = false;
        }, 420);
      }, 360);
    }
  }

  // Confetti burst
  const particles = [];
  const P_COLORS = ['#F7B2CC', '#F28BB2', '#E56B9A', '#FFFFFF', '#FFD6E7'];
  let confettiRaf = null;

  function resizeConfetti() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawnConfetti(x, y, count) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2.2 + Math.random() * 5.8;
      particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        s: 5 + Math.random() * 5,
        c: P_COLORS[i % P_COLORS.length],
        alpha: 1,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.16,
        heart: i % 3 === 0
      });
    }
    if (!confettiRaf) loopConfetti();
  }

  function loopConfetti() {
    cCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.13;
      p.rot += p.vr;
      p.alpha -= 0.015;
      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }
      cCtx.save();
      cCtx.globalAlpha = p.alpha;
      cCtx.fillStyle = p.c;
      cCtx.translate(p.x, p.y);
      cCtx.rotate(p.rot);
      if (p.heart) {
        const s = p.s;
        cCtx.beginPath();
        cCtx.moveTo(0, s * 0.35);
        cCtx.bezierCurveTo(-s * 0.6, -s * 0.25, -s * 0.55, -s * 0.85, 0, -s * 0.35);
        cCtx.bezierCurveTo(s * 0.55, -s * 0.85, s * 0.6, -s * 0.25, 0, s * 0.35);
        cCtx.fill();
      } else {
        cCtx.fillRect(-p.s * 0.5, -p.s * 0.3, p.s, p.s * 0.6);
      }
      cCtx.restore();
    }
    confettiRaf = particles.length ? requestAnimationFrame(loopConfetti) : null;
  }

  btnPlayAgain.addEventListener('click', startRound);
  window.addEventListener('resize', resizeConfetti);
  resizeConfetti();
  startRound();
})();
