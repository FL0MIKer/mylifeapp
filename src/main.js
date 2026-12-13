import { initStore, subscribe, subscribeToast } from './state/store.js';
import { renderApp, renderToast, bindEvents, initAppHistory } from './ui/render.js';

const glideTimers = new WeakMap();

function cancelGlide(el) {
  if (!el) return;
  const prev = glideTimers.get(el);
  if (prev) {
    clearTimeout(prev.timer);
    el.removeEventListener('transitionend', prev.onEnd);
    glideTimers.delete(el);
  }
  el.style.transition = '';
  el.style.transform = '';
}

function glideElement(el, startDy) {
  if (!el || Math.abs(startDy) < 4) return;
  cancelGlide(el);
  el.style.transition = 'none';
  el.style.transform = `translate3d(0, ${startDy.toFixed(1)}px, 0)`;
  void el.offsetHeight;

  const finish = () => {
    cancelGlide(el);
  };
  const onEnd = (e) => {
    if (e.target === el && e.propertyName === 'transform') finish();
  };
  const timer = setTimeout(finish, 310);
  glideTimers.set(el, { timer, onEnd });
  el.addEventListener('transitionend', onEnd);
  el.style.transition = 'transform 0.25s cubic-bezier(0.25, 0.85, 0.35, 1)';
  el.style.transform = 'translate3d(0, 0, 0)';
}

function bindViewportHeight() {
  const rootEl = document.documentElement;
  let lastH = 0;

  const update = () => {
    const vv = window.visualViewport;
    if (vv && vv.scale > 1.05) return;
    const h = Math.round(vv ? vv.height : window.innerHeight);
    if (h <= 0 || h === lastH) return;

    const deltaH = lastH > 0 ? h - lastH : 0;
    const isKeyboardTransition = Math.abs(deltaH) > 40;
    const shrunk = deltaH < -40;
    lastH = h;

    // FIRST: capture live visual positions before viewport height updates
    const chatScroll = document.getElementById('chatScroll');
    const chatFeed = document.getElementById('chatFeed');
    const composer = document.querySelector('.composer-dock');
    const lastMsg = chatFeed?.querySelector('.msg-wrap:last-child');
    const rawSheet = document.querySelector('.glass-sheet');
    const sheet = rawSheet && !rawSheet.classList.contains('dragging') && !rawSheet.classList.contains('closing')
      ? rawSheet
      : null;

    let prevComposerTop = null;
    let prevFeedBottom = null;
    let prevSheetTop = null;
    let wasNearBottom = true;

    if (isKeyboardTransition) {
      if (composer) {
        prevComposerTop = composer.getBoundingClientRect().top;
        cancelGlide(composer);
      }
      if (chatScroll) {
        wasNearBottom = (chatScroll.scrollHeight - chatScroll.scrollTop - chatScroll.clientHeight) < 80;
        if (lastMsg) {
          prevFeedBottom = lastMsg.getBoundingClientRect().bottom;
          cancelGlide(chatFeed);
        }
      }
      if (sheet) {
        prevSheetTop = sheet.getBoundingClientRect().top;
        cancelGlide(sheet);
      }
    }

    // APPLY new height
    rootEl.style.setProperty('--app-h', `${h}px`);

    if (chatScroll) {
      if (window.scrollY !== 0) window.scrollTo(0, 0);
      if (shrunk && wasNearBottom) {
        chatScroll.scrollTop = chatScroll.scrollHeight;
      }
    }
    const askFeed = document.getElementById('askFeed');
    if (askFeed && shrunk) {
      askFeed.scrollTop = askFeed.scrollHeight;
    }

    // LAST & INVERT: smoothly glide shifted elements from their exact prior pixel position
    if (isKeyboardTransition) {
      if (composer && prevComposerTop !== null) {
        const dy = prevComposerTop - composer.getBoundingClientRect().top;
        const startDy = dy > 0 ? Math.min(dy, 140) : dy;
        glideElement(composer, startDy);
      }
      if (chatFeed && lastMsg && prevFeedBottom !== null) {
        const dy = prevFeedBottom - lastMsg.getBoundingClientRect().bottom;
        if (Math.abs(dy) > 8) {
          const startDy = dy > 0 ? Math.min(dy, 140) : dy;
          glideElement(chatFeed, startDy);
        }
      }
      if (sheet && prevSheetTop !== null) {
        const dy = prevSheetTop - sheet.getBoundingClientRect().top;
        if (Math.abs(dy) > 12) {
          sheet.style.animation = 'none';
          const startDy = dy > 0 ? Math.min(dy, 140) : dy;
          glideElement(sheet, startDy);
        }
      }
    }
  };

  update();
  window.addEventListener('resize', update);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', update);
    window.visualViewport.addEventListener('scroll', () => {
      if (document.getElementById('chatScroll') && window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
    });
  }
}

function hideLaunchSplash(startMs) {
  const splash = document.getElementById('prism-splash');
  if (!splash) return;
  const elapsed = performance.now() - startMs;
  const wait = Math.max(0, 580 - elapsed);
  setTimeout(() => {
    splash.classList.add('splash-hide');
    setTimeout(() => splash.remove(), 300);
  }, wait);
}

async function bootstrap() {
  const startMs = performance.now();
  bindViewportHeight();
  initAppHistory();
  subscribe(renderApp);
  subscribeToast(renderToast);
  bindEvents();
  renderApp();
  renderToast();
  await initStore();
  hideLaunchSplash(startMs);

  // Register Service Worker with updateViaCache:'none' so background SW checks bypass GitHub Pages 10-min cache
  // while the app itself opens instantaneously from local Cache-First storage.
  // Auto-reload cleanly when a newer version takes control so the user never stays stuck on an old cached UI.
  if ('serviceWorker' in navigator) {
    try {
      const hadController = Boolean(navigator.serviceWorker.controller);
      let reloadedForUpdate = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!hadController || reloadedForUpdate) return;
        const active = document.activeElement;
        if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
          active.addEventListener('blur', () => {
            if (!reloadedForUpdate) {
              reloadedForUpdate = true;
              window.location.reload();
            }
          }, { once: true });
          return;
        }
        reloadedForUpdate = true;
        window.location.reload();
      });
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      reg.update().catch(() => {});
    } catch {
      // Safe fallback when opened via file:// or non-SW context
    }
  }
}

bootstrap();
