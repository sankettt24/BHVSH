/* ==========================================================================
   BHVSH STUDIO — MAIN SCRIPT (js/main.js)
   Quick Swap Guide:
     - Hero frames count/folder: TOTAL_FRAMES & hero-frames/ezgif-frame-XXX.jpg
     - Edit Bay videos & thumbs: bayClips array below
     - Studio WhatsApp number:   wa.me/919372690567 in bookingForm submit
   ========================================================================== */

gsap.registerPlugin(ScrollTrigger);

// Initialize Lenis Smooth Scroll
const lenis = new Lenis({
  duration: 1.45,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: 'vertical',
  smoothWheel: true,
  wheelMultiplier: 1.35,
  autoRaf: false
});

gsap.ticker.add((time) => {
  lenis.raf(time * 1000);
});

lenis.on('scroll', (e) => {
  ScrollTrigger.update();
  if (progressBar && typeof e.progress === 'number') {
    progressBar.style.transform = `scaleY(${Math.max(0, Math.min(1, e.progress))})`;
  }
});
gsap.ticker.lagSmoothing(0);

// Smooth anchor navigation with Lenis
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const targetId = anchor.getAttribute('href');
    if (!targetId || targetId === '#') return;
    const targetEl = document.querySelector(targetId);
    if (targetEl) {
      e.preventDefault();
      lenis.scrollTo(targetEl);
    }
  });
});

// ==========================================================================
// PROGRESSIVE KEYFRAME PRELOADER & SMOOTH HERO CANVAS SCRUBBING (300 FRAMES)
// ==========================================================================
const TOTAL_FRAMES = 300;
const FPS = 24;
const KEYFRAME_STEP = 3; // Load 100 keyframes first for quick unlock, stream rest gently
const frames = new Array(TOTAL_FRAMES);
let keyframeTotal = 0;
let keyframeLoaded = 0;
let siteInitialized = false;

const canvas = document.getElementById('hero-canvas');
const ctx = canvas.getContext('2d', { alpha: false });
canvas.width = 1280;
canvas.height = 720;

const loaderBar = document.getElementById('loader-bar');
const loaderStatus = document.getElementById('loader-status');
const preloader = document.getElementById('preloader');
const skipSlateBtn = document.getElementById('skip-slate');
const slateLiveDate = document.getElementById('slate-live-date');
const progressBar = document.getElementById('scroll-progress-bar');

if (slateLiveDate) {
  slateLiveDate.textContent = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date());
}

let slateTimer = null;
function dismissSlate(skip = false) {
  clearTimeout(slateTimer);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (skip || reduced) {
    preloader.classList.add('is-clapped', 'is-shut');
    return;
  }
  preloader.classList.add('is-clapped');
  slateTimer = setTimeout(() => {
    preloader.classList.add('is-shut');
  }, 420);
}

if (skipSlateBtn) {
  skipSlateBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    dismissSlate(true);
    if (!siteInitialized) {
      initHeroAndSite();
      loadRemainingFrames();
    }
  });
}

preloader.addEventListener('click', () => {
  if (siteInitialized) {
    dismissSlate(false);
  }
});
const hudTimecode = document.getElementById('hud-timecode');
const hudFrame = document.getElementById('hud-frame');
const heroScrollCue = document.getElementById('hero-scroll-cue');

let currentFrameIndex = 0;
let lastRenderedPos = -1;

function isSourceReady(idx) {
  const img = frames[idx];
  return img && img.complete && img.naturalWidth > 0 ? img : null;
}

function getNearestLoadedFrame(index) {
  const direct = isSourceReady(index);
  if (direct) return direct;
  for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
    if (index - offset >= 0) {
      const prev = isSourceReady(index - offset);
      if (prev) return prev;
    }
    if (index + offset < TOTAL_FRAMES) {
      const next = isSourceReady(index + offset);
      if (next) return next;
    }
  }
  return null;
}

function warmDecodeWindow(centerIdx) {
  const start = Math.max(0, centerIdx - 6);
  const end = Math.min(TOTAL_FRAMES - 1, centerIdx + 12);
  for (let i = start; i <= end; i++) {
    const img = frames[i];
    if (img && img.complete && !img._decoded && typeof img.decode === 'function') {
      img._decoded = true;
      img.decode().catch(() => { });
    }
  }
}

function formatTimecode(frameIdx) {
  const totalSeconds = Math.floor(frameIdx / FPS);
  const ff = String(frameIdx % FPS).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  const mm = String(Math.floor(totalSeconds / 60) % 60).padStart(2, '0');
  return `TC 00:${mm}:${ss}:${ff}`;
}

function renderBlendedFrame(exactPos, force = false) {
  const clampedPos = Math.max(0, Math.min(TOTAL_FRAMES - 1, exactPos));
  if (!force && Math.abs(clampedPos - lastRenderedPos) < 0.008) return;
  lastRenderedPos = clampedPos;

  const baseIdx = Math.floor(clampedPos);
  const nextIdx = Math.min(TOTAL_FRAMES - 1, baseIdx + 1);
  const frac = clampedPos - baseIdx;

  const baseImg = getNearestLoadedFrame(baseIdx);
  const nextImg = frac > 0.02 ? getNearestLoadedFrame(nextIdx) : null;

  if (baseImg) {
    ctx.globalAlpha = 1;
    ctx.drawImage(baseImg, 0, 0, canvas.width, canvas.height);
    if (nextImg && nextImg !== baseImg) {
      ctx.globalAlpha = frac;
      ctx.drawImage(nextImg, 0, 0, canvas.width, canvas.height);
      ctx.globalAlpha = 1;
    }
  }

  const roundedIdx = Math.round(clampedPos);
  if (roundedIdx !== currentFrameIndex || force) {
    currentFrameIndex = roundedIdx;
    warmDecodeWindow(currentFrameIndex);
    if (hudTimecode) {
      hudTimecode.textContent = formatTimecode(currentFrameIndex);
    }
    if (hudFrame) {
      const frameNum = String(currentFrameIndex + 1).padStart(3, '0');
      hudFrame.textContent = `FR ${frameNum} / ${TOTAL_FRAMES} • 24 FPS`;
    }
  }
}

function loadSingleFrame(idx, isKeyframe) {
  const img = new Image();
  const paddedNum = String(idx + 1).padStart(3, '0');
  const onDone = () => {
    if (isKeyframe) {
      keyframeLoaded++;
      const percent = Math.round((keyframeLoaded / keyframeTotal) * 100);
      loaderBar.style.width = `${percent}%`;
      loaderStatus.textContent = `BUFFERING TIMELINE ${percent}%`;
      if (keyframeLoaded === keyframeTotal && !siteInitialized) {
        initHeroAndSite();
        loadRemainingFrames();
      }
    }
  };
  img.onload = onDone;
  img.onerror = onDone;
  img.src = `hero-frames/ezgif-frame-${paddedNum}.jpg`;
  frames[idx] = img;
}

// Phase 1: Load keyframes evenly across all 300 frames
const keyframeIndices = [];
for (let i = 0; i < TOTAL_FRAMES; i += KEYFRAME_STEP) {
  keyframeIndices.push(i);
}
if (!keyframeIndices.includes(TOTAL_FRAMES - 1)) {
  keyframeIndices.push(TOTAL_FRAMES - 1);
}
keyframeTotal = keyframeIndices.length;
keyframeIndices.forEach((idx) => loadSingleFrame(idx, true));

// Phase 2: Stream remaining frames in gentle batches so scroll stays uninterrupted
function loadRemainingFrames() {
  const keySet = new Set(keyframeIndices);
  const remaining = [];
  for (let i = 0; i < TOTAL_FRAMES; i++) {
    if (!keySet.has(i)) remaining.push(i);
  }
  let cursor = 0;
  function loadBatch() {
    const end = Math.min(remaining.length, cursor + 20);
    for (; cursor < end; cursor++) {
      loadSingleFrame(remaining[cursor], false);
    }
    if (cursor < remaining.length) {
      setTimeout(loadBatch, 45);
    }
  }
  loadBatch();
}

// Safety fallback so preloader never stalls
setTimeout(() => {
  if (!siteInitialized) {
    initHeroAndSite();
    loadRemainingFrames();
  }
}, 5000);

function initHeroAndSite() {
  if (siteInitialized) return;
  siteInitialized = true;

  loaderStatus.textContent = 'A PORTFOLIO IN MOTION — ROLLING CAMERA';
  slateTimer = setTimeout(() => dismissSlate(false), 650);

  renderBlendedFrame(0, true);
  initEditBay();

  // HERO GSAP SCRUBBING & STORY OVERLAYS
  const overlays = [
    { id: 'overlay-1', start: 0.01, end: 0.14 },
    { id: 'overlay-2', start: 0.19, end: 0.34 },
    { id: 'overlay-3', start: 0.42, end: 0.58 },
    { id: 'overlay-4', start: 0.65, end: 0.80 },
    { id: 'overlay-5', start: 0.85, end: 0.98 }
  ];

  function updateOverlays(progress) {
    overlays.forEach((item) => {
      const el = document.getElementById(item.id);
      if (!el) return;

      if (progress >= item.start && progress <= item.end) {
        const range = item.end - item.start;
        const localProgress = (progress - item.start) / range;

        let opacity = 0;
        if (localProgress < 0.25) {
          opacity = localProgress / 0.25;
        } else if (localProgress > 0.75) {
          opacity = (1 - localProgress) / 0.25;
        } else {
          opacity = 1;
        }

        el.style.opacity = opacity;
        el.style.transform = `translate3d(0, ${(1 - opacity) * 20}px, 0)`;
      } else {
        el.style.opacity = 0;
        el.style.transform = 'translate3d(0, 20px, 0)';
      }
    });
  }

  updateOverlays(0.05);

  let targetHeroProgress = 0;
  let lerpedHeroProgress = 0;
  let heroRafActive = false;

  function stepHeroScrub() {
    const diff = targetHeroProgress - lerpedHeroProgress;
    if (Math.abs(diff) < 0.0002) {
      lerpedHeroProgress = targetHeroProgress;
      heroRafActive = false;
    } else {
      lerpedHeroProgress += diff * 0.085;
      requestAnimationFrame(stepHeroScrub);
    }

    renderBlendedFrame(lerpedHeroProgress * (TOTAL_FRAMES - 1));
    updateOverlays(Math.max(0.05, lerpedHeroProgress));
    if (heroScrollCue) {
      heroScrollCue.style.opacity = lerpedHeroProgress > 0.03 ? '0' : '1';
    }
  }

  ScrollTrigger.create({
    trigger: '#hero',
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      targetHeroProgress = self.progress;
      if (!heroRafActive) {
        heroRafActive = true;
        requestAnimationFrame(stepHeroScrub);
      }
    }
  });

  // Pause/play ambient looping videos only when near the viewport to keep scrolling smooth
  const ambientVideos = document.querySelectorAll('.craft-video, .aspect-frame video');
  if ('IntersectionObserver' in window && ambientVideos.length) {
    const videoObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const vid = entry.target;
        if (entry.isIntersecting) {
          vid.play().catch(() => { });
        } else {
          vid.pause();
        }
      });
    }, { rootMargin: '250px 0px' });

    ambientVideos.forEach((vid) => {
      vid.pause();
      videoObserver.observe(vid);
    });
  }

  // SECTION 2: STICKY EXPLAINER IMAGE SWAPPING
  const explainerImages = [
    document.getElementById('exp-img-1'),
    document.getElementById('exp-img-2'),
    document.getElementById('exp-img-3'),
    document.getElementById('exp-img-4')
  ];
  const explainerPanels = document.querySelectorAll('.explainer-panel');

  function activateImage(index) {
    explainerImages.forEach((img, idx) => {
      img.classList.toggle('active', idx === index);
    });
  }

  explainerPanels.forEach((panel, i) => {
    ScrollTrigger.create({
      trigger: panel,
      start: 'top 60%',
      end: 'bottom 40%',
      onEnter: () => activateImage(i),
      onEnterBack: () => activateImage(i)
    });
  });

  // SECTION 3: HORIZONTAL POST-PRODUCTION RAIL
  const craftTrack = document.getElementById('craft-track');
  gsap.to(craftTrack, {
    xPercent: -75,
    ease: 'none',
    scrollTrigger: {
      trigger: '#craft-rail',
      pin: true,
      scrub: true,
      start: 'top top',
      end: '+=3200'
    }
  });

  // SECTION 4: PARALLAX STATEMENT
  gsap.to('#statement-bg', {
    yPercent: 20,
    ease: 'none',
    scrollTrigger: {
      trigger: '#statement',
      start: 'top bottom',
      end: 'bottom top',
      scrub: true
    }
  });

  // SECTION 5: REVERSE PARALLAX COLUMNS (Desktop 3-column grid only; disable on stacked mobile)
  const mm = gsap.matchMedia();
  mm.add('(min-width: 961px)', () => {
    gsap.to('#col-1, #col-3', {
      yPercent: -15,
      ease: 'none',
      scrollTrigger: {
        trigger: '#columns',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true
      }
    });

    gsap.to('#col-2', {
      yPercent: 15,
      ease: 'none',
      scrollTrigger: {
        trigger: '#columns',
        start: 'top bottom',
        end: 'bottom top',
        scrub: true
      }
    });
  });

  ScrollTrigger.refresh();
}

// ==========================================================================
// FILTERABLE WORK GALLERY + CINEMA LIGHTBOX MODAL
// ==========================================================================
const filterButtons = document.querySelectorAll('.filter-btn');
const workCards = document.querySelectorAll('.work-card');

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    workCards.forEach((card) => {
      const match = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('hidden', !match);
    });
    ScrollTrigger.refresh();
  });
});

const cinemaModal = document.getElementById('cinema-modal');
const modalVideo = document.getElementById('modal-video');
const modalMeta = document.getElementById('modal-meta');
const modalTitle = document.getElementById('modal-title');
const modalDesc = document.getElementById('modal-desc');
const modalClose = document.getElementById('modal-close');
const modalPlayToggle = document.getElementById('modal-play-toggle');
const modalBookBtn = document.getElementById('modal-book-btn');

function openCinemaModal(card) {
  const ds = card.dataset || card;
  modalMeta.textContent = ds.meta;
  modalTitle.textContent = ds.title;
  modalDesc.textContent = ds.desc;

  cinemaModal.classList.add('open');
  cinemaModal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  if (typeof lenis !== 'undefined' && lenis.stop) lenis.stop();

  modalVideo.style.display = 'block';
  modalVideo.src = ds.video;
  modalVideo.currentTime = 0;
  modalVideo.play().catch(() => { });
  modalPlayToggle.textContent = 'PAUSE REEL';
}

function closeCinemaModal() {
  cinemaModal.classList.remove('open');
  cinemaModal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (typeof lenis !== 'undefined' && lenis.start) lenis.start();
  modalVideo.pause();
  modalVideo.removeAttribute('src');
  modalVideo.load();
}

workCards.forEach((card) => {
  card.addEventListener('click', () => openCinemaModal(card));
});

modalPlayToggle.addEventListener('click', () => {
  if (modalVideo.paused) {
    modalVideo.play().catch(() => { });
    modalPlayToggle.textContent = 'PAUSE REEL';
  } else {
    modalVideo.pause();
    modalPlayToggle.textContent = 'PLAY REEL';
  }
});

modalVideo.addEventListener('play', () => { modalPlayToggle.textContent = 'PAUSE REEL'; });
modalVideo.addEventListener('pause', () => { modalPlayToggle.textContent = 'PLAY REEL'; });

modalClose.addEventListener('click', closeCinemaModal);
modalBookBtn.addEventListener('click', closeCinemaModal);
cinemaModal.addEventListener('click', (e) => {
  if (e.target === cinemaModal) closeCinemaModal();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && cinemaModal.classList.contains('open')) {
    closeCinemaModal();
  }
});

// ==========================================================================
// SECTION 6: BHVSH NLE EDIT BAY INTERACTION
// ==========================================================================
// EDIT BAY CLIPS: Change 'video' (videos/*.webm or .mp4) or 'thumb' (hero-frames/*.jpg) per stage
const bayClips = [
  {
    kicker: 'STAGE 01 // WEDDING FILMS',
    title: 'Wedding Highlight Cut',
    sup: '4K',
    role: 'Multi-Cam Sync & Vow Storytelling',
    format: '16:9 / 9:16',
    codec: '10-BIT PRORES',
    stage: 'STORY ASSEMBLY',
    fxLabel: 'LUT: KODAK_WARM',
    desc: 'Multi-camera ceremony sync, clean wireless lav dialogue, and emotional music swells shaped into timeless wedding films.',
    thumb: 'hero-frames/ezgif-frame-295.jpg',
    video: 'videos/ref-05-wedding-film.webm',
    meta: 'WEDDING FILM • 04:15 • KODAK WARM'
  },
  {
    kicker: 'STAGE 02 // COMMERCIAL & ACTION',
    title: 'Kinetic Speed Cut',
    sup: '60FPS',
    role: 'High-Impact Brand & Trail Pacing',
    format: '16:9 + REELS',
    codec: 'RED RAW / LOG',
    stage: 'RHYTHMIC CUT',
    fxLabel: 'OPTICAL_FLOW',
    desc: 'Cutting on motion with seamless speed curves and crisp impact foley so brand campaigns hook viewers in two seconds.',
    thumb: 'hero-frames/ezgif-frame-010.jpg',
    video: 'videos/ref-01-kinetic-action.webm',
    meta: 'COMMERCIAL • 01:10 • SPEED RAMPS'
  },
  {
    kicker: 'STAGE 03 // COLOR SCIENCE',
    title: 'Scopes & Color Grade',
    sup: '10-BIT',
    role: 'DaVinci Resolve Look Development',
    format: 'REC.709 / HDR',
    codec: 'DAVINCI WIDE',
    stage: 'COLOR MASTER',
    fxLabel: 'HALATION_35MM',
    desc: 'Balanced skin tones, RGB waveform verification, and custom 35mm film emulation curves tailored per project.',
    thumb: 'hero-frames/ezgif-frame-075.jpg',
    video: 'videos/ref-02-color-scopes.webm',
    meta: 'COLOR LAB • 10-BIT • REC.709'
  },
  {
    kicker: 'STAGE 04 // TACTILE TIMELINE',
    title: 'Sound & Foley Layering',
    sup: '-14 LUFS',
    role: 'Dialogue, Stems & SFX Architecture',
    format: 'STEREO / STEMS',
    codec: '48KHZ 24-BIT',
    stage: 'AUDIO MIX',
    fxLabel: 'SUB_FOLEY_BUS',
    desc: 'Clean dialogue EQ paired with subtle whooshes, room tone, and rhythmic percussion hits built for speakers and headphones.',
    thumb: 'hero-frames/ezgif-frame-155.jpg',
    video: 'videos/ref-03-tactile-edit.webm',
    meta: 'SOUND DESIGN • 48KHZ • -14 LUFS'
  },
  {
    kicker: 'STAGE 05 // YOUTUBE & DOCU',
    title: 'Retention Narrative',
    sup: 'DOCU',
    role: 'Long-Form Pacing & B-Roll Stacking',
    format: '16:9 4K UHD',
    codec: 'H.265 / PRORES',
    stage: 'FINE CUT',
    fxLabel: 'MOTION_CALLOUT',
    desc: 'Expressive J-cuts, visual pattern interrupts, and structured act pacing designed to hold audience retention past 60%.',
    thumb: 'hero-frames/ezgif-frame-225.jpg',
    video: 'videos/ref-06-youtube-docu.webm',
    meta: 'YOUTUBE DOCU • 14:28 • RETENTION CUT'
  },
  {
    kicker: 'STAGE 06 // CLOUD DELIVERY',
    title: 'Master Export & Review',
    sup: 'FINAL',
    role: 'Timecoded Client Review & Archive',
    format: '4K + VERTICAL',
    codec: 'PRORES + MP4',
    stage: 'FINAL SIGN-OFF',
    fxLabel: 'EXPORT_QUEUE',
    desc: 'Frame-accurate feedback rounds, clean SRT captions, separated audio stems, and 48–72h rapid final delivery.',
    thumb: 'hero-frames/ezgif-frame-300.jpg',
    video: 'videos/ref-04-studio-finish.webm',
    meta: 'FINAL DELIVERY • 4K MASTER + REELS'
  }
];

let bayInitialized = false;
function initEditBay() {
  const bayVideo = document.getElementById('bay-video');
  if (!bayVideo) return;

  if (bayInitialized) return;
  bayInitialized = true;

  const trackV2 = document.getElementById('bay-track-v2');
  const trackV1 = document.getElementById('bay-track-v1');
  const trackA1 = document.getElementById('bay-track-a1');
  const playhead = document.getElementById('bay-playhead');
  const timecodeEl = document.getElementById('bay-timecode');
  const timelineEl = document.getElementById('bay-timeline');

  const elIndex = document.getElementById('bay-clip-index');
  const elKicker = document.getElementById('bay-clip-kicker');
  const elTitle = document.getElementById('bay-clip-title');
  const elSup = document.getElementById('bay-clip-sup');
  const elRole = document.getElementById('bay-clip-role');
  const elFormat = document.getElementById('bay-clip-format');
  const elCodec = document.getElementById('bay-clip-codec');
  const elStage = document.getElementById('bay-clip-stage');
  const elDesc = document.getElementById('bay-clip-desc');
  const elCornerTl = document.getElementById('bay-corner-tl');
  const elCornerBr = document.getElementById('bay-corner-br');
  const btnPlay = document.getElementById('bay-play');
  const btnPrev = document.getElementById('bay-prev');
  const btnNext = document.getElementById('bay-next');
  const btnOpen = document.getElementById('bay-open-clip');

  let activeIdx = 0;
  let isPlaying = false;
  let manualLockUntil = 0;

  const pad2 = (n) => String(n).padStart(2, '0');
  function formatBayTimecode(progress) {
    const totalFrames = Math.round(progress * 40 * 24);
    const f = totalFrames % 24;
    const s = Math.floor(totalFrames / 24) % 60;
    const m = Math.floor(totalFrames / 1440) % 60;
    return `00:${pad2(m)}:${pad2(s)}:${pad2(f)}`;
  }

  function movePlayhead(progress) {
    const clamped = Math.max(0, Math.min(1, progress));
    const laneWidth = Math.max(200, timelineEl.clientWidth - 54);
    playhead.style.left = `${54 + laneWidth * clamped}px`;
    timecodeEl.textContent = formatBayTimecode(clamped);
  }

  function setBayActive(nextIdx, fromScroll = false) {
    activeIdx = (nextIdx + bayClips.length) % bayClips.length;
    const item = bayClips[activeIdx];

    elIndex.textContent = `${pad2(activeIdx + 1)} / ${pad2(bayClips.length)}`;
    elKicker.textContent = item.kicker;
    elTitle.textContent = item.title;
    elSup.textContent = item.sup;
    elRole.textContent = item.role;
    elFormat.textContent = item.format;
    elCodec.textContent = item.codec;
    elStage.textContent = item.stage;
    elDesc.textContent = item.desc;
    elCornerTl.textContent = `CLIP ${pad2(activeIdx + 1)} // 24 FPS`;
    elCornerBr.textContent = item.sup;

    bayVideo.poster = item.thumb;
    if (!bayVideo.src.endsWith(item.video)) {
      bayVideo.src = item.video;
    }
    if (isPlaying) {
      bayVideo.play().catch(() => { });
    } else {
      bayVideo.pause();
    }

    document.querySelectorAll('.bay-clip').forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.idx) === activeIdx);
    });

    if (!fromScroll) {
      manualLockUntil = Date.now() + 2500;
      movePlayhead((activeIdx + 0.5) / bayClips.length);
    }
  }

  function buildClipBtn(item, idx, laneType) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.idx = String(idx);
    btn.className = `bay-clip ${laneType === 'fx' ? 'bay-clip--fx' : laneType === 'audio' ? 'bay-clip--audio' : ''}`;
    btn.setAttribute('aria-label', `Load ${item.title}`);

    if (laneType === 'video') {
      const img = document.createElement('img');
      img.src = item.thumb;
      img.alt = item.title;
      img.loading = 'lazy';
      btn.appendChild(img);
    } else if (laneType === 'fx') {
      btn.textContent = item.fxLabel;
    }

    btn.addEventListener('mouseenter', () => setBayActive(idx));
    btn.addEventListener('focus', () => setBayActive(idx));
    btn.addEventListener('click', () => setBayActive(idx));
    return btn;
  }

  bayClips.forEach((item, idx) => {
    trackV2.appendChild(buildClipBtn(item, idx, 'fx'));
    trackV1.appendChild(buildClipBtn(item, idx, 'video'));
    trackA1.appendChild(buildClipBtn(item, idx, 'audio'));
  });

  function toggleBayPlay(forceState) {
    isPlaying = typeof forceState === 'boolean' ? forceState : !isPlaying;
    btnPlay.textContent = isPlaying ? 'Ⅱ' : '▶';
    btnPlay.setAttribute('aria-pressed', String(isPlaying));
    if (isPlaying) {
      bayVideo.play().catch(() => { });
    } else {
      bayVideo.pause();
    }
  }

  btnPlay.addEventListener('click', () => toggleBayPlay());
  btnPrev.addEventListener('click', () => setBayActive(activeIdx - 1));
  btnNext.addEventListener('click', () => setBayActive(activeIdx + 1));
  btnOpen.addEventListener('click', () => openCinemaModal(bayClips[activeIdx]));

  document.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    const rect = document.getElementById('grid').getBoundingClientRect();
    if (rect.bottom < 0 || rect.top > window.innerHeight) return;
    const key = e.key.toLowerCase();
    if (key === 'j') setBayActive(activeIdx - 1);
    if (key === 'k') toggleBayPlay();
    if (key === 'l') setBayActive(activeIdx + 1);
  });

  // Scroll-synced playhead across #grid
  ScrollTrigger.create({
    trigger: '#grid',
    start: 'top 75%',
    end: 'bottom 25%',
    onUpdate: (self) => {
      if (isPlaying || Date.now() < manualLockUntil) return;
      const p = self.progress;
      movePlayhead(p);
      const nextIdx = Math.min(bayClips.length - 1, Math.floor(p * bayClips.length));
      if (nextIdx !== activeIdx) {
        setBayActive(nextIdx, true);
      }
    }
  });

  window.addEventListener('resize', () => movePlayhead((activeIdx + 0.5) / bayClips.length));
  setBayActive(0, true);
  movePlayhead(0.08);
}

// ==========================================================================
// DRAGGABLE BEFORE/AFTER COLOR LAB + LUT SWITCHER
// ==========================================================================
const compareStage = document.getElementById('compare-stage');
const compareAfterImg = document.getElementById('compare-after-img');
const gradeBadge = document.getElementById('grade-badge');
const gradeButtons = document.querySelectorAll('.grade-card');
let isDraggingWipe = false;

function setWipePercent(pct) {
  const clamped = Math.max(2, Math.min(98, pct));
  compareStage.style.setProperty('--wipe-pos', `${clamped}%`);
  compareStage.setAttribute('aria-valuenow', String(Math.round(clamped)));
}

function updateWipeFromPointer(clientX) {
  const rect = compareStage.getBoundingClientRect();
  const pct = ((clientX - rect.left) / rect.width) * 100;
  setWipePercent(pct);
}

compareStage.addEventListener('pointerdown', (e) => {
  isDraggingWipe = true;
  compareStage.setPointerCapture(e.pointerId);
  updateWipeFromPointer(e.clientX);
});

compareStage.addEventListener('pointermove', (e) => {
  if (!isDraggingWipe) return;
  updateWipeFromPointer(e.clientX);
});

compareStage.addEventListener('pointerup', () => {
  isDraggingWipe = false;
});

compareStage.addEventListener('keydown', (e) => {
  const current = parseFloat(compareStage.getAttribute('aria-valuenow') || '52');
  if (e.key === 'ArrowLeft') setWipePercent(current - 4);
  if (e.key === 'ArrowRight') setWipePercent(current + 4);
});

gradeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    gradeButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    compareAfterImg.className = `compare-layer ${btn.dataset.lut}`;
    gradeBadge.textContent = btn.dataset.label;
  });
});

// ==========================================================================
// WEB AUDIO SOUND DESIGN A/B DEMO
// ==========================================================================
const audioRawBtn = document.getElementById('audio-raw-btn');
const audioMasterBtn = document.getElementById('audio-master-btn');
const audioStopBtn = document.getElementById('audio-stop-btn');
const waveformBars = document.getElementById('waveform-bars');

let audioCtx = null;
let activeAudioNodes = [];

function stopDemoAudio() {
  activeAudioNodes.forEach((node) => {
    try { node.stop(); } catch (_) { }
    try { node.disconnect(); } catch (_) { }
  });
  activeAudioNodes = [];
  audioRawBtn.classList.remove('active');
  audioMasterBtn.classList.remove('active');
  waveformBars.classList.remove('playing');
}

function playDemoAudio(mode) {
  stopDemoAudio();
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!audioCtx) audioCtx = new AudioContextClass();
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const now = audioCtx.currentTime;
  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.exponentialRampToValueAtTime(mode === 'master' ? 0.16 : 0.08, now + 0.25);
  masterGain.connect(audioCtx.destination);

  // Subtle atmospheric noise bed
  const bufferSize = audioCtx.sampleRate * 2;
  const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const output = noiseBuffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    output[i] = Math.random() * 2 - 1;
  }
  const whiteNoise = audioCtx.createBufferSource();
  whiteNoise.buffer = noiseBuffer;
  whiteNoise.loop = true;

  const filter = audioCtx.createBiquadFilter();
  if (mode === 'raw') {
    filter.type = 'bandpass';
    filter.frequency.value = 1800; // Thin camera mic character
    filter.Q.value = 2.4;
  } else {
    filter.type = 'lowpass';
    filter.frequency.value = 380; // Warm studio air & trail foley

    // Add warm cinema sub-pad chord
    [110, 164.81, 220].forEach((freq) => {
      const osc = audioCtx.createOscillator();
      const padGain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      padGain.gain.value = 0.08;
      osc.connect(padGain);
      padGain.connect(masterGain);
      osc.start();
      activeAudioNodes.push(osc);
    });
  }

  whiteNoise.connect(filter);
  filter.connect(masterGain);
  whiteNoise.start();
  activeAudioNodes.push(whiteNoise);

  waveformBars.classList.add('playing');
  (mode === 'raw' ? audioRawBtn : audioMasterBtn).classList.add('active');
}

audioRawBtn.addEventListener('click', () => playDemoAudio('raw'));
audioMasterBtn.addEventListener('click', () => playDemoAudio('master'));
audioStopBtn.addEventListener('click', stopDemoAudio);

// ==========================================================================
// INTERACTIVE QUOTE ESTIMATOR & BOOKING FORM
// ==========================================================================
const readoutType = document.getElementById('readout-type');
const readoutFormat = document.getElementById('readout-format');
const readoutEta = document.getElementById('readout-eta');
const readoutPrice = document.getElementById('readout-price');
const bookingForm = document.getElementById('booking-form');
const bookingName = document.getElementById('booking-name');
const bookingFootage = document.getElementById('booking-footage');
const bookingConfirmation = document.getElementById('booking-confirmation');

function getEstimatorState() {
  const activeType = document.querySelector('[data-group="type"] .choice-chip.active');
  const activeLen = document.querySelector('[data-group="length"] .choice-chip.active');
  const activeAddons = Array.from(document.querySelectorAll('[data-group="addons"] .choice-chip.active'));

  const base = parseInt(activeType?.dataset.base || '450', 10);
  const mult = parseFloat(activeLen?.dataset.mult || '1');
  const addonsSum = activeAddons.reduce((sum, el) => sum + parseInt(el.dataset.add || '0', 10), 0);
  const total = Math.round(base * mult + addonsSum);

  const typeLabel = activeType?.dataset.val || 'Wedding Edit';
  const lenLabel = activeLen?.dataset.val || '2–5 mins';
  const addonLabels = activeAddons.map((el) => el.dataset.addon);
  const isRush = addonLabels.some((lbl) => lbl.includes('Express'));
  const eta = isRush ? '24–48H RUSH' : '72H DELIVERY';

  return { typeLabel, lenLabel, addonLabels, total, eta };
}

function refreshEstimateUI() {
  const state = getEstimatorState();
  const addonsPart = state.addonLabels.length ? ` • ${state.addonLabels.join(' • ')}` : '';
  if (readoutType) readoutType.textContent = state.typeLabel;
  if (readoutFormat) readoutFormat.textContent = `${state.lenLabel}${addonsPart}`;
  if (readoutEta) readoutEta.textContent = state.eta;
  if (readoutPrice) readoutPrice.textContent = `FROM $${state.total}`;
}

// Single-select groups (type, length)
document.querySelectorAll('[data-group="type"] .choice-chip, [data-group="length"] .choice-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    chip.parentElement.querySelectorAll('.choice-chip').forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    refreshEstimateUI();
  });
});

// Multi-select group (addons)
document.querySelectorAll('[data-group="addons"] .choice-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    chip.classList.toggle('active');
    refreshEstimateUI();
  });
});

// Package CTA pre-fills estimator & scrolls to contact
document.querySelectorAll('.package-cta').forEach((btn) => {
  btn.addEventListener('click', () => {
    const targetType = btn.dataset.packageType;
    const targetLen = btn.dataset.packageLen;
    document.querySelectorAll('[data-group="type"] .choice-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.val === targetType);
    });
    document.querySelectorAll('[data-group="length"] .choice-chip').forEach((c) => {
      c.classList.toggle('active', c.dataset.val === targetLen);
    });
    refreshEstimateUI();
    lenis.scrollTo(document.getElementById('contact'));
  });
});

refreshEstimateUI();

function buildBriefMessage() {
  const state = getEstimatorState();
  const clientName = bookingName.value.trim() || 'Client';
  const footage = bookingFootage.value.trim();
  const addons = state.addonLabels.length ? state.addonLabels.join(', ') : 'None';
  return `Hi BHVSH! New Edit Brief from ${clientName}: Type: ${state.typeLabel} | Length: ${state.lenLabel} | Add-ons: ${addons} | Est: $${state.total} (${state.eta})${footage ? ` | Footage: ${footage}` : ''}`;
}

bookingForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const clientName = bookingName.value.trim();
  if (!clientName) return;
  const state = getEstimatorState();
  const text = encodeURIComponent(buildBriefMessage());
  // WHATSAPP STUDIO NUMBER: Update 919372690567 below if studio number changes
  window.open(`https://wa.me/919372690567?text=${text}`, '_blank', 'noopener');
  bookingConfirmation.textContent = `OPENING WHATSAPP FOR ${clientName.toUpperCase()} (${state.typeLabel.toUpperCase()} • EST. $${state.total}).`;
  bookingForm.reset();
});
