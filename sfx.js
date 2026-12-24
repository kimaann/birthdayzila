// Adjust overall SFX volume (0.0 to 1.0)
const MASTER_VOLUME = 0.35;

(() => {
  const STORAGE_KEY = 'zila_sfx_muted';
  let ctx = null;
  let muted = false;
  let moveTimer = null;
  let lastClawTick = 0;

  try {
    muted = localStorage.getItem(STORAGE_KEY) === '1';
  } catch (_) {}

  function ensureCtx() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function unlock() {
    if (!muted) ensureCtx();
  }
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });

  function tone(freq, dur, type = 'sine', vol = 0.25, delay = 0, endFreq = null) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);

    const peak = Math.max(0.001, vol * MASTER_VOLUME);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.015, dur * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, filterFreq = 1800, vol = 0.16, delay = 0) {
    const c = ensureCtx();
    if (!c) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = c.createBufferSource();
    src.buffer = buf;

    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.2;

    const gain = c.createGain();
    const t0 = c.currentTime + delay;
    gain.gain.setValueAtTime(Math.max(0.001, vol * MASTER_VOLUME), t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  function stopClawMove() {
    if (moveTimer) {
      clearInterval(moveTimer);
      moveTimer = null;
    }
    lastClawTick = 0;
  }

  const SFX = {
    click() {
      tone(580, 0.075, 'sine', 0.22, 0, 760);
    },
    sparkle(pitchStep = 0) {
      const base = 880 * Math.pow(1.06, pitchStep);
      tone(base, 0.14, 'sine', 0.2, 0);
      tone(base * 1.5, 0.18, 'triangle', 0.14, 0.045);
    },
    clawMoveTick() {
      if (muted) return;
      const now = performance.now();
      if (now - lastClawTick < 115) return;
      lastClawTick = now;
      tone(480, 0.048, 'triangle', 0.24, 0, 560);
      noise(0.024, 2400, 0.14);
    },
    stopClawMove,
    clawDrop() {
      stopClawMove();
      tone(520, 0.22, 'sine', 0.2, 0, 290);
    },
    clawGrab() {
      tone(440, 0.08, 'triangle', 0.22, 0, 620);
    },
    clawMiss() {
      stopClawMove();
      tone(350, 0.19, 'triangle', 0.36, 0, 290);
      tone(350, 0.19, 'sine', 0.24, 0, 290);
      tone(290, 0.3, 'triangle', 0.38, 0.21, 195);
      tone(290, 0.3, 'sine', 0.26, 0.21, 195);
    },
    dollCatch(count = 1) {
      const root = 523.25 * Math.pow(1.045, Math.min(count, 10) - 1);
      tone(root, 0.14, 'sine', 0.24, 0);
      tone(root * 1.25, 0.18, 'triangle', 0.22, 0.07);
      tone(root * 1.5, 0.24, 'sine', 0.2, 0.14);
    },
    cardFlip() {
      noise(0.055, 2400, 0.14);
      tone(520, 0.06, 'sine', 0.12, 0, 680);
    },
    cardShuffle() {
      for (let i = 0; i < 4; i++) {
        noise(0.045, 2000 + i * 250, 0.12, i * 0.07);
      }
    },
    match(pairCount = 1) {
      const root = 587.33 * Math.pow(1.03, Math.min(pairCount, 8) - 1);
      tone(root, 0.16, 'sine', 0.22, 0);
      tone(root * 1.25, 0.2, 'sine', 0.2, 0.06);
      tone(root * 1.5, 0.28, 'triangle', 0.18, 0.12);
    },
    mismatch() {
      tone(340, 0.12, 'triangle', 0.18, 0, 300);
      tone(270, 0.16, 'triangle', 0.16, 0.1, 240);
    },
    cakeTap(step = 1) {
      const pitch = 260 + step * 28;
      tone(pitch, 0.1, 'triangle', 0.45, 0, 120);
      tone(190 + step * 18, 0.085, 'sine', 0.4, 0, 95);
      if (step <= 3) {
        noise(0.045, 2400 + step * 150, 0.28, 0.015);
      } else if (step <= 6) {
        noise(0.045, 2600, 0.34, 0.01);
        noise(0.05, 3400, 0.32, 0.045);
      } else {
        noise(0.055, 2200, 0.4, 0.008);
        noise(0.055, 3600, 0.38, 0.04);
        noise(0.06, 4400, 0.32, 0.075);
      }
    },
    cakeBoom() {
      tone(150, 0.32, 'sine', 0.5, 0, 50);
      noise(0.3, 1200, 0.45, 0);
      noise(0.22, 2800, 0.28, 0.06);
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.24, 'sine', 0.26, 0.08 + i * 0.05));
    },
    envelopeOpen() {
      noise(0.1, 2200, 0.14, 0);
      tone(523.25, 0.18, 'sine', 0.2, 0.04);
      tone(659.25, 0.22, 'sine', 0.18, 0.1);
      tone(783.99, 0.28, 'triangle', 0.16, 0.16);
    },
    fanfare() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((f, i) => tone(f, 0.26, i % 2 === 0 ? 'sine' : 'triangle', 0.22, i * 0.075));
      noise(0.12, 3200, 0.1, 0.12);
    }
  };

  window.SFX = SFX;

  // Stop any active claw loop on tab hide or window blur
  window.addEventListener('blur', stopClawMove);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopClawMove();
  });

  // Self-inject mute button & minimal CSS
  function mountMuteToggle() {
    const style = document.createElement('style');
    style.textContent = `
      #sfx-toggle {
        position: fixed;
        top: max(14px, env(safe-area-inset-top));
        right: max(16px, env(safe-area-inset-right));
        z-index: 70;
        min-width: 40px;
        min-height: 40px;
        padding: 0 10px;
        border-radius: 999px;
        border: 1.5px solid #F7B2CC;
        background: rgba(255, 255, 255, 0.88);
        color: #7D3453;
        font-size: 1rem;
        line-height: 1;
        cursor: pointer;
        touch-action: manipulation;
        user-select: none;
        box-shadow: 0 4px 12px rgba(229, 107, 154, 0.18);
      }
      #sfx-toggle.has-replay {
        right: max(112px, calc(98px + env(safe-area-inset-right)));
      }
    `;
    document.head.appendChild(style);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'sfx-toggle';
    if (document.querySelector('.replay-btn')) btn.classList.add('has-replay');

    const syncIcon = () => {
      btn.textContent = muted ? '🔇' : '🔊';
      btn.setAttribute('aria-label', muted ? 'Unmute sound effects' : 'Mute sound effects');
    };
    syncIcon();

    btn.addEventListener('click', () => {
      muted = !muted;
      try { localStorage.setItem(STORAGE_KEY, muted ? '1' : '0'); } catch (_) {}
      if (muted) {
        stopClawMove();
      } else {
        SFX.click();
      }
      syncIcon();
    });

    document.body.appendChild(btn);
  }

  // Generic UI click delegation for standard links & buttons
  const CUSTOM_SFX_IDS = new Set([
    'sfx-toggle', 'play-btn', 'btn-left', 'btn-right', 'btn-drop',
    'cake-btn', 'seal-btn', 'main-play-btn'
  ]);
  document.addEventListener('click', (e) => {
    const el = e.target.closest('a, button');
    if (!el || CUSTOM_SFX_IDS.has(el.id) || el.classList.contains('card')) return;
    SFX.click();
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountMuteToggle);
  } else {
    mountMuteToggle();
  }
})();
