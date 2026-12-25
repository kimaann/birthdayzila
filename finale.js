const YOUTUBE_URL = "https://youtu.be/AizKUNPU1CM"; // Supports youtu.be, watch?v=, embed/, shorts/, or 11-char ID
const PAGE_TITLE = "A Little Video For You 🩷";
const VIDEO_NOTE_TEXT = "Ditonton sampai habis yaaa, masih ada lagiii~ ✨🩷"; // Shown above video initially & on replay
const VIDEO_NOTE_END_TEXT = "Yeay selesai! Jangan lupa klik Share di bawah yaa 📸🩷"; // Shown when video ends
const FINALE_TEXT = "Happy Birthday, Zila! 🧸🩷";

const SHARE_AGE = "22";
const SHARE_TITLE = "Happy Birthday\nZila";
const SHARE_PHOTOS = [
  "./assets/photos/zila-share.jpg",
  "./assets/photos/photo1.jpg",
  "./assets/photos/photo2.jpg",
  "./assets/photos/photo3.jpg",
  "./assets/photos/photo4.jpg",
  "./assets/photos/photo5.jpg",
  "./assets/photos/photo6.jpg",
]; // Add/remove/swap paths in assets/photos/; missing files auto-hide in the picker
const SHARE_PHOTO_ZOOM = 1; // Default zoom
const SHARE_PHOTO_POS_Y = 25; // Default vertical crop focus in % (0=top, 50=center, 100=bottom)
const SHARE_SHOW_HAT = true; // Set false if the photo doesn't need the birthday hat overlay
const SHARE_STICKER_SRC = "./assets/photos/zila-sticker.png";
const SHARE_COVER_SRC = "./assets/photos/supernatural-cover.jpg"; // Optional spinning circle image; falls back cleanly to pastel vinyl disc
const SHARE_SONG_SRC = "./assets/audio/supernatural.mp3"; // Optional audio for live popup preview only
const SHARE_SONG_START = 0; // Set to 24 if using full song instead of pre-trimmed 0:24-0:56 clip
const SHARE_SONG_END = 32; // Set to 56 if using full song
const SHARE_SONG_LABEL = ""; // Empty by default (clean card); add small text here only if wanted later

(() => {
  const pageTitle = document.getElementById('page-title');
  const videoNote = document.getElementById('video-note');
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
  if (videoNote) videoNote.textContent = VIDEO_NOTE_TEXT;

  function setVideoNote(nextText) {
    if (!videoNote || videoNote.textContent === nextText) return;
    if (reducedMotion) {
      videoNote.textContent = nextText;
      return;
    }
    videoNote.classList.add('is-swapping');
    setTimeout(() => {
      videoNote.textContent = nextText;
      videoNote.classList.remove('is-swapping');
    }, 220);
  }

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
            setVideoNote(VIDEO_NOTE_TEXT);
          } else if (ev.data === YT.PlayerState.PAUSED) {
            isPlaying = false;
            mainPlayBtn.textContent = 'Play video';
          } else if (ev.data === YT.PlayerState.ENDED) {
            isPlaying = false;
            mainPlayBtn.textContent = 'Replay video';
            setVideoNote(VIDEO_NOTE_END_TEXT);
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
    setVideoNote(VIDEO_NOTE_TEXT);
    if (player && playerReady) {
      player.seekTo(0, true);
      player.playVideo();
    }
  });

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // --- IG Story Share Card Pop-up & 1080x1920 Canvas Export ---
  const btnOpenShare = document.getElementById('btn-open-share');
  const shareModal = document.getElementById('share-modal');
  const shareBackdrop = document.getElementById('share-backdrop');
  const btnCloseShare = document.getElementById('btn-close-share');
  const storyCard = document.getElementById('story-card');
  const storyPhotoStage = document.getElementById('story-photo-stage');
  const storyPhotoCircle = document.getElementById('story-photo-circle');
  const storyPhotoImg = document.getElementById('story-photo-img');
  const storyHatWrap = document.getElementById('story-hat-wrap');
  const hatSvg = document.getElementById('hat-svg');
  const hatControlsWrap = document.getElementById('hat-controls-wrap');
  const storyHeadline = document.getElementById('story-headline');
  const storyAgeVal = document.getElementById('story-age-val');
  const storyStickerLeft = document.getElementById('story-sticker-left');
  const storyStickerRight = document.getElementById('story-sticker-right');
  const storyLiliesSvg = document.getElementById('story-lilies-svg');
  const storyDollsSvg = document.getElementById('story-dolls-svg');
  const musicPill = document.getElementById('music-pill');
  const musicLabel = document.getElementById('music-label');

  const tabPhoto = document.getElementById('tab-photo');
  const tabHat = document.getElementById('tab-hat');
  const panelPhoto = document.getElementById('panel-photo');
  const panelHat = document.getElementById('panel-hat');
  const photoPickerWrap = document.getElementById('photo-picker-wrap');
  const photoPicker = document.getElementById('photo-picker');
  const pickerPrev = document.getElementById('picker-prev');
  const pickerNext = document.getElementById('picker-next');
  const fileInput = document.getElementById('share-file-input');
  const btnUploadPhoto = document.getElementById('btn-upload-photo');
  const photoZoomRange = document.getElementById('photo-zoom-range');
  const btnResetPhoto = document.getElementById('btn-reset-photo');

  const btnToggleHat = document.getElementById('btn-toggle-hat');
  const btnResetShare = document.getElementById('btn-reset-share');
  const hatScaleRange = document.getElementById('hat-scale-range');
  const hatRotRange = document.getElementById('hat-rot-range');
  const btnShareIg = document.getElementById('btn-share-ig');
  const btnSaveImg = document.getElementById('btn-save-img');

  if (!shareModal || !storyCard) return;

  storyAgeVal.textContent = SHARE_AGE;
  storyHeadline.innerHTML = SHARE_TITLE.replace(/\n/g, '<br>');
  if (SHARE_SONG_LABEL) {
    musicLabel.textContent = SHARE_SONG_LABEL;
    musicLabel.hidden = false;
  }
  if (SHARE_STICKER_SRC) {
    storyStickerLeft.src = SHARE_STICKER_SRC;
    storyStickerRight.src = SHARE_STICKER_SRC;
  }

  let activePhotoImg = null;
  let activePhotoSrc = SHARE_PHOTOS[0] || '';
  let photoZoom = SHARE_PHOTO_ZOOM;
  let photoX = 0;
  let photoY = 0;
  let hatVisible = SHARE_SHOW_HAT;
  let hatX = 0;
  let hatY = -102;
  let hatScale = 1;
  let hatRot = -8;
  let songAudio = null;
  let songSpinning = false;

  if (!SHARE_SHOW_HAT) {
    if (hatControlsWrap) hatControlsWrap.hidden = true;
    if (tabHat) tabHat.hidden = true;
  }

  // 2-tab switch
  function switchTab(name) {
    const isPhoto = name === 'photo';
    tabPhoto.classList.toggle('is-active', isPhoto);
    tabHat.classList.toggle('is-active', !isPhoto);
    tabPhoto.setAttribute('aria-selected', String(isPhoto));
    tabHat.setAttribute('aria-selected', String(!isPhoto));
    panelPhoto.hidden = !isPhoto;
    panelHat.hidden = isPhoto;
  }
  tabPhoto?.addEventListener('click', () => switchTab('photo'));
  tabHat?.addEventListener('click', () => switchTab('hat'));

  function getCoverSize(img, diam) {
    const ratio = img.naturalWidth / img.naturalHeight;
    return ratio > 1 ? { w: diam * ratio, h: diam } : { w: diam, h: diam / ratio };
  }

  function applyPhotoTransform() {
    if (!activePhotoImg || !activePhotoImg.naturalWidth) return;
    const diam = storyPhotoCircle.clientWidth || 180;
    const { w, h } = getCoverSize(activePhotoImg, diam);
    storyPhotoImg.style.width = `${w}px`;
    storyPhotoImg.style.height = `${h}px`;
    storyPhotoImg.style.transform = `translate3d(${photoX}px, ${photoY}px, 0) scale(${photoZoom})`;
  }

  function resetPhotoPosition() {
    photoZoom = SHARE_PHOTO_ZOOM;
    photoX = 0;
    if (activePhotoImg && activePhotoImg.naturalWidth) {
      const diam = storyPhotoCircle.clientWidth || 180;
      const { h } = getCoverSize(activePhotoImg, diam);
      photoY = (diam - h) * ((SHARE_PHOTO_POS_Y - 50) / 100);
    } else {
      photoY = 0;
    }
    if (photoZoomRange) photoZoomRange.value = String(photoZoom);
    applyPhotoTransform();
  }

  function selectPhoto(src, resetPos = true) {
    activePhotoSrc = src;
    document.querySelectorAll('.picker-thumb').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.src === src);
    });
    return new Promise((resolve) => {
      if (!src) {
        storyPhotoImg.hidden = true;
        activePhotoImg = null;
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        activePhotoImg = img;
        storyPhotoImg.src = src;
        storyPhotoImg.hidden = false;
        if (resetPos) resetPhotoPosition();
        else applyPhotoTransform();
        resolve(img);
      };
      img.onerror = () => {
        storyPhotoImg.hidden = true;
        activePhotoImg = null;
        resolve(null);
      };
      img.src = src;
    });
  }

  function updatePickerNav() {
    if (!photoPicker || !photoPickerWrap) return;
    const maxScroll = photoPicker.scrollWidth - photoPicker.clientWidth;
    const canLeft = photoPicker.scrollLeft > 4;
    const canRight = maxScroll - photoPicker.scrollLeft > 4;
    photoPickerWrap.classList.toggle('can-left', canLeft);
    photoPickerWrap.classList.toggle('can-right', canRight);
    if (pickerPrev) pickerPrev.hidden = !canLeft;
    if (pickerNext) pickerNext.hidden = !canRight;
  }

  let suppressPickerClick = false;

  // Build preset photo picker thumbnails (+ Upload stays first on left)
  if (photoPicker) {
    SHARE_PHOTOS.forEach((src, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'picker-thumb' + (i === 0 ? ' is-active' : '');
      btn.dataset.src = src;
      btn.setAttribute('aria-label', `Select photo ${i + 1}`);
      const thumb = document.createElement('img');
      thumb.src = src;
      thumb.alt = '';
      thumb.draggable = false;
      thumb.onload = updatePickerNav;
      thumb.onerror = () => { btn.remove(); updatePickerNav(); };
      btn.appendChild(thumb);
      btn.addEventListener('click', () => {
        if (suppressPickerClick) return;
        selectPhoto(src, true);
        btn.scrollIntoView({ behavior: 'smooth', inline: 'nearest', block: 'nearest' });
      });
      photoPicker.appendChild(btn);
    });

    photoPicker.addEventListener('scroll', updatePickerNav, { passive: true });
    pickerPrev?.addEventListener('click', () => photoPicker.scrollBy({ left: -140, behavior: 'smooth' }));
    pickerNext?.addEventListener('click', () => photoPicker.scrollBy({ left: 140, behavior: 'smooth' }));

    // Mouse wheel -> horizontal scroll
    photoPicker.addEventListener('wheel', (e) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        photoPicker.scrollLeft += e.deltaY;
      }
    }, { passive: false });

    // Mouse drag-to-scroll with >6px threshold
    let pickerDrag = false;
    let pickerStartX = 0;
    let pickerStartScroll = 0;
    photoPicker.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse') return;
      pickerDrag = true;
      suppressPickerClick = false;
      pickerStartX = e.clientX;
      pickerStartScroll = photoPicker.scrollLeft;
      photoPicker.classList.add('is-dragging');
    });
    window.addEventListener('pointermove', (e) => {
      if (!pickerDrag) return;
      const dx = e.clientX - pickerStartX;
      if (Math.abs(dx) > 6) suppressPickerClick = true;
      photoPicker.scrollLeft = pickerStartScroll - dx;
    });
    const endPickerDrag = () => {
      if (!pickerDrag) return;
      pickerDrag = false;
      photoPicker.classList.remove('is-dragging');
      setTimeout(() => { suppressPickerClick = false; }, 0);
    };
    window.addEventListener('pointerup', endPickerDrag);
    window.addEventListener('pointercancel', endPickerDrag);
  }

  btnUploadPhoto?.addEventListener('click', () => {
    if (!suppressPickerClick) fileInput?.click();
  });
  fileInput?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    selectPhoto(url, true);
  });

  function applyHatTransform() {
    storyHatWrap.hidden = !hatVisible;
    btnToggleHat.textContent = hatVisible ? 'Hide Hat' : 'Show Hat';
    storyHatWrap.style.transform = `translate3d(${hatX}px, ${hatY}px, 0) rotate(${hatRot}deg) scale(${hatScale})`;
  }

  function resetHatState() {
    hatX = 0;
    hatY = -(storyPhotoStage.clientWidth || 180) * 0.54;
    hatScale = 1;
    hatRot = -8;
    hatScaleRange.value = '1';
    hatRotRange.value = '-8';
    applyHatTransform();
  }

  function stopSongPreview() {
    songSpinning = false;
    if (songAudio) {
      try { songAudio.pause(); } catch (_) {}
    }
  }

  function openShareModal() {
    if (player && playerReady && isPlaying) player.pauseVideo();
    window.SFX?.click?.();
    shareModal.hidden = false;
    if (!activePhotoImg && activePhotoSrc) {
      selectPhoto(activePhotoSrc, true);
    } else {
      applyPhotoTransform();
    }
    if (hatY === -102 && storyPhotoStage.clientWidth) {
      hatY = -storyPhotoStage.clientWidth * 0.54;
    }
    applyHatTransform();
    requestAnimationFrame(updatePickerNav);
  }

  function closeShareModal() {
    stopSongPreview();
    shareModal.hidden = true;
  }

  btnOpenShare?.addEventListener('click', openShareModal);
  btnCloseShare?.addEventListener('click', closeShareModal);
  shareBackdrop?.addEventListener('click', closeShareModal);
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !shareModal.hidden) closeShareModal();
  });

  // Drag photo pan & hat
  let dragTarget = null;
  let startPX = 0;
  let startPY = 0;
  let baseX = 0;
  let baseY = 0;

  storyPhotoCircle.addEventListener('pointerdown', (e) => {
    if (!activePhotoImg) return;
    e.preventDefault();
    dragTarget = 'photo';
    startPX = e.clientX;
    startPY = e.clientY;
    baseX = photoX;
    baseY = photoY;
    storyPhotoCircle.setPointerCapture(e.pointerId);
  });

  storyHatWrap.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragTarget = 'hat';
    startPX = e.clientX;
    startPY = e.clientY;
    baseX = hatX;
    baseY = hatY;
    storyHatWrap.setPointerCapture(e.pointerId);
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragTarget) return;
    const dx = e.clientX - startPX;
    const dy = e.clientY - startPY;
    if (dragTarget === 'photo') {
      photoX = baseX + dx;
      photoY = baseY + dy;
      applyPhotoTransform();
    } else if (dragTarget === 'hat') {
      hatX = baseX + dx;
      hatY = baseY + dy;
      applyHatTransform();
    }
  });

  const endDrag = () => { dragTarget = null; };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  photoZoomRange?.addEventListener('input', () => {
    photoZoom = Number(photoZoomRange.value);
    applyPhotoTransform();
  });
  btnResetPhoto?.addEventListener('click', resetPhotoPosition);

  hatScaleRange.addEventListener('input', () => {
    hatScale = Number(hatScaleRange.value);
    applyHatTransform();
  });

  hatRotRange.addEventListener('input', () => {
    hatRot = Number(hatRotRange.value);
    applyHatTransform();
  });

  btnToggleHat.addEventListener('click', () => {
    hatVisible = !hatVisible;
    applyHatTransform();
  });

  btnResetShare.addEventListener('click', resetHatState);

  // Song preview toggle
  musicPill.addEventListener('click', () => {
    if (songSpinning) {
      stopSongPreview();
      return;
    }
    songSpinning = true;
    if (SHARE_SONG_SRC) {
      if (!songAudio) {
        songAudio = new Audio(SHARE_SONG_SRC);
        songAudio.addEventListener('timeupdate', () => {
          if (SHARE_SONG_END > SHARE_SONG_START && songAudio.currentTime >= SHARE_SONG_END) {
            songAudio.currentTime = SHARE_SONG_START;
          }
        });
        songAudio.addEventListener('ended', stopSongPreview);
      }
      try {
        songAudio.currentTime = SHARE_SONG_START;
        songAudio.play().catch(() => {});
      } catch (_) {}
    }
  });

  // Render 1080x1920 PNG via native Canvas
  async function renderStoryBlob() {
    if (document.fonts?.ready) await document.fonts.ready;

    const CW = 1080;
    const CH = 1920;
    const out = document.createElement('canvas');
    out.width = CW;
    out.height = CH;
    const g = out.getContext('2d');

    // Background gradient
    const bg = g.createLinearGradient(0, 0, 0, CH);
    bg.addColorStop(0, '#FFFBFD');
    bg.addColorStop(0.52, '#FFEAF2');
    bg.addColorStop(1, '#FAD6E5');
    g.fillStyle = bg;
    g.fillRect(0, 0, CW, CH);

    // Diffused layered radial aura
    const auras = [
      [540, 538, 520, 'rgba(247, 178, 204, 0.52)'],
      [324, 650, 440, 'rgba(255, 224, 212, 0.6)'],
      [778, 614, 440, 'rgba(233, 212, 248, 0.5)'],
      [540, 384, 380, 'rgba(255, 251, 240, 0.65)']
    ];
    for (const [ax, ay, ar, col] of auras) {
      const rg = g.createRadialGradient(ax, ay, 0, ax, ay, ar);
      rg.addColorStop(0, col);
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, CW, CH);
    }

    async function drawSvgEl(svgEl, dx, dy, dw, dh) {
      if (!svgEl) return;
      const svgStr = new XMLSerializer().serializeToString(svgEl);
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      await new Promise((res) => {
        const img = new Image();
        img.onload = () => {
          g.drawImage(img, dx, dy, dw, dh);
          URL.revokeObjectURL(svgUrl);
          res();
        };
        img.onerror = () => { URL.revokeObjectURL(svgUrl); res(); };
        img.src = svgUrl;
      });
    }

    // Scattered lily blossoms
    await drawSvgEl(storyLiliesSvg, 0, 0, CW, CH);

    // Circular photo stage
    const scaleFactor = CW / (storyCard.clientWidth || 310);
    const cx = 540;
    const cy = 520;
    const rad = 320;

    g.save();
    g.shadowColor = 'rgba(229, 107, 154, 0.28)';
    g.shadowBlur = 40;
    g.shadowOffsetY = 16;
    g.fillStyle = 'rgba(255, 255, 255, 0.72)';
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.fill();
    g.restore();

    const photoImg = activePhotoImg || await selectPhoto(activePhotoSrc, true);
    if (photoImg && photoImg.naturalWidth > 0) {
      g.save();
      g.beginPath();
      g.arc(cx, cy, rad - 8, 0, Math.PI * 2);
      g.clip();
      const diam = rad * 2;
      const { w: dw, h: dh } = getCoverSize(photoImg, diam);
      g.translate(cx + photoX * scaleFactor, cy + photoY * scaleFactor);
      g.scale(photoZoom, photoZoom);
      g.drawImage(photoImg, -dw / 2, -dh / 2, dw, dh);
      g.restore();
    }

    g.strokeStyle = '#FFFFFF';
    g.lineWidth = 14;
    g.beginPath();
    g.arc(cx, cy, rad, 0, Math.PI * 2);
    g.stroke();

    // Unclipped draggable birthday hat SVG
    if (hatVisible && hatSvg) {
      const svgStr = new XMLSerializer().serializeToString(hatSvg);
      const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      await new Promise((res) => {
        const hi = new Image();
        hi.onload = () => {
          const hw = 282 * hatScale;
          const hh = hw * (116 / 120);
          g.save();
          g.translate(cx + hatX * scaleFactor, cy + hatY * scaleFactor);
          g.rotate((hatRot * Math.PI) / 180);
          g.drawImage(hi, -hw / 2, -hh / 2, hw, hh);
          g.restore();
          URL.revokeObjectURL(svgUrl);
          res();
        };
        hi.onerror = () => { URL.revokeObjectURL(svgUrl); res(); };
        hi.src = svgUrl;
      });
    }

    // Headline
    g.fillStyle = '#7D3453';
    g.textAlign = 'center';
    g.font = '126px "Great Vibes", cursive';
    const lines = SHARE_TITLE.split('\n');
    lines.forEach((ln, idx) => {
      g.fillText(ln, CW / 2, 1020 + idx * 124);
    });

    // Bottom info row: Now Turning + Now Playing
    g.fillStyle = '#B46A87';
    g.font = '700 32px Quicksand, sans-serif';
    g.fillText('Now Turning', 270, 1320);
    g.fillText('Now Playing', 710, 1320);

    g.fillStyle = '#7D3453';
    g.font = '700 84px Quicksand, sans-serif';
    g.fillText(SHARE_AGE, 270, 1412);

    // Music Pill (clean roomy left space + || and ▶ on right)
    const px = 450;
    const py = 1344;
    const pw = 520;
    const ph = 118;
    g.save();
    g.shadowColor = 'rgba(229, 107, 154, 0.24)';
    g.shadowBlur = 24;
    g.shadowOffsetY = 10;
    g.fillStyle = 'rgba(255, 255, 255, 0.94)';
    g.beginPath();
    g.roundRect(px, py, pw, ph, ph / 2);
    g.fill();
    g.restore();

    const dcy = py + ph / 2;
    if (SHARE_SONG_LABEL) {
      g.fillStyle = '#7D3453';
      g.textAlign = 'left';
      g.font = '700 28px Quicksand, sans-serif';
      g.fillText(SHARE_SONG_LABEL, px + 32, dcy + 10);
    }

    // Pause || & Play triangle icons
    g.fillStyle = '#E56B9A';
    const ix = px + pw - 96;
    g.fillRect(ix, dcy - 14, 7, 28);
    g.fillRect(ix + 14, dcy - 14, 7, 28);
    g.beginPath();
    g.moveTo(ix + 40, dcy - 15);
    g.lineTo(ix + 64, dcy);
    g.lineTo(ix + 40, dcy + 15);
    g.closePath();
    g.fill();

    // Flanking left & right stickers (right mirrored)
    if (storyStickerLeft.complete && storyStickerLeft.naturalWidth > 0 && storyStickerLeft.style.display !== 'none') {
      const sw = CW * 0.24;
      const sh = sw * (storyStickerLeft.naturalHeight / storyStickerLeft.naturalWidth);
      const sy = CH * 0.40 + sh / 2;

      g.save();
      g.shadowColor = 'rgba(229, 107, 154, 0.36)';
      g.shadowBlur = 18;
      g.shadowOffsetY = 6;
      g.translate(CW * 0.04 + sw / 2, sy);
      g.rotate((-5 * Math.PI) / 180);
      g.drawImage(storyStickerLeft, -sw / 2, -sh / 2, sw, sh);
      g.restore();

      g.save();
      g.shadowColor = 'rgba(229, 107, 154, 0.36)';
      g.shadowBlur = 18;
      g.shadowOffsetY = 6;
      g.translate(CW * 0.96 - sw / 2, sy);
      g.rotate((5 * Math.PI) / 180);
      g.scale(-1, 1);
      g.drawImage(storyStickerLeft, -sw / 2, -sh / 2, sw, sh);
      g.restore();
    }

    // 4 pastel plush dolls across bottom center
    const dw = CW * 0.88;
    await drawSvgEl(storyDollsSvg, CW * 0.06, CH * 0.975 - dw * (94 / 340), dw, dw * (94 / 340));

    return new Promise((resolve) => out.toBlob(resolve, 'image/png'));
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  btnSaveImg.addEventListener('click', async () => {
    const blob = await renderStoryBlob();
    if (blob) downloadBlob(blob, `zila-birthday-${SHARE_AGE}.png`);
  });

  btnShareIg.addEventListener('click', async () => {
    const blob = await renderStoryBlob();
    if (!blob) return;
    const filename = `zila-birthday-${SHARE_AGE}.png`;
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Zila's Birthday" });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    downloadBlob(blob, filename);
  });
})();
