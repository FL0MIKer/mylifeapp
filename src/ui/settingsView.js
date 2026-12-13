import { state, APP_VERSION } from '../state/store.js';
import { esc } from './utils.js';
import { ICONS } from './icons.js';

export function renderSettingsView(opts = {}) {
  const keys = state.meta.apiKeys || ['', '', ''];
  const configuredCount = keys.filter((k) => (k || '').trim().length > 0).length;
  const models = state.meta.models || [];
  const runtime = state.runtimeAI;
  const screenCls = `screen${opts.screenAnim || ''}${opts.animCards ? ' anim-cards' : ''}`;

  return `
    <main class="${screenCls}" style="padding-bottom:calc(36px + var(--safe-bottom));">
      <header class="screen-header">
        <button class="btn-icon" data-action="go-back" data-fallback="${esc(state.returnViews?.settings || 'day')}" aria-label="Назад">${ICONS.back}</button>
        <div class="title-sm" style="font-size:15px;">Настройки</div>
        <div style="width:36px;"></div>
      </header>

      <!-- 3 Gemini API Keys -->
      <section class="glass card-pad col gap-3">
        <div class="row-between">
          <div class="title-sm">Gemini API ключи</div>
          <span id="keysCountBadge" class="muted tabular" style="font-size:11.5px;">${configuredCount} / 3</span>
        </div>

        <div class="col gap-2">
          ${[0, 1, 2].map((i) => {
            const val = keys[i] || '';
            const st = runtime.keyStates[i];
            const dotCls = !val.trim()
              ? 'dot-off'
              : st === 'ok'
                ? 'dot-ok'
                : st === 'limit'
                  ? 'dot-warn'
                  : st === 'error'
                    ? 'dot-err'
                    : 'dot-ice';
            return `
              <div class="glass-inset" style="padding:8px 10px; display:flex; align-items:center; gap:8px;">
                <span id="keyDot-${i}" class="dot ${dotCls}"></span>
                <input
                  class="composer-input mono"
                  style="font-size:12px; padding:4px 0;"
                  type="password"
                  autocomplete="off"
                  spellcheck="false"
                  placeholder="Ключ ${i + 1}"
                  value="${esc(val)}"
                  data-action="key-input"
                  data-idx="${i}"
                />
                <button class="glass-pill badge" style="padding:4px 10px;" data-action="test-key" data-idx="${i}">Тест</button>
              </div>
            `;
          }).join('')}
        </div>

        <div class="glass-inset" style="padding:8px 10px; display:flex; align-items:center; gap:8px;">
          <span id="proxyDot" class="dot ${(state.meta.proxyUrl || '').trim() ? 'dot-ok' : 'dot-off'}"></span>
          <input
            class="composer-input mono"
            style="font-size:11.5px; padding:4px 0;"
            type="url"
            autocomplete="off"
            spellcheck="false"
            placeholder="Прокси URL"
            value="${esc(state.meta.proxyUrl || '')}"
            data-action="proxy-input"
          />
        </div>
      </section>

      <!-- Model Priority Cascade -->
      <section class="glass card-pad col gap-3">
        <div class="row-between">
          <div class="title-sm">Приоритет моделей</div>
          <div class="row gap-2">
            <button class="ice" style="font-size:11.5px;" data-action="discover-models">Обновить</button>
            <button class="muted" style="font-size:11.5px;" data-action="reset-models">Сброс</button>
          </div>
        </div>

        <div class="col gap-2">
          ${models.map((m, idx) => {
            const isCurrent = runtime.activeModel === m || (!runtime.activeModel && idx === 0);
            return `
              <div class="${isCurrent ? 'ice-pill' : 'glass-inset'}" style="padding:8px 11px; border-radius:13px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
                <span class="mono truncate" style="font-size:12px;">${idx + 1}. ${esc(m)}</span>
                <div class="row gap-1">
                  ${idx > 0 ? `<button class="muted row" style="padding:3px 5px;" data-action="move-model-up" data-idx="${idx}" aria-label="Выше">${ICONS.arrowUp}</button>` : ''}
                  ${models.length > 1 ? `<button class="muted row" style="padding:3px 5px;" data-action="remove-model" data-idx="${idx}" aria-label="Удалить">${ICONS.close}</button>` : ''}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <form id="addModelForm" class="row gap-2">
          <input class="field mono" name="model" style="font-size:12px; padding:9px 11px;" placeholder="Название модели" />
          <button type="submit" class="btn-secondary" style="padding:9px 12px;" aria-label="Добавить">${ICONS.plus}</button>
        </form>
      </section>

      <!-- Report Export & Backup -->
      <section class="glass card-pad col gap-2">
        <div class="title-sm" style="margin-bottom:4px;">Данные и курс</div>
        <button class="btn-primary w-full" data-action="copy-report">Отчёт для обновления курса</button>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:2px;">
          <button class="btn-secondary" style="font-size:13px;" data-action="export-backup">Экспорт бэкапа</button>
          <label class="btn-secondary" style="font-size:13px; cursor:pointer;">
            Импорт бэкапа
            <input type="file" accept="application/json" style="display:none;" data-action="import-backup" />
          </label>
        </div>
      </section>

      <div class="dim tabular" style="text-align:center; font-size:11px; padding-top:4px;">Prism · ${esc(APP_VERSION)}</div>
    </main>
  `;
}
