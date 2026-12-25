/* =========================================================
   传播学原理复习 — Recite View (Cloze & Blind Oral Recall)
   ========================================================= */
(() => {
  'use strict';

  const App = (window.CommApp = window.CommApp || {});

  function rebuildReciteOrder(keepTopicId = null) {
    const r = App.state.recite;
    const prevId = keepTopicId || (r.order.length ? r.order[r.index] : null);
    const list = App.filterTopics(r.chapter, r.tier, 'all');
    r.order = list.map((t) => t.id);
    if (prevId && r.order.includes(prevId)) {
      r.index = r.order.indexOf(prevId);
    } else {
      r.index = 0;
    }
    r.allRevealed = false;
    App.saveReciteState();
  }

  function jumpToReciteTopic(topicId) {
    const topic = App.state.topicMap.get(topicId);
    if (!topic) return;
    const r = App.state.recite;
    // Ensure filter includes the target topic
    if (r.chapter !== 'all' && r.chapter !== topic.chapterId) r.chapter = 'all';
    if (!App.matchesTierFilter(topic, r.tier)) r.tier = 'all';
    rebuildReciteOrder(topicId);
    App.state.tab = 'recite';
    App.saveReciteState();
    if (typeof App.render === 'function') App.render();
  }

  function renderReciteView() {
    const r = App.state.recite;
    const { ICONS, escapeHtml, getEffectiveTier, renderTierBadge, getChapterShortTitle, formatSlides, renderDiagramHtml, renderFrameworkHtml, renderAidDrawerHtml, renderSpeakButton, getTopicMastery } = App;

    const filterBar = `
      <div class="filter-panel is-compact">
        <div class="filter-row filter-row-units" style="margin-bottom:7px;">
          <div class="unit-pills">
            ${[
              { k: 'SA', lbl: 'S+A 必背' },
              { k: 'all', lbl: '全部' },
              { k: 'S', lbl: '仅 S 级' },
              { k: 'A', lbl: '仅 A 级' },
              { k: 'B', lbl: '仅 B 级' }
            ]
              .map((item) => `<button type="button" class="chip-btn${r.tier === item.k ? ' active is-primary-chip' : ''}" data-recite-tier="${item.k}">${item.lbl}</button>`)
              .join('')}
          </div>
        </div>
        <div class="filter-row">
          <select id="recite-chapter-select" class="select-sm" aria-label="背诵章节筛选">
            <option value="all"${r.chapter === 'all' ? ' selected' : ''}>全部章节</option>
            ${App.state.chapters.map((c) => `<option value="${escapeHtml(c.id)}"${r.chapter === c.id ? ' selected' : ''}>${String(c.order).padStart(2, '0')} ${escapeHtml(c.shortTitle || c.title)}</option>`).join('')}
          </select>
          <span class="progress-pill">${r.order.length > 0 ? `${Math.min(r.index + 1, r.order.length)} / ${r.order.length}` : '0 / 0'}</span>
        </div>
      </div>
    `;

    const maskIdx = [0, 1, 2].includes(r.maskLevel) ? r.maskLevel : 1;
    const maskBar = `
      <div class="seg-control" style="--seg-count:3;--seg-idx:${maskIdx};margin-bottom:10px;" role="tablist" aria-label="遮罩档位">
        <div class="seg-indicator" aria-hidden="true"></div>
        <button type="button" class="seg-btn${maskIdx === 0 ? ' active' : ''}" data-recite-mask="0">全显熟读</button>
        <button type="button" class="seg-btn${maskIdx === 1 ? ' active' : ''}" data-recite-mask="1">挖空背框架</button>
        <button type="button" class="seg-btn${maskIdx === 2 ? ' active' : ''}" data-recite-mask="2">全遮盲背</button>
      </div>
    `;

    if (!r.order.length) {
      return `${filterBar}${maskBar}<div class="empty-box">当前筛选下没有背诵篇目，可切换为「全部」等级或章节。</div>`;
    }

    const topic = App.state.topicMap.get(r.order[Math.min(r.index, r.order.length - 1)]);
    if (!topic) return `${filterBar}${maskBar}<div class="empty-box">篇目数据缺失</div>`;

    const tier = getEffectiveTier(topic);
    const mastery = getTopicMastery(topic.id);
    const slideText = formatSlides(topic.slides);
    const diagramRaw = renderDiagramHtml(topic.diagram);
    const isDiagramVeiled = maskIdx === 2 && !r.allRevealed && !r.diagramRevealed[topic.id];

    const diagramSection = diagramRaw
      ? `
        <div class="recite-diagram-toolbar">
          <span>结构模型图</span>
          ${maskIdx === 2 ? `<button type="button" class="btn-ghost btn-sm" data-recite-toggle-diagram="${escapeHtml(topic.id)}">${isDiagramVeiled ? `${ICONS.eye} 展开图示` : `${ICONS.eyeOff} 隐藏防剧透`}</button>` : ''}
        </div>
        <div class="diagram-spoiler-wrap${isDiagramVeiled ? ' is-veiled' : ''}" id="recite-diagram-wrap">
          ${diagramRaw}
          ${isDiagramVeiled ? `<button type="button" class="diagram-veil-btn" data-recite-toggle-diagram="${escapeHtml(topic.id)}">${ICONS.eye} 全遮盲背已隐藏图示 · 点击展开核对</button>` : ''}
        </div>
      `
      : '';

    const fwHtml = renderFrameworkHtml(topic, {
      maskLevel: maskIdx,
      revealedCloze: r.revealedCloze,
      revealedPoints: r.revealedPoints,
      allRevealed: r.allRevealed
    });

    const aidHtml = renderAidDrawerHtml(topic, false);

    return `
      ${filterBar}
      ${maskBar}

      <div class="recite-controls-bar">
        ${maskIdx > 0
          ? `<button type="button" class="btn-ghost btn-sm" id="recite-reveal-all-btn">${r.allRevealed ? `${ICONS.eyeOff} 全部重遮` : `${ICONS.eye} 全部揭晓`}</button>`
          : '<span style="font-size:12px;color:var(--text-muted);">高亮显示核心采分词</span>'}
        <div class="fc-nav-group">
          <button type="button" class="btn-ghost btn-sm" id="recite-prev-btn"${r.index <= 0 ? ' disabled' : ''}>${ICONS.arrowLeft} 上一篇</button>
          <button type="button" class="btn-ghost btn-sm" id="recite-next-btn"${r.index >= r.order.length - 1 ? ' disabled' : ''}>下一篇 ${ICONS.arrowRight}</button>
        </div>
      </div>

      <article class="recite-card">
        <div class="recite-head-top">
          <div style="min-width:0;flex:1;">
            <div class="fc-badges">
              <span class="badge badge-chapter">${escapeHtml(getChapterShortTitle(topic.chapterId))}</span>
              ${slideText ? `<span class="badge badge-slide">${escapeHtml(slideText)}</span>` : ''}
              ${renderTierBadge(tier, { interactive: true, topicId: topic.id, short: true })}
              ${mastery !== 'unlearned' ? `<span class="badge badge-mastery-${mastery}">${escapeHtml(App.MASTERY_LABELS[mastery])}</span>` : ''}
            </div>
            <h2 class="recite-title">${escapeHtml(topic.title)}</h2>
            <div class="recite-meta-line">
              ${topic.enTitle ? `<span>${escapeHtml(topic.enTitle)}</span>` : ''}
              ${topic.scholar ? `<span>· ${escapeHtml(topic.scholar)}</span>` : ''}
            </div>
          </div>
          ${renderSpeakButton(topic.id, '朗读')}
        </div>

        ${topic.summary ? `<div class="recite-summary">${maskIdx === 2 && !r.allRevealed ? `<strong>背诵提示：</strong>${escapeHtml(topic.prompt || '请口述核心定义与分点框架。')}` : escapeHtml(topic.summary)}</div>` : ''}

        ${diagramSection}

        <div id="recite-fw-host">${fwHtml}</div>

        ${aidHtml}

        <div class="recite-rate-bar">
          <div class="recite-rate-label">
            <span>口述自评（同步写入全局掌握度与今日统计）</span>
          </div>
          <div class="fc-actions">
            <button type="button" class="action-btn btn-unknown" data-recite-rate="unknown">
              <span class="action-btn-glyph">${ICONS.x}</span>
              <span class="action-btn-label">卡壳重背</span>
            </button>
            <button type="button" class="action-btn btn-fuzzy" data-recite-rate="fuzzy">
              <span class="action-btn-glyph">${ICONS.help}</span>
              <span class="action-btn-label">基本背出</span>
            </button>
            <button type="button" class="action-btn btn-known" data-recite-rate="known">
              <span class="action-btn-glyph">${ICONS.check}</span>
              <span class="action-btn-label">完整背出</span>
            </button>
          </div>
        </div>
      </article>
    `;
  }

  function rateCurrentRecite(status) {
    const r = App.state.recite;
    if (!r.order.length) return;
    const topicId = r.order[Math.min(r.index, r.order.length - 1)];
    App.setTopicMastery(topicId, status);
    App.playSfx(status);
    App.triggerHaptic(status === 'known' ? 12 : 8);
    const labelMap = { known: '完整背出', fuzzy: '基本背出', unknown: '卡壳重背' };
    App.showToast(`已标记「${labelMap[status] || status}」`);
    if (App.state.prefs.autoNext && r.index < r.order.length - 1) {
      r.index += 1;
      r.allRevealed = false;
      App.saveReciteState();
    }
    if (typeof App.render === 'function') App.render();
  }

  Object.assign(App, {
    rebuildReciteOrder,
    jumpToReciteTopic,
    renderReciteView,
    rateCurrentRecite
  });
})();
