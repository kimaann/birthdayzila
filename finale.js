const YOUTUBE_URL = "https://youtu.be/AizKUNPU1CM"; // Supports youtu.be, watch?v=, embed/, shorts/, or 11-char ID
const PAGE_TITLE = "A Little Video For You 🩷";
const FINALE_TEXT = "Happy Birthday, Zila! 🧸🩷";

(() => {
  const pageTitle = document.getElementById('page-title');
  const finaleText = document.getElementById('finale-text');
  const envelopeCover = document.getElementById('envelope-cover');
  const sealBtn = document.getElementById('seal-btn');
  const mainPlayBtn = document.getElementById('main-play-btn');
  const videoPlaceholder = document.getElementById('video-placeholder');
  const finaleCard = document.getElementById('finale-card');
  const btnReplayVideo = document.getElementById('btn-replay-video');
  const charLeft = document.getElementById('char-left');
  const charRight = document.getElementById('char-right');
  const canvas = document.getElementById('fx-canvas');
  if (!canvas || !envelopeCover) return;

  pageTitle.textContent = PAGE_TITLE;
  finaleText.textContent = FINALE_TEXT;

  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['#F7B2CC', '#F28BB2', '#E56B9A', '#FFFFFF', '#FFD6E7'];
  const particles = [];
  let rafId = null;

  function parseYouTubeId(url) {
    if (!url || url === 'PASTE_YOUTUBE_UNLISTED_URL_HERE') return null;
    const trimmed = url.trim();
    if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
    const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/);
    return match ? match[1] : null;
  }

  const videoId = parseYouTubeId(YOUTUBE_URL);
  let player = null;
  let playerReady = false;
  let isOpened = false;
  let isPlaying = false;
  let pendingPlay = false;

  // Confetti / heart / sparkle canvas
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
      const sp = 1.6 + Math.random() * speedMax;
      particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2.2,
        s: 5 + Math.random() * 5,
        c: COLORS[i % COLORS.length],
        alpha: 1,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.16,
        kind: i % 3 === 0 ? 'heart' : i % 3 === 1 ? 'confetti' : 'sparkle'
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
      p.vy += 0.13;
      p.rot += p.vr;
      p.alpha -= 0.015;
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

  function bounceChars() {
    charLeft.classList.remove('is-excited');
    charRight.classList.remove('is-excited');
    void charLeft.offsetWidth;
    charLeft.classList.add('is-excited');
    charRight.classList.add('is-excited');
  }

  // Click sparkle anywhere (only when video is not playing)
  window.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a')) return;
    spawnBurst(e.clientX, e.clientY, 10, 3.5);
    if (!isPlaying) window.SFX?.sparkle();
  });

  // Load YouTube IFrame API if valid ID exists
  if (videoId) {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(tag);
  }

  window.onYouTubeIframeAPIReady = () => {
    if (!videoId || !window.YT) return;
    const playerVars = { controls: 1, playsinline: 1, rel: 0 };
    if (window.location.protocol.startsWith('http')) {
      playerVars.origin = window.location.origin;
    }
    player = new YT.Player('yt-player', {
      videoId,
      playerVars,
      events: {
        onReady: (ev) => {
          playerReady = true;
          const iframe = ev.target.getIframe();
          if (iframe) iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
          if (pendingPlay) {
            ev.target.playVideo();
            pendingPlay = false;
          }
        },
        onStateChange: (ev) => {
          if (ev.data === YT.PlayerState.PLAYING) {
            isPlaying = true;
            mainPlayBtn.textContent = 'Pause video';
            finaleCard.hidden = true;
          } else if (ev.data === YT.PlayerState.PAUSED) {
            isPlaying = false;
            mainPlayBtn.textContent = 'Play video';
          } else if (ev.data === YT.PlayerState.ENDED) {
            isPlaying = false;
            mainPlayBtn.textContent = 'Replay video';
            window.SFX?.fanfare();
            bounceChars();
            spawnBurst(window.innerWidth * 0.5, window.innerHeight * 0.45, 70, 7.5);
            finaleCard.hidden = false;
          }
        }
      }
    });
  };

  function openEnvelopeAndPlay() {
    if (!isOpened) {
      isOpened = true;
      window.SFX?.envelopeOpen();
      const rect = envelopeCover.getBoundingClientRect();
      spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, 26, 5.5);
      envelopeCover.classList.add('is-opening');
      bounceChars();

      if (!videoId) {
        videoPlaceholder.hidden = false;
        mainPlayBtn.textContent = 'Replay video';
        return;
      }
    }

    if (!videoId) return;

    if (player && playerReady) {
      if (isPlaying) {
        player.pauseVideo();
      } else {
        player.playVideo();
      }
    } else {
      pendingPlay = true;
      setTimeout(() => {
        if (!playerReady && videoId) {
          const container = document.getElementById('yt-player');
          if (container && container.tagName !== 'IFRAME') {
            container.innerHTML = `<iframe src="https://www.youtube.com/embed/${videoId}?autoplay=1&controls=1&playsinline=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
            mainPlayBtn.textContent = 'Pause video';
          }
        }
      }, 650);
    }
  }

  sealBtn.addEventListener('click', openEnvelopeAndPlay);
  mainPlayBtn.addEventListener('click', openEnvelopeAndPlay);

  btnReplayVideo.addEventListener('click', () => {
    finaleCard.hidden = true;
    if (player && playerReady) {
      player.seekTo(0, true);
      player.playVideo();
    }
  });

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
})();
