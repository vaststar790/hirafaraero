/* HIRAFAR interaction layer. It is deliberately dependency-light: the only
   optional enhancement is the vendored Embla carousel on the fleet page. */
(() => {
  'use strict';

  const root = document.documentElement;
  const body = document.body;
  const state = window.HIRAFAR || {};
  const english = window.HIRAFAR_EN || {};
  const pageClass = [...body.classList].find((name) => name.indexOf('page-') === 0) || 'page-home';
  const originals = [];
  let cursorController = null;   // 页面内指针控制器（initCursor 返回；触屏/降低动态效果时为 null）
  let closeMenuIfOpen = null;    // 菜单与弹窗互斥：打开弹窗时收起已展开的抽屉菜单

  const fallbackCopy = {
    videoPlay: { zh: '播放影像', en: 'Play film' },
    videoPause: { zh: '暂停影像', en: 'Pause film' },
    videoLoading: { zh: '正在加载', en: 'Loading film' },
    videoCompatible: { zh: '兼容播放 · 原片画面，可暂停和继续。', en: 'Compatibility playback · Original film frames, with pause and resume.' },
    videoUnavailable: { zh: '影像暂时无法播放，您仍可浏览全部页面。可稍后重试。', en: 'The film is unavailable. You can still explore every page and retry later.' },
    menuClose: { zh: '关闭导航', en: 'Close menu' },
    menuOpen: { zh: '打开导航', en: 'Open menu' },
    close: { zh: '关闭', en: 'Close' },
    downloadSuccess: { zh: '咨询单已下载，信息没有发送到网络。', en: 'The enquiry form was downloaded. Your details were not sent online.' },
    fleetLabel: { zh: '海拉法产品系列', en: 'HIRAFAR model range' },
    previousModel: { zh: '上一个系列', en: 'Previous model' },
    nextModel: { zh: '下一个系列', en: 'Next model' },
    closeArtwork: { zh: '关闭完整作品', en: 'Close full artwork' },
  };

  const pageTitles = {
    'page-home': { zh: 'HIRAFAR 海拉法 — 飞得更高，抵达更远', en: 'HIRAFAR — Higher and farther' },
    'page-fleet': { zh: '产品机队 — HIRAFAR', en: 'Our fleet — HIRAFAR' },
    'page-technology': { zh: '先锋科技 — HIRAFAR', en: 'Technology — HIRAFAR' },
    'page-heritage': { zh: '集团故事 — HIRAFAR', en: 'Our story — HIRAFAR' },
  };

  const safeStorage = {
    get(key) {
      try { return localStorage.getItem(key); } catch { return null; }
    },
    set(key, value) {
      try { localStorage.setItem(key, value); } catch { /* private browsing can deny storage */ }
    },
  };

  function language() {
    return state.language === 'en' ? 'en' : 'zh';
  }

  function copy(key) {
    const item = fallbackCopy[key];
    if (item) return item[language()];
    return english[key] || key;
  }

  function captureOriginalCopy() {
    document.querySelectorAll('[data-i18n], [data-i18n-html], [data-i18n-placeholder]').forEach((element) => {
      originals.push({
        element,
        text: element.hasAttribute('data-i18n') ? element.textContent : null,
        html: element.hasAttribute('data-i18n-html') ? element.innerHTML : null,
        placeholder: element.hasAttribute('data-i18n-placeholder') ? element.getAttribute('placeholder') || '' : null,
      });
    });
  }

  function updateThemeOptions(select) {
    const labels = language() === 'en'
      ? { system: 'System', light: 'Light', dark: 'Dark' }
      : { system: '跟随系统', light: '浅色', dark: '深色' };
    [...select.options].forEach((option) => {
      if (labels[option.value]) option.textContent = labels[option.value];
    });
  }

  function renderLanguage() {
    const isEnglish = language() === 'en';
    root.lang = isEnglish ? 'en' : 'zh-CN';
    originals.forEach(({ element, text, html, placeholder }) => {
      const key = element.getAttribute('data-i18n') || element.getAttribute('data-i18n-html') || element.getAttribute('data-i18n-placeholder');
      if (element.hasAttribute('data-i18n')) {
        element.textContent = isEnglish && english[key] !== undefined ? english[key] : text;
      }
      if (element.hasAttribute('data-i18n-html')) {
        element.innerHTML = isEnglish && english[key] !== undefined ? english[key] : html;
      }
      if (element.hasAttribute('data-i18n-placeholder')) {
        element.setAttribute('placeholder', isEnglish && english[key] !== undefined ? english[key] : placeholder);
      }
    });

    const title = pageTitles[pageClass];
    if (title) document.title = isEnglish ? title.en : title.zh;
    document.querySelectorAll('[data-language-toggle]').forEach((button) => {
      button.textContent = '中 / English';
      button.setAttribute('aria-label', isEnglish ? 'Switch to Chinese' : '切换为英文');
    });
    document.querySelectorAll('.menu-toggle').forEach((button) => {
      const isOpen = button.getAttribute('aria-expanded') === 'true';
      button.setAttribute('aria-label', copy(isOpen ? 'menuClose' : 'menuOpen'));
    });
    document.querySelectorAll('.page-nav').forEach((nav) => nav.setAttribute('aria-label', isEnglish ? 'Main navigation' : '主导航'));
    document.querySelectorAll('.overlay-menu nav').forEach((nav) => nav.setAttribute('aria-label', isEnglish ? 'Expanded main navigation' : '展开的主导航'));
    document.querySelectorAll('.model-tabs').forEach((nav) => nav.setAttribute('aria-label', isEnglish ? 'Choose a model' : '切换产品系列'));
    document.querySelectorAll('[data-model-deck]').forEach((deck) => {
      deck.setAttribute('aria-label', isEnglish ? copy('fleetLabel') : '海拉法产品系列');
      deck.setAttribute('aria-roledescription', isEnglish ? 'carousel' : '轮播');
    });
    document.querySelectorAll('.lab-mark').forEach((mark) => {
      mark.alt = isEnglish ? 'HIRAFAR aerodynamics laboratory mark' : 'HIRAFAR 空气动力实验室标识';
    });
    document.querySelectorAll('[data-theme-select]').forEach((select) => {
      updateThemeOptions(select);
      select.value = state.theme || 'system';
      select.setAttribute('aria-label', isEnglish ? 'Colour mode' : '配色模式');
    });
    document.querySelectorAll('.dialog-close').forEach((button) => {
      button.setAttribute('aria-label', isEnglish ? 'Close' : '关闭');
    });
    document.querySelectorAll('[data-model-previous]').forEach((button) => {
      button.setAttribute('aria-label', copy('previousModel'));
    });
    document.querySelectorAll('[data-model-next]').forEach((button) => {
      button.setAttribute('aria-label', copy('nextModel'));
    });
    setVideoLabel();
    updateConsultationSelectOptions();
    if (window.HIRAFAR_ACTIVE_MODEL !== undefined) updateConsultationModel(window.HIRAFAR_ACTIVE_MODEL);
  }

  function resolvedTheme() {
    if (state.theme === 'dark' || state.theme === 'light') return state.theme;
    const media = state.systemDark || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)'));
    return media && media.matches ? 'dark' : 'light';
  }

  function applyTheme() {
    const resolved = resolvedTheme();
    root.dataset.theme = resolved;
    root.style.colorScheme = resolved;
    document.querySelectorAll('.brand-logo').forEach((logo) => {
      logo.src = resolved === 'dark' ? 'web-assets/hirafar-logo-white.webp' : 'web-assets/hirafar-logo-black.webp';
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = resolved === 'dark' ? '#080d14' : '#f0eee8';
    document.querySelectorAll('[data-theme-select]').forEach((select) => { select.value = state.theme || 'system'; });
  }

  function initPreferences() {
    if (!state.theme) state.theme = state.themeLocked ? 'dark' : 'system';
    if (!state.language) state.language = 'zh';
    if (!state.systemDark && window.matchMedia) state.systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    if (!state.reducedMotion && window.matchMedia) state.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    document.querySelectorAll('[data-language-toggle]').forEach((button) => {
      button?.addEventListener('click', () => {
        state.language = language() === 'en' ? 'zh' : 'en';
        safeStorage.set('hirafar-language', state.language);
        renderLanguage();
      });
    });
    // 2026-11-20：配色暂时锁定深色（策略见 theme-policy.js）。控件只隐藏、不移除 DOM，
    // 也不绑定切换/系统监听；恢复三模式只改策略文件，本段无需回滚。
    const locked = state.themeLocked === true;
    document.querySelectorAll('[data-theme-select]').forEach((select) => {
      if (locked) {
        select.hidden = true;
        select.disabled = true;
        select.tabIndex = -1;
        select.setAttribute('aria-hidden', 'true');
        return;
      }
      select.addEventListener('change', () => {
        state.theme = ['system', 'light', 'dark'].includes(select.value) ? select.value : 'system';
        safeStorage.set('hirafar-theme', state.theme);
        applyTheme();
      });
    });
    // ?theme=system 是保留的回退通道，此时仍需跟随系统变化（只是界面不暴露控件）
    if (!locked || state.theme === 'system') {
      const media = state.systemDark;
      const onSystemThemeChange = () => { if (state.theme === 'system') applyTheme(); };
      if (media && typeof media.addEventListener === 'function') media.addEventListener('change', onSystemThemeChange);
      else if (media && typeof media.addListener === 'function') media.addListener(onSystemThemeChange);
    }
    applyTheme();
  }

  function initMenu() {
    const button = document.querySelector('.menu-toggle');
    const menu = document.getElementById('overlay-menu');
    if (!button || !menu) return;
    let backdrop = null;
    let lastFocus = null;
    let focusTimer = 0;
    let hideTimer = 0;
    let priorOverflow = '';

    const close = (restoreFocus = true) => {
      window.clearTimeout(focusTimer);
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', copy('menuOpen'));
      menu.classList.remove('open');
      menu.setAttribute('aria-hidden', 'true');
      menu.inert = true;
      if (backdrop) {
        backdrop.classList.remove('is-open');
        hideTimer = window.setTimeout(() => { backdrop.hidden = true; }, state.reducedMotion?.matches ? 0 : 620);
      }
      body.style.overflow = priorOverflow;
      if (restoreFocus) (lastFocus && lastFocus !== body ? lastFocus : button).focus({ preventScroll: true });
    };
    const open = () => {
      // 取消上一轮关闭/聚焦任务，快速连点也不会被旧回调打断。
      window.clearTimeout(hideTimer);
      lastFocus = document.activeElement;
      priorOverflow = body.style.overflow;
      button.setAttribute('aria-expanded', 'true');
      button.setAttribute('aria-label', copy('menuClose'));
      menu.classList.add('open');
      menu.setAttribute('aria-hidden', 'false');
      menu.inert = false;
      if (!backdrop) {
        backdrop = document.createElement('div');
        backdrop.className = 'menu-backdrop';
        backdrop.setAttribute('aria-hidden', 'true');
        backdrop.addEventListener('click', () => close());
        body.appendChild(backdrop);
      }
      backdrop.hidden = false;
      requestAnimationFrame(() => {
        if (menu.classList.contains('open')) backdrop.classList.add('is-open');
      });
      body.style.overflow = 'hidden';
      const firstLink = menu.querySelector('a');
      if (firstLink) focusTimer = window.setTimeout(() => firstLink.focus({ preventScroll: true }), 30);
    };
    menu.inert = true;
    closeMenuIfOpen = () => {
      if (menu.classList.contains('open')) close(false);
    };
    button.addEventListener('click', () => (menu.classList.contains('open') ? close() : open()));
    menu.addEventListener('click', (event) => {
      if (event.target.closest('a')) close(false);
    });
    document.addEventListener('keydown', (event) => {
      if (!menu.classList.contains('open')) return;
      if (event.key === 'Escape') close();
      if (event.key === 'Tab') {
        // 菜单开启时键盘焦点留在实际可用控件中，不落入背后的页面。
        const controls = [button, ...menu.querySelectorAll('a,button,select,input,[tabindex="0"]')]
          .filter(element => !element.disabled && element.getClientRects().length);
        const position = controls.indexOf(document.activeElement);
        event.preventDefault();
        controls[(position + (event.shiftKey ? -1 : 1) + controls.length) % controls.length].focus();
      }
    });

    /* 2026-10-02：导航抽屉支持"滑动退出"（触屏）。
       使用 touch 事件系列并在 touchmove 中 preventDefault，确保拖动过程
       不被浏览器手势/滚动接管（此前 pointer 事件在真实 WebView 中被
       pointercancel 打断，导致只能缩进无法关闭）；拖动位移超过阈值松手
       即关闭，否则自动回弹；位移过大的拖动会抑制链接点击，防止误跳转。 */
    const coarse = window.matchMedia('(pointer:coarse)').matches;
    if (coarse) {
      let dragX = 0, dragY = 0, dragT0 = 0, dragging = false, suppressClick = false;
      const dragStart = (e) => {
        if (!menu.classList.contains('open')) return;
        const t = e.touches ? e.touches[0] : e;
        dragX = t.clientX; dragY = t.clientY; dragT0 = Date.now();
        dragging = true; suppressClick = false;
        menu.style.transition = 'none';
      };
      const dragMove = (e) => {
        if (!dragging) return;
        e.preventDefault(); // 阻止浏览器把手势当滚动/滑动处理
        const t = e.touches ? e.touches[0] : e;
        const d = t.clientX - dragX;
        if (d > 0) {
          menu.style.transform = 'translateX(' + d + 'px)';
          if (d > 10) suppressClick = true;
        }
      };
      const dragEnd = (e) => {
        if (!dragging) return;
        dragging = false;
        const t = e.changedTouches ? e.changedTouches[0] : e;
        const d = t.clientX - dragX;
        const dt = Date.now() - dragT0;
        menu.style.transition = '';
        menu.style.transform = '';
        if (d > 72 || (d > 34 && dt < 400)) {
          suppressClick = true;
          close(false);
        }
        window.setTimeout(() => { suppressClick = false; }, 80);
      };
      const dragCancel = () => {
        dragging = false;
        menu.style.transition = '';
        menu.style.transform = '';
        window.setTimeout(() => { suppressClick = false; }, 80);
      };
      menu.addEventListener('touchstart', dragStart, { passive: true });
      menu.addEventListener('touchmove', dragMove, { passive: false });
      menu.addEventListener('touchend', dragEnd, { passive: true });
      menu.addEventListener('touchcancel', dragCancel, { passive: true });
      menu.addEventListener('click', (event) => {
        if (suppressClick) {
          event.preventDefault();
          event.stopPropagation();
        }
      }, true);
    }
  }

  function setVideoLabel() {
    const video = document.querySelector('.home-film');
    const button = document.querySelector('[data-video-control]');
    if (!button) return;
    const loading = button.getAttribute('aria-busy') === 'true';
    const sequencePlaying = document.querySelector('[data-home-media]')?.dataset.playing === 'true';
    const playing = Boolean(video && !video.paused) || sequencePlaying;
    button.textContent = loading ? copy('videoLoading') : copy(playing ? 'videoPause' : 'videoPlay');
    button.setAttribute('aria-pressed', String(playing));
    const status = document.querySelector('[data-video-status]');
    if (status && !status.hidden) status.textContent = copy(status.dataset.message || 'videoUnavailable');
  }

  /* 首页全屏品牌视频 Hero：自动静音循环播放，支持桌面/手机双源、离屏暂停与本地兼容回退。 */
  function initVideo() {
    const frame = document.querySelector('[data-home-media]');
    if (!frame) return;
    const localFile = !/^https?:$/.test(location.protocol);
    const localQQ = localFile && /MQQBrowser|QQBrowser|TBS\//i.test(navigator.userAgent);
    const mobile = () => /Android|iPhone|iPad|MQQBrowser/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 0 && window.matchMedia?.('(pointer: coarse)')?.matches) || innerWidth <= 700;
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    let video = null;
    let sequence = null;
    let mediaPromise = null;
    let pending = false;
    let preferFrames = localQQ;
    let loadTimer = 0;
    let epoch = 0;
    let onScreen = !('IntersectionObserver' in window);
    let pageActive = true;
    let introReady = !document.querySelector('#intro');
    // 2026-12-03 第三次修复：**不再用任何客户端偏好阻断自动播放**。
    // 上一版把 navigator.connection.saveData 和 prefers-reduced-motion 当禁播开关，
    // 结果系统一关动画（Windows 关闭动画、ColorOS/省电模式、安卓开发者选项都会触发）
    // 电脑端就完全没有 <video>、手机端只剩一个「播放影像」按钮——用户看到的正是这个。
    // 现在只判断"页面该不该播"；真的被浏览器拦了，就等第一次触摸/点击/按键静默重试。
    let blocked = false;
    const allowed = () => pageActive && introReady && onScreen && !document.hidden;

    const loadMedia = () => {
      if (window.HIRAFAR_MEDIA) return Promise.resolve(window.HIRAFAR_MEDIA);
      if (!mediaPromise) mediaPromise = new Promise((resolve) => {
        const script = document.createElement('script');
        script.src = 'home-media.js';
        script.async = true;
        script.onload = () => resolve(window.HIRAFAR_MEDIA || null);
        script.onerror = () => resolve(null);
        document.head.appendChild(script);
      });
      return mediaPromise;
    };
    const releaseVideo = () => {
      clearTimeout(loadTimer);
      const old = video;
      video = null;
      if (old) { old.pause(); old.removeAttribute('src'); old.load(); old.remove(); }
    };
    const pause = () => {
      clearTimeout(loadTimer);
      sequence?.pause();
      video?.pause();
      frame.dataset.playing = 'false';
    };
    /* 兜底图标（2026-12-03 第三次修复）：平时完全不存在。
       只有浏览器**硬性拦截**（NotAllowedError）且 6 秒仍没播起来时，右下角才露一个很小的 ▶，
       点它等于补一次用户手势。主路径是"第一次触摸/点击/按键/滚动就静默重试"，不再要求用户找按钮。 */
    let fallback = null;
    let gestureBound = false;
    let gestureTimer = 0;
    const GESTURE_EVENTS = ['pointerdown', 'touchstart', 'keydown', 'click', 'wheel'];
    const hideFallback = () => { if (fallback) { fallback.remove(); fallback = null; } };
    const showFallback = () => {
      if (fallback) return;
      fallback = document.createElement('button');
      fallback.type = 'button';
      fallback.className = 'video-play-fallback';
      fallback.setAttribute('aria-label', copy('videoPlay'));
      fallback.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); kick(); });
      frame.appendChild(fallback);
    };
    const unbindGesture = () => {
      if (!gestureBound) return;
      gestureBound = false;
      window.clearTimeout(gestureTimer);
      GESTURE_EVENTS.forEach((type) => document.removeEventListener(type, kick));
      window.removeEventListener('pageshow', kick);
      window.removeEventListener('focus', kick);
      document.removeEventListener('visibilitychange', kick);
    };
    const kick = () => {
      if (document.hidden) return; // 切后台不算有效手势，等回前台再试
      unbindGesture();
      blocked = false;
      preferFrames = false;
      epoch++; // 作废手势之前挂起的 play 请求
      if (allowed()) void play();
    };
    const armGesture = () => {
      if (gestureBound) return;
      gestureBound = true;
      GESTURE_EVENTS.forEach((type) => document.addEventListener(type, kick, { passive: true }));
      window.addEventListener('pageshow', kick);
      window.addEventListener('focus', kick);
      document.addEventListener('visibilitychange', kick);
      gestureTimer = window.setTimeout(() => { if (blocked) showFallback(); }, 6000);
    };
    const createSequence = (media) => {
      if (!media?.frames?.length || !media.duration) return null;
      const image = document.createElement('img');
      image.className = 'home-sequence';
      image.alt = '';
      image.setAttribute('aria-hidden', 'true');
      let elapsed = 0, startedAt = 0, timer = 0, paint = 0, displayed = -1;
      let running = false;
      const ahead = new Image();
      ahead.decoding = 'async';
      const draw = () => {
        if (!running) return;
        const position = (elapsed + (performance.now() - startedAt) / 1000) % media.duration;
        let idx = 0;
        while (idx + 1 < media.frames.length && media.frames[idx + 1].time <= position) idx++;
        if (idx !== displayed) {
          displayed = idx;
          image.src = media.frames[idx].src;
          ahead.src = media.frames[(idx + 1) % media.frames.length].src;
          ahead.decode?.().catch(() => {});
        }
        const next = media.frames[idx + 1]?.time || media.duration;
        timer = setTimeout(() => { paint = requestAnimationFrame(draw); }, Math.max(4, (next - position) * 1000));
      };
      const stop = () => {
        if (running) elapsed = (elapsed + (performance.now() - startedAt) / 1000) % media.duration;
        running = false;
        clearTimeout(timer);
        cancelAnimationFrame(paint);
      };
      image.onerror = () => { stop(); image.remove(); frame.dataset.playing = 'false'; };
      frame.appendChild(image);
      return {
        play() { if (running) return; startedAt = performance.now(); running = true; frame.dataset.playing = 'true'; draw(); },
        pause: stop,
        destroy() { stop(); image.onerror = null; image.remove(); ahead.removeAttribute('src'); },
      };
    };
    const playFrames = async () => {
      preferFrames = true;
      const token = epoch;
      const media = await loadMedia();
      if (token !== epoch || !allowed()) return;
      if (!sequence) sequence = createSequence(media);
      if (sequence) { frame.dataset.mediaMode = 'frames'; sequence.play(); }
    };
    const fail = (current) => {
      if (current !== video) return;
      blocked = true;
      releaseVideo();
      // 解码 / 加载失败：继续走逐帧兼容序列（本地 QQ 等场景），避免整块退化成静止封面。
      if (allowed() && !preferFrames) { preferFrames = true; void playFrames(); }
      else armGesture();
    };
    const play = async () => {
      if (!allowed() || pending) return;
      if (sequence) { sequence.play(); return; }
      pending = true;
      const token = epoch;
      try {
        if (preferFrames) { await playFrames(); return; }
        if (!video) {
          const media = localFile && mobile() && localQQ ? await loadMedia() : null;
          if (token !== epoch || !allowed()) return;
          const current = document.createElement('video');
          video = current;
          current.className = 'home-film';
          current.muted = true;
          current.defaultMuted = true;
          current.loop = true;
          current.playsInline = true;
          current.preload = 'none';
          for (const attr of ['muted', 'playsinline', 'webkit-playsinline', 'x5-playsinline', 'autoplay']) current.setAttribute(attr, '');
          // 微信 X5 / QQ 内核：声明使用页面内联播放器，避免被系统原生全屏播放器接管
          //（真机"黑屏/比例不对"常见于 X5 把背景 video 提成原生播放器层）。
          current.setAttribute('x5-video-player-type', 'h5-page');
          current.setAttribute('x5-video-orientation', 'portrait');
          current.setAttribute('aria-hidden', 'true');
          current.poster = frame.querySelector('.home-poster')?.src || '';
          current.addEventListener('error', () => fail(current));
          current.addEventListener('pause', () => { if (video === current) frame.dataset.playing = 'false'; });
          current.addEventListener('playing', () => { if (video === current && allowed()) frame.dataset.playing = 'true'; });
          current.addEventListener('loadeddata', () => { if (video === current) clearTimeout(loadTimer); });
          current.src = media?.mp4 || (mobile() ? 'videos/hero-mobile.mp4' : 'videos/hero.mp4');
          frame.appendChild(current);
          frame.dataset.mediaMode = 'video';
        }
        const current = video;
        if (current.readyState < 2) {
          clearTimeout(loadTimer);
          loadTimer = setTimeout(() => fail(current), 12000);
        }
        try {
          await current.play();
          if (current === video && allowed()) { frame.dataset.playing = 'true'; hideFallback(); }
          else current.pause();
        } catch (error) {
          if (current !== video || error.name === 'AbortError') return;
          if (error.name === 'NotAllowedError') {
            // 浏览器硬拦自动播放：不弹按钮、也不悄悄去加载 600KB+ 的逐帧兼容数据；
            // 只等用户下一次触摸/点击/按键（微信则等 WeixinJSBridgeReady）静默重试。
            blocked = true;
            releaseVideo();
            armGesture();
          } else if (allowed()) fail(current);
        }
      } finally { if (token === epoch) pending = false; }
    };
    const reconcile = () => {
      if (allowed()) { void play(); return; }
      pause();
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        onScreen = entries.some((entry) => entry.isIntersecting);
        reconcile();
      }).observe(frame);
    }
    document.addEventListener('hirafar:intro-ready', () => { introReady = true; reconcile(); }, { once: true });
    document.addEventListener('visibilitychange', reconcile);
    state.reducedMotion?.addEventListener?.('change', reconcile);
    connection?.addEventListener?.('change', reconcile);
    window.addEventListener('pagehide', () => {
      pageActive = false;
      epoch++;
      pending = false;
      pause();
      releaseVideo();
      sequence?.destroy();
      sequence = null;
      unbindGesture();
      hideFallback();
    });
    window.addEventListener('pageshow', () => { pageActive = true; reconcile(); });
    // 片头事件异常（已经 done 过 / 脚本顺序异常）时兜底，避免永远等不到 intro-ready 而黑屏。
    window.setTimeout(() => { if (!introReady) { introReady = true; reconcile(); } }, 4200);
    // 微信 X5/XWeb：桥就绪后再静默踢一次；部分版本只在这之后才允许静音自动播放。
    if (/MicroMessenger/i.test(navigator.userAgent)) {
      const bridgeKick = () => {
        try {
          if (window.WeixinJSBridge) window.WeixinJSBridge.invoke('getNetworkType', {}, kick);
          else kick();
        } catch { kick(); }
      };
      if (window.WeixinJSBridge) bridgeKick();
      else document.addEventListener('WeixinJSBridgeReady', bridgeKick, { once: true });
    }
    // 常驻轻量手势重试：不依赖"先失败再布防"。用户一碰屏幕，若画面停在封面就立即补播。
    let retryAt = 0;
    const retryOnGesture = () => {
      const now = performance.now();
      if (now - retryAt < 500 || document.hidden || !allowed()) return;
      if (!video || !video.paused) return;
      retryAt = now;
      const retry = video.play();
      if (retry && typeof retry.catch === 'function') {
        retry.catch((error) => { if (error?.name === 'NotAllowedError') armGesture(); });
      }
    };
    document.addEventListener('pointerdown', retryOnGesture, { passive: true });
    document.addEventListener('touchstart', retryOnGesture, { passive: true });
    document.addEventListener('keydown', retryOnGesture);
    reconcile();
  }

  function initFleet() {
    const deck = document.querySelector('[data-model-deck]');
    if (!deck) return;
    const viewport = deck.querySelector('.model-viewport') || deck;
    const track = deck.querySelector('.model-track');
    const panels = [...deck.querySelectorAll('[data-model-panel]')];
    const tabs = [...document.querySelectorAll('[data-model-tab]')];
    const previous = document.querySelector('[data-model-previous]');
    const next = document.querySelector('[data-model-next]');
    const status = document.querySelector('.gallery-status');
    if (!track || !panels.length) return;
    let index = Math.max(0, Math.min(panels.length - 1, Number(new URLSearchParams(location.search).get('model')) || 0));
    let carousel = null;
    let requestedIndex = index;
    let scrollFrame = 0;
    let slideWidth = 0;
    let resizeFrame = 0;
    const setSlideWidth = () => {
      const width = deck.clientWidth;
      if (!width || width === slideWidth) return false;
      slideWidth = width;
      track.style.setProperty('--slide-width', `${width}px`);
      return true;
    };
    setSlideWidth();

    const wrap = (value) => (value + panels.length) % panels.length;
    const setActive = (nextIndex, moveFallback = true) => {
      index = wrap(nextIndex);
      requestedIndex = index;
      panels.forEach((panel, panelIndex) => {
        const active = panelIndex === index;
        panel.classList.toggle('is-active', active);
        panel.setAttribute('aria-hidden', String(!active));
        panel.inert = !active;
        const image = panel.querySelector('img');
        if (image && active) image.loading = 'eager';
      });
      tabs.forEach((tab, tabIndex) => {
        const active = tabIndex === index;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-pressed', String(active));
      });
      if (status) status.textContent = `${String(index + 1).padStart(2, '0')} / ${String(panels.length).padStart(2, '0')}`;
      // 降级布局已经隐藏非活动面板，不能再平移整条轨道，否则后续车型会出屏。
      if (!carousel && moveFallback) track.style.transform = 'none';
    };
    const goTo = (target) => {
      const targetIndex = wrap(target);
      if (carousel) {
        requestedIndex = targetIndex;
        cancelAnimationFrame(scrollFrame);
        // 同一帧内的连点只执行最终目标，避免积累多圈位移；保留原来的阻尼曲线。
        scrollFrame = requestAnimationFrame(() => carousel.scrollTo(requestedIndex));
      } else setActive(targetIndex);
    };
    const nextModel = () => goTo(requestedIndex + 1);
    const previousModel = () => goTo(requestedIndex - 1);

    panels.forEach((panel) => { panel.setAttribute('role', 'group'); });
    deck.setAttribute('aria-label', copy('fleetLabel'));
    if (previous) {
      previous.setAttribute('aria-label', copy('previousModel'));
      previous.addEventListener('click', previousModel);
    }
    if (next) {
      next.setAttribute('aria-label', copy('nextModel'));
      next.addEventListener('click', nextModel);
    }
    tabs.forEach((tab, tabIndex) => {
      tab.addEventListener('click', () => goTo(tabIndex));
    });
    deck.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft') { event.preventDefault(); previousModel(); }
      if (event.key === 'ArrowRight') { event.preventDefault(); nextModel(); }
    });
    const resize = () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        // 只由一个观察器管理横向尺寸；手机地址栏收缩不会重置正在进行的转场。
        if (setSlideWidth()) carousel?.reInit();
      });
    };
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(deck);
    else window.addEventListener('resize', resize, { passive: true });

    if (typeof window.EmblaCarousel === 'function') {
      try {
        carousel = window.EmblaCarousel(viewport, {
          align: 'start',
          containScroll: false,
          duration: state.reducedMotion && state.reducedMotion.matches ? 0 : 34,
          loop: true,
          skipSnaps: false,
          watchResize: false,
          startIndex: index,
        });
        deck.classList.add('carousel-ready');
        carousel.on('select', () => setActive(carousel.selectedScrollSnap(), false));
        carousel.on('reInit', () => setActive(carousel.selectedScrollSnap(), false));
        setActive(carousel.selectedScrollSnap(), false);
      } catch (error) {
        carousel = null;
      }
    }
    if (!carousel) {
      track.classList.add('fallback');
      setActive(index);
      let pointer = null;
      deck.addEventListener('pointerdown', (event) => {
        if (event.target.closest('button,a,input,select')) return;
        pointer = { id: event.pointerId, x: event.clientX, moved: false };
        deck.setPointerCapture?.(event.pointerId);
      });
      deck.addEventListener('pointermove', (event) => {
        if (!pointer || event.pointerId !== pointer.id) return;
        if (Math.abs(event.clientX - pointer.x) > 8) pointer.moved = true;
      });
      deck.addEventListener('pointerup', (event) => {
        if (!pointer || event.pointerId !== pointer.id) return;
        const delta = event.clientX - pointer.x;
        if (Math.abs(delta) > 48) delta < 0 ? nextModel() : previousModel();
        pointer = null;
      });
      deck.addEventListener('pointercancel', () => { pointer = null; });
    }
    // 空闲时解码相邻车型；不改变图片、不阻塞按键响应，避免首切出现空白帧。
    const warmAdjacent = () => {
      [wrap(index - 1), wrap(index + 1)].forEach(value => {
        const image = panels[value].querySelector('img');
        if (image) { image.loading = 'eager'; image.decode?.().catch(() => {}); }
      });
    };
    if ('requestIdleCallback' in window) requestIdleCallback(warmAdjacent, { timeout: 1200 });
    else window.setTimeout(warmAdjacent, 200);
    carousel?.on('settle', warmAdjacent);
    state.reducedMotion?.addEventListener?.('change', () => carousel?.reInit({ duration: state.reducedMotion.matches ? 0 : 34 }));
  }

  function closeDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    cursorController?.resume();
  }

  function openDialog(dialog) {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else dialog.setAttribute('open', '');
    // 对话框进入浏览器顶层后，再把指针压到它上面；老内核此时交还系统指针
    cursorController?.suspend();
  }

  const modelNames = {
    '': { zh: '全系礼宾咨询 · 顾问协助匹配车型', en: 'Full fleet concierge · Advisor recommendation' },
    '军舰鸟™ FREGATA': { zh: '军舰鸟™ FREGATA', en: 'FREGATA™ Executive flight' },
    '星空™ STAR SKY': { zh: '星空™ STAR SKY', en: 'STAR SKY™ Beyond the night' },
    '城市™ CITY': { zh: '城市™ CITY', en: 'CITY™ Above the everyday' },
    '隼™ FALCON': { zh: '隼™ FALCON', en: 'FALCON™ Classic presence' },
  };

  function updateConsultationModel(rawModel) {
    const model = document.querySelector('.dialog-model');
    if (!model) return;
    const key = rawModel || '';
    const translation = modelNames[key];
    model.textContent = translation ? translation[language()] : key;
  }

  function updateConsultationSelectOptions() {
    const select = document.querySelector('#enquiry-form select[name="model"]');
    if (!select) return;
    const lang = language();
    [...select.options].forEach((option) => {
      const translation = modelNames[option.value];
      if (translation) option.textContent = translation[lang];
    });
  }

  function initConsultation() {
    const dialog = document.getElementById('consultation-dialog');
    const form = document.getElementById('enquiry-form');
    if (!dialog || !form) return;
    const status = dialog.querySelector('.form-status');
    const modelSelect = form.elements.model || null;
    let currentModel = document.querySelector('[data-model]')?.dataset.model || '';
    window.HIRAFAR_ACTIVE_MODEL = currentModel;
    updateConsultationSelectOptions();
    if (modelSelect) modelSelect.value = currentModel;
    updateConsultationModel(currentModel);

    if (modelSelect) {
      modelSelect.addEventListener('change', () => {
        currentModel = modelSelect.value || '';
        window.HIRAFAR_ACTIVE_MODEL = currentModel;
        updateConsultationModel(currentModel);
      });
    }

    document.querySelectorAll('.consultation-trigger').forEach((button) => {
      button.addEventListener('click', () => {
        closeMenuIfOpen?.();
        currentModel = button.dataset.model || '';
        window.HIRAFAR_ACTIVE_MODEL = currentModel;
        if (modelSelect) modelSelect.value = currentModel;
        updateConsultationModel(currentModel);
        if (status) status.textContent = '';
        openDialog(dialog);
        window.setTimeout(() => form.elements.name?.focus(), 40);
      });
    });
    dialog.querySelectorAll('.dialog-close').forEach((button) => button.addEventListener('click', () => closeDialog(dialog)));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog(dialog);
    });
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      const selectedModel = modelSelect ? String(data.get('model') ?? currentModel) : currentModel;
      currentModel = selectedModel;
      const modelLabel = modelNames[selectedModel]?.[language()] || selectedModel || modelNames[''][language()];
      const name = String(data.get('name') || '').trim();
      const email = String(data.get('email') || '').trim();
      const lines = language() === 'en'
        ? ['HIRAFAR enquiry', `Model: ${modelLabel}`, `Name: ${name}`, `Email: ${email}`]
        : ['HIRAFAR 专属咨询单', `车型：${modelLabel}`, `称呼：${name}`, `邮箱：${email}`];
      const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = language() === 'en' ? 'HIRAFAR-enquiry.txt' : 'HIRAFAR-咨询单.txt';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      if (status) status.textContent = copy('downloadSuccess');
    });
  }


  /* 开场：纯雾状浮现（2026-11，pixel2motion v8）
     时间轴：0–reveal 由 #intro-logo 整锁的 CSS 关键帧完成（淡入 + 上浮收拢 + 收焦；
     源文件 logo-motion/motion.css，经 sync-motion.cjs 同步进 styles.css）。
     reveal 到点后只做一件事：给 intro 加 .done，标志与背景按 --intro-fade 交叉淡出，
     露出页面。**不再有飞向 header logo 的动效**（用户要求删掉）。
     时长从 .intro 上的 CSS 令牌读取（--intro-reveal / --intro-fade），
     改节奏只改令牌，CSS 与 JS 自动一致；减少动态效果或离开页面时直接收尾。 */
  function initIntro() {
    const intro = document.getElementById('intro');
    if (!intro) return;
    const logo = intro.querySelector('.intro-logo');
    const ready = () => document.dispatchEvent(new Event('hirafar:intro-ready'));
    if (state.reducedMotion?.matches || !logo) { intro.classList.add('done'); ready(); return; }
    const introStyle = getComputedStyle(intro);
    const durationOf = (name, fallback) => {
      const value = parseFloat(introStyle.getPropertyValue(name));
      return Number.isFinite(value) && value >= 0 ? value : fallback;
    };
    const revealMs = durationOf('--intro-reveal', 2700);
    const fadeMs = durationOf('--intro-fade', 760);
    const finish = () => {
      intro.classList.add('done');
      ready();
    };
    // 揭示结束即交叉淡出：标志先化开、背景随后退净，再由 CSS 收掉整层。
    const revealTimer = setTimeout(finish, revealMs);
    const cleanupTimer = setTimeout(() => { logo.style.willChange = 'auto'; }, revealMs + fadeMs + 80);
    intro.addEventListener('transitionend', event => {
      if (event.target === intro && event.propertyName === 'visibility') logo.style.willChange = 'auto';
    });
    window.addEventListener('pagehide', () => {
      clearTimeout(revealTimer);
      clearTimeout(cleanupTimer);
      finish();
    }, { once: true });
  }

  /* 页面内滚动演示指示器（2026-09-30）
     需求：隐藏浏览器原生滚动条后，用页面内的细轨 + 金色光点演示滚动进度，
     视觉上是一段"页面内动画演示"而非系统滚动条；集团故事页同样生效。
     实现：动态注入 .scroll-demo（样式在 styles.css 中维护），
     滚动/窗口变化时用 requestAnimationFrame 对进度做 lerp 缓动（丝滑不跳变）；
     页面不足一屏（不可滚动）时淡出隐藏；系统"减少动态效果"时不创建。
     2026-10-06：恢复创建（用户要求保留软件内滑块，只删系统原生滚动条）。 */
  function initScrollDemo() {
    if (state.reducedMotion.matches) return;
    const demo = document.createElement('div');
    demo.className = 'scroll-demo';
    demo.setAttribute('aria-hidden', 'true');
    demo.appendChild(document.createElement('i'));
    body.appendChild(demo);
    let target = 0;   // 目标进度 0..1（scrollTop / 可滚动高度）
    let current = 0;  // 当前展示进度（缓动逼近 target）
    let raf = 0;
    const measure = () => {
      const html = document.documentElement;
      const max = html.scrollHeight - html.clientHeight;
      target = max > 0 ? Math.min(1, Math.max(0, html.scrollTop / max)) : 0;
      demo.classList.toggle('is-ready', max > 0);
      return max > 0;
    };
    const tick = () => {
      current += (target - current) * 0.12;             // 缓动系数：跟手但丝滑
      if (Math.abs(target - current) < 0.0015) current = target;
      const h = demo.offsetHeight;
      demo.firstElementChild.style.transform = `translateY(${(current * h).toFixed(2)}px)`;
      demo.style.setProperty('--p', String(current));
      raf = Math.abs(target - current) > 0.0015
        ? requestAnimationFrame(tick)
        : 0;
    };
    const sync = () => {
      if (!measure()) { raf && cancelAnimationFrame(raf); raf = 0; return; }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync, { passive: true });
    document.addEventListener('readystatechange', () => {
      if (document.readyState === 'complete') sync();
    });
    sync();
  }

  /* 页面内精密指针（2026-11-20）
     需求：像劳斯莱斯官网那样的页面内鼠标指针，造型另做（样式见 styles.css）；
     并且「完全不会露馅」——点击、翻页、打开表单的任何瞬间都不许露出系统箭头。
     造型（2026-11-20 最终版）：黄金比例圆角矩形（高 16px、宽 = 高 × 1.618）。
           首版"刻度 + 中心点"像瞄准镜、二版"圆环"跟劳斯莱斯一模一样、三版方形框、
           四版悬停自转、五版抽长成尺——前五版全部否掉。
           最终按用户选择：**悬停只等比放大 + 内透光，不做任何位移/旋转/拉长**。
           矩形中心即点击点，位置每帧 lerp 0.2 阻尼跟随。
     不漏馅的三道保险：
       1) 指针位置存进 sessionStorage，站内翻页后新页面**立刻**接管，
          不再出现「新页面等第一次移动才接管」时的那段系统箭头；
       2) 指针用 popover 进入浏览器顶层（top layer），模态 <dialog> 之上仍是指针，
          不必再为表单交还系统鼠标（老内核没有 popover 时才退回旧行为）；
       3) 指针移出窗口/窗口失焦只让环淡出、保留 has-cursor，并在 pointerdown 时
          先按事件坐标补画再按下，既不会露箭头，也不会出现「没有光标」。
     闸门（任一不满足就完全不接管，系统指针照旧）：精细指针 + 可悬停、
       未开启「减少动态效果」、支持 PointerEvent、非 ?cursor=off。
     性能：只在移动时跑 rAF，环收敛到 0.08px 内自动停表；每帧只写 1 个 transform，
           不读布局；滚动与尺寸变化时不做任何事。 */
  function initCursor() {
    if (new URLSearchParams(location.search).get('cursor') === 'off' ||
      !window.matchMedia || !('PointerEvent' in window)) {
      root.classList.remove('has-cursor');   // preferences.js 可能已在首帧前接管，这里交还
      return null;
    }
    const fine = window.matchMedia('(pointer: fine) and (hover: hover)');
    const reduced = state.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)');
    const targets = 'a,button,select,summary,label,input,textarea,[role="button"]';
    const LERP = 0.2;      // 位置阻尼：每帧向指针靠拢的比例
    const SETTLE = 0.08;   // 收敛阈值（px），达到即停 rAF

    const MEMORY = 'hirafar-cursor';   // 站内翻页记住指针位置（sessionStorage，仅本标签页）
    const MEMORY_TTL = 30000;          // 超过 30 秒的位置不再可信（中途可能离开过页面）

    const el = document.createElement('div');
    el.className = 'site-cursor';
    el.setAttribute('aria-hidden', 'true');
    // 顶层弹层：模态 <dialog> 在浏览器 top layer，普通 z-index 压不过它；
    // 把指针也放进顶层，对话框内就仍是指针，不需要交还系统鼠标。
    const topLayer = typeof el.showPopover === 'function';
    if (topLayer) el.setAttribute('popover', 'manual');
    const lag = document.createElement('div');
    lag.className = 'site-cursor-lag';
    // 只有一个「环」：环心就是点击点（有刻度和中心点就会变成准星，别再加回去）
    const reticle = document.createElement('div');
    reticle.className = 'site-cursor-reticle';
    lag.appendChild(reticle);
    el.appendChild(lag);
    body.appendChild(el);

    let modal = false;    // 仅老内核（无 popover）使用：对话框期间交还系统指针
    let fresh = true;     // 下一次移动需要瞬移对齐（刚进页面/刚回窗口/刚恢复）
    let seen = false;     // 是否拿到过指针位置
    let x = 0, y = 0;     // 指针位置（矩形中心）
    let lagX = 0, lagY = 0;
    let raf = 0;

    const enabled = () => !modal && !reduced.matches && fine.matches;
    const paintLag = () => { lag.style.transform = 'translate3d(' + lagX + 'px,' + lagY + 'px,0)'; };
    const rest = () => { fresh = false; lagX = x; lagY = y; paintLag(); };

    const tick = () => {
      raf = 0;
      const dx = x - lagX;
      const dy = y - lagY;
      const speed = Math.sqrt(dx * dx + dy * dy);
      if (speed < SETTLE) { lagX = x; lagY = y; }
      else { lagX += dx * LERP; lagY += dy * LERP; }
      lag.style.transform = 'translate3d(' + lagX.toFixed(2) + 'px,' + lagY.toFixed(2) + 'px,0)';
      if (speed >= SETTLE) raf = requestAnimationFrame(tick);
    };
    const schedule = () => { if (!raf && enabled()) raf = requestAnimationFrame(tick); };

    const classify = (node) => {
      const element = node instanceof Element ? node : null;
      el.classList.toggle('is-target', Boolean(element && element.closest(targets)));
    };

    // 位置记忆：站内翻页后新页面立刻接管，系统指针不再闪那一下
    const store = (() => {
      try { sessionStorage.getItem(MEMORY); return sessionStorage; }
      catch (error) { try { localStorage.getItem(MEMORY); return localStorage; } catch (inner) { return null; } }
    })();
    const writeMemory = () => {
      if (!store || !seen) return;   // 还没拿到过位置（如纯键盘操作）就不写，免得记住 (0,0)
      try {
        store.setItem(MEMORY, JSON.stringify({ x: x, y: y, t: Date.now() }));
      } catch (error) { /* 隐私模式等场景写不进去就退回旧行为 */ }
    };
    const readMemory = () => {
      if (!store) return null;
      try {
        const saved = JSON.parse(store.getItem(MEMORY) || 'null');
        if (!saved || typeof saved.x !== 'number' || typeof saved.y !== 'number') return null;
        if (!(Date.now() - saved.t < MEMORY_TTL)) return null;
        if (saved.x < 0 || saved.y < 0 || saved.x > innerWidth || saved.y > innerHeight) return null;
        return saved;
      } catch (error) { return null; }
    };

    // 重新压到顶层：showModal() 会把已展开的弹层收起，所以每次对话框打开后再压一次
    let raised = false;
    const raise = () => {
      if (!topLayer) return;
      if (raised) {
        try { el.hidePopover(); } catch (error) { /* 已被浏览器收起 */ }
        raised = false;
      }
      try { el.showPopover(); raised = true; } catch (error) { /* 不支持就当普通 fixed 层用 */ }
    };

    const takeOver = () => {
      rest();
      root.classList.add('has-cursor');
      el.classList.add('is-visible');
      raise();
    };

    // 环淡出但继续接管：系统指针绝不因此露出来（只是暂时看不见指针）
    const yieldPointer = () => {
      fresh = true;
      el.classList.remove('is-visible', 'is-press');
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
    };

    const activate = () => {
      if (!enabled()) {
        root.classList.remove('has-cursor');
        yieldPointer();
        return;
      }
      if (!seen) {
        const saved = readMemory();
        if (!saved) return;   // 首次进站且无记忆：等第一次移动再接管，避免画出错位的光标
        seen = true;
        x = saved.x; y = saved.y;
      }
      takeOver();
      classify(document.elementFromPoint(x, y));
    };

    // 对话框：顶层模式下只需重新压到最上；老内核退化为模态内使用系统指针
    const suspend = () => {
      if (topLayer) { raise(); return; }
      modal = true;
      activate();
    };
    const resume = () => {
      if (topLayer) return;
      modal = false;
      activate();
    };

    document.addEventListener('pointermove', (event) => {
      seen = true;
      x = event.clientX; y = event.clientY;
      // 降低动态效果/老内核模态期间只记位置不绘制，恢复时落在指针当下所在处
      if (!enabled()) { fresh = true; return; }
      if (fresh || !root.classList.contains('has-cursor')) {
        takeOver();
      } else if (!el.classList.contains('is-visible')) {
        el.classList.add('is-visible');
        raise();
      }
      schedule();
    }, { passive: true });
    document.addEventListener('pointerover', (event) => { if (enabled()) classify(event.target); }, { passive: true });
    document.addEventListener('pointerdown', (event) => {
      if (!enabled()) return;
      if (!el.classList.contains('is-visible')) {
        // 失焦/离窗后没移动就直接点击：先按事件坐标补画，再进入按压态
        seen = true;
        x = event.clientX; y = event.clientY;
        takeOver();
        classify(event.target);
      }
      el.classList.add('is-press');
      writeMemory();
    }, { passive: true });
    document.addEventListener('pointerup', () => el.classList.remove('is-press'), { passive: true });
    document.addEventListener('pointercancel', () => el.classList.remove('is-press'), { passive: true });
    document.addEventListener('pointerout', (event) => { if (!event.relatedTarget) yieldPointer(); }, { passive: true });
    window.addEventListener('blur', yieldPointer);
    document.addEventListener('visibilitychange', () => { if (document.hidden) yieldPointer(); });
    window.addEventListener('pagehide', writeMemory);   // 键盘/回车触发的跳转也能记住位置
    // 顶层对话框：Esc 原生关闭也要恢复（close 不冒泡，用捕获阶段兜住）
    document.addEventListener('close', () => { if (modal) resume(); }, true);
    const onMedia = (media, sync) => {
      if (!media) return;
      if (typeof media.addEventListener === 'function') media.addEventListener('change', sync);
      else if (typeof media.addListener === 'function') media.addListener(sync);
    };
    onMedia(fine, activate);
    onMedia(reduced, activate);

    activate();   // 有上一次的位置就立刻接管（翻页不再闪系统指针）
    return { suspend, resume, save: writeMemory };
  }

  /* 双层跨页丝滑翻页（2026-12）：
     优先依赖原生 CSS @view-transition；在本地 file:// 或不支持 MPA View Transitions
     的内核上，仅让 <main> 做极轻 220ms 溶解退场（顶栏静止、无厚重黑幕遮罩）。 */
  function createNavigator() {
    let leaving = false;
    window.addEventListener('pageshow', () => {
      leaving = false;
      body.classList.remove('is-leaving');
    });
    return (href) => {
      if (!href || leaving) return;
      cursorController?.save?.();
      const targetUrl = new URL(href, location.href);
      if (targetUrl.origin === location.origin && targetUrl.pathname === location.pathname && !targetUrl.search && targetUrl.hash) {
        return;
      }
      const hasNativeMpaVt = 'onpagereveal' in window && /^https?:$/.test(location.protocol);
      if (hasNativeMpaVt || state.reducedMotion?.matches) {
        location.href = targetUrl.href;
        return;
      }
      leaving = true;
      body.classList.add('is-leaving');
      window.setTimeout(() => { location.href = targetUrl.href; }, 210);
    };
  }

  function initPageTransitions(navigateTo) {
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const raw = link.getAttribute('href') || '';
      if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) return;
      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin || url.href === location.href) return;
      event.preventDefault();
      navigateTo(url.href);
    });
  }

  /* 指针点击后不再把焦点留在链接/按钮上（2026-12-03）
     用户反馈：点几乎任何可点元素，外面都会出现一圈白色焦点框。
     页面 CSS 已在 styles.css 里把 :focus / :focus-visible 的 outline 全压成 !important；
     仍出现说明焦点框来自浏览器配置或扩展（本机 Edge/Chrome 实测已无框），
     所以再加一层保险：指针点击结束后把焦点交还 body，这类焦点框就没有可依附的状态。
     约束：
       · 只处理真实指针点击（event.detail > 0）；键盘 Enter 触发的 click 是 0，不动。
       · 只碰 a / button / [role=button] / summary，输入类控件（select / input / textarea）要保留焦点。
       · 只在「点完焦点仍停在被点元素」时清理；弹层/对话框已经接管焦点的不打扰。 */
  function initPointerFocus() {
    document.addEventListener('click', (event) => {
      if (!event.detail) return;
      const target = event.target instanceof Element
        ? event.target.closest('a[href], button, [role="button"], summary')
        : null;
      if (!target) return;
      window.setTimeout(() => {
        if (document.activeElement === target) target.blur();
      }, 0);
    }, true);
  }

  /* 滚动入场浮现 + GPU 低开销轻视差（首页、科技页、故事页均保持浏览器原生滚动手感） */
  function initScrollMotion() {
    const items = [...document.querySelectorAll('.reveal-item')];
    if (items.length) {
      if ('IntersectionObserver' in window && !state.reducedMotion?.matches) {
        const io = new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-revealed');
            io.unobserve(entry.target);
          });
        }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
        items.forEach((el) => io.observe(el));
      } else {
        items.forEach((el) => el.classList.add('is-revealed'));
      }
    }

    if (state.reducedMotion?.matches) return;
    const homeMediaFrame = document.querySelector('.home-media-frame');
    const parallaxHeroes = [...document.querySelectorAll('[data-parallax-hero]')];
    if (!homeMediaFrame && !parallaxHeroes.length) return;

    let raf = 0;
    const update = () => {
      raf = 0;
      if (homeMediaFrame) {
        const shift = Math.min(96, Math.max(0, window.scrollY * 0.16));
        homeMediaFrame.style.setProperty('--hero-shift', `${shift.toFixed(1)}px`);
      }
      if (parallaxHeroes.length) {
        const vh = window.innerHeight || 900;
        parallaxHeroes.forEach((hero) => {
          const r = hero.getBoundingClientRect();
          if (r.bottom < -40 || r.top > vh + 40) return;
          const progress = ((r.top + r.height * 0.5) / vh) - 0.5;
          const clamped = Math.max(-0.5, Math.min(0.5, progress));
          hero.style.setProperty('--parallax', clamped.toFixed(3));
        });
      }
    };
    const requestUpdate = () => { if (!raf) raf = requestAnimationFrame(update); };
    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    update();
  }

  /* 左右滑动切换页面（2026-10-02）
     页面顺序：index → fleet → technology → heritage（与导航一致）。
     触屏/鼠标水平滑动超过阈值且水平主导时进入相邻页面。 */
  function initSwipeNav(navigateTo) {
    const pages = ['index.html', 'fleet.html', 'technology.html', 'heritage.html'];
    let currentName = location.pathname.split('/').pop() || 'index.html';
    currentName = currentName.split('?')[0].split('#')[0];
    const idx = pages.indexOf(currentName);
    if (idx < 0) return;

    let sx = 0, sy = 0, tracking = false;

    const isInteractable = (e) => {
      const target = e.target;
      if (!(target instanceof Element)) return true;
      return !!target.closest(
        'a, button, select, input, textarea, dialog, .overlay-menu, .model-track, ' +
        '.carousel, .menu-toggle, .model-selectors, .consultation-trigger, ' +
        '.dialog-close, .page-nav, .home-explore, .fleet-copy, .hero-chapters'
      );
    };

    const pointOf = (e) => {
      if (e.touches && e.touches.length) return { x: e.touches[0].clientX, y: e.touches[0].clientY };
      if (e.changedTouches && e.changedTouches.length) return { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
      return { x: e.clientX, y: e.clientY };
    };

    const start = (e) => {
      if (isInteractable(e)) return;
      const p = pointOf(e);
      sx = p.x; sy = p.y; tracking = true;
    };

    const end = (e) => {
      if (!tracking) return;
      tracking = false;
      const p = pointOf(e);
      const dx = p.x - sx, dy = p.y - sy;
      // 水平主导 + 足够位移才视为换页手势
      if (Math.abs(dx) < 64 || Math.abs(dx) <= Math.abs(dy) * 1.35) return;
      const dir = dx < 0 ? 1 : -1; // 左滑=下一页，右滑=上一页
      const target = pages[idx + dir];
      if (!target) return;
      if (typeof navigateTo === 'function') navigateTo(target);
      else location.href = target;
    };

    document.addEventListener('pointerdown', start, { passive: true });
    document.addEventListener('pointerup', end, { passive: true });
    // 部分 WebView / 旧 iOS 对 pointer 事件支持不全时的触屏兜底
    document.addEventListener('touchstart', start, { passive: true });
    document.addEventListener('touchend', end, { passive: true });
  }

  /* 机队页移动端"查看详情"开合（2026-10-02）
     仅手机端：产品图铺满全屏，详情收进"查看详情"按钮，点击展开全屏磨砂
     详情面板（含型号/介绍/定位特质/预约顾问），再点按钮或面板外区域收起。
     桌面端保持左侧常驻详情排版，本函数不绑定。 */
  function initFleetDetail() {
    if (window.innerWidth > 700) return;
    document.querySelectorAll('.fleet-detail-trigger').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const screen = btn.closest('.fleet-screen');
        if (screen) screen.classList.toggle('is-detail-open');
      });
    });
    document.querySelectorAll('.fleet-screen').forEach((screen) => {
      screen.addEventListener('click', (e) => {
        if (screen.classList.contains('is-detail-open') &&
            !e.target.closest('.fleet-copy') && !e.target.closest('.fleet-detail-trigger')) {
          screen.classList.remove('is-detail-open');
        }
      });
    });
  }

  /* 首页 4 车画廊直达机队对应车型屏 */
  function initFleetJumpLinks() {
    document.querySelectorAll('[data-fleet-jump]').forEach((link) => {
      link.addEventListener('click', () => {
        const model = link.dataset.fleetJump;
        if (!model) return;
        try { sessionStorage.setItem('hirafar-fleet-target', model); } catch { /* 忽略隐私模式 */ }
      });
    });
  }

  /* 首页交互式展厅目录（2026-12 二期重构）：
     - 桌面端悬停/聚焦即交叉淡入切换右侧 16:9 实车展台与底部字幕，一次只聚焦一辆车；
     - 触屏无 hover：点车型行只切预览、不跳转（已选中行也不跳），进入由「品鉴车型」/展台大图承担；
     - 不替换 img.src，只切 .is-active，避免切图闪烁并复用原生 renderLanguage 双语。 */
  function initHomeFleetShowroom() {
    const rootEl = document.querySelector('.home-showroom');
    if (!rootEl) return;
    const triggers = [...rootEl.querySelectorAll('[data-showroom-trigger]')];
    const photos = [...rootEl.querySelectorAll('[data-showroom-photo]')];
    const captions = [...rootEl.querySelectorAll('[data-showroom-caption]')];
    const stageLink = rootEl.querySelector('[data-showroom-stage-link]');
    if (!triggers.length) return;

    let activeModel = triggers[0].dataset.showroomTrigger;
    const canHover = () => window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth > 860;

    // 触屏切换预览后，若展台可见面积不足 60%，滚到固定 header 下方
    const revealStage = () => {
      const stage = rootEl.querySelector('.showroom-stage');
      if (!stage) return;
      const head = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--head')) || 76;
      const rect = stage.getBoundingClientRect();
      // 可见面积按固定 header 下沿起算；只按视口顶算会把被 header 盖住的上半截当成可见。
      const visible = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, head));
      if (rect.height && visible / rect.height >= 0.6) return;
      window.scrollTo({
        top: Math.max(0, window.scrollY + rect.top - head - 12),
        behavior: state.reducedMotion?.matches ? 'auto' : 'smooth'
      });
    };

    const activate = (model) => {
      if (!model || model === activeModel) return;
      activeModel = model;
      triggers.forEach((el) => {
        const on = el.dataset.showroomTrigger === model;
        el.classList.toggle('is-active', on);
        el.setAttribute('aria-current', on ? 'true' : 'false');
      });
      photos.forEach((img) => img.classList.toggle('is-active', img.dataset.showroomPhoto === model));
      captions.forEach((cap) => cap.classList.toggle('is-active', cap.dataset.showroomCaption === model));
      if (stageLink) stageLink.dataset.fleetJump = model;
    };

    if (stageLink) {
      stageLink.dataset.fleetJump = activeModel;
      stageLink.addEventListener('click', () => {
        try { sessionStorage.setItem('hirafar-fleet-target', activeModel); } catch { /* 忽略隐私模式 */ }
      });
    }

    triggers.forEach((el) => {
      const model = el.dataset.showroomTrigger;
      el.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'mouse' && canHover()) activate(model);
      });
      el.addEventListener('focus', () => {
        let focusVisible = true;
        try { focusVisible = el.matches(':focus-visible'); } catch { /* 老内核回退为键盘聚焦 */ }
        if (focusVisible) activate(model);
      });
      el.addEventListener('click', (e) => {
        const pointerTap = e.detail > 0 || e.pointerType === 'touch' || e.pointerType === 'pen';
        if (!canHover() && pointerTap) {
          e.preventDefault();                       // 列表只负责预览，绝不跳转
          activate(model);
          revealStage();
          return;
        }
        try { sessionStorage.setItem('hirafar-fleet-target', model); } catch { /* 忽略隐私模式 */ }
      });
    });
  }

  /* 机队页整屏方向触发翻页引擎 + 可点击节点指示器（2026-12-03 重写）
     旧实现是"自由累加滚轮 + 停顿 260ms 后按过半距离回弹吸附"，体感拖沓、容易停在半屏；
     现改为「方向触发 · 固定时长缓出」的整屏翻页：
     - 停靠点统一为 4 个车型屏 + 页面最底部「继续探索」导览带，共 5 个；
     - 桌面端（精细指针且未开启减少动态效果）接管滚轮/触控板与键盘：一次手势只翻一屏，
       680ms 五次方缓出（easeOutQuint）沉稳落位，严禁过冲回弹；
     - 动画期间加锁，落位后 180ms 冷却，并识别触控板惯性尾波——一次长滑动不会连跳两三屏；
     - 动画开始即同步右侧圆点、is-inview 与 hirafar:fleet-change，文字与导航反馈零延迟；
     - 停在第 5 位时 4 个圆点全部取消高亮，.fleet-dots 柔化到 0.42（见 styles.css）；
     - 手机端与 prefers-reduced-motion 交给原生强制整屏吸附（styles.css 的 scroll-snap）。 */
  function initFleetDots() {
    const screens = [...document.querySelectorAll('.fleet-screen')];
    if (!screens.length) return;
    const footer = document.querySelector('.fleet-continue');
    const labels = ['01', '02', '03', '04'];
    const host = document.createElement('nav');
    host.className = 'fleet-dots';
    host.setAttribute('aria-label', language() === 'en' ? 'Fleet models' : '车型快捷节点');
    const buttons = screens.map((_, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', labels[i] || String(i + 1));
      const span = document.createElement('span');
      span.textContent = labels[i] || String(i + 1);
      const dot = document.createElement('i');
      btn.append(span, dot);
      host.appendChild(btn);
      return btn;
    });
    body.appendChild(host);

    const fineDesktop = !!(window.matchMedia && window.matchMedia('(pointer: fine) and (hover: hover)').matches) &&
      window.innerWidth > 700 && !state.reducedMotion?.matches;
    const DURATION = 680;      // 单次翻页基础时长：起手即时响应、末段沉稳落位
    const STEP_THROTTLE = 95;  // 连续滚动步进最小间隔：允许快速连滚跨多页，同时防止高频触控板单帧连跳
    const COOLDOWN = 120;      // 落位后的最小静默期（仅防余波回弹）
    const TAIL_GAP = 110;      // 触控板余韵的采样间隔上限
    const TAIL_RATIO = 1.15;   // 幅度仍在衰减 => 上一次手势的余波
    const FLICK_RATIO = 1.45;  // 明显二次发力峰值
    const FLICK_MIN = 28;

    let stops = [];
    let activeStop = -1;
    let targetStop = 0;
    let animRaf = 0;
    let animating = false;
    let settleTimer = 0;
    let settleUntil = 0;
    let cooldownUntil = 0;
    let lastStepTs = 0;
    let lastWheelTs = 0;
    let lastAbsDy = 0;
    let lastWheelDir = 0;
    let microDy = 0;
    let microTs = 0;

    const stamp = () => performance.now();
    const getMaxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

    // 停靠点：4 个车型屏 + 页面最底部导览带（存在 .fleet-continue 时才是 5 个）
    const getStopOffsets = () => {
      const max = getMaxScroll();
      const list = screens.map((screen) => Math.min(max, screen.offsetTop));
      if (footer) list.push(max);
      return list;
    };

    stops = getStopOffsets();

    const clampIdx = (idx) => Math.max(0, Math.min(stops.length - 1, idx));

    const applyActiveStop = (idx) => {
      const safe = clampIdx(idx);
      const changed = safe !== activeStop;
      const atFooter = safe >= screens.length;
      activeStop = safe;
      buttons.forEach((btn, n) => {
        const on = !atFooter && n === safe;
        btn.classList.toggle('is-on', on);
        btn.setAttribute('aria-current', on ? 'true' : 'false');
      });
      host.classList.toggle('is-footer', atFooter);
      screens.forEach((screen, n) => {
        screen.classList.toggle('is-inview', n === safe);
        // 切走的屏自动收起手机端已展开的详情面板，避免切回时遮挡画面
        if (n !== safe) screen.classList.remove('is-detail-open');
      });
      if (!changed) return;
      const focus = Math.min(safe, screens.length - 1);
      document.dispatchEvent(new CustomEvent('hirafar:fleet-change', {
        detail: { index: focus, screen: screens[focus], atFooter },
      }));
    };

    const updateVisibility = () => {
      const vh = window.innerHeight || 900;
      screens.forEach((screen) => {
        const rect = screen.getBoundingClientRect();
        const visible = Math.max(0, Math.min(rect.bottom, vh) - Math.max(rect.top, 0));
        const ratio = visible / Math.max(1, Math.min(rect.height, vh));
        screen.classList.toggle('is-visible', ratio >= 0.15);
      });
      // 缓动途中不回读 scrollY，避免圆点跟着中间态抖动
      if (animating || stamp() < settleUntil) return;
      const y = window.scrollY;
      let best = 0;
      let bestDist = Infinity;
      stops.forEach((top, i) => {
        const d = Math.abs(y - top);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      applyActiveStop(best);
      targetStop = best;
    };

    const stopAnim = () => {
      if (animRaf) { cancelAnimationFrame(animRaf); animRaf = 0; }
      window.clearTimeout(settleTimer);
      settleTimer = 0;
      animating = false;
      settleUntil = 0;
    };

    const jumpTo = (y) => { window.scrollTo(0, y); };

    // 五次方缓出：前段顺滑推进、最后 250ms 沉稳落位，绝不过冲回弹
    const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);

    const animateTo = (destY, duration = DURATION) => {
      const from = window.scrollY;
      const delta = destY - from;
      if (!delta) {
        jumpTo(destY);
        cooldownUntil = stamp() + COOLDOWN;
        updateVisibility();
        return;
      }
      animating = true;
      const t0 = stamp();
      const step = (now) => {
        const t = Math.min(1, (now - t0) / duration);
        jumpTo(from + delta * easeOutQuint(t));
        if (t < 1) { animRaf = requestAnimationFrame(step); return; }
        animRaf = 0;
        animating = false;
        jumpTo(destY);
        cooldownUntil = stamp() + COOLDOWN;
        updateVisibility();
      };
      animRaf = requestAnimationFrame(step);
    };

    // 统一跳转入口：instant 用于首屏直达，其余走整屏缓动；支持动画途中平滑重定向跨多页
    const scrollToStop = (idx, instant = false) => {
      stops = getStopOffsets();
      const target = clampIdx(idx);
      const destY = stops[target];
      const vh = window.innerHeight || 900;
      const spanScreens = Math.abs(destY - window.scrollY) / Math.max(1, vh);
      const duration = Math.min(860, Math.round(DURATION + Math.max(0, spanScreens - 1) * 60));
      targetStop = target;
      stopAnim();
      microDy = 0;
      applyActiveStop(target);
      if (instant || state.reducedMotion?.matches) {
        jumpTo(destY);
        updateVisibility();
        return;
      }
      if (!fineDesktop) {
        // 手机端/触屏：原生平滑滚动 + 强制吸附，避免脚本插值打断 WebView 的滚动手感
        animating = true;
        settleUntil = stamp() + 560;
        window.scrollTo({ top: destY, behavior: 'smooth' });
        settleTimer = window.setTimeout(() => {
          animating = false;
          updateVisibility();
        }, 560);
        return;
      }
      animateTo(destY, duration);
    };

    buttons.forEach((btn, i) => btn.addEventListener('click', () => scrollToStop(i)));

    // 2026-12-03 真机回归：触屏端不再挂原生 scroll-snap。
    // 旧实现给手机 html 写 scroll-snap-type:y mandatory + 每屏 scroll-snap-stop:always，
    // 真机上"轻滑一小段"会被整屏吸附吞掉（模拟器实测 60/160px 慢滑后位移仍为 0），
    // 表现为"翻不动、卡屏"。桌面精细指针本来由本函数的 wheel 引擎接管，这里统一清成 none。
    // 触屏端改为自由滚动：圆点/is-inview 由 scroll 事件回算，点圆点仍 smooth 滚到对应屏。
    document.documentElement.style.scrollSnapType = 'none';

    if (fineDesktop) {
      body.classList.add('has-custom-snap');
      window.addEventListener('wheel', (event) => {
        if (event.ctrlKey || event.defaultPrevented) return;
        if (body.style.overflow === 'hidden') return;
        if (document.querySelector('dialog[open]')) return;
        if (document.getElementById('overlay-menu')?.classList.contains('open')) return;
        event.preventDefault();

        let dy = event.deltaY;
        if (event.deltaMode === 1) dy *= 36;
        else if (event.deltaMode === 2) dy *= window.innerHeight || 900;

        // 过滤微小抖动；亚阈值增量短时累加，兼容小步长触控板（否则整页会僵住不翻）
        let abs = Math.abs(dy);
        if (abs < 6) {
          const t0 = stamp();
          if (t0 - microTs > 220) microDy = 0;
          microTs = t0;
          microDy += dy;
          if (Math.abs(microDy) < 6) return;
          dy = microDy;
          microDy = 0;
          abs = Math.abs(dy);
        }

        const t = stamp();
        const dir = dy > 0 ? 1 : -1;
        const sameDir = dir === lastWheelDir;
        const stillDecaying = abs <= lastAbsDy * TAIL_RATIO;
        // 离散机械滚轮每格脉冲幅度稳定（常见 100/120px），不应被触控板衰减判据误拦截
        const isDiscretePulse = event.deltaMode !== 0 || (abs >= 80 && abs >= lastAbsDy * 0.92 && t - lastWheelTs > 40);

        if (animating) {
          // 动画途中：允许连续滚动步进重定向，保留阻尼曲线同时不再锁死一页
          if (sameDir) {
            const throttled = t - lastStepTs < STEP_THROTTLE;
            const tail = !isDiscretePulse && stillDecaying && t - lastWheelTs < TAIL_GAP;
            lastWheelTs = t; lastAbsDy = abs; lastWheelDir = dir;
            if (throttled || tail) return;
          } else {
            // 反向滚动允许即时刹车/回切，仅屏蔽极短松手回弹微扰
            const bounce = t - lastStepTs < 60 && abs < 24;
            lastWheelTs = t; lastAbsDy = abs; lastWheelDir = dir;
            if (bounce) return;
          }
        } else {
          // 惯性余韵：紧邻上一次事件、同方向、非离散脉冲且幅度单调衰减 => 上一次手势的尾巴
          if (sameDir && !isDiscretePulse && stillDecaying && t - lastWheelTs < TAIL_GAP) {
            lastWheelTs = t; lastAbsDy = abs;
            return;
          }
          // 冷却期：离散脉冲、反向或明显的二次发力峰值直接放行，其余视为余波
          if (t < cooldownUntil) {
            const secondFlick = isDiscretePulse || !sameDir || (abs > lastAbsDy * FLICK_RATIO && abs >= FLICK_MIN);
            lastWheelTs = t; lastAbsDy = abs; lastWheelDir = dir;
            if (!secondFlick) return;
          }
        }

        lastWheelTs = t;
        lastAbsDy = abs;
        lastWheelDir = dir;

        const baseStop = animating ? targetStop : (activeStop < 0 ? 0 : activeStop);
        const nextStop = clampIdx(baseStop + dir);
        if (nextStop === baseStop && (animating || Math.abs(window.scrollY - stops[nextStop]) < 2)) return;

        lastStepTs = t;
        scrollToStop(nextStop);
      }, { passive: false });
    }

    document.addEventListener('keydown', (event) => {
      if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey) return;
      if (document.querySelector('dialog[open]')) return;
      if (document.getElementById('overlay-menu')?.classList.contains('open')) return;
      const target = event.target;
      if (target instanceof Element && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      const key = event.key;
      if (key === 'ArrowDown' || key === 'PageDown') {
        event.preventDefault();
        scrollToStop(activeStop + 1);
      } else if (key === 'ArrowUp' || key === 'PageUp') {
        event.preventDefault();
        scrollToStop(activeStop - 1);
      } else if (key === 'Home') {
        event.preventDefault();
        scrollToStop(0);
      } else if (key === 'End') {
        event.preventDefault();
        scrollToStop(stops.length - 1);
      }
    });

    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', () => {
      stops = getStopOffsets();
      stopAnim();
      if (activeStop > stops.length - 1) activeStop = stops.length - 1;
      updateVisibility();
    }, { passive: true });

    // 从首页带过来的目标车型定位（走 sessionStorage 避免静态链接带 query 触发离线资源校验）
    let initialModel = '';
    try {
      initialModel = sessionStorage.getItem('hirafar-fleet-target') || '';
      if (initialModel) sessionStorage.removeItem('hirafar-fleet-target');
    } catch { /* 忽略隐私模式 */ }
    if (!initialModel) initialModel = new URLSearchParams(location.search).get('model') || '';
    const initialIdx = initialModel
      ? screens.findIndex((s, i) => s.dataset.fleetModel === initialModel || String(i) === initialModel)
      : 0;
    if (initialIdx > 0) scrollToStop(initialIdx, true);
    else updateVisibility();
  }

  /* 机队页背景视频引擎（2026-12-03 重写）
     桌面端「全程预热 + 常驻静默循环」：四段视频错峰 180ms 一次性挂载起播后一直循环，
     切屏不再 pause()/play()，用户切到任何一屏画面都已在稳定循环播放态，彻底消除
     "解码唤醒 + 起播黑帧"造成的闪动；只有切后台/最小化才统一暂停省电。
     移动端保持「当前屏播放 + 相邻上下屏预热首帧」，远离 2 屏以上暂停（仍保留 DOM 不销毁），
     避免 4 路 1080p 并发解码撞硬件解码器上限或烤机。
     就绪判定改为 readyState>=2 或 loadeddata/canplay/playing 任一命中即亮出，
     且不再设置 v.poster——底层已有与视频第 0 帧像素级对齐的 <img> 兜底。 */
  function initFleetVideos() {
    const screens = [...document.querySelectorAll('.fleet-screen')].filter((s) => s.querySelector('[data-fleet-video]'));
    if (!screens.length) return;
    const localQQ = !/^https?:$/.test(location.protocol) && /MQQBrowser|QQBrowser|TBS\//i.test(navigator.userAgent);
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    // 2026-12-03 第三次修复：删掉「减少动态效果 / 省流量」禁播门，也删掉「播放影像」文字按钮。
    // 自动播失败时只做一件事：等用户第一次触摸/点击/按键/滚动，静默重试当前屏。
    let blocked = false;
    const canPlay = () => !localQQ;
    const isDesktop = () => window.innerWidth > 700;
    // 手机端（含平板触屏）：优先取 videos/mobile/ 下的轻量片源——1080p 四段合计约 24MB，
    // 手机流量/弱网下起播慢、容易转圈。
    const isPhone = () => Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) || window.innerWidth <= 700;

    const videos = new Map(); // screen -> HTMLVideoElement
    let activeIndex = 0;
    let prewarmTimer = 0;
    let desktopMode = isDesktop();

    /* 兜底图标：平时不存在。只有自动播被硬拦、6 秒仍没起来时，当前屏右下角露一个很小的 ▶。
       主路径是下面的手势静默重试，不要求用户找按钮。 */
    let fallback = null;
    let fallbackTimer = 0;
    const hideFallback = () => {
      window.clearTimeout(fallbackTimer);
      if (fallback) { fallback.remove(); fallback = null; }
    };
    const showFallback = () => {
      if (fallback) return;
      const screen = screens[activeIndex];
      if (!screen) return;
      fallback = document.createElement('button');
      fallback.type = 'button';
      fallback.className = 'video-play-fallback';
      fallback.setAttribute('aria-label', copy('videoPlay'));
      fallback.addEventListener('click', (event) => { event.preventDefault(); event.stopPropagation(); retryActive(); });
      screen.appendChild(fallback);
    };
    const noteBlocked = () => {
      blocked = true;
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(() => { if (blocked && canPlay()) showFallback(); }, 6000);
    };

    const releaseAll = () => {
      window.clearTimeout(prewarmTimer);
      prewarmTimer = 0;
      videos.forEach((v, screen) => {
        v.pause();
        v.removeAttribute('src');
        v.load();
        v.remove();
        screen.querySelector('[data-fleet-video]')?.classList.remove('has-video');
      });
      videos.clear();
    };

    const pauseAll = () => { videos.forEach((v) => { if (!v.paused) v.pause(); }); };
    const resumeAll = () => {
      videos.forEach((v) => {
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      });
    };

    const ensureVideo = (screen, autoplay) => {
      if (!screen || !canPlay()) return null;
      const host = screen.querySelector('[data-fleet-video]');
      const src = (isPhone() && host?.dataset.fleetVideoMobile) ? host.dataset.fleetVideoMobile : host?.dataset.fleetVideo;
      if (!host || !src) return null;

      let v = videos.get(screen);
      if (v) {
        if (autoplay && v.paused) {
          const p = v.play();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
        return v;
      }

      v = document.createElement('video');
      videos.set(screen, v);
      v.className = 'fleet-film';
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.playsInline = true;
      // 手机端相邻屏只预载元数据（原来 preload=auto 会和当前屏抢带宽，弱网下当前屏一直转圈）；
      // 桌面端保持 auto，保证切屏时画面已经在稳定循环。
      v.preload = autoplay ? 'auto' : (isPhone() ? 'metadata' : 'auto');
      for (const attr of ['muted', 'playsinline', 'webkit-playsinline', 'x5-playsinline']) v.setAttribute(attr, '');
      // 只有真正要播的那一屏才给 autoplay；相邻屏只预载元数据，不能自己播起来抢解码器。
      if (autoplay) v.setAttribute('autoplay', '');
      // 微信 X5 / QQ 内核：走页面内联播放器，避免背景 video 被提成原生全屏播放器层。
      v.setAttribute('x5-video-player-type', 'h5-page');
      v.setAttribute('x5-video-orientation', 'portrait');
      v.setAttribute('aria-hidden', 'true');

      const markReady = () => {
        if (videos.get(screen) !== v) return;
        v.classList.add('is-ready');
        host.classList.add('has-video');
      };
      if (v.readyState >= 2) markReady();
      for (const type of ['loadeddata', 'canplay', 'playing']) v.addEventListener(type, markReady);
      v.addEventListener('playing', () => {
        if (videos.get(screen) !== v) return;
        blocked = false;
        hideFallback();
      });
      v.addEventListener('error', () => {
        if (videos.get(screen) !== v) return;
        // 解码 / 加载失败：销毁 video，露出底层与首帧对齐的 <img>；不要留下破图或按钮。
        v.remove();
        videos.delete(screen);
        host.classList.remove('has-video');
      });

      v.src = src;
      host.appendChild(v);
      if (autoplay) {
        const p = v.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => { if (videos.get(screen) === v) noteBlocked(); });
        }
        // 起播 2 秒后仍暂停（被拦截 / 解码异常 / 网络卡住）：再试一次；仍不行就等手势静默重试。
        window.setTimeout(() => {
          if (videos.get(screen) !== v || !v.paused) return;
          const retry = v.play();
          if (retry && typeof retry.catch === 'function') retry.catch(() => noteBlocked());
          else noteBlocked();
        }, 2000);
      }
      return v;
    };

    // 桌面端：其余 3 段错峰 180ms 预挂载并静默起播，避免首帧网络争抢
    const prewarmRest = (startDelay) => {
      window.clearTimeout(prewarmTimer);
      const queue = screens.filter((s, i) => i !== activeIndex && !videos.has(s));
      if (!queue.length) return;
      const step = () => {
        if (!canPlay() || document.hidden) return;
        const next = queue.shift();
        if (!next) return;
        ensureVideo(next, true);
        if (queue.length) prewarmTimer = window.setTimeout(step, 180);
      };
      prewarmTimer = window.setTimeout(step, startDelay);
    };

    // 首屏起播后（或 120ms 兜底）立刻铺开其余 3 段
    const startDesktop = () => {
      const first = ensureVideo(screens[activeIndex], true);
      let kicked = false;
      const kick = () => {
        if (kicked) return;
        kicked = true;
        prewarmRest(0);
      };
      if (first && first.readyState < 3) {
        first.addEventListener('playing', kick, { once: true });
        window.setTimeout(kick, 120);
      } else {
        kick();
      }
    };

    const applyMobile = () => {
      screens.forEach((screen, i) => {
        const v = videos.get(screen);
        if (!v) return;
        if (Math.abs(i - activeIndex) > 1 && !v.paused) v.pause();
      });
      ensureVideo(screens[activeIndex], true);
      [activeIndex - 1, activeIndex + 1].forEach((i) => {
        if (screens[i]) ensureVideo(screens[i], false);
      });
    };

    const sync = (index) => {
      if (typeof index === 'number') activeIndex = Math.max(0, Math.min(screens.length - 1, index));
      hideFallback();
      if (!canPlay()) { releaseAll(); return; }
      if (document.hidden) { pauseAll(); return; }
      if (isDesktop()) {
        if (!videos.size) startDesktop();
        else ensureVideo(screens[activeIndex], true);
        return;
      }
      applyMobile();
    };

    document.addEventListener('hirafar:fleet-change', (event) => {
      const idx = event.detail?.index;
      if (typeof idx !== 'number' || idx === activeIndex) return;
      sync(idx);
    });
    document.addEventListener('visibilitychange', () => {
      if (!canPlay()) return;
      if (document.hidden) { pauseAll(); return; }
      if (isDesktop()) { resumeAll(); prewarmRest(0); } else sync();
    });
    // 真机兜底：部分安卓浏览器 / 微信会拦掉静音自动播放，视频停在首帧。
    // 用户第一次触摸/点击/按键本身是有效手势：立刻静默重试当前屏，不再要求点按钮。
    let retryAt = 0;
    const retryActive = () => {
      const now = performance.now();
      if (now - retryAt < 500 || document.hidden || !canPlay()) return;
      retryAt = now;
      blocked = false;
      hideFallback();
      if (isDesktop()) { resumeAll(); return; }
      const v = videos.get(screens[activeIndex]);
      if (!v) { ensureVideo(screens[activeIndex], true); return; }
      if (v.paused) {
        const p = v.play();
        if (p && typeof p.catch === 'function') p.catch(() => noteBlocked());
      }
    };
    document.addEventListener('pointerdown', retryActive, { passive: true });
    document.addEventListener('touchstart', retryActive, { passive: true });
    document.addEventListener('keydown', retryActive);
    // 微信 X5/XWeb：桥就绪后补一次，部分版本只在这之后才允许播放。
    if (/MicroMessenger/i.test(navigator.userAgent)) {
      const bridgeKick = () => {
        try {
          if (window.WeixinJSBridge) window.WeixinJSBridge.invoke('getNetworkType', {}, retryActive);
          else retryActive();
        } catch { retryActive(); }
      };
      if (window.WeixinJSBridge) bridgeKick();
      else document.addEventListener('WeixinJSBridgeReady', bridgeKick, { once: true });
    }
    state.reducedMotion?.addEventListener?.('change', () => sync());
    connection?.addEventListener?.('change', () => sync());
    window.addEventListener('resize', () => {
      const next = isDesktop();
      if (next === desktopMode) return;
      desktopMode = next;
      sync();
    }, { passive: true });
    window.addEventListener('pagehide', releaseAll);
    window.addEventListener('pageshow', () => sync());

    const initial = screens.findIndex((s) => s.classList.contains('is-inview'));
    activeIndex = initial >= 0 ? initial : 0;
    sync();
  }

  // 2026-12-03：仅在安卓壳内（WebView 的 file:///android_asset/）隐藏「下载 App」入口。
  // 注意不能只看 file:——分享包也是本地打开，那样会把下载按钮一并隐藏。
  function initAppDownload() {
    if (!/^file:\/\/\/android_asset\//.test(location.href)) return;
    document.querySelectorAll('[data-app-download]').forEach((node) => node.remove());
  }

  /* 视频诊断浮层（2026-12-03）：真机视频不播时，在地址后加 ?video-diag=1 即可看到并截图：
     UA、视口、省流量/减少动效、每个 video 的 readyState / 错误码 / 缓冲进度。
     正常访问不会创建任何节点；截图发回来就能判断是"网络没下到""解码失败""自动播放被拦"还是"根本没挂载"。 */
  function initVideoDiagnostics() {
    if (!new URLSearchParams(location.search).has('video-diag')) return;
    const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection || {};
    const panel = document.createElement('pre');
    panel.className = 'video-diag';
    document.body.appendChild(panel);
    const paint = () => {
      const lines = [
        'HIRAFAR video diag · ' + new Date().toLocaleTimeString(),
        'page: ' + (location.pathname.split('/').pop() || 'index.html') + location.search,
        'ua: ' + navigator.userAgent,
        'view: ' + innerWidth + 'x' + innerHeight + ' dpr=' + (devicePixelRatio || 1) +
          (window.visualViewport ? ' vv=' + Math.round(visualViewport.width) + 'x' + Math.round(visualViewport.height) : ''),
        'conn: saveData=' + Boolean(connection.saveData) + ' type=' + (connection.effectiveType || '-') +
          ' downlink=' + (connection.downlink || '-') + ' rtt=' + (connection.rtt || '-'),
        'reduceMotion=' + Boolean(state.reducedMotion?.matches),
      ];
      const frame = document.querySelector('[data-home-media]');
      if (frame) lines.push('home: mode=' + (frame.dataset.mediaMode || '-') + ' playing=' + (frame.dataset.playing || '-'));
      const videos = [...document.querySelectorAll('video')];
      lines.push('videos=' + videos.length);
      videos.forEach((video, index) => {
        lines.push('#' + index + ' ' + (video.currentSrc || video.src || '(no-src)').split('/').slice(-1)[0] +
          ' rs=' + video.readyState + ' ns=' + video.networkState + ' paused=' + video.paused +
          ' t=' + video.currentTime.toFixed(1) +
          ' err=' + (video.error ? video.error.code + '/' + (video.error.message || '') : '-') +
          ' buf=' + (video.buffered.length ? video.buffered.end(video.buffered.length - 1).toFixed(1) : '0'));
      });
      panel.textContent = lines.join('\n');
    };
    paint();
    window.setInterval(paint, 1000);
  }

  function initPage() {
    captureOriginalCopy();
    initPreferences();
    initAppDownload();
    initVideoDiagnostics();
    renderLanguage();
    initMenu();
    initVideo();
    initFleet();
    initConsultation();
    initIntro();
    initScrollDemo();
    cursorController = initCursor();
    const navigateTo = createNavigator();
    initPageTransitions(navigateTo);
    initPointerFocus();
    initSwipeNav(navigateTo);
    initScrollMotion();
    initFleetJumpLinks();
    initHomeFleetShowroom();
    initFleetDetail();
    initFleetDots();
    initFleetVideos();
  }

  initPage();
})();
