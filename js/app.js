/**
 * NightBefore Studio Client Logic
 * Renders sidebar dynamically from window.SYNAPSE_REGISTRY and lazy-loads data/*.js on demand.
 */
(function () {
  const REGISTRY = window.SYNAPSE_REGISTRY || [];
  const TRACKS = window.SYNAPSE_TRACKS || [{ id: 'all', label: 'All', desc: 'Full curriculum' }];
  const TRACK_STORAGE_KEY = 'nightbefore_track_v1';
  const HIGH_YIELD_STAR_SVG = `<svg viewBox="0 0 24 24" width="11" height="11" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.3l-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9L12 2.5z"/></svg>`;

  function loadActiveTrack() {
    try {
      const saved = localStorage.getItem(TRACK_STORAGE_KEY);
      if (saved && TRACKS.some(t => t.id === saved)) return saved;
    } catch (e) {}
    return 'all';
  }

  function saveActiveTrack(trackId) {
    try {
      localStorage.setItem(TRACK_STORAGE_KEY, trackId);
    } catch (e) {}
  }

  let activeTrack = loadActiveTrack();

  function getTrackObj(trackId) {
    return TRACKS.find(t => t.id === trackId) || TRACKS[0];
  }

  function subjectMatchesTrack(sub, trackObj) {
    if (!trackObj || trackObj.id === 'all') return true;
    if (trackObj.id === 'hy') return Boolean(sub.highYield);
    return Array.isArray(trackObj.subjects) && trackObj.subjects.includes(sub.id);
  }

  function renderTrackBar() {
    const bar = document.getElementById('sidebar-tracks');
    if (!bar) return;
    bar.innerHTML = TRACKS.map(track => {
      const activeCls = track.id === activeTrack ? ' is-active' : '';
      const hyCls = track.id === 'hy' ? ' track-pill-hy' : '';
      const icon = track.id === 'hy' ? HIGH_YIELD_STAR_SVG : '';
      return `<button class="track-pill${hyCls}${activeCls}" type="button" onclick="selectTrack('${track.id}')" title="${escapeHtml(track.desc || track.label)}">${icon}<span>${escapeHtml(track.label)}</span></button>`;
    }).join('');
  }

  function selectTrack(trackId) {
    if (!TRACKS.some(t => t.id === trackId)) return;
    activeTrack = trackId;
    saveActiveTrack(trackId);
    renderTrackBar();
    renderSidebar();
  }

  // Build fast lookup tables from the registry
  const categoryById = new Map();
  const categoryByKey = new Map();
  const subjectById = new Map();
  const parentCategoryBySubject = new Map();

  REGISTRY.forEach(cat => {
    categoryById.set(cat.id, cat);
    categoryByKey.set(cat.key, cat);
    cat.subjects.forEach(sub => {
      subjectById.set(sub.id, sub);
      parentCategoryBySubject.set(sub.id, cat.id);
    });
  });

  let currentSubject = 'java';
  let currentDepth = 2;
  let savedDepthBeforeRecall = 2;
  let isActiveRecall = false;
  let reviewOnlyMode = false;
  let mmInstance = null;
  let currentRoot = null;
  let transformer = null;

  // Lazy-loading script cache (Zero-CORS, 100% offline file:/// safe)
  const pendingLoads = new Map();
  let latestRequestedSubject = null;

  function ensureSubjectLoaded(subjectId) {
    if (window.SYNAPSE_DATA && window.SYNAPSE_DATA[subjectId]) {
      return Promise.resolve(window.SYNAPSE_DATA[subjectId]);
    }
    if (pendingLoads.has(subjectId)) {
      return pendingLoads.get(subjectId);
    }

    const promise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = `data/${subjectId}.js`;
      script.async = true;
      script.onload = () => {
        pendingLoads.delete(subjectId);
        if (window.SYNAPSE_DATA && window.SYNAPSE_DATA[subjectId]) {
          resolve(window.SYNAPSE_DATA[subjectId]);
        } else {
          reject(new Error(`Module data/${subjectId}.js loaded without registering SYNAPSE_DATA['${subjectId}'].`));
        }
      };
      script.onerror = () => {
        pendingLoads.delete(subjectId);
        reject(new Error(`Failed to load data/${subjectId}.js`));
      };
      document.body.appendChild(script);
    });

    pendingLoads.set(subjectId, promise);
    return promise;
  }

  // Tactile Audio-Haptic Feedback for Auto-Assist
  let audioCtx = null;
  window.playAutoAssistFeedback = function () {
    try {
      if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (AudioContext) audioCtx = new AudioContext();
      }
      if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume();
      }
      if (audioCtx) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        const now = audioCtx.currentTime;
        // Crisp high-tech magnetic lock-on blip (750Hz -> 980Hz in 35ms)
        osc.frequency.setValueAtTime(750, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.035);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.04);
      }
    } catch (e) {}
    try {
      if (navigator.vibrate) navigator.vibrate(10);
    } catch (e) {}
  };

  function renderSidebar() {
    const container = document.getElementById('sidebar-subjects');
    const badge = document.getElementById('sidebar-badge');
    const trackObj = getTrackObj(activeTrack);
    renderTrackBar();

    const filteredCats = REGISTRY.map(cat => ({
      cat,
      subjects: cat.subjects.filter(sub => subjectMatchesTrack(sub, trackObj))
    })).filter(group => group.subjects.length > 0);

    const totalVisibleSubjects = filteredCats.reduce((sum, g) => sum + g.subjects.length, 0);
    if (badge) {
      badge.textContent = trackObj.id === 'all'
        ? `${REGISTRY.length} Divisions`
        : `${totalVisibleSubjects} Topics`;
    }
    if (!container) return;

    const currentParentCat = parentCategoryBySubject.get(currentSubject);
    const hasCurrentVisible = filteredCats.some(g => g.cat.id === currentParentCat);

    container.innerHTML = filteredCats.map(({ cat, subjects }, idx) => {
      const shouldOpen = trackObj.id === 'all'
        ? Boolean(cat.defaultOpen)
        : (hasCurrentVisible ? cat.id === currentParentCat : idx === 0);
      const collapsedClass = shouldOpen ? '' : ' collapsed';
      const buttonsHtml = subjects.map(sub => {
        const activeClass = sub.id === currentSubject ? ' active' : '';
        const disabledClass = sub.soon ? ' sub-disabled' : '';
        const clickHandler = sub.soon
          ? `showToast('${sub.soonMessage.replace(/'/g, "\\'")}', '⏳')`
          : `switchSubject('${sub.id}')`;
        const hyBadge = sub.highYield
          ? `<span class="badge-high-yield" title="High Yield — Top Interview Priority">${HIGH_YIELD_STAR_SVG}</span>`
          : '';
        const soonBadge = sub.soon ? `<span class="badge-soon">SOON</span>` : '';
        const nameBlock = (hyBadge || soonBadge)
          ? `<div class="sub-name-wrap"><span class="sub-name">${sub.name}</span>${hyBadge}${soonBadge}</div>`
          : `<span class="sub-name">${sub.name}</span>`;

        return `
          <button class="sub-btn${activeClass}${disabledClass}" data-sub="${sub.id}" onclick="${clickHandler}" title="${sub.tooltip}">
            <span class="sub-icon" title="${sub.name}">
              ${sub.icon}
            </span>
            <div class="sub-info">
              ${nameBlock}
              <span class="sub-desc">${sub.desc}</span>
            </div>
            <kbd class="sub-shortcut">${sub.key}</kbd>
          </button>`;
      }).join('');

      return `
        <div class="category-group${collapsedClass}" id="cat-${cat.id}">
          <button class="cat-header" onclick="toggleCategory('${cat.id}')" title="${cat.tooltip}">
            <div class="cat-title-wrap">
              <span class="cat-icon">${cat.icon}</span>
              <span class="cat-title">${cat.title}</span>
            </div>
            <div class="cat-meta">
              <kbd class="cat-shortcut">${cat.key}</kbd>
              <span class="cat-chevron">▾</span>
            </div>
          </button>
          <div class="cat-content">
            ${buttonsHtml}
          </div>
        </div>`;
    }).join('');
  }

  function processCodeCruxHighlighting() {
    const codeBlocks = document.querySelectorAll('.markmap-foreign pre code');
    codeBlocks.forEach(el => {
      if (el.dataset.cruxDoneV3) return;
      el.dataset.cruxDoneV3 = 'true';
      if (window.hljs && !el.dataset.highlighted) {
        try { window.hljs.highlightElement(el); } catch (e) {}
      }

      // 1. Process Word/Token-level highlighting: [hl]target[/hl]
      const hlRegex = /\[(?:<[^>]+>)*hl(?:<[^>]+>)*\]([\s\S]*?)\[(?:<[^>]+>)*\/(?:<[^>]+>)*hl(?:<[^>]+>)*\]/gi;
      el.innerHTML = el.innerHTML.replace(hlRegex, (_, inner) => {
        const cleaned = inner.replace(/<span\b([^>]*?)class="([^"]*?)"([^>]*?)>/gi, (tag, pre, cls, post) => {
          const newCls = cls.split(/\s+/).filter(c => !c.startsWith('hljs')).join(' ');
          return newCls ? `<span${pre}class="${newCls}"${post}>` : `<span${pre}${post}>`;
        });
        return `<span class="code-hl-token">${cleaned}</span>`;
      });
      el.innerHTML = el.innerHTML.replace(/\[\/?hl\]/gi, '');

      // 2. Process [KEY IDEA] / [KEY CONCEPT] / [CORE LOGIC] / [KEY] / [CRUX] markers
      const keyIdeaRegex = /\[(KEY IDEA|KEY CONCEPT|CORE LOGIC|KEY TAKEAWAY|KEY|CRUX)\]/i;
      if (keyIdeaRegex.test(el.innerHTML)) {
        const lines = el.innerHTML.split('\n');
        const output = [];
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          if (keyIdeaRegex.test(line)) {
            const formattedLine = line.replace(/\[(KEY IDEA|KEY CONCEPT|CORE LOGIC|KEY TAKEAWAY|KEY|CRUX)\]/gi, '<span class="crux-pill">⚡ KEY IDEA</span>');
            const plain = line.replace(/<[^>]*>/g, '').trim();
            const isComment = plain.startsWith('//') || plain.startsWith('#') || plain.startsWith('/*') || plain.startsWith('--');
            if (isComment && i + 1 < lines.length && lines[i + 1].trim().length > 0) {
              output.push(`<span class="crux-comment-line">${formattedLine}</span>`);
              output.push(`<span class="crux-statement-line">${lines[i + 1]}</span>`);
              i++;
            } else {
              output.push(`<span class="code-crux-standalone">${formattedLine}</span>`);
            }
          } else {
            output.push(line);
          }
        }
        el.innerHTML = output.join('\n');
      }
      const preEl = el.parentElement;
      if (preEl && preEl.tagName === 'PRE') {
        preEl.classList.toggle('is-scrollable', preEl.scrollWidth > preEl.clientWidth + 2);
      }
    });
  }

  function applyDepthToNode(node, targetDepth, curDepth = 0) {
    if (curDepth >= targetDepth) {
      if (node.children && node.children.length > 0) {
        node.payload = node.payload || {};
        node.payload.fold = 1;
      }
    } else if (node.payload) {
      node.payload.fold = 0;
    }
    if (node.children) {
      node.children.forEach(c => applyDepthToNode(c, targetDepth, curDepth + 1));
    }
  }

  // --- Smart Active Recall Engine ---
  const RECALL_STORAGE_KEY = 'synapse_recall_v1';
  let currentRecallPromptKey = null;
  let revealAllMasks = false;

  function loadRecallStore() {
    try {
      return JSON.parse(localStorage.getItem(RECALL_STORAGE_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveRecallStore(store) {
    try {
      localStorage.setItem(RECALL_STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  // --- Language Variant Resolution & Switcher ---
  const VARIANT_STORAGE_KEY = 'synapse_lang_variants_v1';

  function loadVariantPrefs() {
    try {
      return JSON.parse(localStorage.getItem(VARIANT_STORAGE_KEY) || '{}');
    } catch (e) {
      return {};
    }
  }

  function saveVariantPref(subjectId, variantKey) {
    try {
      const prefs = loadVariantPrefs();
      prefs[subjectId] = variantKey;
      localStorage.setItem(VARIANT_STORAGE_KEY, JSON.stringify(prefs));
    } catch (e) {}
  }

  function loadVariantStore() {
    return loadVariantPrefs();
  }

  function saveVariantStore(store) {
    try {
      localStorage.setItem(VARIANT_STORAGE_KEY, JSON.stringify(store));
    } catch (e) {}
  }

  function resolveSubjectTarget(subjectId) {
    const sub = subjectById.get(subjectId);
    if (!sub || !sub.variants) {
      return {
        dataId: subjectId,
        hudLabel: (sub && sub.hudLabel) ? sub.hudLabel : subjectId,
        variantKey: null,
        variants: null
      };
    }
    const prefs = loadVariantPrefs();
    const chosenKey = (prefs[subjectId] && sub.variants[prefs[subjectId]])
      ? prefs[subjectId]
      : (sub.defaultVariant || Object.keys(sub.variants)[0]);
    const variant = sub.variants[chosenKey];
    return {
      dataId: variant.dataId,
      hudLabel: variant.hudLabel || sub.hudLabel || subjectId,
      variantKey: chosenKey,
      variants: sub.variants
    };
  }

  function renderLangSwitcher(subjectId) {
    const el = document.getElementById('lang-switcher');
    if (!el) return;
    const resolved = resolveSubjectTarget(subjectId);
    if (!resolved.variants) {
      el.classList.remove('visible');
      el.innerHTML = '';
      return;
    }
    const pillsHtml = Object.entries(resolved.variants).map(([key, v]) => {
      const activeCls = key === resolved.variantKey ? ' active' : '';
      return `<button class="lang-pill-btn${activeCls}" onclick="switchLanguageVariant('${key}')">${v.label}</button>`;
    }).join('');
    el.innerHTML = `${pillsHtml}<kbd class="lang-switcher-kbd" title="Press L to toggle language">L</kbd>`;
    el.classList.add('visible');
  }

  function switchLanguageVariant(variantKey) {
    const sub = subjectById.get(currentSubject);
    if (!sub || !sub.variants || !sub.variants[variantKey]) return;
    saveVariantPref(currentSubject, variantKey);
    renderLangSwitcher(currentSubject);
    loadSubject(currentSubject, currentDepth);
  }

  function getActiveDataId() {
    return resolveSubjectTarget(currentSubject).dataId;
  }

  function getSubjectRecallMap() {
    const store = loadRecallStore();
    return store[getActiveDataId()] || {};
  }

  function getNodePlainText(htmlStr) {
    if (!htmlStr) return '';
    return htmlStr.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function collectPromptNodes(node, curDepth = 0, out = []) {
    if (!node) return out;
    const hasChildren = node.children && node.children.length > 0;
    const allChildrenAreLeaves = hasChildren && node.children.every(c => !c.children || c.children.length === 0);
    if (curDepth >= 1 && allChildrenAreLeaves) {
      const key = getNodePlainText(node.content);
      if (key) out.push({ node, key });
    }
    if (hasChildren) {
      node.children.forEach(c => collectPromptNodes(c, curDepth + 1, out));
    }
    return out;
  }

  function applyRecallFolding(node, curDepth = 0) {
    if (!node || !node.children || node.children.length === 0) return;
    const allChildrenAreLeaves = node.children.every(c => !c.children || c.children.length === 0);
    node.payload = node.payload || {};
    if (curDepth >= 1 && (allChildrenAreLeaves || curDepth >= 3)) {
      node.payload.fold = 1;
    } else {
      node.payload.fold = 0;
    }
    node.children.forEach(c => applyRecallFolding(c, curDepth + 1));
  }

  function unfoldPathToNode(node, targetKey, curDepth = 0) {
    if (!node) return false;
    const key = getNodePlainText(node.content);
    if (curDepth >= 1 && key === targetKey) {
      if (node.children && node.children.length > 0) {
        node.payload = node.payload || {};
        node.payload.fold = 1; // Keep answers hidden until user reveals
      }
      return true;
    }
    let foundInChild = false;
    if (node.children) {
      node.children.forEach(c => {
        if (unfoldPathToNode(c, targetKey, curDepth + 1)) {
          foundInChild = true;
        }
      });
    }
    if (foundInChild) {
      node.payload = node.payload || {};
      node.payload.fold = 0;
    }
    return foundInChild;
  }

  function updateRecallStatsUI() {
    const statsEl = document.getElementById('recall-stats');
    const goodBtn = document.getElementById('btn-recall-good');
    const reviewBtn = document.getElementById('btn-recall-review');
    if (goodBtn) goodBtn.disabled = !currentRecallPromptKey;
    if (reviewBtn) reviewBtn.disabled = !currentRecallPromptKey;
    if (!statsEl || !currentRoot) return;

    const prompts = collectPromptNodes(currentRoot);
    const map = getSubjectRecallMap();
    const mastered = prompts.filter(p => map[p.key] === 'mastered').length;
    statsEl.innerText = `${mastered} / ${prompts.length} Mastered`;
  }

  function processRecallDecorations() {
    const map = getSubjectRecallMap();
    document.querySelectorAll('.markmap-node').forEach(nodeEl => {
      const card = nodeEl.querySelector('.markmap-foreign > div');
      if (!card) return;

      // Wrap inline "Prompt: Answer" leaf text in spoiler mask once
      if (!card.dataset.recallMasked) {
        card.dataset.recallMasked = 'true';
        const firstStrong = card.querySelector('strong');
        if (firstStrong && firstStrong.parentElement === card) {
          const next = firstStrong.nextSibling;
          if (next && next.nodeType === Node.TEXT_NODE && next.textContent.trim().startsWith(':')) {
            const colonIdx = next.textContent.indexOf(':');
            const afterColon = next.textContent.slice(colonIdx + 1);
            next.textContent = next.textContent.slice(0, colonIdx + 1);
            const maskSpan = document.createElement('span');
            maskSpan.className = 'recall-mask';
            maskSpan.title = 'Click to reveal / hide answer';
            if (afterColon) maskSpan.appendChild(document.createTextNode(afterColon));
            while (next.nextSibling) {
              maskSpan.appendChild(next.nextSibling);
            }
            card.appendChild(maskSpan);
          }
        }
      }

      const key = getNodePlainText(card.innerHTML);
      const status = map[key];
      nodeEl.classList.toggle('recall-status-mastered', status === 'mastered');
      nodeEl.classList.toggle('recall-status-review', status === 'review');
      nodeEl.classList.toggle('recall-focus', Boolean(isActiveRecall && currentRecallPromptKey && key === currentRecallPromptKey));
    });
    updateRecallStatsUI();
  }

  function refreshNodeEnhancements() {
    processCodeCruxHighlighting();
    processRecallDecorations();
  }

  function nextRecallPrompt() {
    if (!currentRoot || !mmInstance) return;
    if (!isActiveRecall) toggleActiveRecall();

    const prompts = collectPromptNodes(currentRoot);
    if (!prompts.length) {
      showToast('No recall prompts found in this subject.', 'ℹ️');
      return;
    }

    const map = getSubjectRecallMap();
    let pool;
    if (reviewOnlyMode) {
      const reviewPool = prompts.filter(p => map[p.key] === 'review');
      if (!reviewPool.length) {
        showToast('No items marked "↻ Review" in this subject yet!', 'ℹ️');
        return;
      }
      pool = reviewPool.filter(p => p.key !== currentRecallPromptKey);
      if (!pool.length) pool = reviewPool;
    } else {
      pool = prompts.filter(p => map[p.key] !== 'mastered' && p.key !== currentRecallPromptKey);
      if (!pool.length) {
        pool = prompts.filter(p => p.key !== currentRecallPromptKey);
      }
      if (!pool.length) pool = prompts;
    }

    const pick = pool[Math.floor(Math.random() * pool.length)];
    currentRecallPromptKey = pick.key;

    applyRecallFolding(currentRoot);
    unfoldPathToNode(currentRoot, currentRecallPromptKey);
    mmInstance.setData(currentRoot);

    setTimeout(() => {
      refreshNodeEnhancements();
      const focusNode = document.querySelector('.markmap-node.recall-focus');
      if (focusNode) {
        const target = focusNode.querySelector('.markmap-foreign > div') || focusNode;
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        }
      }
    }, 120);
  }

  function markCurrentPrompt(status) {
    if (!currentRecallPromptKey) return;
    const dataId = getActiveDataId();
    const store = loadRecallStore();
    store[dataId] = store[dataId] || {};
    store[dataId][currentRecallPromptKey] = status;
    saveRecallStore(store);

    if (typeof window.playAutoAssistFeedback === 'function') {
      window.playAutoAssistFeedback();
    }
    showToast(status === 'mastered' ? 'Marked as Mastered!' : 'Marked for Review Again', status === 'mastered' ? '✅' : '🔁');
    nextRecallPrompt();
  }

  function toggleRevealAllMasks() {
    revealAllMasks = !revealAllMasks;
    document.body.classList.toggle('active-recall-reveal-all', revealAllMasks);
    const btn = document.getElementById('btn-recall-reveal');
    if (btn) btn.classList.toggle('is-active', revealAllMasks);
  }

  function toggleReviewOnlyFilter() {
    reviewOnlyMode = !reviewOnlyMode;
    const btn = document.getElementById('btn-recall-review-only');
    if (btn) btn.classList.toggle('is-active', reviewOnlyMode);
    showToast(reviewOnlyMode ? 'Review-Only Filter: ON' : 'Review-Only Filter: OFF', '🔁');
    if (reviewOnlyMode && isActiveRecall) {
      nextRecallPrompt();
    }
  }

  function setupSvgRecallInteractions() {
    const svg = document.getElementById('mindmap-svg');
    if (!svg) return;

    // Auto-highlight & mask newly unfolded nodes when user clicks Markmap circles
    let observerTimer = null;
    const observer = new MutationObserver(() => {
      clearTimeout(observerTimer);
      observerTimer = setTimeout(refreshNodeEnhancements, 60);
    });
    observer.observe(svg, { childList: true, subtree: true });

    // Click-to-reveal blurred answers & select node for grading
    svg.addEventListener('click', (e) => {
      if (!isActiveRecall) return;
      const spoiler = e.target.closest('.recall-mask, .markmap-foreign pre, .markmap-foreign table');
      if (spoiler) {
        e.stopPropagation();
        spoiler.classList.toggle('recall-revealed');
        return;
      }
      const nodeEl = e.target.closest('.markmap-node');
      if (nodeEl) {
        const card = nodeEl.querySelector('.markmap-foreign > div');
        if (card) {
          currentRecallPromptKey = getNodePlainText(card.innerHTML);
          refreshNodeEnhancements();
        }
      }
    });
  }

  function renderMarkdownTree(subjectId, rawMarkdown, depth) {
    const { root } = transformer.transform(rawMarkdown.trim());
    currentRoot = root;
    currentRecallPromptKey = null;

    if (isActiveRecall) {
      applyRecallFolding(currentRoot);
    } else {
      applyDepthToNode(currentRoot, depth);
    }

    const svg = document.querySelector('#mindmap-svg');
    if (!mmInstance) {
      mmInstance = window.markmap.Markmap.create(svg, {
        colorFreezeLevel: 2,
        duration: 350,
        maxWidth: 480,
        nodeMinHeight: 24,
        paddingX: 18,
        spacingHorizontal: 90,
        spacingVertical: 20
      }, currentRoot);
    } else {
      mmInstance.setData(currentRoot);
      mmInstance.fit();
    }

    refreshNodeEnhancements();
    setTimeout(refreshNodeEnhancements, 100);
    setTimeout(refreshNodeEnhancements, 400);

    const resolved = resolveSubjectTarget(subjectId);
    const hudLabel = document.getElementById('hud-subject-label');
    if (hudLabel) {
      hudLabel.innerText = resolved.hudLabel;
    }
  }

  async function loadSubject(subjectId, depth = 2, onLoaded = null) {
    const resolved = resolveSubjectTarget(subjectId);
    latestRequestedSubject = resolved.dataId;
    renderLangSwitcher(subjectId);
    try {
      const rawMarkdown = await ensureSubjectLoaded(resolved.dataId);
      if (latestRequestedSubject !== resolved.dataId || !rawMarkdown) return;
      renderMarkdownTree(subjectId, rawMarkdown, depth);
      if (typeof onLoaded === 'function') onLoaded();
    } catch (err) {
      console.error(err);
      showToast(`Could not load ${resolved.dataId} curriculum.`, '⚠️');
    }
  }

  function switchSubject(subjectId, options = {}) {
    currentSubject = subjectId;

    // If user jumps via chord, search, or dashboard to a subject hidden by current track, reveal it
    const subObj = subjectById.get(subjectId);
    if (subObj && activeTrack !== 'all' && !subjectMatchesTrack(subObj, getTrackObj(activeTrack))) {
      activeTrack = 'all';
      saveActiveTrack('all');
      renderSidebar();
    }

    document.querySelectorAll('.sub-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sub === subjectId);
    });

    hideGlobalSearchResults();
    const searchInput = document.getElementById('search-input');
    if (searchInput && searchInput.value && !options.preserveSearch) {
      searchInput.value = '';
      document.querySelectorAll('.search-highlight').forEach(el => el.classList.remove('search-highlight'));
    }

    const parentCatId = parentCategoryBySubject.get(subjectId);
    if (parentCatId) {
      expandCategory(parentCatId);
    }
    disarmChord();
    if (isMobileViewport()) {
      closeMobileSidebar();
    }
    loadSubject(subjectId, currentDepth, options.onLoaded || null);

    const scrollActiveBtn = () => {
      const activeBtn = document.querySelector(`.sub-btn[data-sub="${subjectId}"]`);
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    };
    setTimeout(scrollActiveBtn, 120);
    setTimeout(scrollActiveBtn, 380);
  }

  function setExpandDepth(depth) {
    currentDepth = depth;
    if (!isActiveRecall) {
      savedDepthBeforeRecall = depth;
    }
    document.querySelectorAll('.depth-btn').forEach(btn => {
      const text = btn.innerText;
      btn.classList.toggle('active',
        (depth === 1 && text === 'L1') ||
        (depth === 2 && text === 'L2') ||
        (depth === 3 && text === 'L3') ||
        (depth >= 99 && text === 'All')
      );
    });

    if (!currentRoot || !mmInstance) return;
    applyDepthToNode(currentRoot, depth);
    mmInstance.setData(currentRoot);
    mmInstance.fit();
    refreshNodeEnhancements();
    setTimeout(refreshNodeEnhancements, 100);
    setTimeout(refreshNodeEnhancements, 400);
  }

  function toggleActiveRecall() {
    isActiveRecall = !isActiveRecall;
    const btn = document.getElementById('btn-active-recall');
    const banner = document.getElementById('recall-banner');
    btn.classList.toggle('active-recall-on', isActiveRecall);
    banner.classList.toggle('visible', isActiveRecall);
    document.body.classList.toggle('active-recall-active', isActiveRecall);

    if (isActiveRecall) {
      savedDepthBeforeRecall = currentDepth;
      if (currentRoot && mmInstance) {
        applyRecallFolding(currentRoot);
        mmInstance.setData(currentRoot);
        mmInstance.fit();
        setTimeout(refreshNodeEnhancements, 100);
      }
    } else {
      currentRecallPromptKey = null;
      revealAllMasks = false;
      document.body.classList.remove('active-recall-reveal-all');
      const revealBtn = document.getElementById('btn-recall-reveal');
      if (revealBtn) revealBtn.classList.remove('is-active');
      document.querySelectorAll('.recall-revealed').forEach(el => el.classList.remove('recall-revealed'));
      setExpandDepth(savedDepthBeforeRecall || 2);
    }
  }

  function resetFit() {
    if (mmInstance) mmInstance.fit();
  }

  function searchAndExpandTree(node, query) {
    let hasMatch = false;
    const rawText = node.content ? node.content.replace(/<[^>]*>/g, '').toLowerCase() : '';
    if (rawText.includes(query)) {
      hasMatch = true;
    }
    if (node.children && node.children.length > 0) {
      node.children.forEach(child => {
        if (searchAndExpandTree(child, query)) {
          hasMatch = true;
        }
      });
    }
    if (hasMatch && node.payload) {
      node.payload.fold = 0;
    }
    return hasMatch;
  }

  // --- Cross-Subject Global Search ---
  let allSubjectsPreloaded = false;
  let preloadPromise = null;

  function getActiveCurriculumEntries() {
    const entries = [];
    REGISTRY.forEach(cat => {
      cat.subjects.forEach(sub => {
        if (sub.soon) return;
        if (sub.variants) {
          Object.entries(sub.variants).forEach(([vKey, v]) => {
            entries.push({
              catTitle: cat.title,
              subjectId: sub.id,
              variantKey: vKey,
              dataId: v.dataId,
              displayName: `${sub.name} (${v.label})`
            });
          });
        } else {
          entries.push({
            catTitle: cat.title,
            subjectId: sub.id,
            variantKey: null,
            dataId: sub.id,
            displayName: sub.name
          });
        }
      });
    });
    return entries;
  }

  function preloadAllActiveSubjects() {
    if (allSubjectsPreloaded) return Promise.resolve();
    if (preloadPromise) return preloadPromise;
    const entries = getActiveCurriculumEntries();
    preloadPromise = Promise.allSettled(entries.map(e => ensureSubjectLoaded(e.dataId)))
      .then((results) => {
        if (results.every(r => r.status === 'fulfilled')) {
          allSubjectsPreloaded = true;
        } else {
          preloadPromise = null;
        }
      });
    return preloadPromise;
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function hideGlobalSearchResults() {
    const box = document.getElementById('global-search-results');
    if (box) box.classList.remove('visible');
  }

  function renderGlobalSearchResults(query) {
    const box = document.getElementById('global-search-results');
    if (!box) return;
    if (!query || query.length < 2) {
      box.classList.remove('visible');
      return;
    }

    const activeDataId = getActiveDataId();
    const matches = [];
    const entries = getActiveCurriculumEntries();

    entries.forEach(entry => {
      const md = window.SYNAPSE_DATA && window.SYNAPSE_DATA[entry.dataId];
      if (!md) return;
      const lines = md.split('\n');
      let count = 0;
      let bestSnippet = '';
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line || line === '---' || line.startsWith('```')) continue;
        const clean = line.replace(/^#+\s*|^-+\s*|\*\*|`|\[\/?hl\]|\[KEY IDEA\]/gi, '').trim();
        if (clean.toLowerCase().includes(query)) {
          count++;
          if (!bestSnippet) bestSnippet = clean.slice(0, 88);
        }
      }
      if (count > 0) {
        matches.push({ ...entry, count, bestSnippet, isCurrent: entry.dataId === activeDataId });
      }
    });

    matches.sort((a, b) => (b.isCurrent - a.isCurrent) || (b.count - a.count));

    if (!matches.length) {
      box.innerHTML = `<div class="gs-empty">No matches across any subject for "<strong>${escapeHtml(query)}</strong>"</div>`;
      box.classList.add('visible');
      return;
    }

    const top = matches.slice(0, 8);
    box.innerHTML = `
      <div class="gs-header">Matches across ${matches.length} subject${matches.length > 1 ? 's' : ''}</div>
      ${top.map(m => `
        <button class="gs-item${m.isCurrent ? ' gs-current' : ''}" onclick="jumpToGlobalSearchResult('${m.subjectId}', ${m.variantKey ? `'${m.variantKey}'` : 'null'})">
          <div class="gs-item-top">
            <span class="gs-subject">${escapeHtml(m.displayName)}</span>
            <span class="gs-count">${m.count} hit${m.count > 1 ? 's' : ''}</span>
          </div>
          <div class="gs-snippet">${escapeHtml(m.bestSnippet)}</div>
        </button>
      `).join('')}
    `;
    box.classList.add('visible');
  }

  function jumpToGlobalSearchResult(subjectId, variantKey) {
    hideGlobalSearchResults();
    if (variantKey) {
      const variants = loadVariantStore();
      variants[subjectId] = variantKey;
      saveVariantStore(variants);
    }
    const targetDataId = variantKey
      ? (subjectById.get(subjectId)?.variants?.[variantKey]?.dataId || subjectId)
      : subjectId;

    if (currentSubject === subjectId && getActiveDataId() === targetDataId) {
      executeSearch({ skipDropdown: true });
      return;
    }

    switchSubject(subjectId, {
      preserveSearch: true,
      onLoaded: () => {
        setTimeout(() => executeSearch({ skipDropdown: true }), 80);
      }
    });
  }

  let searchDebounceTimer = null;
  function executeSearch(options = {}) {
    const input = document.getElementById('search-input');
    const query = input ? input.value.toLowerCase().trim() : '';
    document.querySelectorAll('.search-highlight').forEach(el => el.classList.remove('search-highlight'));
    if (!query) {
      hideGlobalSearchResults();
      if (currentRoot && mmInstance) {
        applyDepthToNode(currentRoot, currentDepth);
        mmInstance.setData(currentRoot);
        mmInstance.fit();
        setTimeout(refreshNodeEnhancements, 60);
      }
      return;
    }

    if (!options.skipDropdown) {
      renderGlobalSearchResults(query);
      if (!allSubjectsPreloaded) {
        preloadAllActiveSubjects().then(() => {
          const curQ = (document.getElementById('search-input')?.value || '').toLowerCase().trim();
          if (curQ === query) renderGlobalSearchResults(curQ);
        });
      }
    }

    if (currentRoot && mmInstance) {
      applyDepthToNode(currentRoot, currentDepth);
      searchAndExpandTree(currentRoot, query);
      mmInstance.setData(currentRoot);
      setTimeout(refreshNodeEnhancements, 60);
    }

    let firstMatch = null;
    document.querySelectorAll('.markmap-node').forEach(node => {
      if (node.textContent.toLowerCase().includes(query)) {
        node.classList.add('search-highlight');
        if (!firstMatch) firstMatch = node;
      }
    });

    if (firstMatch && mmInstance) {
      try {
        const target = firstMatch.querySelector('.markmap-foreign div') || firstMatch;
        if (target && typeof target.scrollIntoView === 'function') {
          target.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        }
      } catch (e) {}
    }
  }

  function handleSearch() {
    if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
    const input = document.getElementById('search-input');
    if (!input || !input.value.trim()) {
      executeSearch();
      return;
    }
    searchDebounceTimer = setTimeout(executeSearch, 180);
  }

  // --- Interview Readiness Dashboard & Progress Export/Import ---
  function countPromptsInMarkdown(md) {
    if (!md) return 0;
    const matches = md.match(/^\s*-\s+\*\*[^*]+\*\*/gm);
    return matches ? matches.length : 0;
  }

  async function openReadinessDashboard() {
    const modal = document.getElementById('readiness-modal');
    if (!modal) return;
    modal.classList.add('visible');
    const bodyEl = document.getElementById('readiness-body');
    if (bodyEl) bodyEl.innerHTML = '<div class="rd-loading">Calculating readiness across all subjects...</div>';
    await preloadAllActiveSubjects();
    renderReadinessDashboard();
  }

  function closeReadinessDashboard() {
    const modal = document.getElementById('readiness-modal');
    if (modal) modal.classList.remove('visible');
  }

  function renderReadinessDashboard() {
    const summaryEl = document.getElementById('readiness-summary');
    const bodyEl = document.getElementById('readiness-body');
    if (!summaryEl || !bodyEl) return;

    const store = loadRecallStore();
    const entries = getActiveCurriculumEntries();
    let totalPrompts = 0;
    let totalMastered = 0;
    let totalReview = 0;
    let practicedSubjects = 0;

    const rowsHtml = entries.map(entry => {
      const md = window.SYNAPSE_DATA && window.SYNAPSE_DATA[entry.dataId];
      const total = countPromptsInMarkdown(md);
      const subMap = store[entry.dataId] || {};
      const vals = Object.values(subMap);
      const mastered = vals.filter(v => v === 'mastered').length;
      const review = vals.filter(v => v === 'review').length;

      totalPrompts += total;
      totalMastered += mastered;
      totalReview += review;
      if (mastered > 0 || review > 0) practicedSubjects++;

      const pct = total > 0 ? Math.min(100, Math.round((mastered / total) * 100)) : 0;
      return `
        <div class="rd-row">
          <div class="rd-row-info">
            <div class="rd-row-title">${escapeHtml(entry.displayName)}</div>
            <div class="rd-row-meta">
              <span class="rd-tag-ok">${mastered} mastered</span>
              ${review > 0 ? `<span class="rd-tag-warn">${review} review</span>` : ''}
              <span class="rd-tag-tot">${total} topics</span>
            </div>
            <div class="rd-bar"><div class="rd-bar-fill" style="width:${pct}%"></div></div>
          </div>
          <button class="rd-practice-btn" onclick="jumpFromDashboard('${entry.subjectId}', ${entry.variantKey ? `'${entry.variantKey}'` : 'null'})">Practice</button>
        </div>
      `;
    }).join('');

    const overallPct = totalPrompts > 0 ? Math.round((totalMastered / totalPrompts) * 100) : 0;
    summaryEl.innerHTML = `
      <div class="rd-stat"><span class="rd-stat-val">${overallPct}%</span><span class="rd-stat-lbl">Overall Mastery</span></div>
      <div class="rd-stat"><span class="rd-stat-val rd-green">${totalMastered}</span><span class="rd-stat-lbl">Mastered</span></div>
      <div class="rd-stat"><span class="rd-stat-val rd-amber">${totalReview}</span><span class="rd-stat-lbl">Needs Review</span></div>
      <div class="rd-stat"><span class="rd-stat-val">${practicedSubjects}/${entries.length}</span><span class="rd-stat-lbl">Subjects Started</span></div>
    `;
    bodyEl.innerHTML = rowsHtml;
  }

  function jumpFromDashboard(subjectId, variantKey) {
    closeReadinessDashboard();
    if (variantKey) {
      const variants = loadVariantStore();
      variants[subjectId] = variantKey;
      saveVariantStore(variants);
    }
    switchSubject(subjectId, {
      onLoaded: () => {
        if (!isActiveRecall) toggleActiveRecall();
      }
    });
  }

  function exportRecallProgress() {
    const payload = {
      app: 'NightBefore',
      exportedAt: new Date().toISOString(),
      recall: loadRecallStore(),
      variants: loadVariantStore()
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nightbefore-progress.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Progress exported to nightbefore-progress.json', '💾');
  }

  function importRecallProgress(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !parsed.recall || typeof parsed.recall !== 'object' || Array.isArray(parsed.recall)) {
          throw new Error('Invalid progress file');
        }
        saveRecallStore(parsed.recall);
        if (parsed.variants && typeof parsed.variants === 'object' && !Array.isArray(parsed.variants)) {
          saveVariantStore(parsed.variants);
        }
        refreshNodeEnhancements();
        renderReadinessDashboard();
        showToast('Progress imported successfully!', '✅');
      } catch (err) {
        showToast('Invalid progress JSON file', '⚠️');
      }
      event.target.value = '';
    };
    reader.readAsText(file);
  }

  function isMobileViewport() {
    return window.innerWidth <= 768;
  }

  function syncSidebarBackdrop() {
    const sidebar = document.getElementById('sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (!sidebar || !backdrop) return;
    const isOpenMobile = isMobileViewport() && !sidebar.classList.contains('collapsed');
    backdrop.classList.toggle('visible', isOpenMobile);
  }

  function closeMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar && isMobileViewport() && !sidebar.classList.contains('collapsed')) {
      sidebar.classList.add('collapsed');
      syncSidebarBackdrop();
    }
  }

  function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      sidebar.classList.toggle('collapsed');
      syncSidebarBackdrop();
      setTimeout(() => {
        if (mmInstance) mmInstance.fit();
      }, 260);
    }
  }

  function toggleShortcutsFooter() {
    const footer = document.getElementById('sidebar-footer');
    if (footer) {
      footer.classList.toggle('collapsed');
    }
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    setTimeout(() => {
      if (mmInstance) mmInstance.fit();
    }, 200);
  }

  function expandCategory(catId) {
    REGISTRY.forEach(cat => {
      const el = document.getElementById('cat-' + cat.id);
      if (!el) return;
      if (cat.id === catId) {
        el.classList.remove('collapsed');
        const scrollCat = () => el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        setTimeout(scrollCat, 120);
        setTimeout(scrollCat, 380);
      } else {
        el.classList.add('collapsed');
      }
    });
  }

  function toggleCategory(catId) {
    const targetEl = document.getElementById('cat-' + catId);
    if (!targetEl) return;
    const wasCollapsed = targetEl.classList.contains('collapsed');

    if (wasCollapsed) {
      expandCategory(catId);
      const cat = categoryById.get(catId);
      if (cat && !isMobileViewport()) armChord(cat.key, { skipExpand: true });
    } else {
      targetEl.classList.add('collapsed');
      disarmChord();
    }
  }

  // Modal Sequential Chord Navigation Engine
  let activeChordCategory = null;
  let chordTimeout = null;

  function armChord(categoryNum, options = {}) {
    disarmChord();
    const cat = categoryByKey.get(categoryNum);
    if (!cat) return;

    if (!document.getElementById('cat-' + cat.id) && activeTrack !== 'all') {
      activeTrack = 'all';
      saveActiveTrack('all');
      renderSidebar();
    }

    activeChordCategory = categoryNum;
    if (!options.skipExpand) expandCategory(cat.id);
    const groupEl = document.getElementById('cat-' + cat.id);
    if (groupEl) groupEl.classList.add('chord-armed');

    const keysHint = cat.subjects.map(sub => {
      const label = sub.soon ? `${sub.soonShort || sub.name} (Soon)` : sub.name;
      return `[${sub.key}] ${label}`;
    }).join(', ');

    showToast(`⚡ ${cat.chordTitle || cat.title}: Press ${keysHint}`, '⌨️');

    chordTimeout = setTimeout(() => {
      disarmChord();
    }, 3500);
  }

  function disarmChord() {
    activeChordCategory = null;
    if (chordTimeout) clearTimeout(chordTimeout);
    document.querySelectorAll('.category-group').forEach(el => el.classList.remove('chord-armed'));
  }

  function handleChordKey(letter) {
    const keyUpper = letter.toUpperCase();
    const cat = categoryByKey.get(activeChordCategory);
    if (!cat) return false;

    const sub = cat.subjects.find(s => s.key === keyUpper);
    if (!sub) return false;

    if (sub.soon) {
      showToast(sub.soonMessage, '⏳');
    } else {
      switchSubject(sub.id);
    }
    disarmChord();
    return true;
  }

  let toastTimeout = null;
  function showToast(message, icon = '🚀') {
    let toast = document.getElementById('synapse-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'synapse-toast';
      toast.className = 'synapse-toast';
      toast.innerHTML = `<span id="toast-icon"></span><span id="toast-message"></span>`;
      document.body.appendChild(toast);
    }
    document.getElementById('toast-icon').innerText = icon;
    document.getElementById('toast-message').innerText = message;
    toast.classList.add('show');
    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 3000);
  }

  function setupCodeBlockDragScroll() {
    const svg = document.getElementById('mindmap-svg');
    if (!svg) return;
    let dragState = null;
    const getScrollablePre = (target) => {
      if (!target || typeof target.closest !== 'function') return null;
      const pre = target.closest('.markmap-foreign pre');
      if (!pre) return null;
      return pre.scrollWidth > pre.clientWidth + 2 ? pre : null;
    };
    // Prevent D3 zoom/pan from hijacking pointer/touch gestures inside overflowing code blocks
    svg.addEventListener('pointerdown', (e) => {
      const pre = getScrollablePre(e.target);
      if (pre) {
        e.stopImmediatePropagation();
      }
    });
    svg.addEventListener('touchstart', (e) => {
      const pre = getScrollablePre(e.target);
      if (pre) {
        e.stopImmediatePropagation();
      }
    }, { passive: true });
    svg.addEventListener('touchmove', (e) => {
      const pre = getScrollablePre(e.target);
      if (pre) {
        e.stopImmediatePropagation();
      }
    }, { passive: true });
    // Desktop mouse hold-and-drag horizontal scroll inside overflowing code blocks
    svg.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      const pre = getScrollablePre(e.target);
      if (!pre) return;
      e.stopImmediatePropagation();
      dragState = {
        pre,
        startX: e.clientX,
        startScrollLeft: pre.scrollLeft
      };
      pre.classList.add('is-dragging-scroll');
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragState) return;
      const dx = e.clientX - dragState.startX;
      dragState.pre.scrollLeft = dragState.startScrollLeft - dx;
      e.preventDefault();
    });
    window.addEventListener('mouseup', () => {
      if (!dragState) return;
      dragState.pre.classList.remove('is-dragging-scroll');
      dragState = null;
    });
    // Horizontal trackpad swipe or Shift+Wheel scrolls code box instead of zooming SVG
    svg.addEventListener('wheel', (e) => {
      const pre = getScrollablePre(e.target);
      if (!pre) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
        e.stopImmediatePropagation();
        e.preventDefault();
        pre.scrollLeft += (e.deltaX !== 0 ? e.deltaX : e.deltaY);
      }
    }, { passive: false });
  }

  function init() {
    renderSidebar();
    setupSvgRecallInteractions();
    setupCodeBlockDragScroll();
    if (isMobileViewport()) {
      const sidebar = document.getElementById('sidebar');
      if (sidebar) sidebar.classList.add('collapsed');
      syncSidebarBackdrop();
    }
    if (!window.markmap) {
      console.error('Markmap library failed to load from CDN');
      return;
    }
    transformer = new window.markmap.Transformer();
    switchSubject('java');
  }

  // Interactive Keyboard Shortcuts (1-9 Accordion Chords, F, R, N, L, /, Ctrl+B)
  window.addEventListener('keydown', (e) => {
    const active = document.activeElement;
    if (active && (['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName) || active.isContentEditable)) {
      if (e.key === 'Escape' && active.tagName === 'INPUT') {
        active.value = '';
        handleSearch();
        active.blur();
      }
      return;
    }

    const hasModifier = e.ctrlKey || e.metaKey || e.altKey;

    if (e.key === 'Escape') {
      const modal = document.getElementById('readiness-modal');
      if (modal && modal.classList.contains('visible')) {
        closeReadinessDashboard();
        return;
      }
      hideGlobalSearchResults();
      if (activeChordCategory) {
        disarmChord();
        showToast('Chord navigation cancelled', '✕');
        return;
      }
    }

    if (e.key.toLowerCase() === 'b' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      toggleSidebar();
      return;
    }

    // Don't hijack browser shortcuts like Ctrl+R, Ctrl+F, Ctrl+L, Ctrl+N
    if (hasModifier) return;

    if (activeChordCategory && /^[a-z]$/i.test(e.key)) {
      if (handleChordKey(e.key)) {
        e.preventDefault();
        return;
      }
    }

    if (categoryByKey.has(e.key)) {
      e.preventDefault();
      armChord(e.key);
    } else if (e.key.toLowerCase() === 'f') {
      resetFit();
    } else if (e.key.toLowerCase() === 'r') {
      toggleActiveRecall();
    } else if (e.key.toLowerCase() === 'n' && isActiveRecall) {
      e.preventDefault();
      nextRecallPrompt();
    } else if (e.key.toLowerCase() === 'l') {
      const sub = subjectById.get(currentSubject);
      if (sub && sub.variants) {
        const keys = Object.keys(sub.variants);
        const curKey = resolveSubjectTarget(currentSubject).variantKey;
        const nextKey = keys[(keys.indexOf(curKey) + 1) % keys.length];
        switchLanguageVariant(nextKey);
      }
    } else if (e.key === '/') {
      e.preventDefault();
      const input = document.getElementById('search-input');
      if (input) input.focus();
    }
  });

  // Expose functions used by inline HTML attributes
  window.switchSubject = switchSubject;
  window.selectTrack = selectTrack;
  window.switchLanguageVariant = switchLanguageVariant;
  window.setExpandDepth = setExpandDepth;
  window.toggleActiveRecall = toggleActiveRecall;
  window.nextRecallPrompt = nextRecallPrompt;
  window.markCurrentPrompt = markCurrentPrompt;
  window.toggleRevealAllMasks = toggleRevealAllMasks;
  window.toggleReviewOnlyFilter = toggleReviewOnlyFilter;
  window.openReadinessDashboard = openReadinessDashboard;
  window.closeReadinessDashboard = closeReadinessDashboard;
  window.jumpFromDashboard = jumpFromDashboard;
  window.exportRecallProgress = exportRecallProgress;
  window.importRecallProgress = importRecallProgress;
  window.jumpToGlobalSearchResult = jumpToGlobalSearchResult;
  window.resetFit = resetFit;
  window.handleSearch = handleSearch;
  window.toggleSidebar = toggleSidebar;
  window.closeMobileSidebar = closeMobileSidebar;
  window.toggleShortcutsFooter = toggleShortcutsFooter;
  window.toggleFullscreen = toggleFullscreen;
  window.toggleCategory = toggleCategory;
  window.showToast = showToast;

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-wrap')) {
      hideGlobalSearchResults();
    }
  });

  let resizeFitTimer = null;
  window.addEventListener('load', init);
  window.addEventListener('resize', () => {
    syncSidebarBackdrop();
    if (resizeFitTimer) clearTimeout(resizeFitTimer);
    resizeFitTimer = setTimeout(() => {
      if (mmInstance) mmInstance.fit();
    }, 120);
  });
})();
