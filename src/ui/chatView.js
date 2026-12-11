import { state, hasVocabEn } from '../state/store.js';
import { esc, headerAskBtnHtml, renderFixChip } from './utils.js';
import { ICONS } from './icons.js';

export function renderChatView(opts = {}) {
  const chat = state.freeChats[state.activeChatId];
  if (!chat) {
    return `
      <main class="screen">
        <button class="btn-secondary" data-action="go-back" data-fallback="study">К чатам</button>
      </main>
    `;
  }

  const baseMsgs = chat.messages || [];
  const pending = state.pendingChatMsg && state.pendingChatMsg.key === `chat-${chat.id}`
    ? state.pendingChatMsg
    : null;
  const msgs = pending ? [...baseMsgs, pending] : baseMsgs;
  const userTurns = baseMsgs.filter((m) => m.role === 'user').length;
  const mainAnimCls = opts.screenAnim || '';
  const newMsgIds = opts.newMsgIds || new Set();
  const composerCls = `composer-dock${state.askOpen ? ' composer-hidden' : ''}`;
  const typingAnimCls = opts.typingFresh ? ' msg-new-ai' : '';

  return `
    <div class="chat-layout${mainAnimCls}">
      <header class="chat-header">
        <div class="row-between">
          <button class="btn-icon" data-action="go-back" data-fallback="study" data-study-tab="chats" aria-label="Назад">${ICONS.back}</button>
          <div class="col min-w-0" style="text-align:center; flex:1;">
            <div class="truncate" style="font-size:14px; font-weight:600;">${esc(chat.title)}</div>
            <div class="muted truncate" style="font-size:11px;">${esc(chat.topic || state.meta.learnerProfile.overallLevel)}</div>
          </div>
          <div class="row gap-2">
            ${userTurns >= 2 ? `<button class="glass-pill badge" style="padding:5px 10px;" data-action="summarize-chat" ${state.busy ? 'disabled' : ''}>Разбор</button>` : ''}
            ${headerAskBtnHtml()}
          </div>
        </div>
      </header>

      <main id="chatScroll" class="chat-scroll">
        <div id="chatFeed" class="chat-feed">
          ${msgs.length === 0 ? `
            <div class="glass-inset card-pad-sm muted" style="font-size:13px; text-align:center;">
              ${esc(chat.topic || 'Начни переписку на английском')}
            </div>
          ` : msgs.map((m) => {
            const isNew = newMsgIds.has(m.id);
            if (m.role === 'ai') {
              return `
                <div class="msg-wrap ai${isNew ? ' msg-new-ai' : ''}">
                  <div class="bubble bubble-ai">${esc(m.text)}</div>
                </div>
              `;
            }
            const expanded = Boolean(state.expandedFixes[m.id]);
            return `
              <div class="msg-wrap user${isNew ? ' msg-new-user' : ''}">
                <div class="bubble bubble-user">${esc(m.text)}</div>
                ${renderFixChip(m.id, m.correction, expanded, hasVocabEn(m.correction?.better))}
              </div>
            `;
          }).join('')}

          ${state.busy ? `
            <div class="msg-wrap ai${typingAnimCls}">
              <div class="bubble bubble-ai"><div class="typing"><span></span><span></span><span></span></div></div>
            </div>
          ` : ''}

          ${chat.lastSummary ? `
            <section class="glass card-pad col gap-2 reveal-up" style="flex-shrink:0; margin-top:4px;">
              <div class="row-between">
                <span class="title-sm">Разбор диалога</span>
                <span class="ice-pill badge">${esc(chat.lastSummary.overallLevel || state.meta.learnerProfile.overallLevel)}</span>
              </div>
              <div class="muted" style="font-size:13px;">${esc(chat.lastSummary.summaryRu)}</div>
            </section>
          ` : ''}
        </div>
      </main>

      <div class="${composerCls}">
        <form id="freeChatForm" class="composer-box">
          <textarea
            id="freeChatInput"
            class="composer-input"
            rows="1"
            enterkeyhint="enter"
            name="message"
            data-draft-key="chat-${esc(chat.id)}"
            placeholder="Сообщение"
          ></textarea>
          <button type="submit" class="btn-primary send-btn" ${state.busy ? 'disabled' : ''} aria-label="Отправить">${ICONS.send}</button>
        </form>
      </div>
    </div>
  `;
}
