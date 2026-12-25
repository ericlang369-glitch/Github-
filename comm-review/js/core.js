(() => {
  'use strict';

  const CommApp = (window.CommApp = window.CommApp || {});

  // ---------- Isolated Storage Keys ----------
  const STORAGE_KEY = 'comm-review-progress-v1';
  const FLASHCARD_STORAGE_KEY = 'comm-review-flashcard-v1';
  const RECITE_STORAGE_KEY = 'comm-review-recite-v1';
  const PREFS_STORAGE_KEY = 'comm-review-prefs-v1';
  const SYNC_PREFIX = 'COMM1:';
  const SYNC_HASH_KEY = '#comm-sync=';

  const TIER_META = {
    S: { code: 'S', label: 'S 级 · 全篇必背', short: 'S 必背', cls: 'tier-s' },
    A: { code: 'A', label: 'A 级 · 框架要点', short: 'A 要点', cls: 'tier-a' },
    B: { code: 'B', label: 'B 级 · 理解辨析', short: 'B 辨析', cls: 'tier-b' }
  };

  const MASTERY_LABELS = {
    known: '已掌握',
    fuzzy: '模糊',
    unknown: '没背熟',
    unlearned: '未学习'
  };

  const ICONS = {
    speaker:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    volume2:
      '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    volumeX:
      '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>',
    shuffle:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>',
    filter:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
    spark:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>',
    eye:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeOff:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    x:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    help:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
    undo:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>',
    arrowLeft:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>',
    arrowRight:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>',
    chevronDown:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>',
    chevronUp:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="18 15 12 9 6 15"/></svg>',
    chevronRight:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
    sun:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.34" y2="6.34"/><line x1="17.66" y1="17.66" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.34" y2="17.66"/><line x1="17.66" y1="6.34" x2="19.07" y2="4.93"/></svg>',
    moon:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    search:
      '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>',
    copy:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    link:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
    download:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    uploadCloud:
      '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 16 12 12 8 16"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3"/></svg>',
    clipboard:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/></svg>',
    shieldCheck:
      '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>',
    trash:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
    rotateCcw:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>',
    bookOpen:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>',
    fileJson:
      '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>'
  };

  // ---------- Application State ----------
  const state = {
    tab: 'flashcard', // 'flashcard' | 'recite' | 'practice' | 'atlas' | 'progress'
    practiceSubTab: 'mcq', // 'mcq' | 'match' | 'essay'
    chapters: [],
    topics: [],
    quizzes: { mcq: [], match: [], essayExtras: [] },
    chapterMap: new Map(),
    topicMap: new Map(),
    prefs: {
      theme: 'system',
      soundEffects: true,
      autoNext: true,
      quizAutoNext: true,
      defaultMaskLevel: 1,
      ttsRate: 1.05
    },
    prefsMenuOpen: false,
    progress: {
      version: 1,
      updatedAt: '',
      mastery: {},
      tierOverrides: {},
      stats: {},
      dailyLog: {},
      quizWrongIds: []
    },
    flashcard: {
      chapter: 'all',
      tier: 'all',
      mastery: 'all',
      smartMode: false,
      filtersExpanded: false,
      order: [],
      index: 0,
      flipped: false,
      undoStack: [],
      sessionRated: { known: 0, fuzzy: 0, unknown: 0 },
      sessionWeakIds: [],
      roundDone: false
    },
    recite: {
      tier: 'SA', // 'SA' | 'all' | 'S' | 'A' | 'B'
      chapter: 'all',
      maskLevel: 1, // 0 | 1 | 2
      order: [],
      index: 0,
      revealedCloze: {}, // { [clozeId]: true }
      revealedPoints: {}, // { [`${topicId}:${gi}:${pi}`]: true }
      diagramRevealed: {}, // { [topicId]: true }
      allRevealed: false
    },
    mcq: {
      chapter: 'all',
      tier: 'all',
      wrongOnly: false,
      pool: [],
      index: 0,
      selectedIndex: null,
      lastFeedback: '',
      sessionWrongIds: [],
      sessionCorrect: 0,
      sessionTotal: 0,
      roundDone: false
    },
    match: {
      chapter: 'all',
      direction: 's2t', // 's2t' | 't2s'
      pool: [],
      index: 0,
      currentOptions: [],
      selectedIndex: null,
      streak: 0,
      sessionCorrect: 0,
      sessionWrong: [],
      roundDone: false
    },
    essay: {
      mode: 'chapter', // 'chapter' | 'exam'
      chapter: 'all',
      pool: [],
      index: 0,
      revealed: false,
      checked: {}, // { [qId]: { [idx]: true } }
      submitted: {} // { [qId]: { pct, grade, status } }
    },
    atlas: {
      chapter: 'all',
      tier: 'all',
      search: '',
      expandedChapters: {}, // { [chapterId]: true }
      expandedTopics: {} // { [topicId]: true }
    },
    progressSubTab: 'sync', // 'sync' | 'manual'
    importDraft: '',
    importFileMeta: null,
    importPreview: null,
    importError: '',
    importSuccess: '',
    pendingSyncModal: null,
    pendingResetModal: false,
    loaded: false,
    loadError: ''
  };

  // ---------- Core Helpers ----------
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function cryptoRandomInt(max) {
    if (max <= 1) return 0;
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const limit = Math.floor(0xffffffff / max) * max;
      const arr = new Uint32Array(1);
      do {
        crypto.getRandomValues(arr);
      } while (arr[0] >= limit);
      return arr[0] % max;
    }
    return Math.floor(Math.random() * max);
  }

  function cryptoShuffle(arr, avoidFirstItem = null) {
    const copy = Array.isArray(arr) ? arr.slice() : [];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = cryptoRandomInt(i + 1);
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    if (avoidFirstItem != null && copy.length > 1 && copy[0] === avoidFirstItem) {
      const swapIdx = 1 + cryptoRandomInt(copy.length - 1);
      const tmp = copy[0];
      copy[0] = copy[swapIdx];
      copy[swapIdx] = tmp;
    }
    return copy;
  }

  function todayKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  let toastTimer = null;
  function showToast(msg) {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = String(msg || '');
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 2200);
  }

  function flashButtonDone(btnEl, doneText = '已复制') {
    if (!btnEl) return;
    if (!btnEl.dataset.origHtml) {
      btnEl.dataset.origHtml = btnEl.innerHTML;
    }
    btnEl.classList.add('btn-done-flash');
    btnEl.innerHTML = `${ICONS.check} ${escapeHtml(doneText)}`;
    clearTimeout(btnEl._flashTimer);
    btnEl._flashTimer = setTimeout(() => {
      btnEl.classList.remove('btn-done-flash');
      if (btnEl.dataset.origHtml) {
        btnEl.innerHTML = btnEl.dataset.origHtml;
        delete btnEl.dataset.origHtml;
      }
    }, 1500);
  }

  function formatSlides(slides) {
    if (slides == null) return '';
    if (typeof slides === 'string') {
      const s = slides.trim();
      return s ? (s.startsWith('P') ? s : `P${s}`) : '';
    }
    if (!Array.isArray(slides) || slides.length === 0) return '';
    const nums = slides
      .map((x) => Number(x))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => a - b);
    if (nums.length === 0) return '';
    if (nums.length === 1) return `P${nums[0]}`;
    const isContiguous = nums[nums.length - 1] - nums[0] === nums.length - 1;
    return isContiguous ? `P${nums[0]}–P${nums[nums.length - 1]}` : nums.map((n) => `P${n}`).join(', ');
  }

  function stripClozeMarkers(text) {
    return String(text || '').replace(/\{\{([^{}]+)\}\}/g, '$1');
  }

  // ---------- Safe {{关键词}} Cloze Parser ----------
  function renderClozeText(rawText, level, topicId, groupIdx, pointIdx, revealedMap) {
    const str = String(rawText == null ? '' : rawText);
    const re = /\{\{([^{}]+)\}\}/g;
    let html = '';
    let lastIndex = 0;
    let kwIdx = 0;
    let match;
    while ((match = re.exec(str)) !== null) {
      if (match.index > lastIndex) {
        html += escapeHtml(str.slice(lastIndex, match.index));
      }
      const term = match[1];
      if (level === 1) {
        const cid = `${topicId}:${groupIdx}:${pointIdx}:${kwIdx}`;
        const isRev = Boolean(revealedMap && revealedMap[cid]);
        html += `<button type="button" class="cloze-blank${isRev ? ' is-revealed' : ''}" data-cloze-id="${escapeHtml(cid)}" aria-pressed="${isRev ? 'true' : 'false'}" title="点击偷看或重遮"><span class="cloze-blank-text">${escapeHtml(term)}</span></button>`;
      } else {
        html += `<mark class="cloze-kw">${escapeHtml(term)}</mark>`;
      }
      kwIdx += 1;
      lastIndex = re.lastIndex;
    }
    if (lastIndex < str.length) {
      html += escapeHtml(str.slice(lastIndex));
    }
    return html;
  }

  function renderDiagramHtml(key) {
    if (!key) return '';
    if (
      typeof window !== 'undefined' &&
      window.CommDiagrams &&
      typeof window.CommDiagrams.has === 'function' &&
      window.CommDiagrams.has(key) &&
      typeof window.CommDiagrams.render === 'function'
    ) {
      const svg = window.CommDiagrams.render(key);
      if (svg) {
        return `<div class="diagram-frame">${svg}</div>`;
      }
    }
    return '';
  }

  function renderFrameworkHtml(topic, opts) {
    const options = opts || {};
    const maskLevel = Number(options.maskLevel || 0); // 0 highlight, 1 cloze blanks, 2 blind points
    const revealedCloze = options.revealedCloze || {};
    const revealedPoints = options.revealedPoints || {};
    const list = Array.isArray(topic && topic.framework) ? topic.framework : [];
    if (list.length === 0) return '';

    return `<div class="fw-list">${list
      .map((group, gi) => {
        const pts = Array.isArray(group.points) ? group.points : [];
        return `
          <section class="fw-group">
            <h4 class="fw-heading"><span class="fw-heading-text">${escapeHtml(group.heading || '要点')}</span></h4>
            <ul class="fw-points">
              ${pts
                .map((pt, pi) => {
                  const ptKey = `${topic.id}:${gi}:${pi}`;
                  if (maskLevel === 2) {
                    const isRev = Boolean(options.allRevealed || revealedPoints[ptKey]);
                    const innerHtml = renderClozeText(pt, 0, topic.id, gi, pi, revealedCloze);
                    return `<li class="recite-point-item is-blind${isRev ? ' is-blind-revealed' : ''}" data-blind-pt="${escapeHtml(ptKey)}" role="button" tabindex="0" aria-expanded="${isRev ? 'true' : 'false'}"><span class="recite-point-content">${innerHtml}</span></li>`;
                  }
                  const effectiveLvl = options.allRevealed && maskLevel === 1 ? 0 : maskLevel;
                  return `<li>${renderClozeText(pt, effectiveLvl, topic.id, gi, pi, revealedCloze)}</li>`;
                })
                .join('')}
            </ul>
          </section>
        `;
      })
      .join('')}</div>`;
  }

  function renderAidDrawerHtml(topic, openDefault = false) {
    const aid = topic && topic.aid ? topic.aid : null;
    if (!aid) return '';
    const rows = [];
    if (aid.mnemonic) {
      rows.push(`<div class="aid-row"><span class="aid-tag">助记口诀</span><span class="aid-text">${escapeHtml(aid.mnemonic)}</span></div>`);
    }
    if (aid.contrast) {
      rows.push(`<div class="aid-row"><span class="aid-tag">易混辨析</span><span class="aid-text">${escapeHtml(aid.contrast)}</span></div>`);
    }
    if (aid.example) {
      rows.push(`<div class="aid-row"><span class="aid-tag">生活 / 热点案例</span><span class="aid-text">${escapeHtml(aid.example)}</span></div>`);
    }
    if (rows.length === 0) return '';
    return `
      <details class="aid-drawer"${openDefault ? ' open' : ''}>
        <summary>助记口诀 / 易混辨析 / 生活案例</summary>
        <div class="aid-body">${rows.join('')}</div>
      </details>
    `;
  }

  // ---------- Tier & Mastery Helpers ----------
  function getEffectiveTier(topic) {
    if (!topic) return 'B';
    const override = state.progress.tierOverrides && state.progress.tierOverrides[topic.id];
    if (override === 'S' || override === 'A' || override === 'B') return override;
    return topic.defaultTier === 'S' || topic.defaultTier === 'A' ? topic.defaultTier : 'B';
  }

  function setTierOverride(topicId, tier) {
    if (tier !== 'S' && tier !== 'A' && tier !== 'B') return;
    const topic = state.topicMap.get(topicId);
    if (!topic) return;
    state.progress.tierOverrides = state.progress.tierOverrides || {};
    if (topic.defaultTier === tier) {
      delete state.progress.tierOverrides[topicId];
    } else {
      state.progress.tierOverrides[topicId] = tier;
    }
    saveProgress();
  }

  function cycleTopicTier(topicId) {
    const topic = state.topicMap.get(topicId);
    if (!topic) return null;
    const curr = getEffectiveTier(topic);
    const next = curr === 'S' ? 'A' : curr === 'A' ? 'B' : 'S';
    setTierOverride(topicId, next);
    return next;
  }

  function renderTierBadge(tier, opts) {
    const options = opts || {};
    const meta = TIER_META[tier] || TIER_META.B;
    const text = options.short ? meta.short : meta.label;
    if (options.interactive && options.topicId) {
      return `<button type="button" class="tier-badge ${meta.cls}" data-cycle-tier="${escapeHtml(options.topicId)}" title="点击切换等级（S → A → B）">${escapeHtml(text)}</button>`;
    }
    return `<span class="tier-badge ${meta.cls}">${escapeHtml(text)}</span>`;
  }

  function getTopicMastery(topicId) {
    const v = state.progress.mastery && state.progress.mastery[topicId];
    return v === 'known' || v === 'fuzzy' || v === 'unknown' ? v : 'unlearned';
  }

  function setTopicMastery(topicId, status, opts) {
    const options = opts || {};
    state.progress.mastery = state.progress.mastery || {};
    if (!status || status === 'unlearned') {
      delete state.progress.mastery[topicId];
    } else {
      state.progress.mastery[topicId] = status;
    }
    if (!options.silentActivity) {
      recordStudyActivity();
    }
    saveProgress();
    updateHeaderProgress();
  }

  function recordStudyActivity() {
    const key = todayKey();
    state.progress.dailyLog = state.progress.dailyLog || {};
    state.progress.dailyLog[key] = (Number(state.progress.dailyLog[key]) || 0) + 1;
  }

  function recordTopicOutcome(topicId, isCorrect) {
    if (!topicId) return;
    state.progress.stats = state.progress.stats || {};
    const prev = state.progress.stats[topicId] || { right: 0, wrong: 0, streak: 0, lastSeen: '' };
    const next = {
      right: (prev.right || 0) + (isCorrect ? 1 : 0),
      wrong: (prev.wrong || 0) + (isCorrect ? 0 : 1),
      streak: isCorrect ? (prev.streak || 0) + 1 : 0,
      lastSeen: new Date().toISOString()
    };
    state.progress.stats[topicId] = next;
    recordStudyActivity();
    saveProgress();
  }

  function getTodayCount() {
    const log = state.progress.dailyLog || {};
    return Number(log[todayKey()]) || 0;
  }

  function getStreakDays() {
    const log = state.progress.dailyLog || {};
    let days = 0;
    const cursor = new Date();
    if (!log[todayKey(cursor)]) {
      cursor.setDate(cursor.getDate() - 1);
    }
    for (let i = 0; i < 365; i++) {
      const k = todayKey(cursor);
      if (Number(log[k]) > 0) {
        days += 1;
        cursor.setDate(cursor.getDate() - 1);
      } else {
        break;
      }
    }
    return days;
  }

  function smartSortTopics(list) {
    const masteryWeight = { unknown: 0, fuzzy: 1, unlearned: 2, known: 3 };
    const tierWeight = { S: 0, A: 1, B: 2 };
    return list.slice().sort((a, b) => {
      const ma = masteryWeight[getTopicMastery(a.id)];
      const mb = masteryWeight[getTopicMastery(b.id)];
      if (ma !== mb) return ma - mb;
      const ta = tierWeight[getEffectiveTier(a)];
      const tb = tierWeight[getEffectiveTier(b)];
      if (ta !== tb) return ta - tb;
      const sa = (state.progress.stats[a.id] && state.progress.stats[a.id].lastSeen) || '';
      const sb = (state.progress.stats[b.id] && state.progress.stats[b.id].lastSeen) || '';
      return sa.localeCompare(sb);
    });
  }

  function matchesTierFilter(topic, filterTier) {
    if (!filterTier || filterTier === 'all') return true;
    const eff = getEffectiveTier(topic);
    if (filterTier === 'SA') return eff === 'S' || eff === 'A';
    return eff === filterTier;
  }

  function matchesMasteryFilter(status, filterMastery) {
    if (!filterMastery || filterMastery === 'all') return true;
    if (filterMastery === 'unmastered') return status !== 'known';
    return status === filterMastery;
  }

  function filterTopics(chapter, tier, mastery) {
    return state.topics.filter((t) => {
      if (chapter && chapter !== 'all' && t.chapterId !== chapter) return false;
      if (!matchesTierFilter(t, tier)) return false;
      if (mastery && !matchesMasteryFilter(getTopicMastery(t.id), mastery)) return false;
      return true;
    });
  }

  function getChapterShortTitle(chapterId) {
    const ch = state.chapterMap.get(chapterId);
    if (!ch) return chapterId || '';
    return ch.shortTitle || ch.title || chapterId;
  }

  function renderChapterChips(activeChapter, attrName, includeAll = true) {
    const chips = [];
    if (includeAll) {
      chips.push(
        `<button type="button" class="chip-btn${activeChapter === 'all' ? ' active' : ''}" data-${attrName}="all">全部 (${state.topics.length})</button>`
      );
    }
    for (const ch of state.chapters) {
      const label = ch.shortTitle || ch.title;
      chips.push(
        `<button type="button" class="chip-btn${activeChapter === ch.id ? ' active' : ''}" data-${attrName}="${escapeHtml(ch.id)}">${ch.order ? String(ch.order).padStart(2, '0') + ' ' : ''}${escapeHtml(label)}</button>`
      );
    }
    return `<div class="unit-pills">${chips.join('')}</div>`;
  }

  // ---------- Preferences & Theme ----------
  function getEffectiveTheme() {
    if (state.prefs.theme === 'dark' || state.prefs.theme === 'light') return state.prefs.theme;
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(PREFS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          if (['system', 'light', 'dark'].includes(parsed.theme)) state.prefs.theme = parsed.theme;
          if (typeof parsed.soundEffects === 'boolean') state.prefs.soundEffects = parsed.soundEffects;
          if (typeof parsed.autoNext === 'boolean') state.prefs.autoNext = parsed.autoNext;
          if (typeof parsed.quizAutoNext === 'boolean') state.prefs.quizAutoNext = parsed.quizAutoNext;
          if ([0, 1, 2].includes(Number(parsed.defaultMaskLevel))) state.prefs.defaultMaskLevel = Number(parsed.defaultMaskLevel);
          if (Number.isFinite(Number(parsed.ttsRate))) {
            state.prefs.ttsRate = Math.min(1.5, Math.max(0.75, Number(parsed.ttsRate)));
          }
        }
      }
    } catch {
      // Ignore storage errors
    }
    state.recite.maskLevel = state.prefs.defaultMaskLevel;
  }

  function savePrefs() {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(state.prefs));
    } catch {
      // Ignore
    }
  }

  function applyTheme() {
    const eff = getEffectiveTheme();
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', eff);
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', eff === 'dark' ? '#09090B' : '#F5F5F7');
    }
  }

  function toggleTheme() {
    const next = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
    state.prefs.theme = next;
    savePrefs();
    applyTheme();
  }

  // ---------- Progress Persistence ----------
  function emptyProgress() {
    return {
      version: 1,
      updatedAt: '',
      mastery: {},
      tierOverrides: {},
      stats: {},
      dailyLog: {},
      quizWrongIds: []
    };
  }

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state.progress = {
          version: 1,
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : '',
          mastery: parsed.mastery && typeof parsed.mastery === 'object' ? parsed.mastery : {},
          tierOverrides: parsed.tierOverrides && typeof parsed.tierOverrides === 'object' ? parsed.tierOverrides : {},
          stats: parsed.stats && typeof parsed.stats === 'object' ? parsed.stats : {},
          dailyLog: parsed.dailyLog && typeof parsed.dailyLog === 'object' ? parsed.dailyLog : {},
          quizWrongIds: Array.isArray(parsed.quizWrongIds) ? parsed.quizWrongIds.filter((x) => typeof x === 'string') : []
        };
      }
    } catch {
      state.progress = emptyProgress();
    }
  }

  function saveProgress() {
    state.progress.version = 1;
    state.progress.updatedAt = new Date().toISOString();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore quota errors
    }
  }

  function resetAllProgress() {
    state.progress = emptyProgress();
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(FLASHCARD_STORAGE_KEY);
      localStorage.removeItem(RECITE_STORAGE_KEY);
    } catch {
      // Ignore
    }
    state.flashcard.sessionRated = { known: 0, fuzzy: 0, unknown: 0 };
    state.flashcard.sessionWeakIds = [];
    state.flashcard.undoStack = [];
    state.flashcard.roundDone = false;
    updateHeaderProgress();
  }

  function updateHeaderProgress() {
    if (typeof document === 'undefined') return;
    const pill = document.getElementById('header-progress-pill');
    if (!pill) return;
    if (!state.loaded) return;
    const total = state.topics.length;
    let known = 0;
    for (const t of state.topics) {
      if (getTopicMastery(t.id) === 'known') known += 1;
    }
    pill.textContent = `${known}/${total}`;
  }

  // ---------- Flashcard & Recite Session Persistence ----------
  function saveFlashcardState() {
    try {
      localStorage.setItem(
        FLASHCARD_STORAGE_KEY,
        JSON.stringify({
          chapter: state.flashcard.chapter,
          tier: state.flashcard.tier,
          mastery: state.flashcard.mastery,
          smartMode: state.flashcard.smartMode,
          index: state.flashcard.index,
          order: state.flashcard.order
        })
      );
    } catch {
      // Ignore
    }
  }

  function restoreFlashcardState() {
    try {
      const raw = localStorage.getItem(FLASHCARD_STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return;
      if (typeof p.chapter === 'string') state.flashcard.chapter = p.chapter;
      if (typeof p.tier === 'string') state.flashcard.tier = p.tier;
      if (typeof p.mastery === 'string') state.flashcard.mastery = p.mastery;
      if (typeof p.smartMode === 'boolean') state.flashcard.smartMode = p.smartMode;
      if (Array.isArray(p.order)) {
        const valid = p.order.filter((id) => state.topicMap.has(id));
        if (valid.length > 0) {
          state.flashcard.order = valid;
          state.flashcard.index = Math.min(Math.max(0, Number(p.index) || 0), valid.length - 1);
        }
      }
    } catch {
      // Ignore
    }
  }

  function saveReciteState() {
    try {
      localStorage.setItem(
        RECITE_STORAGE_KEY,
        JSON.stringify({
          tier: state.recite.tier,
          chapter: state.recite.chapter,
          maskLevel: state.recite.maskLevel,
          index: state.recite.index
        })
      );
    } catch {
      // Ignore
    }
  }

  function restoreReciteState() {
    try {
      const raw = localStorage.getItem(RECITE_STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return;
      if (['SA', 'all', 'S', 'A', 'B'].includes(p.tier)) state.recite.tier = p.tier;
      if (typeof p.chapter === 'string') state.recite.chapter = p.chapter;
      if ([0, 1, 2].includes(Number(p.maskLevel))) state.recite.maskLevel = Number(p.maskLevel);
      if (Number.isFinite(Number(p.index))) state.recite.index = Math.max(0, Number(p.index));
    } catch {
      // Ignore
    }
  }

  // ---------- 3-in-1 Sync Engine (COMM1: & #comm-sync= & JSON) ----------
  function encodeUtf8Base64(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin);
  }

  function decodeBase64Utf8(rawB64) {
    let b64 = String(rawB64 || '').replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/');
    if (!b64) throw new Error('同步编码为空');
    const rem = b64.length % 4;
    if (rem === 2) b64 += '==';
    else if (rem === 3) b64 += '=';
    else if (rem === 1) throw new Error('同步编码长度损坏，请确认是否完整复制');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  function encodeProgressString() {
    const payload = JSON.stringify({
      v: 1,
      t: state.progress.updatedAt || new Date().toISOString(),
      m: state.progress.mastery || {},
      to: state.progress.tierOverrides || {},
      st: state.progress.stats || {},
      dl: state.progress.dailyLog || {},
      qw: state.progress.quizWrongIds || []
    });
    return SYNC_PREFIX + encodeUtf8Base64(payload);
  }

  function buildSyncUrl() {
    const base =
      typeof window !== 'undefined' && window.location
        ? window.location.origin && window.location.origin !== 'null'
          ? `${window.location.origin}${window.location.pathname}`
          : String(window.location.href || '').split('#')[0]
        : '';
    return `${base}${SYNC_HASH_KEY}${encodeProgressString()}`;
  }

  function decodePercentSafe(str) {
    const s = String(str || '');
    if (!/%[0-9A-Fa-f]{2}/.test(s)) return s;
    try {
      return decodeURIComponent(s);
    } catch {
      return s.replace(/%[0-9A-Fa-f]{2}/g, (match) => {
        try {
          return decodeURIComponent(match);
        } catch {
          return match;
        }
      });
    }
  }

  function normalizeDecodedObject(obj) {
    if (!obj || typeof obj !== 'object') throw new Error('无效的数据结构');
    return {
      version: 1,
      updatedAt: String(obj.t || obj.updatedAt || ''),
      mastery: obj.m && typeof obj.m === 'object' ? obj.m : obj.mastery && typeof obj.mastery === 'object' ? obj.mastery : {},
      tierOverrides:
        obj.to && typeof obj.to === 'object'
          ? obj.to
          : obj.tierOverrides && typeof obj.tierOverrides === 'object'
            ? obj.tierOverrides
            : {},
      stats: obj.st && typeof obj.st === 'object' ? obj.st : obj.stats && typeof obj.stats === 'object' ? obj.stats : {},
      dailyLog: obj.dl && typeof obj.dl === 'object' ? obj.dl : obj.dailyLog && typeof obj.dailyLog === 'object' ? obj.dailyLog : {},
      quizWrongIds: Array.isArray(obj.qw) ? obj.qw : Array.isArray(obj.quizWrongIds) ? obj.quizWrongIds : []
    };
  }

  function decodeProgressString(input) {
    let cleaned = String(input || '').replace(/：/g, ':').replace(/[\u200B-\u200D\uFEFF\u00AD]/g, '').trim();
    if (!cleaned) throw new Error('请先粘贴 COMM1 同步码、同步链接或选择备份文件');

    const hashIdx = cleaned.search(/#comm-sync=/i);
    if (hashIdx !== -1) {
      cleaned = decodePercentSafe(cleaned.slice(hashIdx + SYNC_HASH_KEY.length)).replace(/：/g, ':').trim();
    }

    const match = cleaned.match(/COMM1:([A-Za-z0-9+/=_\-\s]+)/i);
    if (match) {
      const captured = match[1];
      try {
        return normalizeDecodedObject(JSON.parse(decodeBase64Utf8(captured)));
      } catch {
        const firstToken = captured.trim().split(/\s+/)[0];
        if (firstToken) {
          return normalizeDecodedObject(JSON.parse(decodeBase64Utf8(firstToken)));
        }
        throw new Error('COMM1 同步码解析失败，请检查是否复制完整');
      }
    }

    if (cleaned.includes('{') && cleaned.includes('}')) {
      const start = cleaned.indexOf('{');
      const end = cleaned.lastIndexOf('}');
      return normalizeDecodedObject(JSON.parse(cleaned.slice(start, end + 1)));
    }

    throw new Error('无法识别格式：请粘贴 COMM1: 开头的同步码、#comm-sync= 链接或 .json 备份');
  }

  function buildImportPreview(decoded) {
    const knownIncoming = Object.values(decoded.mastery || {}).filter((v) => v === 'known').length;
    const totalMarkedIncoming = Object.keys(decoded.mastery || {}).length;
    const tierOverrideCount = Object.keys(decoded.tierOverrides || {}).length;
    const dayCount = Object.keys(decoded.dailyLog || {}).length;
    let newKnown = 0;
    for (const [id, st] of Object.entries(decoded.mastery || {})) {
      if (st === 'known' && getTopicMastery(id) !== 'known') newKnown += 1;
    }
    return {
      decoded,
      knownIncoming,
      totalMarkedIncoming,
      tierOverrideCount,
      dayCount,
      newKnown,
      updatedAt: decoded.updatedAt
    };
  }

  function applyImportedProgress(decoded, mode = 'merge') {
    if (mode === 'overwrite') {
      state.progress = {
        version: 1,
        updatedAt: new Date().toISOString(),
        mastery: { ...(decoded.mastery || {}) },
        tierOverrides: { ...(decoded.tierOverrides || {}) },
        stats: { ...(decoded.stats || {}) },
        dailyLog: { ...(decoded.dailyLog || {}) },
        quizWrongIds: Array.isArray(decoded.quizWrongIds) ? decoded.quizWrongIds.slice() : []
      };
    } else {
      const rank = { known: 3, fuzzy: 2, unknown: 1 };
      const nextMastery = { ...(state.progress.mastery || {}) };
      for (const [k, v] of Object.entries(decoded.mastery || {})) {
        if ((rank[v] || 0) >= (rank[nextMastery[k]] || 0)) {
          nextMastery[k] = v;
        }
      }
      const nextOverrides = { ...(state.progress.tierOverrides || {}), ...(decoded.tierOverrides || {}) };
      const nextStats = { ...(state.progress.stats || {}) };
      for (const [k, v] of Object.entries(decoded.stats || {})) {
        if (!v || typeof v !== 'object') continue;
        const cur = nextStats[k] || { right: 0, wrong: 0, streak: 0, lastSeen: '' };
        nextStats[k] = {
          right: Math.max(cur.right || 0, v.right || 0),
          wrong: Math.max(cur.wrong || 0, v.wrong || 0),
          streak: Math.max(cur.streak || 0, v.streak || 0),
          lastSeen: (cur.lastSeen || '') >= (v.lastSeen || '') ? cur.lastSeen || '' : v.lastSeen || ''
        };
      }
      const nextLog = { ...(state.progress.dailyLog || {}) };
      for (const [d, c] of Object.entries(decoded.dailyLog || {})) {
        nextLog[d] = Math.max(Number(nextLog[d]) || 0, Number(c) || 0);
      }
      const wrongSet = new Set([...(state.progress.quizWrongIds || []), ...(decoded.quizWrongIds || [])]);
      state.progress = {
        version: 1,
        updatedAt: new Date().toISOString(),
        mastery: nextMastery,
        tierOverrides: nextOverrides,
        stats: nextStats,
        dailyLog: nextLog,
        quizWrongIds: Array.from(wrongSet)
      };
    }
    saveProgress();
    updateHeaderProgress();
  }

  function checkIncomingSyncHash() {
    if (typeof window === 'undefined' || !window.location) return;
    const hash = window.location.hash || '';
    const idx = hash.toLowerCase().indexOf(SYNC_HASH_KEY);
    if (idx === -1) return;
    try {
      const decoded = decodeProgressString(hash.slice(idx));
      state.pendingSyncModal = buildImportPreview(decoded);
    } catch (err) {
      showToast(err && err.message ? err.message : '同步链接解析失败');
    }
  }

  function exportProgressJsonFile() {
    const data = JSON.stringify(
      {
        app: 'comm-review',
        version: 1,
        updatedAt: state.progress.updatedAt || new Date().toISOString(),
        mastery: state.progress.mastery || {},
        tierOverrides: state.progress.tierOverrides || {},
        stats: state.progress.stats || {},
        dailyLog: state.progress.dailyLog || {},
        quizWrongIds: state.progress.quizWrongIds || []
      },
      null,
      2
    );
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `comm-review-backup-${todayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---------- Local Chinese Speech Synthesis (Zero external requests) ----------
  let activeSpeakBtn = null;

  function clearActiveSpeakBtn() {
    if (activeSpeakBtn) {
      activeSpeakBtn.classList.remove('is-speaking');
      activeSpeakBtn = null;
    }
  }

  function stopSpeaking() {
    clearActiveSpeakBtn();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  function pickZhVoice() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return (
      voices.find((v) => /zh[-_]CN/i.test(v.lang) && v.localService) ||
      voices.find((v) => /zh[-_]CN/i.test(v.lang)) ||
      voices.find((v) => /^zh/i.test(v.lang)) ||
      null
    );
  }

  function speakChinese(text, btnEl) {
    const cleanText = stripClozeMarkers(text).replace(/\s+/g, ' ').trim();
    if (!cleanText) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      showToast('当前浏览器不支持中文语音朗读');
      return;
    }
    if (btnEl && activeSpeakBtn === btnEl && window.speechSynthesis.speaking) {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    try {
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'zh-CN';
      utter.rate = state.prefs.ttsRate || 1.05;
      const v = pickZhVoice();
      if (v) utter.voice = v;
      if (btnEl) {
        activeSpeakBtn = btnEl;
        btnEl.classList.add('is-speaking');
      }
      utter.onend = () => clearActiveSpeakBtn();
      utter.onerror = () => clearActiveSpeakBtn();
      window.speechSynthesis.speak(utter);
    } catch {
      clearActiveSpeakBtn();
      showToast('语音朗读暂不可用');
    }
  }

  function buildTopicSpeechText(topic) {
    if (!topic) return '';
    const parts = [topic.title];
    if (topic.scholar) parts.push(`代表学者：${topic.scholar}`);
    if (topic.summary) parts.push(topic.summary);
    const fw = Array.isArray(topic.framework) ? topic.framework : [];
    for (const g of fw) {
      if (g.heading) parts.push(g.heading);
      for (const p of g.points || []) {
        parts.push(stripClozeMarkers(p));
      }
    }
    return parts.join('。');
  }

  function renderSpeakButton(topicId, label = '', cls = '') {
    const isIcon = !label;
    return `<button type="button" class="speak-btn${isIcon ? ' is-icon-only' : ''}${cls ? ' ' + cls : ''}" data-speak-topic="${escapeHtml(topicId)}" aria-label="朗读考点" title="中文语音朗读">${ICONS.speaker}${label ? `<span>${escapeHtml(label)}</span>` : ''}</button>`;
  }

  // ---------- Subtle Web Audio SFX, Haptics & Celebration ----------
  let sfxCtx = null;

  function ensureAudioCtx() {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!sfxCtx) {
      try {
        sfxCtx = new Ctx();
      } catch {
        return null;
      }
    }
    if (sfxCtx.state === 'suspended') {
      sfxCtx.resume().catch(() => {});
    }
    return sfxCtx;
  }

  function playTone(ctx, freq, startOffset, duration, gainPeak, type = 'sine', slideTo = null) {
    try {
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore
    }
  }

  function playSfx(kind) {
    if (state.prefs && state.prefs.soundEffects === false) return;
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    if (kind === 'flip') {
      playTone(ctx, 540, 0, 0.055, 0.026, 'triangle', 320);
    } else if (kind === 'tick') {
      playTone(ctx, 760, 0, 0.03, 0.016, 'sine', 640);
    } else if (kind === 'known') {
      playTone(ctx, 523.25, 0, 0.14, 0.036, 'sine');
      playTone(ctx, 659.25, 0.055, 0.2, 0.04, 'sine');
    } else if (kind === 'fuzzy') {
      playTone(ctx, 392, 0, 0.09, 0.03, 'triangle', 349.23);
    } else if (kind === 'unknown') {
      playTone(ctx, 280, 0, 0.11, 0.034, 'triangle', 200);
    } else if (kind === 'complete') {
      playTone(ctx, 523.25, 0, 0.24, 0.038, 'sine');
      playTone(ctx, 659.25, 0.09, 0.28, 0.04, 'sine');
      playTone(ctx, 783.99, 0.18, 0.36, 0.044, 'sine');
    }
  }

  function triggerHaptic(pattern) {
    if (state.prefs && state.prefs.soundEffects === false) return;
    if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore
      }
    }
  }

  function launchCelebration() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = document.createElement('canvas');
    canvas.width = window.innerWidth;
    canvas.height = Math.min(window.innerHeight, 520);
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:' + canvas.height + 'px;pointer-events:none;z-index:200;';
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }
    const palette = ['#3B5BDB', '#748FFC', '#16A34A', '#9FC2B7', '#D97706'];
    const particles = [];
    const cx = canvas.width / 2;
    const cy = Math.min(180, canvas.height * 0.36);
    for (let i = 0; i < 40; i++) {
      const angle = (Math.PI * 2 * i) / 40 + (Math.random() - 0.5) * 0.35;
      const speed = 3.0 + Math.random() * 5.0;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 2.4,
        size: 3.5 + Math.random() * 4,
        color: palette[i % palette.length],
        rot: Math.random() * Math.PI,
        vRot: (Math.random() - 0.5) * 0.24,
        shape: i % 3 === 0 ? 'circle' : 'rect'
      });
    }
    const start = performance.now();
    const duration = 1300;
    function frame(now) {
      const elapsed = now - start;
      if (elapsed >= duration) {
        canvas.remove();
        return;
      }
      const alpha = Math.max(0, 1 - Math.pow(elapsed / duration, 1.8));
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.985;
        p.rot += p.vRot;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.62);
        }
        ctx.restore();
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---------- Parallel Data Loading ----------
  async function fetchJson(url) {
    const res = await fetch(url, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`加载失败：${url} (${res.status})`);
    return res.json();
  }

  async function loadAllData() {
    const [chapters, topics, quizzes] = await Promise.all([
      fetchJson('./data/chapters.json'),
      fetchJson('./data/topics.json'),
      fetchJson('./data/quizzes.json')
    ]);
    state.chapters = Array.isArray(chapters) ? chapters.slice().sort((a, b) => (a.order || 0) - (b.order || 0)) : [];
    state.topics = Array.isArray(topics) ? topics : [];
    state.quizzes = {
      mcq: Array.isArray(quizzes && quizzes.mcq) ? quizzes.mcq : [],
      match: Array.isArray(quizzes && quizzes.match) ? quizzes.match : [],
      essayExtras: Array.isArray(quizzes && quizzes.essayExtras) ? quizzes.essayExtras : []
    };
    state.chapterMap = new Map(state.chapters.map((c) => [c.id, c]));
    state.topicMap = new Map(state.topics.map((t) => [t.id, t]));
    state.loaded = true;
    state.loadError = '';
  }

  Object.assign(CommApp, {
    STORAGE_KEY,
    FLASHCARD_STORAGE_KEY,
    RECITE_STORAGE_KEY,
    PREFS_STORAGE_KEY,
    SYNC_PREFIX,
    SYNC_HASH_KEY,
    TIER_META,
    MASTERY_LABELS,
    ICONS,
    state,
    escapeHtml,
    cryptoRandomInt,
    cryptoShuffle,
    todayKey,
    showToast,
    flashButtonDone,
    formatSlides,
    stripClozeMarkers,
    renderClozeText,
    renderDiagramHtml,
    renderFrameworkHtml,
    renderAidDrawerHtml,
    getEffectiveTier,
    setTierOverride,
    cycleTopicTier,
    renderTierBadge,
    getTopicMastery,
    setTopicMastery,
    recordStudyActivity,
    recordTopicOutcome,
    getTodayCount,
    getStreakDays,
    smartSortTopics,
    matchesTierFilter,
    matchesMasteryFilter,
    filterTopics,
    getChapterShortTitle,
    renderChapterChips,
    getEffectiveTheme,
    loadPrefs,
    savePrefs,
    applyTheme,
    toggleTheme,
    loadProgress,
    saveProgress,
    resetAllProgress,
    updateHeaderProgress,
    saveFlashcardState,
    restoreFlashcardState,
    saveReciteState,
    restoreReciteState,
    encodeProgressString,
    buildSyncUrl,
    decodeProgressString,
    buildImportPreview,
    applyImportedProgress,
    checkIncomingSyncHash,
    exportProgressJsonFile,
    stopSpeaking,
    speakChinese,
    buildTopicSpeechText,
    renderSpeakButton,
    playSfx,
    triggerHaptic,
    launchCelebration,
    loadAllData
  });
})();
