// Android-native History API controller:
// - Hardware/gesture Back closes open sheets first, then returns to parent screen, then Home ('day')
// - On Home ('day'): 1st Back arms 2.2s exit window with toast; 2nd Back exits PWA cleanly
// - Uses user-activated pushState so Chrome History Manipulation Intervention never skips Home guard

let callbacks = null;
let exitArmed = false;
let exitTimer = null;
let lastLevel = 0;
let suppressNextPop = false;

function currentLevel() {
  return typeof history.state?.level === 'number' ? history.state.level : 0;
}

export function initHistory(cbs) {
  callbacks = cbs;
  lastLevel = 0;

  // Base exit sentinel at index 0
  if (!history.state || !history.state.__mla) {
    history.replaceState({ __mla: 1, level: 0, slot: 'exit' }, '');
  } else {
    lastLevel = currentLevel();
  }

  // First real user touch/key guarantees a user-activated Home guard at level 1
  const activateGuard = () => {
    if (currentLevel() === 0) {
      pushHomeGuard();
    }
  };
  window.addEventListener('pointerdown', activateGuard, { capture: true, passive: true });
  window.addEventListener('keydown', activateGuard, { capture: true, passive: true });

  window.addEventListener('popstate', (e) => {
    const target = e.state;
    const prevLvl = lastLevel;

    if (suppressNextPop) {
      suppressNextPop = false;
      lastLevel = currentLevel();
      return;
    }

    // Popped back to exit sentinel (level 0)
    if (!target || !target.__mla || target.level === 0) {
      lastLevel = 0;
      if (!callbacks) return;

      // If a modal is open, close ONLY the modal and stay on the current screen
      if (callbacks.hasOpenModal()) {
        clearExitArm();
        callbacks.closeModalOnly?.();
        const cur = callbacks.getCurrentSnap?.();
        if (cur && cur.view !== 'day') {
          pushHomeGuard();
          pushRouteState({ ...cur, modal: null });
        } else {
          pushHomeGuard();
        }
        return;
      }

      // If user wasn't on Home ('day'), bring them Home instead of exiting
      if (!callbacks.isHome()) {
        clearExitArm();
        callbacks.restoreRoute({ view: 'day', modal: null }, 'back');
        pushHomeGuard();
        return;
      }

      // Already on Home ('day') with no modal -> 1st Back arms double-back exit!
      // Leaving browser cursor at level 0 means a 2nd Back within 2.2s exits PWA natively.
      exitArmed = true;
      callbacks.onExitArm();
      clearTimeout(exitTimer);
      exitTimer = setTimeout(() => {
        exitArmed = false;
        exitTimer = null;
        if (currentLevel() === 0) {
          pushHomeGuard();
        }
      }, 2200);
      return;
    }

    // Popped to an in-app route (level >= 1)
    clearExitArm();
    const nextLvl = target.level;
    const dir = nextLvl < prevLvl ? 'back' : nextLvl > prevLvl ? 'forward' : 'tab';
    lastLevel = nextLvl;
    callbacks?.restoreRoute(target, dir);
  });
}

export function clearExitArm() {
  exitArmed = false;
  if (exitTimer) {
    clearTimeout(exitTimer);
    exitTimer = null;
  }
}

export function pushHomeGuard() {
  clearExitArm();
  const snap = { __mla: 1, level: 1, view: 'day', modal: null };
  history.pushState(snap, '');
  lastLevel = 1;
}

export function ensureHomeGuard() {
  clearExitArm();
  if (currentLevel() === 0) {
    pushHomeGuard();
  }
}

export function pushRouteState(route, { replace = false } = {}) {
  ensureHomeGuard();
  const curLvl = currentLevel();
  const targetLvl = replace ? Math.max(1, curLvl) : curLvl + 1;
  const snap = {
    __mla: 1,
    level: targetLvl,
    view: route.view,
    studyTab: route.studyTab || 'course',
    lessonId: route.lessonId ?? null,
    chatId: route.chatId ?? null,
    modal: route.modal || null
  };
  if (replace) {
    history.replaceState(snap, '');
  } else {
    history.pushState(snap, '');
  }
  lastLevel = targetLvl;
}

export function popHistorySilently(steps = 1) {
  const curLvl = currentLevel();
  if (curLvl <= 1) return false;
  const safeSteps = Math.min(steps, curLvl - 1);
  if (safeSteps <= 0) return false;
  suppressNextPop = true;
  history.go(-safeSteps);
  return true;
}

export function triggerBack(fallbackFn) {
  const curLvl = currentLevel();
  if (curLvl > 1) {
    history.back();
    return true;
  }
  if (fallbackFn) fallbackFn();
  return false;
}

export function getHistoryLevel() {
  return currentLevel();
}
