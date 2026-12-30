import { COMPANY, ROLES } from '../../data.js';
import { setUser, getUser, isValidEmail, isValidPassword } from '../../auth.js';
import { Icon } from '../icons.js';
import { escapeHtml } from '../media.js';
import { navigate } from '../../router.js';
import { attachMagneticButtons, runLiquidFlowSuccess } from '../../motion/index.js';

function renderBrandSplitPanel() {
  return `
    <aside class="auth-brand-panel" aria-label="Yajurvedh brand overview">
      <div class="hero-glow" style="top:50%;left:50%;transform:translate(-50%,-50%);width:340px;height:340px;" aria-hidden="true"></div>
      <div style="display:flex;align-items:center;gap:12px;position:relative;z-index:2;">
        <span class="yv-wordmark">${escapeHtml(COMPANY.name.toUpperCase())}</span>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;text-align:center;gap:20px;position:relative;z-index:2;">
        <img src="./images/logo-large.webp" alt="Yajurvedh logo" class="yv-logo yv-logo-auth-tablet" width="120" height="120" />
        <h2 class="font-display blur-fade-text" style="font-size:clamp(26px,3vw,36px);line-height:1.15;font-weight:700;max-width:380px;">
          ${escapeHtml(COMPANY.heroHeadline)}
        </h2>
        <ul style="display:flex;flex-direction:column;gap:12px;text-align:left;max-width:340px;width:100%;padding-top:8px;">
          ${COMPANY.edge
            .map(
              (pillar) => `
            <li style="display:flex;align-items:center;gap:12px;font-size:14px;">
              <span style="color:var(--gold-icon);display:inline-flex;">${Icon.render(pillar.icon, { size: 20, active: true })}</span>
              <span>${escapeHtml(pillar.title)}</span>
            </li>`
            )
            .join('')}
        </ul>
      </div>
      <p style="font-size:12px;color:var(--muted);position:relative;z-index:2;">${escapeHtml(COMPANY.tagline)}</p>
    </aside>
  `;
}

function bindRoleArrowNavigation(roleListEl, onSelect) {
  if (!roleListEl) return;
  const buttons = () => Array.from(roleListEl.querySelectorAll('.role-btn'));
  roleListEl.addEventListener('keydown', (e) => {
    const list = buttons();
    const idx = list.indexOf(document.activeElement);
    if (idx === -1) return;
    let nextIdx = -1;
    const isGrid = window.innerWidth >= 744;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % list.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + list.length) % list.length;
    else if (e.key === 'ArrowDown') nextIdx = (idx + (isGrid ? 2 : 1)) % list.length;
    else if (e.key === 'ArrowUp') nextIdx = (idx - (isGrid ? 2 : 1) + list.length) % list.length;
    else return;
    e.preventDefault();
    const nextBtn = list[nextIdx];
    nextBtn.focus();
    onSelect(nextBtn.getAttribute('data-role'));
  });
}

export function renderSignUpPage(appRoot) {
  let selectedRole = '';

  const rolesHtml = ROLES.map(
    (r) => `
      <button type="button" class="role-btn focus-ring" data-role="${r.id}" aria-pressed="false">
        <div class="role-btn-meta">
          <span class="role-icon-slot" style="color:var(--muted);display:inline-flex;">${Icon.render(r.icon, { size: 20 })}</span>
          <div style="display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap;">
            <span style="font-size:14px;font-weight:600;color:var(--text);">${escapeHtml(r.label)}</span>
            <span class="role-desc">${escapeHtml(r.desc)}</span>
          </div>
        </div>
        <span class="role-check-slot" hidden style="color:var(--gold-icon);display:inline-flex;flex-shrink:0;">
          ${Icon.render('check', { size: 18, active: true })}
        </span>
      </button>`
  ).join('');

  appRoot.innerHTML = `
    <div class="auth-page auth-split">
      ${renderBrandSplitPanel()}

      <main id="main-content" class="auth-form-panel">
        <div class="auth-form-inner">
          <div class="auth-mobile-logo" style="text-align:center;">
            <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo yv-logo-auth-mobile" width="72" height="72" />
          </div>

          <header style="display:flex;flex-direction:column;gap:6px;text-align:center;">
            <h1 class="font-display" style="font-size:26px;font-weight:700;">Create your account</h1>
            <p style="font-size:14px;color:var(--muted);">${escapeHtml(COMPANY.approach)}</p>
          </header>

          <form id="signup-form" novalidate style="display:flex;flex-direction:column;gap:18px;">
            <div style="display:flex;flex-direction:column;gap:14px;">
              <label class="field">
                <span class="field-label">Full name</span>
                <span class="field-input-wrap">
                  <span class="field-input-icon">${Icon.render('user', { size: 20 })}</span>
                  <input id="su-name" type="text" class="yv-input with-icon" placeholder="Aarav Mehta" autocomplete="name" required />
                </span>
              </label>

              <label class="field">
                <span class="field-label">Work email</span>
                <span class="field-input-wrap">
                  <span class="field-input-icon">${Icon.render('mail', { size: 20 })}</span>
                  <input id="su-email" type="email" inputmode="email" class="yv-input with-icon" placeholder="name@company.com" autocomplete="email" aria-describedby="su-email-err" required />
                </span>
                <span id="su-email-err" class="field-error" hidden role="alert">Enter a valid work email address.</span>
              </label>

              <label class="field">
                <span class="field-label">Organisation</span>
                <span class="field-input-wrap">
                  <span class="field-input-icon">${Icon.render('building', { size: 20 })}</span>
                  <input id="su-org" type="text" class="yv-input with-icon" placeholder="Your company or institution" autocomplete="organization" required />
                </span>
              </label>

              <label class="field">
                <span class="field-label">Password</span>
                <span class="field-input-wrap">
                  <span class="field-input-icon">${Icon.render('lock', { size: 20 })}</span>
                  <input id="su-password" type="password" class="yv-input with-icon" placeholder="Minimum 8 characters" autocomplete="new-password" aria-describedby="su-pass-err" required />
                </span>
                <span id="su-pass-err" class="field-error" hidden role="alert">Password must be at least 8 characters.</span>
              </label>
            </div>

            <fieldset style="display:flex;flex-direction:column;gap:10px;border:none;">
              <legend class="field-label" style="margin-bottom:8px;">Workspace role</legend>
              <div class="role-list" id="su-role-list" role="group" aria-label="Workspace role">
                ${rolesHtml}
              </div>
            </fieldset>

            <button id="su-submit" type="submit" class="btn-gold btn-gold-lg magnetic-btn focus-ring" disabled>
              <span class="btn-progress-fill" aria-hidden="true"></span>
              <span class="btn-liquid-wave" aria-hidden="true"></span>
              <span class="btn-content">Create account</span>
            </button>

            <p style="text-align:center;font-size:14px;color:var(--muted);">
              Already have a workspace account?
              <a href="#/sign-in" class="focus-ring" style="color:var(--gold-text);font-weight:600;margin-left:4px;">Sign in</a>
            </p>
          </form>
        </div>
      </main>
    </div>
  `;

  const nameEl = appRoot.querySelector('#su-name');
  const emailEl = appRoot.querySelector('#su-email');
  const orgEl = appRoot.querySelector('#su-org');
  const passEl = appRoot.querySelector('#su-password');
  const emailErr = appRoot.querySelector('#su-email-err');
  const passErr = appRoot.querySelector('#su-pass-err');
  const submitBtn = appRoot.querySelector('#su-submit');
  const roleList = appRoot.querySelector('#su-role-list');

  const selectRole = (roleId) => {
    selectedRole = roleId;
    roleList.querySelectorAll('.role-btn').forEach((btn) => {
      const active = btn.getAttribute('data-role') === roleId;
      btn.setAttribute('aria-pressed', String(active));
      const iconSlot = btn.querySelector('.role-icon-slot');
      if (iconSlot) iconSlot.style.color = active ? 'var(--gold-icon)' : 'var(--muted)';
      const chk = btn.querySelector('.role-check-slot');
      if (chk) chk.hidden = !active;
    });
    validate();
  };

  const validate = (showErrors = false) => {
    const emailOk = isValidEmail(emailEl.value);
    const passOk = isValidPassword(passEl.value);
    const nameOk = nameEl.value.trim().length > 0;
    const orgOk = orgEl.value.trim().length > 0;
    const roleOk = Boolean(selectedRole);

    if (showErrors || emailEl.value.length > 0) {
      emailErr.hidden = emailOk;
      emailEl.classList.toggle('is-error', !emailOk);
    }
    if (showErrors || passEl.value.length > 0) {
      passErr.hidden = passOk;
      passEl.classList.toggle('is-error', !passOk);
    }

    submitBtn.disabled = !(nameOk && emailOk && orgOk && passOk && roleOk);
    return !submitBtn.disabled;
  };

  roleList.querySelectorAll('.role-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectRole(btn.getAttribute('data-role')));
  });
  bindRoleArrowNavigation(roleList, selectRole);

  [nameEl, emailEl, orgEl, passEl].forEach((input) => {
    input.addEventListener('input', () => validate(false));
    input.addEventListener('blur', () => validate(false));
  });

  appRoot.querySelector('#signup-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate(true)) return;
    submitBtn.disabled = true;

    setUser({
      name: nameEl.value,
      email: emailEl.value,
      organisation: orgEl.value,
      role: selectedRole,
    });

    await runLiquidFlowSuccess(submitBtn, {
      title: 'Account created',
      subtitle: `Welcome to Yajurvedh as ${selectedRole}.`,
    });
    navigate('/dashboard');
  });

  const detachMag = attachMagneticButtons(appRoot.querySelectorAll('.magnetic-btn'));
  return () => detachMag();
}

export function renderSignInPage(appRoot) {
  const existing = getUser();
  let selectedRole = existing.role || 'Admin';

  const rolesHtml = ROLES.map((r) => {
    const active = r.id === selectedRole;
    return `
      <button type="button" class="role-btn focus-ring" data-role="${r.id}" aria-pressed="${active}">
        <div class="role-btn-meta">
          <span class="role-icon-slot" style="color:${active ? 'var(--gold-icon)' : 'var(--muted)'};display:inline-flex;">${Icon.render(r.icon, { size: 20 })}</span>
          <span style="font-size:14px;font-weight:600;color:var(--text);">${escapeHtml(r.label)}</span>
        </div>
        <span class="role-check-slot" ${active ? '' : 'hidden'} style="color:var(--gold-icon);display:inline-flex;">
          ${Icon.render('check', { size: 18, active: true })}
        </span>
      </button>`;
  }).join('');

  appRoot.innerHTML = `
    <div class="auth-page auth-split">
      ${renderBrandSplitPanel()}

      <main id="main-content" class="auth-form-panel">
        <div class="auth-form-inner">
          <div class="auth-mobile-logo" style="text-align:center;">
            <img src="./images/logo.webp" alt="Yajurvedh logo" class="yv-logo yv-logo-auth-mobile" width="72" height="72" />
          </div>

          <header style="display:flex;flex-direction:column;gap:6px;text-align:center;">
            <h1 class="font-display" style="font-size:26px;font-weight:700;">Sign in to workspace</h1>
            <p style="font-size:14px;color:var(--muted);">Select your role and enter your enterprise email.</p>
          </header>

          <form id="signin-form" novalidate style="display:flex;flex-direction:column;gap:18px;">
            <label class="field">
              <span class="field-label">Work email</span>
              <span class="field-input-wrap">
                <span class="field-input-icon">${Icon.render('mail', { size: 20 })}</span>
                <input id="si-email" type="email" inputmode="email" class="yv-input with-icon" value="${escapeHtml(existing.email)}" placeholder="name@company.com" required />
              </span>
              <span id="si-email-err" class="field-error" hidden role="alert">Enter a valid enterprise email address.</span>
            </label>

            <fieldset style="display:flex;flex-direction:column;gap:10px;border:none;">
              <legend class="field-label" style="margin-bottom:8px;">Workspace role</legend>
              <div class="role-list" id="si-role-list" role="group" aria-label="Workspace role">
                ${rolesHtml}
              </div>
            </fieldset>

            <button id="si-submit" type="submit" class="btn-gold btn-gold-lg magnetic-btn focus-ring">
              <span class="btn-progress-fill" aria-hidden="true"></span>
              <span class="btn-liquid-wave" aria-hidden="true"></span>
              <span class="btn-content">Continue</span>
            </button>

            <p style="text-align:center;font-size:14px;color:var(--muted);">
              New to Yajurvedh?
              <a href="#/sign-up" class="focus-ring" style="color:var(--gold-text);font-weight:600;margin-left:4px;">Create account</a>
            </p>
          </form>
        </div>
      </main>
    </div>
  `;

  const roleList = appRoot.querySelector('#si-role-list');
  const emailEl = appRoot.querySelector('#si-email');
  const emailErr = appRoot.querySelector('#si-email-err');
  const submitBtn = appRoot.querySelector('#si-submit');

  const selectRole = (roleId) => {
    selectedRole = roleId;
    roleList.querySelectorAll('.role-btn').forEach((btn) => {
      const active = btn.getAttribute('data-role') === roleId;
      btn.setAttribute('aria-pressed', String(active));
      const iconSlot = btn.querySelector('.role-icon-slot');
      if (iconSlot) iconSlot.style.color = active ? 'var(--gold-icon)' : 'var(--muted)';
      const chk = btn.querySelector('.role-check-slot');
      if (chk) chk.hidden = !active;
    });
  };

  roleList.querySelectorAll('.role-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectRole(btn.getAttribute('data-role')));
  });
  bindRoleArrowNavigation(roleList, selectRole);

  appRoot.querySelector('#signin-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!isValidEmail(emailEl.value)) {
      emailErr.hidden = false;
      emailEl.classList.add('is-error');
      return;
    }
    emailErr.hidden = true;
    emailEl.classList.remove('is-error');
    submitBtn.disabled = true;

    setUser({ ...existing, email: emailEl.value, role: selectedRole });
    await runLiquidFlowSuccess(submitBtn, {
      title: 'Welcome back',
      subtitle: `Signed in as ${selectedRole}.`,
    });
    navigate('/dashboard');
  });

  const detachMag = attachMagneticButtons(appRoot.querySelectorAll('.magnetic-btn'));
  return () => detachMag();
}
