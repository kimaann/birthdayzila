(() => {
  const canvas = document.getElementById('fx-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#F7B2CC', '#F28BB2', '#E56B9A', '#FFFFFF', '#FFD6E7'];
  const particles = [];
  let rafId = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function addParticle(x, y, opts = {}) {
    particles.push({
      x,
      y,
      vx: opts.vx ?? (Math.random() - 0.5) * 4,
      vy: opts.vy ?? (Math.random() - 0.7) * 4,
      size: opts.size ?? 5 + Math.random() * 5,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      alpha: 1,
      decay: opts.decay ?? 0.02 + Math.random() * 0.015,
      gravity: opts.gravity ?? 0.08,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      kind: opts.kind ?? (Math.random() < 0.55 ? 'heart' : 'sparkle')
    });
    if (!rafId) loop();
  }

  function drawHeart(x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 0.6, -s * 0.25, -s * 0.55, -s * 0.85, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.55, -s * 0.85, s * 0.6, -s * 0.25, 0, s * 0.35);
    ctx.fill();
    ctx.restore();
  }

  function drawSparkle(x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.lineTo(0, -s);
      ctx.quadraticCurveTo(0, 0, s, 0);
      ctx.rotate(Math.PI / 2);
    }
    ctx.fill();
    ctx.restore();
  }

  function loop() {
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.rot += p.vRot;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      if (p.kind === 'heart') {
        drawHeart(p.x, p.y, p.size, p.rot);
      } else if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillRect(-p.size * 0.5, -p.size * 0.3, p.size, p.size * 0.6);
        ctx.restore();
      } else {
        drawSparkle(p.x, p.y, p.size * 0.7, p.rot);
      }
    }
    ctx.globalAlpha = 1;
    rafId = particles.length ? requestAnimationFrame(loop) : null;
  }

  function burst(x, y, count = 16, kind) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const speed = 1.8 + Math.random() * 4.2;
      addParticle(x, y, {
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        kind
      });
    }
  }

  // Click / tap burst anywhere
  let lastSparkleSfx = 0;
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('#play-btn, #sfx-toggle')) return;
    burst(e.clientX, e.clientY, 14);
    const now = performance.now();
    if (now - lastSparkleSfx > 90) {
      lastSparkleSfx = now;
      window.SFX?.sparkle(Math.floor(Math.random() * 5));
    }
  });

  // Subtle desktop mouse sparkle trail + light parallax (fine pointer only)
  const isFinePointer = window.matchMedia('(pointer: fine)').matches;
  const parallaxEls = document.querySelectorAll('[data-parallax]');
  let lastTrail = 0;

  window.addEventListener('pointermove', (e) => {
    if (reducedMotion || !isFinePointer || e.pointerType !== 'mouse') return;

    const now = performance.now();
    if (now - lastTrail > 38) {
      lastTrail = now;
      addParticle(e.clientX, e.clientY, {
        vx: (Math.random() - 0.5) * 0.8,
        vy: -0.4 - Math.random() * 0.8,
        size: 3.5 + Math.random() * 3,
        gravity: 0.01,
        decay: 0.035,
        kind: 'sparkle'
      });
    }

    if (window.innerWidth > 768) {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      parallaxEls.forEach((el) => {
        const depth = Number(el.dataset.parallax) || 0;
        el.style.transform = `translate3d(${nx * depth}px, ${ny * depth}px, 0)`;
      });
    }
  });

  // Play Here: 600ms confetti burst -> fade out -> navigate
  const playBtn = document.getElementById('play-btn');
  if (playBtn) {
    playBtn.addEventListener('click', (e) => {
      e.preventDefault();
      window.SFX?.fanfare();
      const target = playBtn.getAttribute('href') || './games.html';

      if (reducedMotion) {
        window.location.href = target;
        return;
      }

      const rect = playBtn.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      for (let i = 0; i < 42; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2.5 + Math.random() * 6;
        addParticle(cx, cy, {
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.5,
          size: 6 + Math.random() * 5,
          gravity: 0.14,
          decay: 0.014,
          kind: i % 3 === 0 ? 'heart' : 'confetti'
        });
      }

      setTimeout(() => document.body.classList.add('is-leaving'), 280);
      setTimeout(() => { window.location.href = target; }, 600);
    });
  }
})();
