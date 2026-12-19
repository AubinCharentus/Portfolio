/* ==========================================================================
   Aubin Charentus — Interactive CV Logic
   Works directly by opening index.html (no server required)
   ========================================================================== */

/**
 * Tu peux inscrire tes vraies coordonnées directement ici si tu veux
 * envoyer ce fichier à des recruteurs avec ton email et téléphone pré-remplis.
 */
const PROFILE_CONFIG = {
  birthDate: '2007-12-24',
  email: 'aubin.charentus@outlook.fr',
  phone: '06 47 71 41 86',
};

const SKILL_LABELS = {
  engagement: 'Goût du travail abouti',
  rigueur: 'Rigueur',
  consignes: 'Respect des consignes',
  organisation: "Sens de l'organisation",
  paysagisme: 'Bases du Paysagisme',
};

document.addEventListener('DOMContentLoaded', () => {
  initDynamicAge();
  initTheme();
  initSpotlightCards();
  initScrollProgressAndNav();
  initRevealAndCounters();
  initProgressBarAnimations();
  initTouchPinSupport();
  initExperienceFiltersAndJump();
  initSkillCrossHighlight();
  initModalsAndPrint();
  initContactPersistence();
});

/* ==================== 1. DYNAMIC AGE ==================== */
function calculateAge(isoDate) {
  const today = new Date();
  const birth = new Date(isoDate + 'T00:00:00');
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

function initDynamicAge() {
  const age = calculateAge(PROFILE_CONFIG.birthDate);
  const heroAgeEl = document.getElementById('dynamicAge');
  const modalAgeEl = document.getElementById('modalAge');
  if (heroAgeEl) heroAgeEl.textContent = `(${age} ans)`;
  if (modalAgeEl) modalAgeEl.textContent = `${age} ans`;
}

/* ==================== 2. THEME TOGGLE ==================== */
function initTheme() {
  const root = document.documentElement;
  const btnTheme = document.getElementById('btnTheme');
  const saved = safeStorageGet('aubin_cv_theme');
  if (saved === 'light' || saved === 'dark') {
    root.setAttribute('data-theme', saved);
  }

  if (!btnTheme) return;
  btnTheme.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    safeStorageSet('aubin_cv_theme', next);
    showToast(next === 'light' ? 'Thème clair activé' : 'Thème sombre activé');
  });
}

/* ==================== 3. MOUSE SPOTLIGHT ON CARDS ==================== */
function initSpotlightCards() {
  const cards = document.querySelectorAll('.spotlight-card');
  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    });
  });
}

/* ==================== 4. SCROLL PROGRESS & ACTIVE NAV ==================== */
function initScrollProgressAndNav() {
  const progressBar = document.getElementById('scrollProgress');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);

  const onScroll = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
    if (progressBar) progressBar.style.width = `${pct}%`;

    let activeId = '';
    const offset = scrollTop + 180;
    sections.forEach((sec) => {
      if (sec.offsetTop <= offset) {
        activeId = sec.id;
      }
    });

    navLinks.forEach((link) => {
      const isMatch = link.getAttribute('href') === `#${activeId}`;
      link.classList.toggle('active', isMatch);
    });
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

/* ==================== 5. SECTION REVEAL & KPI COUNTERS ==================== */
function initRevealAndCounters() {
  const reveals = document.querySelectorAll('.reveal');
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          animateCountersInside(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  reveals.forEach((el) => observer.observe(el));
}

function animateCountersInside(container) {
  const counters = container.querySelectorAll('[data-count]');
  counters.forEach((el) => {
    const target = Number(el.getAttribute('data-count'));
    if (!Number.isFinite(target) || el.dataset.animated === '1') return;
    el.dataset.animated = '1';

    const duration = 620;
    const start = performance.now();
    const step = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(eased * target));
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        el.textContent = String(target);
      }
    };
    requestAnimationFrame(step);
  });
}

/* ==================== 6. BIDIRECTIONAL PROGRESS BAR ANIMATIONS ==================== */
/**
 * Animates every progress bar from 0% up to its target value whenever it enters
 * the viewport — whether scrolling from above, scrolling from below, or landing
 * directly on the page. Resets cleanly to 0% as soon as it leaves the viewport.
 */
function initProgressBarAnimations() {
  const bars = Array.from(document.querySelectorAll('.progress-observe'));
  if (!bars.length) return;

  const stateMap = new WeakMap();

  const cancelPending = (el) => {
    const state = stateMap.get(el);
    if (!state) return;
    if (state.raf1) cancelAnimationFrame(state.raf1);
    if (state.raf2) cancelAnimationFrame(state.raf2);
    state.raf1 = 0;
    state.raf2 = 0;
  };

  const evaluateBar = (el) => {
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const isVisible = rect.height > 0 && rect.bottom > 8 && rect.top < vh - 8;

    let state = stateMap.get(el);
    if (!state) {
      state = { visible: false, raf1: 0, raf2: 0 };
      stateMap.set(el, state);
    }

    if (isVisible && !state.visible) {
      state.visible = true;
      cancelPending(el);

      // Commit 0% start frame cleanly, then animate smoothly to target stop
      el.classList.add('no-transition');
      el.classList.remove('is-in-view');

      state.raf1 = requestAnimationFrame(() => {
        void el.offsetWidth;
        el.classList.remove('no-transition');
        state.raf2 = requestAnimationFrame(() => {
          if (state.visible) {
            el.classList.add('is-in-view');
          }
        });
      });
    } else if (!isVisible && state.visible) {
      state.visible = false;
      cancelPending(el);

      // Instantly reset to 0% while off-screen so re-entering from above OR below replays
      el.classList.add('no-transition');
      el.classList.remove('is-in-view');
    }
  };

  let scrollScheduled = false;
  const checkAllBars = () => {
    scrollScheduled = false;
    bars.forEach(evaluateBar);
  };

  const scheduleCheck = () => {
    if (scrollScheduled) return;
    scrollScheduled = true;
    requestAnimationFrame(checkAllBars);
  };

  // Observe both scroll/resize AND IntersectionObserver for rock-solid responsiveness
  window.addEventListener('scroll', scheduleCheck, { passive: true });
  window.addEventListener('resize', scheduleCheck, { passive: true });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(scheduleCheck, {
      threshold: [0, 0.15, 1],
    });
    bars.forEach((bar) => observer.observe(bar));
  }

  // Trigger immediately on page landing (after first paint so 0% -> target is visible)
  requestAnimationFrame(checkAllBars);
}

/* ==================== 7. TOUCH FALLBACK FOR HOVER-REVEAL CARDS ==================== */
function initTouchPinSupport() {
  const isCoarsePointer = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  if (!isCoarsePointer) return;

  const cards = document.querySelectorAll('.hover-reveal-card, .hover-reveal-inline');
  cards.forEach((card) => {
    card.addEventListener('click', () => {
      card.classList.toggle('is-pinned');
    });
  });
}

/* ==================== 8. EXPERIENCE FILTERS & TIMELINE JUMP ==================== */
function initExperienceFiltersAndJump() {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const expCards = document.querySelectorAll('.exp-card');
  const durationSegs = document.querySelectorAll('.duration-seg');

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });

      expCards.forEach((card) => {
        const show = filter === 'all' || card.dataset.sector === filter;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  // Clicking proportional timeline segment jumps to & opens the target card smoothly
  durationSegs.forEach((seg) => {
    seg.addEventListener('click', () => {
      const targetId = seg.dataset.jump;
      const targetCard = document.getElementById(targetId);
      if (!targetCard) return;

      const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
      if (allBtn) allBtn.click();

      targetCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
      targetCard.classList.add('is-highlighted', 'is-pinned');
      setTimeout(() => {
        targetCard.classList.remove('is-highlighted', 'is-pinned');
      }, 2200);
    });
  });
}

/* ==================== 9. SKILL -> EXPERIENCE CROSS-HIGHLIGHT ==================== */
function initSkillCrossHighlight() {
  const triggers = document.querySelectorAll('[data-skill-trigger]');
  const expCards = document.querySelectorAll('.exp-card');
  const feedback = document.getElementById('skillFeedback');
  const feedbackText = document.getElementById('skillFeedbackText');
  const clearBtn = document.getElementById('btnClearSkill');

  let activeSkill = null;

  const clearHighlight = () => {
    activeSkill = null;
    triggers.forEach((t) => t.classList.remove('is-selected'));
    expCards.forEach((c) => c.classList.remove('is-highlighted', 'is-dimmed'));
    if (feedback) feedback.hidden = true;
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const skill = trigger.dataset.skillTrigger;
      if (activeSkill === skill) {
        clearHighlight();
        return;
      }

      const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
      if (allBtn) allBtn.click();

      activeSkill = skill;
      triggers.forEach((t) => t.classList.toggle('is-selected', t.dataset.skillTrigger === skill));

      let matchCount = 0;
      expCards.forEach((card) => {
        const skills = (card.dataset.skills || '').split(/\s+/);
        const matches = skills.includes(skill);
        card.classList.toggle('is-highlighted', matches);
        card.classList.toggle('is-dimmed', !matches);
        if (matches) matchCount++;
      });

      const label = SKILL_LABELS[skill] || skill;
      if (feedback && feedbackText) {
        feedbackText.innerHTML = `<strong>${label}</strong> mis en évidence sur <strong>${matchCount}</strong> expérience${matchCount > 1 ? 's' : ''}.`;
        feedback.hidden = false;
      }
      showToast(`"${label}" surligné dans les expériences`);
    });
  });

  clearBtn?.addEventListener('click', clearHighlight);
}

/* ==================== 10. MODALS, COPY SUMMARY & PRINT ==================== */
function initModalsAndPrint() {
  const recruiterModal = document.getElementById('recruiterModal');
  const contactModal = document.getElementById('contactModal');

  const openModal = (modal) => {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
  };

  const closeAllModals = () => {
    [recruiterModal, contactModal].forEach((m) => {
      if (m) m.hidden = true;
    });
    document.body.style.overflow = '';
  };

  document.getElementById('btnRecruiterView')?.addEventListener('click', () => openModal(recruiterModal));
  document.getElementById('btnOpenContact')?.addEventListener('click', () => {
    const contactSection = document.getElementById('contact');
    contactSection?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  document.getElementById('btnEditContact')?.addEventListener('click', () => openModal(contactModal));

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeAllModals);
  });

  [recruiterModal, contactModal].forEach((modal) => {
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) closeAllModals();
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllModals();
  });

  const triggerPrint = () => {
    closeAllModals();
    setTimeout(() => window.print(), 120);
  };

  document.getElementById('btnPrint')?.addEventListener('click', triggerPrint);
  document.getElementById('btnPrintFooter')?.addEventListener('click', triggerPrint);
  document.getElementById('btnModalPrint')?.addEventListener('click', triggerPrint);

  document.getElementById('btnCopySummary')?.addEventListener('click', async () => {
    const age = calculateAge(PROFILE_CONFIG.birthDate);
    const summaryText = [
      `Aubin Charentus (${age} ans) — Beauzac (43) & Bron (69) · Permis B, véhiculé`,
      `Contact : ${PROFILE_CONFIG.phone} · ${PROFILE_CONFIG.email}`,
      `Diplômes : Bac Pro Aménagement Paysager, Brevet (DNB)`,
      `Expériences (13 mois) : 6 mois usine agroalimentaire, 6 mois apprenti paysagiste (stage long), 1 mois boulangerie`,
      `Compétences : Paysagisme (bases), Aisance PC/informatique, Réseaux sociaux & communication`,
      `Atouts : Goût du travail abouti, Rigueur, Respect des consignes, Organisation`,
      `Langues : Français (natif), Anglais (B1+)`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summaryText);
      showToast('Résumé copié dans le presse-papiers !');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = summaryText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('Résumé copié dans le presse-papiers !');
    }
  });
}

/* ==================== 11. CONTACT ACTIONS ==================== */
function initContactPersistence() {
  const btnCopyEmail = document.getElementById('btnCopyEmail');

  btnCopyEmail?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(PROFILE_CONFIG.email);
      showToast('E-mail copié dans le presse-papiers !');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = PROFILE_CONFIG.email;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast('E-mail copié dans le presse-papiers !');
    }
  });
}

/* ==================== HELPERS ==================== */
let toastTimer = null;
function showToast(message) {
  const toast = document.getElementById('toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors in private browsing / restricted file:// mode
  }
}
