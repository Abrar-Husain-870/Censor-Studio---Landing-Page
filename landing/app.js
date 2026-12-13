/**
 * Centralized download source configuration.
 * All download CTAs read from this single config object.
 */
const DOWNLOAD_CONFIG = {
  url: './censor-studio.zip',
  syncMetaUrl: './.app-sync.json',
  filename: 'censor-studio.zip',
};

document.addEventListener('DOMContentLoaded', () => {
  const downloadButtons = document.querySelectorAll('[data-download-btn]');
  const downloadStatus = document.getElementById('download-status');
  const quickStartToggle = document.getElementById('quick-start-toggle');
  const quickStartDrawer = document.getElementById('quick-start-drawer');
  const docsLink = document.getElementById('docs-link');

  // Wire all download buttons to the centralized config
  downloadButtons.forEach((btn) => {
    btn.setAttribute('href', DOWNLOAD_CONFIG.url);
    btn.setAttribute('download', DOWNLOAD_CONFIG.filename);
  });

  function setQuickStartOpen(isOpen) {
    if (!quickStartToggle || !quickStartDrawer) return;
    quickStartToggle.setAttribute('aria-expanded', String(isOpen));
    quickStartDrawer.classList.toggle('is-open', isOpen);
    quickStartDrawer.setAttribute('aria-hidden', String(!isOpen));
    if ('inert' in quickStartDrawer) {
      quickStartDrawer.inert = !isOpen;
    }
    const caret = quickStartToggle.querySelector('.toggle-caret');
    if (caret) {
      caret.textContent = isOpen ? '▴' : '▾';
    }
  }

  // Verify the ZIP asset exists and bust browser cache using synced commit SHA
  async function verifyDownloadAsset() {
    if (window.location.protocol === 'file:') return;
    let resolvedUrl = DOWNLOAD_CONFIG.url;
    try {
      const metaRes = await fetch(DOWNLOAD_CONFIG.syncMetaUrl, { cache: 'no-store' });
      if (metaRes.ok) {
        const meta = await metaRes.json();
        if (meta && typeof meta.commit === 'string' && meta.commit.length >= 7) {
          resolvedUrl = `${DOWNLOAD_CONFIG.url}?v=${encodeURIComponent(meta.commit.slice(0, 7))}`;
          downloadButtons.forEach((btn) => {
            btn.setAttribute('href', resolvedUrl);
          });
        }
      }
    } catch {
      // Fall back to base DOWNLOAD_CONFIG.url
    }

    try {
      const response = await fetch(resolvedUrl, { method: 'HEAD', cache: 'no-store' });
      if (!response.ok) {
        markDownloadUnavailable();
      }
    } catch {
      markDownloadUnavailable();
    }
  }

  function markDownloadUnavailable() {
    downloadButtons.forEach((btn) => {
      btn.classList.add('is-disabled');
      btn.setAttribute('aria-disabled', 'true');
      btn.removeAttribute('href');
    });
    if (downloadStatus) {
      downloadStatus.textContent = 'Download currently unavailable. Missing censor-studio.zip package.';
      downloadStatus.hidden = false;
    }
  }

  downloadButtons.forEach((btn) => {
    btn.addEventListener('click', (event) => {
      if (btn.classList.contains('is-disabled')) {
        event.preventDefault();
        return;
      }
      setQuickStartOpen(true);
      if (downloadStatus) {
        downloadStatus.textContent = 'Starting download of censor-studio.zip — see Quick Start steps below.';
        downloadStatus.hidden = false;
      }
    });
  });

  if (quickStartToggle) {
    quickStartToggle.addEventListener('click', () => {
      const isOpen = quickStartToggle.getAttribute('aria-expanded') === 'true';
      setQuickStartOpen(!isOpen);
    });
  }

  if (docsLink) {
    docsLink.addEventListener('click', (event) => {
      event.preventDefault();
      document.getElementById('setup-guide')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  // Copy command buttons in Easy Local Setup Guide
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const text = btn.dataset.copy;
      if (!text) return;
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = 'Copied!';
        btn.classList.add('is-copied');
        setTimeout(() => {
          btn.textContent = 'Copy';
          btn.classList.remove('is-copied');
        }, 1600);
      } catch {
        btn.textContent = 'Select & Copy';
      }
    });
  });

  // Quick Start OS Tabs (Windows / macOS & Linux)
  const osTabs = document.querySelectorAll('[data-os]');
  const osPanels = document.querySelectorAll('[data-os-panel]');
  osTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.os;
      osTabs.forEach((item) => {
        const active = item.dataset.os === target;
        item.classList.toggle('is-active', active);
        item.setAttribute('aria-selected', String(active));
      });
      osPanels.forEach((panel) => {
        panel.hidden = panel.dataset.osPanel !== target;
      });
    });
  });

  // Mobile Menu Drawer
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileDrawer = document.getElementById('mobile-drawer');
  if (mobileMenuBtn && mobileDrawer) {
    mobileMenuBtn.addEventListener('click', () => {
      const isOpen = mobileMenuBtn.getAttribute('aria-expanded') === 'true';
      mobileMenuBtn.setAttribute('aria-expanded', String(!isOpen));
      mobileDrawer.hidden = isOpen;
    });

    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileMenuBtn.setAttribute('aria-expanded', 'false');
        mobileDrawer.hidden = true;
      });
    });
  }

  // FAQ Accordions
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    const panel = item.querySelector('.faq-panel');
    const icon = item.querySelector('.faq-icon');
    if (!trigger || !panel || !icon) return;

    trigger.addEventListener('click', () => {
      const currentlyOpen = item.classList.contains('is-open');

      // Close other rows for compact accordion behavior
      faqItems.forEach((other) => {
        other.classList.remove('is-open');
        const otherTrigger = other.querySelector('.faq-trigger');
        const otherPanel = other.querySelector('.faq-panel');
        const otherIcon = other.querySelector('.faq-icon');
        if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
        if (otherPanel) otherPanel.hidden = true;
        if (otherIcon) otherIcon.textContent = '+';
      });

      if (!currentlyOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
        icon.textContent = '−';
      }
    });
  });

  // Synced Hero Editor Video Preview
  const video = document.getElementById('preview-video');
  const mockupWrap = document.getElementById('mockup-wrap');
  const reflectCanvas = document.getElementById('reflection-canvas');
  const reflectCtx = reflectCanvas ? reflectCanvas.getContext('2d', { alpha: false }) : null;
  const ccEl = document.getElementById('preview-cc');
  const playBtn = document.getElementById('preview-play-btn');
  const muteBtn = document.getElementById('preview-mute-btn');
  const ccToggleBtn = document.getElementById('preview-cc-toggle');
  const prevBtn = document.getElementById('preview-prev-btn');
  const replayBtn = document.getElementById('preview-replay-btn');
  const nextBtn = document.getElementById('preview-next-btn');
  const scrubber = document.getElementById('preview-scrubber');
  const scrubberFill = document.getElementById('preview-scrubber-fill');
  const scrubberDot = document.getElementById('preview-scrubber-dot');
  const timeEl = document.getElementById('preview-time');
  const subTimeEl = document.getElementById('preview-sub-time');
  const timelinePlayhead = document.getElementById('timeline-playhead');
  const cueRows = Array.from(document.querySelectorAll('[data-cue-time]'));
  const sideCues = Array.from(document.querySelectorAll('.cue-item[data-cue-jump]'));
  const jumpControls = Array.from(document.querySelectorAll('[data-cue-jump]'));

  const SUBTITLE_CUES = [
    { start: 4.8, end: 6.8, before: 'Call my father.', flag: '', after: '', row: 0 },
    { start: 14.8, end: 16.0, before: 'Uncle be careful.', flag: '', after: '', row: 0 },
    { start: 16.0, end: 17.5, before: "If you didn't want this wedding to take place...", flag: '', after: '', row: 0 },
    { start: 17.5, end: 18.5, before: "...you could've intimated us earlier.", flag: '', after: '', row: 0 },
    { start: 18.5, end: 22.3, before: 'How can anyone call the groom home and call him an ', flag: 'asshole', after: '?', row: 0 },
    { start: 22.3, end: 25.5, before: 'Does my son look like an ', flag: 'asshole', after: '?', row: 1 },
    { start: 25.5, end: 27.0, before: 'Tell me.', flag: '', after: '', row: 1 },
    { start: 28.3, end: 30.8, before: "That's not what I meant.", flag: '', after: '', row: 1 },
    { start: 30.8, end: 33.5, before: 'You should check the meaning first.', flag: '', after: '', row: 2 },
    { start: 33.5, end: 35.0, before: 'It also means ', flag: 'stupid', after: '.', mild: true, row: 2 },
    { start: 35.0, end: 37.3, before: "That's what that Secretary meant.", flag: '', after: '', row: 2 },
    { start: 37.3, end: 38.8, before: 'He was just calling him ', flag: 'stupid', after: '.', mild: true, row: 2 },
    { start: 38.8, end: 40.0, before: 'But why call the groom ', flag: 'stupid', after: ' as well?', mild: true, row: 2 },
  ];

  let activeRowIndex = 0;
  let lastCueIdx = -2;
  let didInitialSeek = false;
  let lastFormattedTime = '';
  let lastProgressKey = '';
  let lastReflectionAt = 0;
  let syncRafId = 0;
  let isMockupVisible = true;

  function formatMmSs(sec) {
    const s = Math.max(0, Math.floor(sec));
    const mins = String(Math.floor(s / 60)).padStart(2, '0');
    const secs = String(s % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  function renderCue(cue) {
    if (!ccEl) return;
    if (!cue) {
      ccEl.classList.add('is-empty');
      ccEl.textContent = '\u00A0';
      return;
    }
    ccEl.classList.remove('is-empty');
    ccEl.textContent = '';
    ccEl.appendChild(document.createTextNode(cue.before));
    if (cue.flag) {
      const span = document.createElement('span');
      span.className = cue.mild ? 'cc-flag cc-flag--mild' : 'cc-flag';
      span.textContent = cue.flag;
      ccEl.appendChild(span);
    }
    if (cue.after) {
      ccEl.appendChild(document.createTextNode(cue.after));
    }
  }

  function setActiveRow(idx) {
    activeRowIndex = idx;
    cueRows.forEach((row, i) => {
      row.classList.toggle('row-active', i === idx);
    });
    sideCues.forEach((item, i) => {
      item.classList.toggle('is-active', i === idx);
    });
  }

  function updateFloorReflection(now, force) {
    if (!video || video.readyState < 2 || !reflectCtx || !reflectCanvas) return;
    if (!force && now - lastReflectionAt < 66) return;
    lastReflectionAt = now;
    reflectCtx.drawImage(video, 0, 0, reflectCanvas.width, reflectCanvas.height);
  }

  function syncVideoUI(forceReflection = false) {
    if (!video) return;
    const t = video.currentTime || 0;
    const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 39.4;
    const ratio = Math.min(1, Math.max(0, t / dur));
    const pct = ratio * 100;
    const progressKey = pct.toFixed(2);

    if (progressKey !== lastProgressKey || forceReflection) {
      lastProgressKey = progressKey;
      if (scrubberFill) scrubberFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
      if (scrubberDot) scrubberDot.style.left = `${progressKey}%`;
      if (timelinePlayhead) timelinePlayhead.style.left = `${progressKey}%`;
    }

    const formatted = formatMmSs(t);
    if (formatted !== lastFormattedTime || forceReflection) {
      lastFormattedTime = formatted;
      if (timeEl) timeEl.textContent = `${formatted} / ${formatMmSs(dur)}`;
      if (subTimeEl) subTimeEl.textContent = formatted;
    }

    const cueIdx = SUBTITLE_CUES.findIndex((c) => t >= c.start && t < c.end);
    if (cueIdx !== lastCueIdx) {
      lastCueIdx = cueIdx;
      if (cueIdx === -1) {
        renderCue(null);
      } else {
        const cue = SUBTITLE_CUES[cueIdx];
        renderCue(cue);
        setActiveRow(cue.row);
      }
    }
    updateFloorReflection(performance.now(), forceReflection);
  }

  function stopSyncLoop() {
    if (syncRafId) {
      cancelAnimationFrame(syncRafId);
      syncRafId = 0;
    }
  }

  function syncLoopTick() {
    syncRafId = 0;
    if (!video || video.paused || video.ended || document.hidden || !isMockupVisible) return;
    syncVideoUI(false);
    syncRafId = requestAnimationFrame(syncLoopTick);
  }

  function startSyncLoop() {
    if (syncRafId || !video || video.paused || video.ended || document.hidden || !isMockupVisible) return;
    syncRafId = requestAnimationFrame(syncLoopTick);
  }

  function jumpToRow(idx) {
    if (!video || cueRows.length === 0) return;
    const bounded = (idx + cueRows.length) % cueRows.length;
    const targetTime = parseFloat(cueRows[bounded].dataset.cueTime || '0');
    video.currentTime = targetTime;
    lastCueIdx = -2;
    syncVideoUI(true);
    if (video.paused) {
      video.play().catch(() => {});
    }
  }

  if (video) {
    video.muted = true;
    video.defaultMuted = true;

    const startAtDialogue = () => {
      if (!didInitialSeek && video.readyState >= 2 && video.seekable.length > 0) {
        didInitialSeek = true;
        video.currentTime = 14.8;
        syncVideoUI(true);
      }
      if (video.paused) {
        video.play().catch(() => {});
      }
    };

    video.addEventListener('loadeddata', startAtDialogue);
    video.addEventListener('canplay', startAtDialogue);
    video.addEventListener('seeked', () => syncVideoUI(true));

    if (video.readyState >= 2) {
      startAtDialogue();
    }

    if ('IntersectionObserver' in window && mockupWrap) {
      const visibilityObserver = new IntersectionObserver(
        (entries) => {
          isMockupVisible = Boolean(entries[0]?.isIntersecting);
          if (isMockupVisible) {
            syncVideoUI(true);
            startSyncLoop();
          } else {
            stopSyncLoop();
          }
        },
        { threshold: 0.05 }
      );
      visibilityObserver.observe(mockupWrap);
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopSyncLoop();
      } else {
        syncVideoUI(true);
        startSyncLoop();
      }
    });

    video.addEventListener('play', () => {
      if (playBtn) playBtn.textContent = '❚❚';
      syncVideoUI(true);
      startSyncLoop();
    });

    video.addEventListener('pause', () => {
      if (playBtn) playBtn.textContent = '▶';
      stopSyncLoop();
      syncVideoUI(true);
    });

    video.addEventListener('ended', () => {
      stopSyncLoop();
    });

    if (!video.paused) {
      startSyncLoop();
    }
  }

  if (playBtn && video) {
    playBtn.addEventListener('click', () => {
      if (video.paused) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
  }

  if (muteBtn && video) {
    muteBtn.addEventListener('click', () => {
      video.muted = !video.muted;
      muteBtn.textContent = video.muted ? '🔇' : '🔊';
    });
  }

  if (ccToggleBtn && ccEl) {
    ccToggleBtn.addEventListener('click', () => {
      ccEl.hidden = !ccEl.hidden;
      ccToggleBtn.classList.toggle('is-off', ccEl.hidden);
    });
  }

  if (scrubber && video) {
    scrubber.addEventListener('click', (event) => {
      const rect = scrubber.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      video.currentTime = ratio * (Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 39.4);
      lastCueIdx = -2;
      syncVideoUI();
    });
  }

  cueRows.forEach((row, idx) => {
    row.addEventListener('click', () => jumpToRow(idx));
  });

  jumpControls.forEach((item) => {
    item.addEventListener('click', () => {
      if (!video) return;
      const targetTime = parseFloat(item.dataset.cueJump || '0');
      const rowIdx = parseInt(item.dataset.rowIdx || '0', 10);
      video.currentTime = targetTime;
      lastCueIdx = -2;
      setActiveRow(rowIdx);
      syncVideoUI();
      if (video.paused) video.play().catch(() => {});
    });
  });

  if (prevBtn) prevBtn.addEventListener('click', () => jumpToRow(activeRowIndex - 1));
  if (replayBtn) replayBtn.addEventListener('click', () => jumpToRow(activeRowIndex));
  if (nextBtn) nextBtn.addEventListener('click', () => jumpToRow(activeRowIndex + 1));

  verifyDownloadAsset();
});

