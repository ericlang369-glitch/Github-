/* =========================================================
   传播学原理复习 — Hub Views
   Atlas (12-Ch Map + IME-safe Search + Manual S/A/B Override)
   Progress Dashboard (Ring + S/A/B Breakdown + 7-Day Chart + 3-in-1 COMM1 Sync)
   ========================================================= */
(() => {
  'use strict';

  const App = (window.CommApp = window.CommApp || {});

  function formatFileSize(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  }

  // =========================================================
  // 1. ATLAS VIEW (Search input stays mounted for IME safety!)
  // =========================================================
  function getAtlasFilteredTopics() {
    const a = App.state.atlas;
    const q = String(a.search || '').trim().toLowerCase();
    return App.state.topics.filter((t) => {
      if (a.chapter !== 'all' && t.chapterId !== a.chapter) return false;
      if (!App.matchesTierFilter(t, a.tier)) return false;
      if (q) {
        const hay = [
          t.title,
          t.enTitle,
          t.scholar,
          t.summary,
          t.prompt,
          App.stripClozeMarkers((t.framework || []).map((g) => `${g.heading} ${(g.points || []).join(' ')}`).join(' '))
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function renderAtlasTopicItemHtml(topic) {
    const { escapeHtml, getEffectiveTier, renderTierBadge, formatSlides, getTopicMastery, renderDiagramHtml, renderFrameworkHtml, renderAidDrawerHtml, ICONS } = App;
    const tier = getEffectiveTier(topic);
    const mastery = getTopicMastery(topic.id);
    const isOpen = Boolean(App.state.atlas.expandedTopics[topic.id]);
    const slideText = formatSlides(topic.slides);

    return `
      <div class="atlas-topic-item" data-atlas-topic-card="${escapeHtml(topic.id)}">
        <button type="button" class="atlas-topic-head" data-atlas-toggle-topic="${escapeHtml(topic.id)}" aria-expanded="${isOpen ? 'true' : 'false'}">
          <div class="atlas-topic-info">
            <div class="atlas-topic-title-row">
              <span class="mastery-dot is-${mastery}" aria-hidden="true"></span>
              <span>${escapeHtml(topic.title)}</span>
            </div>
            <div class="atlas-topic-meta">${escapeHtml(topic.scholar || topic.enTitle || '')}${slideText ? ` · ${escapeHtml(slideText)}` : ''}</div>
          </div>
          <div style="display:inline-flex;align-items:center;gap:6px;flex-shrink:0;">
            <span data-atlas-tier-slot="${escapeHtml(topic.id)}">${renderTierBadge(tier, { short: true })}</span>
            ${isOpen ? ICONS.chevronUp : ICONS.chevronDown}
          </div>
        </button>
        ${isOpen ? `
          <div class="atlas-topic-body">
            ${topic.summary ? `<div class="fc-summary-box">${escapeHtml(topic.summary)}</div>` : ''}
            ${renderDiagramHtml(topic.diagram)}
            ${renderFrameworkHtml(topic, { maskLevel: 0 })}
            ${renderAidDrawerHtml(topic, false)}
            <div class="atlas-topic-actions">
              <div class="tier-override-group" role="group" aria-label="调整重要等级">
                ${['S', 'A', 'B']
                  .map((lvl) => `<button type="button" class="tier-override-btn${tier === lvl ? ' active' : ''}" data-set-tier="${escapeHtml(topic.id)}:${lvl}" data-tier="${lvl}">${lvl} 级</button>`)
                  .join('')}
              </div>
              <div class="fc-nav-group">
                <button type="button" class="btn-ghost btn-sm" data-jump-fc-topic="${escapeHtml(topic.id)}">进闪卡</button>
                <button type="button" class="btn-ghost btn-sm" data-jump-recite-topic="${escapeHtml(topic.id)}">${ICONS.bookOpen} 去精背</button>
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function renderAtlasResultsHtml() {
    const a = App.state.atlas;
    const filtered = getAtlasFilteredTopics();
    if (filtered.length === 0) {
      return '<div class="empty-box">未找到匹配的考点，请尝试其他关键词或重置筛选。</div>';
    }
    const q = String(a.search || '').trim();
    const byChapter = new Map();
    for (const t of filtered) {
      if (!byChapter.has(t.chapterId)) byChapter.set(t.chapterId, []);
      byChapter.get(t.chapterId).push(t);
    }

    const html = [];
    for (const ch of App.state.chapters) {
      const list = byChapter.get(ch.id);
      if (!list || list.length === 0) continue;
      const known = list.filter((t) => App.getTopicMastery(t.id) === 'known').length;
      const isOpen = Boolean(q || a.chapter !== 'all' || a.expandedChapters[ch.id]);
      html.push(`
        <section class="atlas-chapter-card" id="atlas-ch-${App.escapeHtml(ch.id)}">
          <button type="button" class="atlas-chapter-head" data-atlas-toggle-ch="${App.escapeHtml(ch.id)}" aria-expanded="${isOpen ? 'true' : 'false'}">
            <div style="min-width:0;">
              <div class="atlas-chapter-title">${String(ch.order || '').padStart(2, '0')} · ${App.escapeHtml(ch.title)}</div>
              <div class="atlas-chapter-sub">${App.escapeHtml(App.formatSlides(ch.slides))}${ch.summary ? ` · ${App.escapeHtml(ch.summary)}` : ''}</div>
            </div>
            <span class="atlas-chapter-right">
              <span>${known}/${list.length}</span>
              ${isOpen ? App.ICONS.chevronUp : App.ICONS.chevronDown}
            </span>
          </button>
          ${isOpen ? `<div class="atlas-chapter-body">${list.map(renderAtlasTopicItemHtml).join('')}</div>` : ''}
        </section>
      `);
    }
    return html.join('');
  }

  function updateAtlasResultsOnly() {
    const host = document.getElementById('atlas-results');
    if (host) host.innerHTML = renderAtlasResultsHtml();
  }

  function patchAtlasTopicTier(topicId, newTier) {
    const slot = document.querySelector(`[data-atlas-tier-slot="${CSS.escape ? CSS.escape(topicId) : topicId}"]`);
    if (slot) slot.innerHTML = App.renderTierBadge(newTier, { short: true });
    document.querySelectorAll(`[data-set-tier^="${topicId}:"]`).forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tier === newTier);
    });
  }

  function renderAtlasView() {
    const a = App.state.atlas;
    return `
      <div class="filter-panel is-compact">
        <div class="search-bar-wrap">
          <span class="search-icon" aria-hidden="true">${App.ICONS.search}</span>
          <input type="search" id="atlas-search-input" class="search-input" placeholder="搜索理论、学者、关键词（如 沉默的螺旋 / 拉斯韦尔）" value="${App.escapeHtml(a.search)}" autocomplete="off">
          <button type="button" id="atlas-clear-search" class="search-clear-btn${a.search ? '' : ' hidden'}" aria-label="清空搜索">${App.ICONS.x}</button>
        </div>
        <div class="filter-row filter-row-units" style="margin-bottom:7px;">
          ${App.renderChapterChips(a.chapter, 'atlas-chapter', true)}
        </div>
        <div class="filter-row filter-row-tools">
          ${[
            { k: 'all', lbl: '全部等级' },
            { k: 'S', lbl: 'S 必背' },
            { k: 'A', lbl: 'A 要点' },
            { k: 'B', lbl: 'B 辨析' }
          ]
            .map((x) => `<button type="button" class="tool-pill${a.tier === x.k ? ' active' : ''}" data-atlas-tier="${x.k}">${x.lbl}</button>`)
            .join('')}
        </div>
      </div>

      <div id="atlas-results">${renderAtlasResultsHtml()}</div>
    `;
  }

  // =========================================================
  // 2. PROGRESS & 3-IN-1 COMM1 SYNC DASHBOARD
  // =========================================================
  function renderImportPreviewBody(preview) {
    const dt = preview.updatedAt ? new Date(preview.updatedAt) : null;
    const timeStr = dt && !Number.isNaN(dt.getTime()) ? dt.toLocaleString('zh-CN', { hour12: false }) : '未知';
    return `
      <div class="preview-stats-grid">
        <div class="preview-stat-row"><span class="preview-stat-lbl">备份内已掌握</span><span class="preview-stat-val">${preview.knownIncoming} 篇</span></div>
        <div class="preview-stat-row"><span class="preview-stat-lbl">全部标记记录</span><span class="preview-stat-val">${preview.totalMarkedIncoming} 篇</span></div>
        <div class="preview-stat-row"><span class="preview-stat-lbl">合并后预计新增已掌握</span><span class="preview-stat-val" style="color:var(--primary);">+${preview.newKnown} 篇</span></div>
        <div class="preview-stat-row"><span class="preview-stat-lbl">自定义等级调整</span><span class="preview-stat-val">${preview.tierOverrideCount} 项</span></div>
        <div class="preview-stat-row"><span class="preview-stat-lbl">打卡活跃天数</span><span class="preview-stat-val">${preview.dayCount} 天</span></div>
      </div>
      <div class="preview-time">备份时间：${App.escapeHtml(timeStr)}</div>
    `;
  }

  function renderProgressView() {
    const { state, STORAGE_KEY, ICONS, escapeHtml, getTopicMastery, getEffectiveTier, getTodayCount, getStreakDays, encodeProgressString, todayKey } = App;

    const total = state.topics.length;
    const counts = { known: 0, fuzzy: 0, unknown: 0, unlearned: 0 };
    const tierStats = { S: { total: 0, known: 0 }, A: { total: 0, known: 0 }, B: { total: 0, known: 0 } };
    for (const t of state.topics) {
      const m = getTopicMastery(t.id);
      counts[m] += 1;
      const tier = getEffectiveTier(t);
      tierStats[tier].total += 1;
      if (m === 'known') tierStats[tier].known += 1;
    }

    const masteryPct = total > 0 ? Math.round((counts.known / total) * 100) : 0;
    const todayCount = getTodayCount();
    const streakDays = getStreakDays();
    const radius = 46;
    const circumference = 2 * Math.PI * radius;
    const visualPct = counts.known > 0 ? Math.max(2, masteryPct) : 0;
    const dashOffset = circumference * (1 - visualPct / 100);
    const ringColor = masteryPct === 100 ? 'var(--success)' : 'var(--primary)';

    // Last 7 days mini bar chart
    const days = [];
    let maxDay = 1;
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const k = todayKey(d);
      const val = Number((state.progress.dailyLog || {})[k]) || 0;
      if (val > maxDay) maxDay = val;
      days.push({
        label: i === 0 ? '今天' : `${d.getMonth() + 1}/${d.getDate()}`,
        val,
        isToday: i === 0
      });
    }

    const chapterRowsHtml = state.chapters
      .map((ch) => {
        const list = state.topics.filter((t) => t.chapterId === ch.id);
        const chTotal = list.length;
        const chKnown = list.filter((t) => getTopicMastery(t.id) === 'known').length;
        const chPct = chTotal > 0 ? Math.round((chKnown / chTotal) * 100) : 0;
        return `
          <div class="chapter-prog-row">
            <button type="button" class="chapter-prog-main" data-jump-ch-fc="${escapeHtml(ch.id)}" aria-label="刷 ${escapeHtml(ch.title)} 闪卡">
              <div class="unit-bar-head">
                <span class="unit-bar-title">${String(ch.order).padStart(2, '0')} · ${escapeHtml(ch.shortTitle || ch.title)}</span>
                <span class="unit-bar-meta">${chKnown}/${chTotal} · ${chPct}%</span>
              </div>
              <div class="unit-bar-track"><div class="unit-bar-fill" style="width:${chPct}%;"></div></div>
            </button>
            <button type="button" class="btn-ghost btn-sm" data-jump-ch-recite="${escapeHtml(ch.id)}">精背</button>
          </div>
        `;
      })
      .join('');

    const exportedText = encodeProgressString();
    const sub = state.progressSubTab === 'manual' ? 'manual' : 'sync';
    const subIdx = sub === 'manual' ? 1 : 0;
    const preview = state.importPreview;
    const fileMeta = state.importFileMeta;

    const statusBanners = `
      ${state.importError ? `<div class="import-banner error" role="alert">${escapeHtml(state.importError)}</div>` : ''}
      ${state.importSuccess ? `<div class="import-banner success" role="status">${escapeHtml(state.importSuccess)}</div>` : ''}
    `;

    const syncPane = `
      <div class="sync-sub-panel">
        <p class="sync-lead">将链接发到微信或电脑浏览器，打开即可弹窗预览并合并学习进度，完全本地加密编码、不依赖服务器。</p>
        <button type="button" id="copy-sync-link-btn" class="btn-primary">${ICONS.link} 复制同步链接</button>
        <div class="sync-secondary-row">
          <button type="button" id="copy-export-btn" class="btn-ghost">${ICONS.copy} 复制 COMM1 码</button>
          <button type="button" id="download-json-btn" class="btn-ghost">${ICONS.download} 导出 .json</button>
        </div>
        ${statusBanners}
        <details class="sync-code-details">
          <summary>展开原始同步码（COMM1:）</summary>
          <textarea id="export-textarea" class="data-textarea" readonly aria-label="原始同步码">${escapeHtml(exportedText)}</textarea>
        </details>
      </div>
    `;

    const manualPane = `
      <div class="sync-sub-panel">
        <div id="import-dropzone" class="upload-dropzone" role="button" tabindex="0" aria-label="点击选择或拖拽备份文件">
          <div class="upload-dropzone-icon">${ICONS.uploadCloud}</div>
          <div class="upload-dropzone-title">点击选择或拖拽 <code>.json</code> / <code>.txt</code> 备份文件</div>
          <div class="upload-dropzone-sub">先预览差异，确认后再写入本机</div>
        </div>
        <input type="file" id="import-file-input" accept=".json,.txt,application/json,text/plain" class="hidden">
        ${fileMeta ? `
          <div class="file-pill-row">
            <div class="file-pill-info">
              ${ICONS.fileJson}
              <span class="file-pill-name">${escapeHtml(fileMeta.name)}</span>
              <span class="file-pill-size">${escapeHtml(formatFileSize(fileMeta.size))}</span>
            </div>
            <button type="button" id="clear-import-file-btn" class="file-pill-clear">移除</button>
          </div>
        ` : ''}
        <textarea id="import-textarea" class="data-textarea" placeholder="粘贴 #comm-sync= 链接、COMM1: 同步码或 JSON 备份">${escapeHtml(state.importDraft || '')}</textarea>
        <div class="import-quick-row">
          <button type="button" id="paste-clipboard-btn" class="btn-ghost">${ICONS.clipboard} 粘贴剪贴板</button>
          <button type="button" id="parse-import-btn" class="btn-ghost">${ICONS.shieldCheck} 解析预览</button>
        </div>
        ${statusBanners}
        ${preview ? `
          <div class="import-preview-card" role="region" aria-label="导入前预览">
            <div class="import-preview-head">
              <span class="import-preview-title">${ICONS.shieldCheck} 已识别进度备份</span>
              <span style="font-size:12px;color:var(--text-muted);">确认后生效</span>
            </div>
            ${renderImportPreviewBody(preview)}
            <div class="import-preview-actions">
              <button type="button" id="import-merge-btn" class="btn-primary">${ICONS.upload} 确认合并导入（推荐）</button>
              <div class="import-preview-secondary">
                <button type="button" id="import-overwrite-btn" class="btn-ghost">${ICONS.download} 覆盖导入</button>
                <button type="button" id="import-clear-preview-btn" class="btn-ghost">取消</button>
              </div>
            </div>
          </div>
        ` : `
          <div class="import-btn-row">
            <button type="button" id="import-merge-btn" class="btn-primary">${ICONS.upload} 合并导入</button>
            <button type="button" id="import-overwrite-btn" class="btn-ghost">${ICONS.download} 覆盖导入</button>
          </div>
        `}
      </div>
    `;

    return `
      <div class="card-box">
        <h2>复习总览</h2>
        <div class="dashboard-hero">
          <div class="progress-ring-wrap">
            <svg class="progress-ring" width="112" height="112" viewBox="0 0 112 112" role="img" aria-label="总掌握率 ${masteryPct}%">
              <circle class="progress-ring-bg" cx="56" cy="56" r="${radius}"></circle>
              <circle class="progress-ring-fill" cx="56" cy="56" r="${radius}" style="stroke:${ringColor};" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"></circle>
            </svg>
            <div class="progress-ring-label">
              <span class="progress-ring-pct">${masteryPct}%</span>
              <span class="progress-ring-sub">总掌握率</span>
            </div>
          </div>

          <div class="hero-metrics">
            <div class="metric-tile"><div class="metric-val">${counts.known}/${total}</div><div class="metric-lbl">已掌握考点</div></div>
            <div class="metric-tile"><div class="metric-val">${todayCount}</div><div class="metric-lbl">今日复习次数</div></div>
            <div class="metric-tile"><div class="metric-val">${streakDays} 天</div><div class="metric-lbl">连续打卡</div></div>
            <div class="metric-tile"><div class="metric-val">${(state.progress.quizWrongIds || []).length}</div><div class="metric-lbl">待清错题</div></div>
          </div>
        </div>

        <div class="tier-stats-grid">
          ${['S', 'A', 'B']
            .map((lvl) => {
              const st = tierStats[lvl];
              const pct = st.total > 0 ? Math.round((st.known / st.total) * 100) : 0;
              return `
                <div class="tier-stat-card">
                  <div class="tier-stat-top">${App.renderTierBadge(lvl, { short: true })}<span>${pct}%</span></div>
                  <div class="tier-stat-num">${st.known} / ${st.total}</div>
                  <div class="unit-bar-track"><div class="unit-bar-fill tier-fill-${lvl.toLowerCase()}" style="width:${pct}%;"></div></div>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="card-box">
        <h2>近 7 日复习热度</h2>
        <div class="mini-chart-row">
          ${days
            .map((d) => {
              const h = d.val > 0 ? Math.max(10, Math.round((d.val / maxDay) * 100)) : 0;
              return `
                <div class="mini-chart-col">
                  <span class="mini-chart-val">${d.val > 0 ? d.val : ''}</span>
                  <div class="mini-chart-bar-wrap"><div class="mini-chart-bar${d.isToday ? ' is-today' : ''}${d.val === 0 ? ' is-empty' : ''}" style="height:${h}%;"></div></div>
                  <span class="mini-chart-lbl">${escapeHtml(d.label)}</span>
                </div>
              `;
            })
            .join('')}
        </div>
      </div>

      <div class="card-box">
        <h2>12 章掌握度（点击刷闪卡 / 右侧进精背）</h2>
        <div class="chapter-progress-list">${chapterRowsHtml}</div>
      </div>

      <div class="card-box">
        <h2>跨端同步与备份</h2>
        <div class="seg-control" style="--seg-count:2;--seg-idx:${subIdx};">
          <div class="seg-indicator" aria-hidden="true"></div>
          <button type="button" class="seg-btn${sub === 'sync' ? ' active' : ''}" data-progress-sub="sync">一键同步</button>
          <button type="button" class="seg-btn${sub === 'manual' ? ' active' : ''}" data-progress-sub="manual">导入恢复</button>
        </div>
        ${sub === 'manual' ? manualPane : syncPane}
        <div class="storage-foot-row">
          <span class="storage-key-hint">本地独立存储：<code>${escapeHtml(STORAGE_KEY)}</code></span>
          <button type="button" id="open-reset-modal-btn" class="btn-ghost btn-sm btn-danger-outline">${ICONS.trash} 重置全部进度</button>
        </div>
      </div>
    `;
  }

  // =========================================================
  // 3. MODALS (Incoming Sync Preview + Reset Double Confirm)
  // =========================================================
  function renderModals() {
    const root = typeof document !== 'undefined' ? document.getElementById('sync-modal-root') : null;
    if (!root) return '';
    const { state, ICONS } = App;

    if (state.pendingSyncModal) {
      const html = `
        <div class="sync-modal-backdrop" id="sync-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="sync-modal-title">
          <div class="sync-modal">
            <div class="sync-modal-head">
              <span class="sync-modal-icon" aria-hidden="true">${ICONS.shieldCheck}</span>
              <div style="flex:1;min-width:0;">
                <h3 id="sync-modal-title" class="sync-modal-title">检测到跨端同步进度</h3>
                <p class="sync-modal-sub">请先确认下方摘要，再选择合并或覆盖（绝不会静默覆盖现有记录）</p>
              </div>
              <button type="button" id="sync-modal-x-btn" class="icon-btn" aria-label="关闭">${ICONS.x}</button>
            </div>
            ${renderImportPreviewBody(state.pendingSyncModal)}
            <div class="sync-modal-actions">
              <button type="button" id="sync-modal-merge-btn" class="btn-primary">${ICONS.upload} 合并同步（推荐）</button>
              <div class="sync-modal-sub-actions">
                <button type="button" id="sync-modal-overwrite-btn" class="btn-ghost">${ICONS.download} 覆盖同步</button>
                <button type="button" id="sync-modal-close-btn" class="btn-ghost">暂不导入</button>
              </div>
            </div>
          </div>
        </div>
      `;
      root.innerHTML = html;
      return html;
    }

    if (state.pendingResetModal) {
      const html = `
        <div class="sync-modal-backdrop" id="reset-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="reset-modal-title">
          <div class="sync-modal">
            <div class="sync-modal-head">
              <span class="sync-modal-icon is-danger" aria-hidden="true">${ICONS.trash}</span>
              <div style="flex:1;min-width:0;">
                <h3 id="reset-modal-title" class="sync-modal-title">确认重置全部进度？</h3>
                <p class="sync-modal-sub">将清空已掌握标记、等级覆盖、错题本和打卡记录，此操作不可撤销。</p>
              </div>
              <button type="button" id="reset-modal-cancel-btn" class="icon-btn" aria-label="关闭">${ICONS.x}</button>
            </div>
            <div class="sync-modal-actions">
              <button type="button" id="reset-modal-confirm-btn" class="btn-danger-solid">确认清空并重置</button>
              <button type="button" id="reset-modal-cancel-btn-2" class="btn-ghost">取消</button>
            </div>
          </div>
        </div>
      `;
      root.innerHTML = html;
      return html;
    }

    root.innerHTML = '';
    return '';
  }

  Object.assign(App, {
    renderAtlasView,
    updateAtlasResultsOnly,
    patchAtlasTopicTier,
    renderProgressView,
    renderModals
  });
})();
