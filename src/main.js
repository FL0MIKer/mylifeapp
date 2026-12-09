import { initStore, subscribe, subscribeToast } from './state/store.js';
import { renderApp, renderToast, bindEvents, initAppHistory } from './ui/render.js';

async function bootstrap() {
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
