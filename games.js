(() => {
  const clawCanvas = document.getElementById('claw-canvas');
  const confettiCanvas = document.getElementById('confetti-canvas');
  if (!clawCanvas || !confettiCanvas) return;

  const ctx = clawCanvas.getContext('2d');
  const cCtx = confettiCanvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const progressFill = document.getElementById('progress-fill');
  const progressText = document.getElementById('progress-text');
  const joystickStick = document.getElementById('joystick-stick');
  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');
  const btnDrop = document.getElementById('btn-drop');
  const winOverlay = document.getElementById('win-overlay');
  const btnPlayAgain = document.getElementById('btn-play-again');
  const polaroidStrip = document.getElementById('polaroid-strip');
  const polaroidTrack = document.getElementById('polaroid-track');

  const DOLL_COLORS = [
    { body: '#FAD6E5', ear: '#F28BB2', bow: '#E56B9A', type: 'bear' },
    { body: '#FFF5EB', ear: '#FAD6E5', bow: '#F28BB2', type: 'bunny' },
    { body: '#E9DDFB', ear: '#D2B9F5', bow: '#E56B9A', type: 'bear' },
    { body: '#D9F4EA', ear: '#B2E4D2', bow: '#F28BB2', type: 'bunny' },
    { body: '#D8EEFF', ear: '#B3DBFA', bow: '#E56B9A', type: 'bear' },
    { body: '#FFF4C8', ear: '#FCE395', bow: '#F28BB2', type: 'bunny' },
    { body: '#FFE2D1', ear: '#F9C3A7', bow: '#E56B9A', type: 'bear' },
    { body: '#F1DDF8', ear: '#E0B9ED', bow: '#F28BB2', type: 'bunny' },
    { body: '#FCD5E1', ear: '#F7B2CC', bow: '#7D3453', type: 'bear' },
    { body: '#FFD9D9', ear: '#F8B5B5', bow: '#E56B9A', type: 'bunny' }
  ];

  // Claw movement speeds (px per frame at 60fps; tweak here)
  const MOVE_SPEED = 2.0;
  const DROP_SPEED = 2.4;
  const LIFT_SPEED = 2.6;
  const CHUTE_SPEED = 2.8;

  const UNLOCK_AT = [1, 3, 5, 7, 9, 10];
  let W = 380;
  let H = 304;
  let dolls = [];
  let caughtCount = 0;
  let moveDir = 0;

  const claw = {
    x: 0,
    y: 44,
    railY: 44,
    prong: 0.45,
    state: 'idle',
    grabbed: null,
    timer: 0
  };

  // Clone Polaroids once for seamless mobile infinite auto-swipe
  if (polaroidTrack) {
    const originals = Array.from(polaroidTrack.querySelectorAll('.polaroid'));
    originals.forEach((el) => {
      const clone = el.cloneNode(true);
      clone.classList.add('is-clone');
      clone.setAttribute('aria-hidden', 'true');
      polaroidTrack.appendChild(clone);
    });
  }

  function resizeCanvases() {
    const rect = clawCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(260, rect.width);
    H = Math.max(220, rect.height);
    clawCanvas.width = W * dpr;
    clawCanvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    confettiCanvas.width = window.innerWidth * dpr;
    confettiCanvas.height = window.innerHeight * dpr;
    cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!dolls.length) {
      initDolls();
    } else {
      layoutDolls();
    }
    claw.x = Math.min(Math.max(claw.x || W * 0.56, W * 0.28), W * 0.9);
  }

  function layoutDolls() {
    const r = Math.min(W, H) * 0.072;
    const cols = [0.33, 0.47, 0.61, 0.75, 0.88];
    dolls.forEach((d, i) => {
      const row = Math.floor(i / 5);
      const col = i % 5;
      const offset = row === 1 ? 0.04 : 0;
      d.baseX = W * (cols[col] - offset);
      d.baseY = H - r * (row === 0 ? 1.15 : 2.35);
      d.r = r;
      if (!d.caught && claw.grabbed !== d) {
        d.x = d.baseX;
        d.y = d.baseY;
      }
    });
  }

  function initDolls() {
    dolls = DOLL_COLORS.map((cfg, i) => ({
      id: i,
      ...cfg,
      x: 0,
      y: 0,
      baseX: 0,
      baseY: 0,
      r: 20,
      tilt: (i % 2 === 0 ? -1 : 1) * 0.08,
      caught: false,
      droppingInChute: false
    }));
    layoutDolls();
    claw.x = W * 0.56;
    claw.y = claw.railY;
    claw.state = 'idle';
    claw.grabbed = null;
    claw.prong = 0.45;
  }

  function updateUI() {
    const pct = caughtCount * 10;
    progressFill.style.width = `${pct}%`;
    progressText.textContent = `${pct}% · ${caughtCount}/10`;

    document.querySelectorAll('.polaroid[data-photo]').forEach((card) => {
      const idx = Number(card.dataset.photo);
      const target = UNLOCK_AT[idx];
      const ratio = Math.min(1, caughtCount / target);
      const blurPx = ratio >= 1 ? 0 : (14 * (1 - ratio)).toFixed(1);
      card.style.setProperty('--blur', `${blurPx}px`);
      card.classList.toggle('is-unlocked', ratio >= 1);
    });
  }

  // Confetti & hearts on overlay canvas
  const particles = [];
  const P_COLORS = ['#F7B2CC', '#F28BB2', '#E56B9A', '#FFFFFF', '#FFD6E7'];
  let confettiRaf = null;

  function spawnConfetti(x, y, count) {
    if (reducedMotion) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 2 + Math.random() * 5.5;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2.4,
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

  function celebrateCatch() {
    window.SFX?.dollCatch(caughtCount);
    if (UNLOCK_AT.includes(caughtCount)) {
      setTimeout(() => window.SFX?.sparkle(2), 180);
    }
    const rect = clawCanvas.getBoundingClientRect();
    spawnConfetti(rect.left + rect.width * 0.14, rect.top + rect.height * 0.8, 22);
    if (caughtCount >= 10) {
      setTimeout(() => window.SFX?.fanfare(), 280);
      spawnConfetti(window.innerWidth * 0.5, window.innerHeight * 0.42, 60);
      setTimeout(() => { winOverlay.hidden = false; }, reducedMotion ? 50 : 380);
    }
  }

  function drawDoll(d) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.tilt);
    const r = d.r;

    // Ears
    ctx.fillStyle = d.ear;
    if (d.type === 'bunny') {
      ctx.beginPath();
      ctx.ellipse(-r * 0.45, -r * 0.85, r * 0.24, r * 0.55, -0.15, 0, Math.PI * 2);
      ctx.ellipse(r * 0.45, -r * 0.85, r * 0.24, r * 0.55, 0.15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(-r * 0.62, -r * 0.62, r * 0.32, 0, Math.PI * 2);
      ctx.arc(r * 0.62, -r * 0.62, r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }

    // Body + Head
    ctx.fillStyle = d.body;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, r * 0.45, r * 0.72, r * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, -r * 0.18, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cheeks + Eyes
    ctx.fillStyle = 'rgba(242, 139, 178, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.42, -r * 0.05, r * 0.15, r * 0.09, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.42, -r * 0.05, r * 0.15, r * 0.09, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7D3453';
    ctx.beginPath();
    ctx.arc(-r * 0.24, -r * 0.22, r * 0.08, 0, Math.PI * 2);
    ctx.arc(r * 0.24, -r * 0.22, r * 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Tiny bow
    ctx.fillStyle = d.bow;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.28);
    ctx.lineTo(-r * 0.24, r * 0.18);
    ctx.lineTo(-r * 0.24, r * 0.38);
    ctx.closePath();
    ctx.moveTo(0, r * 0.28);
    ctx.lineTo(r * 0.24, r * 0.18);
    ctx.lineTo(r * 0.24, r * 0.38);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawClaw() {
    // Top rail
    ctx.strokeStyle = '#F7B2CC';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(14, 16);
    ctx.lineTo(W - 14, 16);
    ctx.stroke();

    // Trolley & cord
    ctx.fillStyle = '#E56B9A';
    ctx.beginPath();
    ctx.roundRect(claw.x - 14, 10, 28, 12, 6);
    ctx.fill();

    ctx.strokeStyle = '#7D3453';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(claw.x, 22);
    ctx.lineTo(claw.x, claw.y);
    ctx.stroke();

    // Prongs
    const spread = 10 + claw.prong * 16;
    ctx.strokeStyle = '#E56B9A';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(claw.x, claw.y);
    ctx.quadraticCurveTo(claw.x - spread * 1.15, claw.y + 12, claw.x - spread * 0.55, claw.y + 26);
    ctx.moveTo(claw.x, claw.y);
    ctx.quadraticCurveTo(claw.x + spread * 1.15, claw.y + 12, claw.x + spread * 0.55, claw.y + 26);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#E56B9A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(claw.x, claw.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  function findCatchableDoll() {
    let best = null;
    let bestDist = Infinity;
    for (const d of dolls) {
      if (d.caught || d.droppingInChute) continue;
      const dx = Math.abs(claw.x - d.x);
      if (dx <= d.r * 1.15 && claw.y + 18 >= d.y - d.r * 0.65) {
        if (dx < bestDist) {
          bestDist = dx;
          best = d;
        }
      }
    }
    return best;
  }

  function stepGame() {
    const chuteX = W * 0.14;
    const minX = W * 0.26;
    const maxX = W * 0.91;
    const floorY = H - 30;

    if (claw.state === 'idle') {
      const nextX = Math.min(maxX, Math.max(minX, claw.x + moveDir * MOVE_SPEED));
      if (moveDir !== 0 && nextX !== claw.x) {
        claw.x = nextX;
        window.SFX?.clawMoveTick();
      } else {
        window.SFX?.stopClawMove();
      }
      claw.prong += (0.45 - claw.prong) * 0.15;
    } else if (claw.state === 'dropping') {
      claw.prong += (1 - claw.prong) * 0.25;
      claw.y += DROP_SPEED;
      const hit = findCatchableDoll();
      if (hit) {
        claw.grabbed = hit;
        claw.state = 'closing';
        claw.timer = 9;
        window.SFX?.clawGrab();
      } else if (claw.y >= floorY) {
        claw.state = 'returning';
        window.SFX?.stopClawMove?.();
        window.SFX?.clawMiss?.();
      }
    } else if (claw.state === 'closing') {
      claw.prong += (0.05 - claw.prong) * 0.35;
      if (--claw.timer <= 0) claw.state = 'lifting';
    } else if (claw.state === 'lifting') {
      claw.y -= LIFT_SPEED;
      if (claw.grabbed) {
        claw.grabbed.x += (claw.x - claw.grabbed.x) * 0.25;
        claw.grabbed.y = claw.y + claw.grabbed.r * 0.95;
      }
      if (claw.y <= claw.railY) {
        claw.y = claw.railY;
        claw.state = 'moving_to_chute';
      }
    } else if (claw.state === 'moving_to_chute') {
      claw.x -= CHUTE_SPEED;
      if (claw.grabbed) {
        claw.grabbed.x = claw.x;
        claw.grabbed.y = claw.y + claw.grabbed.r * 0.95;
      }
      if (claw.x <= chuteX) {
        claw.x = chuteX;
        claw.state = 'releasing';
        claw.timer = 10;
      }
    } else if (claw.state === 'releasing') {
      claw.prong += (0.95 - claw.prong) * 0.3;
      if (claw.grabbed) {
        claw.grabbed.droppingInChute = true;
        claw.grabbed = null;
      }
      if (--claw.timer <= 0) claw.state = 'returning';
    } else if (claw.state === 'returning') {
      claw.y += (claw.railY - claw.y) * 0.12;
      if (claw.x < minX) claw.x += CHUTE_SPEED;
      if (Math.abs(claw.y - claw.railY) < 2 && claw.x >= minX) {
        claw.y = claw.railY;
        claw.state = 'idle';
      }
    }

    // Animate dolls dropping into prize chute
    for (const d of dolls) {
      if (d.droppingInChute) {
        d.y += 7.5;
        if (d.y > H + d.r) {
          d.droppingInChute = false;
          d.caught = true;
          caughtCount++;
          updateUI();
          celebrateCatch();
        }
      }
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    // Prize chute inside glass
    const chuteW = W * 0.2;
    ctx.fillStyle = 'rgba(247, 178, 204, 0.28)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(10, H - 58, chuteW, 50, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7D3453';
    ctx.font = '700 10px Quicksand, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('CHUTE ↓', 10 + chuteW / 2, H - 30);

    for (const d of dolls) {
      if (!d.caught) drawDoll(d);
    }
    drawClaw();
  }

  function tick() {
    stepGame();
    render();
    requestAnimationFrame(tick);
  }

  // Controls: pointer hold + keyboard
  function setMove(dir) {
    moveDir = dir;
    joystickStick.classList.toggle('tilt-left', dir < 0);
    joystickStick.classList.toggle('tilt-right', dir > 0);
    if (dir === 0) window.SFX?.stopClawMove();
  }

  function bindHold(btn, dir) {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      btn.classList.add('is-pressed');
      setMove(dir);
    });
    const stop = () => {
      btn.classList.remove('is-pressed');
      if (moveDir === dir) setMove(0);
    };
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('pointerleave', stop);
    btn.addEventListener('blur', stop);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  bindHold(btnLeft, -1);
  bindHold(btnRight, 1);

  function triggerDrop() {
    if (claw.state === 'idle' && caughtCount < 10) {
      window.SFX?.clawDrop();
      claw.state = 'dropping';
    }
  }

  btnDrop.addEventListener('click', triggerDrop);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      if (e.key === 'ArrowLeft') e.preventDefault();
      setMove(-1);
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      if (e.key === 'ArrowRight') e.preventDefault();
      setMove(1);
    }
    if (e.key === ' ' || e.key === 'Enter') {
      if (document.activeElement?.tagName !== 'A') {
        e.preventDefault();
        triggerDrop();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    if (['ArrowLeft', 'a', 'A'].includes(e.key) && moveDir === -1) setMove(0);
    if (['ArrowRight', 'd', 'D'].includes(e.key) && moveDir === 1) setMove(0);
  });

  btnPlayAgain.addEventListener('click', () => {
    winOverlay.hidden = true;
    caughtCount = 0;
    initDolls();
    updateUI();
  });

  // Mobile infinite auto-swipe strip
  let stripPaused = false;
  if (polaroidStrip) {
    polaroidStrip.addEventListener('pointerdown', () => { stripPaused = true; });
    polaroidStrip.addEventListener('pointerup', () => { stripPaused = false; });
    polaroidStrip.addEventListener('pointercancel', () => { stripPaused = false; });
    polaroidStrip.addEventListener('mouseenter', () => { stripPaused = true; });
    polaroidStrip.addEventListener('mouseleave', () => { stripPaused = false; });

    function autoScrollStrip() {
      if (!reducedMotion && !stripPaused && window.innerWidth <= 900) {
        const half = polaroidTrack.scrollWidth / 2;
        if (half > 0) {
          polaroidStrip.scrollLeft += 0.65;
          if (polaroidStrip.scrollLeft >= half) {
            polaroidStrip.scrollLeft -= half;
          }
        }
      }
      requestAnimationFrame(autoScrollStrip);
    }
    requestAnimationFrame(autoScrollStrip);
  }

  window.addEventListener('resize', resizeCanvases);
  resizeCanvases();
  updateUI();
  requestAnimationFrame(tick);
})();
