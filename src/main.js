import { initStore, subscribe, subscribeToast } from './state/store.js';
import { renderApp, renderToast, bindEvents, initAppHistory } from './ui/render.js';

function bindViewportHeight() {
  const rootEl = document.documentElement;
  let lastH = 0;

  const update = () => {
    const vv = window.visualViewport;
    if (vv && vv.scale > 1.05) return;
    const h = Math.round(vv ? vv.height : window.innerHeight);
    if (h <= 0 || h === lastH) return;
    const shrunk = lastH > 0 && h < lastH - 60;
    lastH = h;
    rootEl.style.setProperty('--app-h', `${h}px`);

    // When mobile keyboard opens, keep chat pinned to latest AI message above composer
    const chatScroll = document.getElementById('chatScroll');
    if (chatScroll) {
      window.scrollTo(0, 0);
      if (shrunk) {
        requestAnimationFrame(() => {
          chatScroll.scrollTop = chatScroll.scrollHeight;
        });
      }
    }
    const askFeed = document.getElementById('askFeed');
    if (askFeed && shrunk) {
      requestAnimationFrame(() => {
        askFeed.scrollTop = askFeed.scrollHeight;
      });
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

async function bootstrap() {
  bindViewportHeight();
  initAppHistory();
  subscribe(renderApp);
  subscribeToast(renderToast);
  bindEvents();
  renderApp();
  renderToast();
  await initStore();

  // Register Service Worker for offline PWA shell
  if ('serviceWorker' in navigator) {
    try {
      await navigator.serviceWorker.register('./sw.js');
    } catch {
      // Safe fallback when opened via file:// or non-SW context
    }
  }
}

bootstrap();
