import { animate as motionAnimate, spring as motionSpring } from 'motion';
import { getUser } from '../../auth.js';
import { isReducedMotion } from '../../settings.js';
import { getWorkers, addWorker, updateWorker, removeWorker } from '../../workers-store.js';
import { Icon } from '../icons.js';
import { escapeHtml } from '../media.js';
import { showToast } from '../toast.js';
import {
  attachHoldToConfirm,
  openOriginMenu,
  closeOriginMenu,
} from '../../motion/index.js';

const SWIPE_ACTION_WIDTH = 156;
const SWIPE_OPEN_THRESHOLD = 56;

function isAdminUser() {
  return (getUser().role || '') === 'Admin';
}

function renderRestrictedState(container, role) {
  container.innerHTML = `
    <section class="yv-card yv-card-pad admin-restricted" role="alert">
      <div class="admin-restricted-icon">
        ${Icon.render('shield', { size: 28, active: true })}
      </div>
      <h1 class="font-display" style="font-size:22px;font-weight:700;">Admin access only</h1>
      <p style="font-size:14px;color:var(--muted);max-width:440px;">
        The Workers dashboard is restricted to Admin accounts. Your current workspace role is <strong>${escapeHtml(role || 'Guest')}</strong>.
      </p>
      <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:6px;">
        <a href="#/services" class="btn-gold focus-ring">Explore Services</a>
        <a href="#/sign-in" class="btn-outline focus-ring">Switch account</a>
      </div>
    </section>
  `;
}

export function renderDashboardPage(container) {
  const user = getUser();
  if (!isAdminUser()) {
    renderRestrictedState(container, user.role);
    return () => {};
  }

  let openSwipeId = null;
  let activeMenu = null;
  let activeOverlay = null;
  let activeHoldCleanup = null;
  let activeKeyCleanup = null;

  const swipeRefs = new Map();

  const closeRowMenu = (immediate = false) => {
    if (!activeMenu) return;
    const { menu, backdrop, trigger, onKey } = activeMenu;
    activeMenu = null;
    if (onKey) document.removeEventListener('keydown', onKey);
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    if (immediate) {
      backdrop?.remove();
      menu?.remove();
      return;
    }
    const rect = trigger?.getBoundingClientRect();
    closeOriginMenu(menu, rect, () => {
      backdrop?.remove();
      menu?.remove();
    });
  };

  const closeOverlay = (restoreFocusTo = null) => {
    if (activeHoldCleanup) {
      activeHoldCleanup();
      activeHoldCleanup = null;
    }
    if (activeKeyCleanup) {
      activeKeyCleanup();
      activeKeyCleanup = null;
    }
    if (!activeOverlay) return;
    const { backdrop, sheet } = activeOverlay;
    activeOverlay = null;

    if (isReducedMotion()) {
      backdrop.remove();
      restoreFocusTo?.focus?.();
      return;
    }

    const isPhone = window.innerWidth < 744;
    motionAnimate(backdrop, { opacity: [1, 0] }, { duration: 0.16, ease: 'ease-in' });
    const exitCtrl = motionAnimate(
      sheet,
      isPhone
        ? { opacity: [1, 0], transform: ['translateY(0px)', 'translateY(32px)'] }
        : { opacity: [1, 0], transform: ['scale(1)', 'scale(0.95)'] },
      { duration: 0.18, ease: 'ease-in' }
    );
    Promise.resolve(exitCtrl?.finished).then(() => {
      backdrop.remove();
      restoreFocusTo?.focus?.();
    });
  };

  const setSwipePosition = (id, x, { animate = true } = {}) => {
    const ref = swipeRefs.get(id);
    if (!ref) return;
    ref.currentX = x;
    const isOpen = x <= -SWIPE_OPEN_THRESHOLD;

    ref.actionsEl.setAttribute('aria-hidden', String(!isOpen));
    ref.actionsEl.querySelectorAll('button').forEach((b) => {
      b.tabIndex = isOpen ? 0 : -1;
    });
    ref.rowEl.classList.toggle('is-swipe-open', isOpen);

    if (!animate || isReducedMotion()) {
      ref.anim?.stop?.();
      ref.anim = null;
      ref.visualX = x;
      ref.rowEl.style.transform = `translate3d(${x}px, 0, 0)`;
      return;
    }

    ref.anim?.stop?.();
    const startX = ref.visualX ?? x;
    ref.anim = motionAnimate(
      ref.rowEl,
      { transform: [`translate3d(${startX}px, 0, 0)`, `translate3d(${x}px, 0, 0)`] },
      { type: motionSpring, stiffness: 380, damping: 32 }
    );
    ref.visualX = x;
  };

  const closeAllSwipes = (exceptId = null) => {
    if (openSwipeId && openSwipeId !== exceptId) {
      setSwipePosition(openSwipeId, 0, { animate: true });
      openSwipeId = null;
    }
  };

  const openWorkerMenu = (trigger, worker) => {
    if (activeMenu && activeMenu.trigger === trigger) {
      closeRowMenu();
      return;
    }
    closeRowMenu(true);
    closeAllSwipes();

    const backdrop = document.createElement('div');
    backdrop.className = 'origin-menu-backdrop';

    const menu = document.createElement('div');
    menu.className = 'origin-menu is-open';
    menu.setAttribute('role', 'menu');
    menu.setAttribute('aria-label', `Actions for ${worker.name}`);
    menu.innerHTML = `
      <button type="button" class="menu-item focus-ring" role="menuitem" data-menu-action="edit">
        ${Icon.render('edit', { size: 18, active: true })}
        <span>Edit</span>
      </button>
      <div class="menu-divider"></div>
      <button type="button" class="menu-item menu-item-danger focus-ring" role="menuitem" data-menu-action="remove">
        ${Icon.render('trash', { size: 18 })}
        <span>Remove</span>
      </button>
    `;

    const rect = trigger.getBoundingClientRect();
    menu.style.top = `${Math.min(window.innerHeight - 130, Math.round(rect.bottom + 6))}px`;
    menu.style.right = `${Math.max(12, Math.round(window.innerWidth - rect.right))}px`;

    document.body.appendChild(backdrop);
    document.body.appendChild(menu);
    trigger.setAttribute('aria-expanded', 'true');
    openOriginMenu(menu, rect);

    const onKey = (e) => {
      if (e.key === 'Escape') {
        closeRowMenu();
        trigger.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    backdrop.addEventListener('click', () => closeRowMenu());

    menu.querySelector('[data-menu-action="edit"]')?.addEventListener('click', () => {
      closeRowMenu(true);
      openWorkerSheet({ mode: 'edit', worker, returnFocusEl: trigger });
    });
    menu.querySelector('[data-menu-action="remove"]')?.addEventListener('click', () => {
      closeRowMenu(true);
      openRemoveDialog(worker, trigger);
    });

    activeMenu = { menu, backdrop, trigger, onKey };
    menu.querySelector('[role="menuitem"]')?.focus();
  };

  const openWorkerSheet = ({ mode = 'add', worker = null, returnFocusEl = null } = {}) => {
    closeRowMenu(true);
    closeAllSwipes();
    closeOverlay();

    const isEdit = mode === 'edit' && Boolean(worker);
    const titleText = isEdit ? 'Edit worker' : 'Add worker';

    const backdrop = document.createElement('div');
    backdrop.className = 'worker-sheet-backdrop';

    const sheet = document.createElement('div');
    sheet.className = 'worker-sheet yv-card';
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'worker-sheet-title');

    sheet.innerHTML = `
      <div class="worker-sheet-handle" aria-hidden="true"></div>
      <div class="worker-sheet-head">
        <h2 id="worker-sheet-title" class="font-display" style="font-size:20px;font-weight:700;">${titleText}</h2>
        <button type="button" class="icon-btn focus-ring" id="sheet-close-btn" aria-label="Close dialog">
          ${Icon.render('close', { size: 20 })}
        </button>
      </div>
      <form id="worker-form" class="worker-sheet-form" novalidate>
        <div class="field">
          <label class="field-label" for="worker-name-input">Name</label>
          <input
            id="worker-name-input"
            type="text"
            class="yv-input"
            placeholder="e.g. Anjali R."
            autocomplete="name"
            required
            value="${escapeHtml(isEdit ? worker.name : '')}"
          />
        </div>
        <div class="field">
          <label class="field-label" for="worker-designation-input">Designation</label>
          <input
            id="worker-designation-input"
            type="text"
            class="yv-input"
            placeholder="e.g. Senior Talent Partner"
            required
            value="${escapeHtml(isEdit ? worker.designation : '')}"
          />
        </div>
        <div class="worker-sheet-actions">
          <button type="button" class="btn-outline focus-ring" id="sheet-cancel-btn">Cancel</button>
          <button type="submit" class="btn-gold focus-ring" id="worker-save-btn" disabled>Save</button>
        </div>
      </form>
    `;

    backdrop.appendChild(sheet);
    document.body.appendChild(backdrop);

    const nameInput = sheet.querySelector('#worker-name-input');
    const desigInput = sheet.querySelector('#worker-designation-input');
    const saveBtn = sheet.querySelector('#worker-save-btn');
    const form = sheet.querySelector('#worker-form');

    const syncValidity = () => {
      const valid = nameInput.value.trim().length > 0 && desigInput.value.trim().length > 0;
      saveBtn.disabled = !valid;
    };
    syncValidity();

    nameInput.addEventListener('input', syncValidity);
    desigInput.addEventListener('input', syncValidity);

    const dismiss = () => closeOverlay(returnFocusEl);
    sheet.querySelector('#sheet-close-btn')?.addEventListener('click', dismiss);
    sheet.querySelector('#sheet-cancel-btn')?.addEventListener('click', dismiss);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) dismiss();
    });

    const onKey = (e) => {
      if (e.key === 'Escape') dismiss();
    };
    document.addEventListener('keydown', onKey);
    activeKeyCleanup = () => document.removeEventListener('keydown', onKey);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const cleanName = nameInput.value.trim();
      const cleanDesig = desigInput.value.trim();
      if (!cleanName || !cleanDesig) return;

      if (isEdit) {
        updateWorker(worker.id, { name: cleanName, designation: cleanDesig });
        closeOverlay(returnFocusEl);
        renderWorkersList();
        showToast(`Updated ${cleanName}`);
      } else {
        const created = addWorker({ name: cleanName, designation: cleanDesig });
        closeOverlay(returnFocusEl);
        renderWorkersList({ fadeInId: created?.id || null });
        showToast(`Added ${cleanName}`);
      }
    });

    activeOverlay = { backdrop, sheet };

    const isPhone = window.innerWidth < 744;
    if (isReducedMotion()) {
      backdrop.style.opacity = '1';
      sheet.style.opacity = '1';
      sheet.style.transform = 'none';
    } else {
      motionAnimate(backdrop, { opacity: [0, 1] }, { duration: 0.2, ease: 'ease-out' });
      motionAnimate(
        sheet,
        isPhone
          ? { opacity: [0, 1], transform: ['translateY(48px)', 'translateY(0px)'] }
          : { opacity: [0, 1], transform: ['scale(0.94)', 'scale(1)'] },
        { duration: 0.26, ease: [0.16, 1, 0.3, 1] }
      );
    }

    window.setTimeout(() => nameInput.focus(), 40);
  };

  const openRemoveDialog = (worker, returnFocusEl = null) => {
    closeRowMenu(true);
    closeAllSwipes();
    closeOverlay();

    const backdrop = document.createElement('div');
    backdrop.className = 'worker-sheet-backdrop';

    const sheet = document.createElement('div');
    sheet.className = 'worker-sheet yv-card';
    sheet.setAttribute('role', 'alertdialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'remove-dialog-title');

    sheet.innerHTML = `
      <div class="worker-sheet-handle" aria-hidden="true"></div>
      <div class="worker-sheet-head">
        <h2 id="remove-dialog-title" class="font-display" style="font-size:20px;font-weight:700;">Remove ${escapeHtml(worker.name)}?</h2>
        <button type="button" class="icon-btn focus-ring" id="remove-close-btn" aria-label="Close confirmation">
          ${Icon.render('close', { size: 20 })}
        </button>
      </div>
      <p style="font-size:14px;color:var(--muted);">
        This will remove <strong>${escapeHtml(worker.name)}</strong> (${escapeHtml(worker.designation)}) from your workers list. Press and hold <strong>Remove</strong> to confirm.
      </p>
      <div class="worker-sheet-actions">
        <button type="button" class="btn-outline focus-ring" id="remove-cancel-btn">Cancel</button>
        <button type="button" class="btn-hold-remove focus-ring" id="remove-confirm-btn" aria-label="Hold to remove ${escapeHtml(worker.name)}">
          <svg class="hold-ring-svg" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="none" stroke="var(--ring-track)" stroke-width="2.5"></circle>
            <circle id="remove-hold-ring" cx="12" cy="12" r="10" fill="none" stroke="var(--gold)" stroke-width="2.5" stroke-linecap="round"></circle>
          </svg>
          <span id="remove-hold-status">Hold to remove</span>
        </button>
      </div>
    `;

    backdrop.appendChild(sheet);
    document.body.appendChild(backdrop);

    const dismiss = () => closeOverlay(returnFocusEl);
    sheet.querySelector('#remove-close-btn')?.addEventListener('click', dismiss);
    sheet.querySelector('#remove-cancel-btn')?.addEventListener('click', dismiss);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) dismiss();
    });

    const onKey = (e) => {
      if (e.key === 'Escape') dismiss();
    };
    document.addEventListener('keydown', onKey);
    activeKeyCleanup = () => document.removeEventListener('keydown', onKey);

    activeHoldCleanup = attachHoldToConfirm(sheet.querySelector('#remove-confirm-btn'), {
      ringEl: sheet.querySelector('#remove-hold-ring'),
      statusEl: sheet.querySelector('#remove-hold-status'),
      holdMs: 900,
      resetMs: 200,
      idleLabel: 'Hold to remove',
      onConfirm: () => {
        removeWorker(worker.id);
        closeOverlay(container.querySelector('#add-worker-btn'));
        renderWorkersList();
        showToast(`Removed ${worker.name}`);
      },
    });

    activeOverlay = { backdrop, sheet };

    const isPhone = window.innerWidth < 744;
    if (isReducedMotion()) {
      backdrop.style.opacity = '1';
      sheet.style.opacity = '1';
      sheet.style.transform = 'none';
    } else {
      motionAnimate(backdrop, { opacity: [0, 1] }, { duration: 0.2, ease: 'ease-out' });
      motionAnimate(
        sheet,
        isPhone
          ? { opacity: [0, 1], transform: ['translateY(48px)', 'translateY(0px)'] }
          : { opacity: [0, 1], transform: ['scale(0.94)', 'scale(1)'] },
        { duration: 0.26, ease: [0.16, 1, 0.3, 1] }
      );
    }

    window.setTimeout(() => sheet.querySelector('#remove-cancel-btn')?.focus(), 40);
  };

  const attachSwipe = (wrapEl, worker) => {
    const rowEl = wrapEl.querySelector('.worker-row');
    const actionsEl = wrapEl.querySelector('.worker-swipe-actions');
    const ref = { rowEl, actionsEl, currentX: 0, visualX: 0, anim: null };
    swipeRefs.set(worker.id, ref);

    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let baseX = 0;
    let lock = null; // 'x' | 'y' | null
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;

    const onDown = (e) => {
      if (e.target.closest('button, a, input')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      closeAllSwipes(worker.id);
      ref.anim?.stop?.();
      ref.anim = null;

      pointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      lastX = e.clientX;
      lastTime = performance.now();
      velocityX = 0;
      baseX = ref.currentX;
      lock = null;
    };

    const onMove = (e) => {
      if (pointerId === null || e.pointerId !== pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;

      if (lock === null) {
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        lock = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
        if (lock === 'x') {
          try {
            rowEl.setPointerCapture(pointerId);
          } catch {
            // ignore capture errors
          }
        }
      }
      if (lock !== 'x') return;

      const now = performance.now();
      const dt = Math.max(8, now - lastTime);
      velocityX = (e.clientX - lastX) / dt;
      lastX = e.clientX;
      lastTime = now;

      let nextX = baseX + dx;
      if (nextX > 0) nextX = Math.min(18, nextX * 0.2);
      if (nextX < -SWIPE_ACTION_WIDTH) {
        const extra = nextX + SWIPE_ACTION_WIDTH;
        nextX = -SWIPE_ACTION_WIDTH + extra * 0.25;
      }
      ref.visualX = nextX;
      rowEl.style.transform = `translate3d(${nextX.toFixed(1)}px, 0, 0)`;
    };

    const onUp = (e) => {
      if (pointerId === null || e.pointerId !== pointerId) return;
      if (lock === 'x') {
        const shouldOpen = ref.visualX <= -SWIPE_OPEN_THRESHOLD || (velocityX < -0.35 && ref.visualX < -16);
        const shouldClose = velocityX > 0.35 || !shouldOpen;
        const targetX = shouldClose ? 0 : -SWIPE_ACTION_WIDTH;
        openSwipeId = targetX === 0 ? null : worker.id;
        setSwipePosition(worker.id, targetX, { animate: true });
      }
      pointerId = null;
      lock = null;
    };

    rowEl.addEventListener('pointerdown', onDown);
    rowEl.addEventListener('pointermove', onMove);
    rowEl.addEventListener('pointerup', onUp);
    rowEl.addEventListener('pointercancel', onUp);
  };

  const renderWorkersList = ({ fadeInId = null } = {}) => {
    const workers = getWorkers();
    const countEl = container.querySelector('#workers-total-count');
    if (countEl) {
      countEl.textContent = `Total workers: ${workers.length}`;
    }

    const listHost = container.querySelector('#workers-list-host');
    if (!listHost) return;

    swipeRefs.clear();
    openSwipeId = null;

    if (workers.length === 0) {
      listHost.innerHTML = `
        <div class="yv-card yv-card-pad workers-empty">
          <div class="admin-restricted-icon">
            ${Icon.render('users', { size: 26, active: true })}
          </div>
          <p style="font-size:15px;font-weight:500;color:var(--text);">No workers yet. Add your first worker.</p>
          <button type="button" class="btn-gold focus-ring" id="empty-add-worker-btn">
            ${Icon.render('plus', { size: 18 })}
            <span>Add worker</span>
          </button>
        </div>
      `;
      listHost.querySelector('#empty-add-worker-btn')?.addEventListener('click', (e) => {
        openWorkerSheet({ mode: 'add', returnFocusEl: e.currentTarget });
      });
      return;
    }

    listHost.innerHTML = `
      <ul class="workers-list" role="list" aria-label="Workers list">
        ${workers
          .map(
            (w) => `
          <li class="worker-swipe-wrap" data-worker-id="${escapeHtml(w.id)}">
            <div class="worker-swipe-actions" aria-hidden="true">
              <button
                type="button"
                class="swipe-action-btn swipe-action-edit"
                data-swipe-edit="${escapeHtml(w.id)}"
                aria-label="Edit ${escapeHtml(w.name)}"
                tabindex="-1"
              >
                ${Icon.render('edit', { size: 18 })}
                <span>Edit</span>
              </button>
              <button
                type="button"
                class="swipe-action-btn swipe-action-remove"
                data-swipe-remove="${escapeHtml(w.id)}"
                aria-label="Remove ${escapeHtml(w.name)}"
                tabindex="-1"
              >
                ${Icon.render('trash', { size: 18 })}
                <span>Remove</span>
              </button>
            </div>
            <div class="yv-card worker-row">
              <div class="worker-row-info">
                <span class="worker-name">${escapeHtml(w.name)}</span>
                <span class="worker-designation">${escapeHtml(w.designation)}</span>
              </div>
              <div class="worker-row-controls">
                <div class="worker-mouse-actions">
                  <button
                    type="button"
                    class="icon-btn worker-icon-btn focus-ring"
                    data-action-edit="${escapeHtml(w.id)}"
                    aria-label="Edit ${escapeHtml(w.name)}"
                  >
                    ${Icon.render('edit', { size: 18 })}
                  </button>
                  <button
                    type="button"
                    class="icon-btn worker-icon-btn worker-icon-danger focus-ring"
                    data-action-remove="${escapeHtml(w.id)}"
                    aria-label="Remove ${escapeHtml(w.name)}"
                  >
                    ${Icon.render('trash', { size: 18 })}
                  </button>
                </div>
                <button
                  type="button"
                  class="icon-btn worker-menu-btn focus-ring"
                  data-action-menu="${escapeHtml(w.id)}"
                  aria-label="Actions for ${escapeHtml(w.name)}"
                  aria-haspopup="menu"
                  aria-expanded="false"
                >
                  ${Icon.render('more', { size: 18 })}
                </button>
              </div>
            </div>
          </li>
        `
          )
          .join('')}
      </ul>
    `;

    const workerById = new Map(workers.map((w) => [w.id, w]));

    listHost.querySelectorAll('.worker-swipe-wrap').forEach((wrap) => {
      const id = wrap.getAttribute('data-worker-id');
      const worker = workerById.get(id);
      if (worker) attachSwipe(wrap, worker);
    });

    listHost.querySelectorAll('[data-swipe-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const worker = workerById.get(btn.getAttribute('data-swipe-edit'));
        if (worker) openWorkerSheet({ mode: 'edit', worker, returnFocusEl: btn });
      });
    });

    listHost.querySelectorAll('[data-swipe-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const worker = workerById.get(btn.getAttribute('data-swipe-remove'));
        if (worker) openRemoveDialog(worker, btn);
      });
    });

    listHost.querySelectorAll('[data-action-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const worker = workerById.get(btn.getAttribute('data-action-edit'));
        if (worker) openWorkerSheet({ mode: 'edit', worker, returnFocusEl: btn });
      });
    });

    listHost.querySelectorAll('[data-action-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const worker = workerById.get(btn.getAttribute('data-action-remove'));
        if (worker) openRemoveDialog(worker, btn);
      });
    });

    listHost.querySelectorAll('[data-action-menu]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const worker = workerById.get(btn.getAttribute('data-action-menu'));
        if (worker) openWorkerMenu(btn, worker);
      });
    });

    if (fadeInId) {
      const newWrap = listHost.querySelector(`[data-worker-id="${CSS.escape(fadeInId)}"]`);
      if (newWrap) {
        if (isReducedMotion()) {
          newWrap.style.opacity = '1';
        } else {
          motionAnimate(
            newWrap,
            { opacity: [0, 1], transform: ['translateY(-8px)', 'translateY(0px)'] },
            { duration: 0.24, ease: [0.16, 1, 0.3, 1] }
          );
        }
      }
    }
  };

  container.innerHTML = `
    <section class="workers-header">
      <div style="display:flex;flex-direction:column;gap:4px;">
        <h1 class="font-display blur-fade-text" style="font-size:clamp(24px,3.6vw,32px);font-weight:700;">Workers</h1>
        <p style="font-size:14px;color:var(--muted);">Admin workspace directory. Swipe left on touch or use row controls to edit or remove.</p>
      </div>
      <button type="button" class="btn-gold workers-add-btn focus-ring" id="add-worker-btn">
        ${Icon.render('plus', { size: 18 })}
        <span>Add worker</span>
      </button>
    </section>

    <section class="yv-card yv-card-pad workers-count-card" aria-live="polite">
      <span id="workers-total-count" class="font-display tabular-nums workers-total-text">Total workers: 0</span>
    </section>

    <section aria-label="Workers directory" id="workers-list-host"></section>
  `;

  container.querySelector('#add-worker-btn')?.addEventListener('click', (e) => {
    openWorkerSheet({ mode: 'add', returnFocusEl: e.currentTarget });
  });

  renderWorkersList();

  return () => {
    closeRowMenu(true);
    closeOverlay();
    swipeRefs.forEach((ref) => ref.anim?.stop?.());
    swipeRefs.clear();
  };
}
