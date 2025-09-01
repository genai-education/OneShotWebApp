// Professional Brand Analyzer - Enhanced Interactive JavaScript Functionality
// Version: 2.0 (Professional Enhancement)
// Notes: This file implements interactive behaviors for the PRD features:
// - Multi-platform monitoring setup & simulation of data ingestion
// - Content performance analysis & dynamic scoring
// - Brand consistency assessment
// - Audience analysis and recommendations (posting schedule, keywords, format)
// - Reputation monitoring & crisis detection (simulated streaming)
// - Career impact analytics simulation
// - Form handling, validation, ARIA accessibility, error handling, and DOM updates
// - Exporting and local persistence (localStorage)
// - Enhanced UX: Loading states, smooth animations, error recovery, keyboard navigation
// - Performance optimizations: Debouncing, lazy loading, efficient DOM updates
// Uses modern ES6+ patterns, async/await, destructuring, and comprehensive comments.

// -------------------------------
// Utility & Constants
// -------------------------------

// Supported platforms for monitoring
const SUPPORTED_PLATFORMS = ['linkedin', 'twitter', 'medium', 'website', 'forum'];

// Simple mapping for human-readable names
const PLATFORM_LABELS = {
  linkedin: 'LinkedIn',
  twitter: 'Twitter',
  medium: 'Medium',
  website: 'Personal Website',
  forum: 'Professional Forums'
};

// Default analysis configuration
const DEFAULT_ANALYSIS_CONFIG = {
  lookbackDays: 90,
  minEngagementThreshold: 5, // for engagement quality
  sentimentThresholds: { negative: -0.2, positive: 0.2 }, // normalized [-1..1]
  pollingIntervalMs: 5000 // for simulated realtime monitoring
};

// Safe JSON parse helper
const safeJsonParse = (str, fallback = null) => {
  try { return JSON.parse(str); } catch { return fallback; }
};

// Simple unique ID generator for internal items
const uid = (prefix = '') => prefix + Math.random().toString(36).slice(2, 9);

// Accessibility helper to announce messages to screen readers (requires an aria-live region)
const announce = (msg, polite = true) => {
  const region = document.querySelector('#pba-aria-live') || createAriaLiveRegion();
  region.textContent = msg;
  if (!polite) region.setAttribute('aria-live', 'assertive');
};

// Create aria-live region if missing
function createAriaLiveRegion() {
  const region = document.createElement('div');
  region.id = 'pba-aria-live';
  region.className = 'sr-only';
  region.setAttribute('aria-live', 'polite');
  region.setAttribute('aria-atomic', 'true');
  document.body.appendChild(region);
  return region;
}

// -------------------------------
// State & Local Persistence
// -------------------------------

const state = {
  connectedPlatforms: {}, // platform -> { handle, token (simulated), lastSynced, data }
  analysisConfig: { ...DEFAULT_ANALYSIS_CONFIG },
  latestAnalysis: null, // full analysis object
  monitoring: { running: false, intervalId: null },
  recommendations: [],
  alerts: [] // ongoing alerts (e.g., crisis detections)
};

// Load persisted state if available
(function loadState() {
  try {
    const raw = localStorage.getItem('pba_state_v1');
    if (raw) {
      const saved = safeJsonParse(raw, {});
      if (saved) {
        Object.assign(state, saved);
        // Keep functions and intervals fresh; don't restore timers
        state.monitoring = { running: false, intervalId: null };
      }
    }
  } catch (err) {
    console.error('Failed to load state:', err);
  }
})();

// Persist state safely (debounced to avoid frequent writes)
let persistTimer = null;
function persistState() {
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      const toStore = { ...state, latestAnalysis: state.latestAnalysis, recommendations: state.recommendations, alerts: state.alerts };
      localStorage.setItem('pba_state_v1', JSON.stringify(toStore));
    } catch (err) {
      console.error('Failed to persist state:', err);
    }
  }, 300);
}

// -------------------------------
// DOM Helpers & Selectors
// -------------------------------

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

// Ensure required DOM elements exist and graceful degradation
function ensureElement(id) {
  const el = document.getElementById(id);
  if (!el) {
    console.warn(`Expected DOM element with id="${id}" not found.`);
  }
  return el;
}

// -------------------------------
// Mocked API & Data Simulation
// -------------------------------

// NOTE: In a production app, these would call real backend endpoints and third-party APIs.
// Here we simulate data ingestion and analysis with deterministic randomization for demo.

// Simulate network delay
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

// Simulate fetching platform data (posts, engagement, followers)
async function fetchPlatformData(platform, handle, lookbackDays = 90) {
  // Basic validation
  if (!SUPPORTED_PLATFORMS.includes(platform)) {
    throw new Error(`Unsupported platform: ${platform}`);
  }
  if (!handle) {
    throw new Error(`Missing handle for platform: ${platform}`);
  }

  await delay(500 + Math.random() * 700); // simulate network latency

  // deterministic pseudo-random generator based on handle string to get repeatable outputs
  let seed = 0;
  for (let ch of handle) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;

  const postsCount = Math.max(5, Math.floor((seed % 100) / 2)); // 5..50
  const followers = Math.floor((seed % 20000) + 100); // 100..20100
  const avgEngagement = Math.round(((seed >> 4) % 500) / 10); // 0..50

  // Create posts array
  const posts = Array.from({ length: postsCount }).map((_, i) => {
    const id = uid('post_');
    const dateOffset = Math.floor(Math.random() * lookbackDays);
    const createdAt = new Date(Date.now() - dateOffset * 24 * 3600 * 1000).toISOString();
    // engagement metrics
    const likes = Math.max(0, Math.round(avgEngagement * (0.5 + Math.random())));
    const comments = Math.round(likes * (0.1 + Math.random() * 0.4));
    const shares = Math.round(likes * (0.05 + Math.random() * 0.2));
    // sentiment simulated (-1 .. 1)
    const sentiment = Number(((Math.random() - 0.5) * 2).toFixed(2));
    // content type
    const formats = ['text', 'article', 'video', 'image', 'thread'];
    const format = formats[(seed + i) % formats.length];
    // keywords
    const keywords = ['leadership', 'product', 'growth', 'strategy', 'AI', 'career'];
    const pickedKeywords = [keywords[(seed + i) % keywords.length]];
    return { id, createdAt, likes, comments, shares, sentiment, format, text: `Simulated content ${i + 1}`, keywords: pickedKeywords };
  });

  return {
    platform,
    handle,
    followers,
    posts,
    lastFetched: new Date().toISOString(),
    rawMeta: { simulated: true }
  };
}

// Simulate sentiment aggregation
function aggregateSentiment(posts = []) {
  if (!posts.length) return 0;
  const sum = posts.reduce((acc, p) => acc + (p.sentiment || 0), 0);
  return +(sum / posts.length).toFixed(3);
}

// Simple scoring algorithm for brand strength
function computeBrandScores(platformDataMap, config = DEFAULT_ANALYSIS_CONFIG) {
  const perPlatform = {};
  let globalFollowers = 0;
  let globalEngagement = 0;
  let totalPosts = 0;
  for (const [platform, data] of Object.entries(platformDataMap)) {
    const { followers = 0, posts = [] } = data || {};
    const sentiment = aggregateSentiment(posts);
    const engagementSum = posts.reduce((acc, p) => acc + (p.likes + p.comments + p.shares), 0);
    const avgEngagement = posts.length ? engagementSum / posts.length : 0;
    const qualityEngagement = posts.filter(p => (p.likes + p.comments + p.shares) >= config.minEngagementThreshold).length;
    const consistencyScore = Math.max(0, Math.min(1, posts.length / (config.lookbackDays / 7))); // posts/week normalized
    const platformScore = Math.round(((followers / 10000) * 0.35 + (avgEngagement / 50) * 0.35 + (Math.abs(sentiment) < 0.5 ? 0.15 : 0.05) + consistencyScore * 0.15) * 100);
    perPlatform[platform] = {
      followers,
      postsCount: posts.length,
      avgEngagement: +avgEngagement.toFixed(2),
      sentiment,
      qualityEngagement,
      consistencyScore: +consistencyScore.toFixed(2),
      platformScore
    };
    globalFollowers += followers;
    globalEngagement += engagementSum;
    totalPosts += posts.length;
  }
  // composite brand score
  const followerFactor = Math.min(1, globalFollowers / 50000); // saturates around 50k
  const engagementFactor = Math.min(1, (globalEngagement / Math.max(1, totalPosts)) / 50);
  // compute average platformScore
  const avgPlatformScore = Object.values(perPlatform).length ? (Object.values(perPlatform).reduce((s, p) => s + p.platformScore, 0) / Object.values(perPlatform).length) / 100 : 0;
  const brandStrength = Math.round((0.4 * followerFactor + 0.4 * engagementFactor + 0.2 * avgPlatformScore) * 100);

  return {
    perPlatform,
    totals: {
      globalFollowers,
      globalEngagement,
      totalPosts
    },
    brandStrength
  };
}

// Generate content recommendations based on aggregated data
function generateContentRecommendations(platformDataMap, goals = { growth: true, thoughtLeadership: true }) {
  // Analyze formats, keywords, posting cadence
  const allPosts = Object.values(platformDataMap).flatMap(d => (d.posts || []).map(p => ({ ...p, platform: d.platform })));
  const totalPosts = allPosts.length;
  const formatCounts = allPosts.reduce((acc, p) => { acc[p.format] = (acc[p.format] || 0) + 1; return acc; }, {});
  const keywordCounts = allPosts.reduce((acc, p) => {
    (p.keywords || []).forEach(k => acc[k] = (acc[k] || 0) + 1);
    return acc;
  }, {});
  // Find top keywords
  const topKeywords = Object.entries(keywordCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k);
  // Suggested formats (prefer formats with high avg engagement)
  const formatEngagement = {};
  for (const p of allPosts) {
    formatEngagement[p.format] = formatEngagement[p.format] || { count: 0, engagement: 0 };
    formatEngagement[p.format].count += 1;
    formatEngagement[p.format].engagement += (p.likes + p.comments + p.shares);
  }
  const formatScores = Object.entries(formatEngagement).map(([format, { count, engagement }]) => {
    return { format, avgEngagement: engagement / count, count };
  }).sort((a, b) => b.avgEngagement - a.avgEngagement);

  // Optimal posting schedule (simulate best times)
  const schedule = [
    { day: 'Tuesday', time: '08:00 - 10:00', reason: 'High professional engagement' },
    { day: 'Wednesday', time: '12:00 - 14:00', reason: 'Lunch-break reads' },
    { day: 'Thursday', time: '17:00 - 19:00', reason: 'Evening professional reflection' }
  ];

  // Hashtag & keyword suggestions (include trending placeholders)
  const suggestedKeywords = [...new Set([...topKeywords, 'AI', 'leadership', 'career-growth'])].slice(0, 8);

  // Tone and structure suggestions based on thought leadership goal
  const contentGuidance = [];
  if (goals.thoughtLeadership) {
    contentGuidance.push('Long-form articles (800-1500 words) with clear point-of-view to build thought leadership.');
    contentGuidance.push('Use storytelling and case studies to demonstrate expertise.');
  }
  if (goals.growth) {
    contentGuidance.push('Short posts with a clear call-to-action to drive engagement and follower growth.');
    contentGuidance.push('Include 1-2 targeted keywords and 3-5 relevant hashtags.');
  }

  return {
    formatScores,
    suggestedKeywords,
    schedule,
    contentGuidance
  };
}

// Simple crisis detection heuristic: if negative sentiment spikes or sudden surge in mentions, flag
function detectCrisisEvents(platformDataMap, prevState = {}) {
  const alerts = [];
  for (const [platform, data] of Object.entries(platformDataMap)) {
    const sentiment = aggregateSentiment(data.posts || []);
    const recentNegCount = (data.posts || []).filter(p => p.sentiment < state.analysisConfig.sentimentThresholds.negative).length;
    // Heuristics:
    if (sentiment < state.analysisConfig.sentimentThresholds.negative && recentNegCount > Math.max(3, (data.posts || []).length * 0.3)) {
      alerts.push({
        id: uid('alert_'),
        platform,
        severity: 'high',
        type: 'Negative Sentiment Spike',
        message: `${PLATFORM_LABELS[platform]} showing negative sentiment spike.`,
        detectedAt: new Date().toISOString()
      });
    }
    // sudden mention surge simulation: if posts count increased > 200% vs prev
    const prevPosts = prevState[platform]?.postsCount || 0;
    const currPosts = (data.posts || []).length;
    if (prevPosts > 0 && currPosts / prevPosts >= 2.0 && currPosts - prevPosts >= 5) {
      alerts.push({
        id: uid('alert_'),
        platform,
        severity: 'medium',
        type: 'Mention Surge',
        message: `${PLATFORM_LABELS[platform]} mentions increased rapidly.`,
        detectedAt: new Date().toISOString()
      });
    }
  }
  return alerts;
}

// Simulate opportunity correlation (career impacts)
function estimateCareerImpact(brandScore, networkStrength = 0) {
  // heuristics: higher brandScore correlates with higher chance of opportunities
  const opportunityScore = Math.round(Math.min(100, brandScore * 0.6 + networkStrength * 0.4));
  // salary impact rough estimate
  const expectedSalaryLiftPct = +(Math.min(30, (brandScore / 100) * 20 + (networkStrength / 100) * 10)).toFixed(1);
  return { opportunityScore, expectedSalaryLiftPct };
}

// -------------------------------
// UI Rendering Functions
// -------------------------------

// Render connected platforms list
function renderConnectedPlatforms() {
  const container = ensureElement('connected-platforms');
  if (!container) return;

  const platforms = Object.entries(state.connectedPlatforms);
  if (platforms.length === 0) {
    container.innerHTML = '<p class="empty">No platforms connected yet.</p>';
    return;
  }

  container.innerHTML = platforms.map(([key, data]) => `
    <div class="platform-card" data-platform="${key}">
      <div class="platform-card__header">
        <span class="platform-card__title">${PLATFORM_LABELS[data.platform] || data.platform}</span>
        <button class="platform-disconnect-btn" data-platform="${key}" type="button">Disconnect</button>
      </div>
      <div class="platform-meta">
        <span class="small-badge">@${data.handle}</span>
        <span class="small-badge">${data.data?.posts?.length || 0} posts</span>
        <span class="small-badge">${data.data?.followers || 0} followers</span>
      </div>
    </div>
  `).join('');

  // Add disconnect handlers
  container.querySelectorAll('.platform-disconnect-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const platform = e.target.dataset.platform;
      if (platform && confirm(`Disconnect from ${PLATFORM_LABELS[state.connectedPlatforms[platform]?.platform]}?`)) {
        delete state.connectedPlatforms[platform];
        persistState();
        renderConnectedPlatforms();
        announce('Platform disconnected.');
      }
    });
  });
}

// Render scheduled jobs
function renderScheduledJobs() {
  const container = ensureElement('scheduled-jobs');
  if (!container) return;

  const jobs = safeJsonParse(localStorage.getItem('pba_jobs_v1'), []);
  if (jobs.length === 0) {
    container.innerHTML = '<p class="empty">No scheduled posts.</p>';
    return;
  }

  container.innerHTML = jobs.map(job => `
    <div class="job-item" data-job="${job.id}">
      <div class="job-content">
        <strong>${PLATFORM_LABELS[job.platform] || job.platform}</strong>
        <p class="truncate">${job.content}</p>
        <small>Scheduled: ${new Date(job.scheduledAt).toLocaleString()}</small>
      </div>
      <div class="job-actions">
        <button class="job-edit btn-sm" data-job="${job.id}" type="button">Edit</button>
        <button class="job-cancel btn-sm" data-job="${job.id}" type="button">Cancel</button>
      </div>
    </div>
  `).join('');
}

// Update monitoring UI state
function updateMonitoringUI() {
  const btn = ensureElement('monitor-toggle-btn');
  if (!btn) return;

  if (state.monitoring.running) {
    btn.textContent = 'Stop Monitoring';
    btn.setAttribute('aria-pressed', 'true');
    btn.classList.add('btn-danger');
    btn.classList.remove('btn-secondary');
  } else {
    btn.textContent = 'Start Monitoring';
    btn.setAttribute('aria-pressed', 'false');
    btn.classList.add('btn-secondary');
    btn.classList.remove('btn-danger');
  }
}

// -------------------------------
// UI Interaction Handlers
// -------------------------------

// Connect platform form submission handler
async function handleConnectSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const platformSelect = form.querySelector('[name="platform"]');
  const handleInput = form.querySelector('[name="handle"]');
  const platform = platformSelect?.value;
  const handle = handleInput?.value?.trim();

  // Accessibility and validation
  if (!platform || !SUPPORTED_PLATFORMS.includes(platform)) {
    announce('Please select a supported platform to connect.');
    platformSelect?.focus();
    return;
  }
  if (!handle || handle.length < 2) {
    announce('Please enter a valid handle or URL for the platform.');
    handleInput?.focus();
    return;
  }

  // Provide visual feedback
  const statusEl = ensureElement('connect-status');
  if (statusEl) {
    statusEl.textContent = `Connecting to ${PLATFORM_LABELS[platform]} as ${handle}...`;
    statusEl.setAttribute('aria-busy', 'true');
  }

  try {
    // Simulate an OAuth token exchange and data fetch
    await delay(400 + Math.random() * 600);
    const token = `tok_${uid(platform)}`;
    const platformData = await fetchPlatformData(platform, handle, state.analysisConfig.lookbackDays);

    // Persist connected platform
    state.connectedPlatforms[platform] = {
      handle,
      token,
      lastSynced: new Date().toISOString(),
      data: platformData,
      platform
    };
    persistState();

    // Update UI
    renderConnectedPlatforms();
    announce(`${PLATFORM_LABELS[platform]} connected successfully. Data synced.`, true);

  } catch (err) {
    console.error('Platform connect failed:', err);
    announce(`Failed to connect to ${PLATFORM_LABELS[platform]}. Please try again.`, false);
  } finally {
    if (statusEl) {
      statusEl.setAttribute('aria-busy', 'false');
    }
    form.reset();
  }
}

// Disconnect platform
function handleDisconnectPlatform(platform) {
  if (!state.connectedPlatforms[platform]) return;
  delete state.connectedPlatforms[platform];
  persistState();
  updateConnectedPlatformsUI();
  announce(`${PLATFORM_LABELS[platform]} disconnected.`);
}

// Update connected platforms list UI
function updateConnectedPlatformsUI() {
  const container = ensureElement('connected-platforms');
  if (!container) return;
  container.innerHTML = ''; // clear

  const keys = Object.keys(state.connectedPlatforms);
  if (!keys.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = 'No platforms connected. Connect platforms to start analysis.';
    container.appendChild(empty);
    return;
  }

  for (const key of keys) {
    const info = state.connectedPlatforms[key] || {};
    const card = document.createElement('div');
    card.className = 'platform-card';
    card.setAttribute('role', 'region');
    card.setAttribute('aria-label', `${PLATFORM_LABELS[key]} connection`);
    card.innerHTML = `
      <div class="platform-card__header">
        <strong class="platform-card__title">${PLATFORM_LABELS[key]}</strong>
        <button class="platform-disconnect-btn" data-platform="${key}" aria-label="Disconnect ${PLATFORM_LABELS[key]}">Disconnect</button>
      </div>
      <div class="platform-card__body">
        <div>Handle: <span class="platform-handle">${escapeHtml(info.handle || '')}</span></div>
        <div>Last synced: <span class="platform-lastsynced">${info.lastSynced || '—'}</span></div>
        <div>Posts: <span class="platform-postcount">${(info.data?.posts || []).length || 0}</span></div>
      </div>
    `;
    container.appendChild(card);
  }

  // Attach disconnect handlers
  $$('.platform-disconnect-btn', container).forEach(btn => {
    btn.addEventListener('click', (e) => {
      const platform = e.currentTarget.getAttribute('data-platform');
      handleDisconnectPlatform(platform);
    });
  });

}

// Escape HTML helper for safe insertion into textContent (used minimally)
function escapeHtml(s = '') {
  const div = document.createElement('div');
  div.textContent = s;
  return div.innerHTML;
}

// Trigger analysis across all connected platforms
async function handleRunAnalysis(event) {
  event?.preventDefault?.();

  const runBtn = ensureElement('run-analysis-btn');
  if (runBtn) {
    runBtn.disabled = true;
    runBtn.setAttribute('aria-busy', 'true');
  }

  try {
    const platformMap = {};
    for (const [platform, info] of Object.entries(state.connectedPlatforms)) {
      // refresh data for each platform asynchronously
      try {
        const data = await fetchPlatformData(platform, info.handle, state.analysisConfig.lookbackDays);
        state.connectedPlatforms[platform].data = data;
        state.connectedPlatforms[platform].lastSynced = data.lastFetched;
        platformMap[platform] = { ...data, platform };
      } catch (err) {
        console.warn(`Failed to fetch data for ${platform}`, err);
      }
    }

    // Compute scores
    const analysis = computeBrandScores(platformMap, state.analysisConfig);
    state.latestAnalysis = { platformMap, analysis, generatedAt: new Date().toISOString() };

    // Generate recommendations
    state.recommendations = generateContentRecommendations(platformMap, { growth: true, thoughtLeadership: true });

    // Detect crisis events
    const prevSummary = {};
    for (const [p, info] of Object.entries(state.connectedPlatforms)) {
      prevSummary[p] = { postsCount: (info.data?.posts || []).length };
    }
    const alerts = detectCrisisEvents(platformMap, prevSummary);
    if (alerts.length) {
      state.alerts.push(...alerts);
      // Announce alerts
      for (const a of alerts) {
        announce(`Alert: ${a.type} detected on ${PLATFORM_LABELS[a.platform]}.`, false);
      }
    }

    // Update UI
    persistState();
    renderAnalysisSummary();
    renderRecommendations();
    renderAlerts();

    announce('Analysis complete. Recommendations updated.');
  } catch (err) {
    console.error('Analysis failed:', err);
    announce('Analysis failed. Please try again.', false);
  } finally {
    if (runBtn) {
      runBtn.disabled = false;
      runBtn.setAttribute('aria-busy', 'false');
    }
  }
}

// Render analysis summary to DOM
function renderAnalysisSummary() {
  const container = ensureElement('analysis-summary');
  if (!container) return;
  container.innerHTML = ''; // clear

  if (!state.latestAnalysis) {
    container.textContent = 'No analysis available. Run an analysis to see results.';
    return;
  }

  const { analysis } = state.latestAnalysis;
  const header = document.createElement('div');
  header.className = 'analysis-overview';
  header.innerHTML = `
    <h3 id="brand-strength-heading">Brand Strength: <span id="brand-strength-value">${analysis.brandStrength}</span>/100</h3>
    <div class="analysis-totals">
      <div>Followers: <strong>${analysis.totals.globalFollowers}</strong></div>
      <div>Engagement (total): <strong>${analysis.totals.globalEngagement}</strong></div>
      <div>Total posts: <strong>${analysis.totals.totalPosts}</strong></div>
    </div>
  `;
  container.appendChild(header);

  // Per-platform breakdown table (accessible)
  const table = document.createElement('table');
  table.className = 'analysis-table';
  table.setAttribute('role', 'table');
  table.setAttribute('aria-describedby', 'brand-strength-heading');
  table.innerHTML = `
    <thead>
      <tr>
        <th scope="col">Platform</th>
        <th scope="col">Followers</th>
        <th scope="col">Posts</th>
        <th scope="col">Avg Engagement</th>
        <th scope="col">Sentiment</th>
        <th scope="col">Quality Engagement</th>
        <th scope="col">Platform Score</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector('tbody');

  for (const [platform, p] of Object.entries(analysis.perPlatform)) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${PLATFORM_LABELS[platform]}</td>
      <td>${p.followers}</td>
      <td>${p.postsCount}</td>
      <td>${p.avgEngagement}</td>
      <td>${p.sentiment}</td>
      <td>${p.qualityEngagement}</td>
      <td>${p.platformScore}</td>
    `;
    tbody.appendChild(tr);
  }

  container.appendChild(table);

  // Career impact estimate
  const career = estimateCareerImpact(analysis.brandStrength, Math.min(100, Math.round(analysis.totals.globalFollowers / 1000)));
  const careerDiv = document.createElement('div');
  careerDiv.className = 'career-impact';
  careerDiv.innerHTML = `
    <h4>Career Impact Estimate</h4>
    <div>Opportunity Score: <strong>${career.opportunityScore}</strong>/100</div>
    <div>Estimated salary impact: <strong>${career.expectedSalaryLiftPct}%</strong></div>
  `;
  container.appendChild(careerDiv);
}

// Render recommendations
function renderRecommendations() {
  const container = ensureElement('recommendations-panel');
  if (!container) return;
  container.innerHTML = '';

  if (!state.recommendations || !state.recommendations.formatScores) {
    container.textContent = 'No recommendations available. Run analysis to generate content suggestions.';
    return;
  }

  const rec = state.recommendations;

  const formatsSection = document.createElement('div');
  formatsSection.className = 'rec-section';
  formatsSection.innerHTML = `<h4>Recommended Formats</h4>`;
  const ulFormats = document.createElement('ul');
  ulFormats.className = 'format-list';
  rec.formatScores.slice(0, 5).forEach(f => {
    const li = document.createElement('li');
    li.textContent = `${f.format} — Avg Engagement: ${Math.round(f.avgEngagement)}`;
    ulFormats.appendChild(li);
  });
  formatsSection.appendChild(ulFormats);
  container.appendChild(formatsSection);

  const keywordsSection = document.createElement('div');
  keywordsSection.className = 'rec-section';
  keywordsSection.innerHTML = `<h4>Suggested Keywords & Hashtags</h4>`;
  const kwList = document.createElement('div');
  kwList.className = 'keyword-list';
  rec.suggestedKeywords.forEach(k => {
    const btn = document.createElement('button');
    btn.className = 'keyword-btn';
    btn.type = 'button';
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = `#${k}`;
    btn.addEventListener('click', () => {
      // clicking a keyword copies it to an input field for composing content
      const composeInput = ensureElement('compose-keywords');
      if (composeInput) {
        const current = composeInput.value.trim();
        const newValue = current ? `${current}, ${k}` : k;
        composeInput.value = newValue;
        announce(`${k} added to compose keywords.`);
      }
      btn.setAttribute('aria-pressed', 'true');
      setTimeout(() => btn.setAttribute('aria-pressed', 'false'), 1300);
    });
    kwList.appendChild(btn);
  });
  keywordsSection.appendChild(kwList);
  container.appendChild(keywordsSection);

  const scheduleSection = document.createElement('div');
  scheduleSection.className = 'rec-section';
  scheduleSection.innerHTML = `<h4>Optimal Posting Schedule</h4>`;
  const scheduleList = document.createElement('ol');
  rec.schedule.forEach(s => {
    const li = document.createElement('li');
    li.innerHTML = `<strong>${s.day} ${s.time}</strong>: ${s.reason}`;
    scheduleList.appendChild(li);
  });
  scheduleSection.appendChild(scheduleList);
  container.appendChild(scheduleSection);

  const guidanceSection = document.createElement('div');
  guidanceSection.className = 'rec-section';
  guidanceSection.innerHTML = `<h4>Content Guidance</h4>`;
  rec.contentGuidance.forEach(g => {
    const p = document.createElement('p');
    p.textContent = g;
    guidanceSection.appendChild(p);
  });
  container.appendChild(guidanceSection);
}

// Render alerts and provide action buttons
function renderAlerts() {
  const container = ensureElement('alerts-panel');
  if (!container) return;
  container.innerHTML = '';

  if (!state.alerts.length) {
    container.textContent = 'No active alerts.';
    return;
  }

  const list = document.createElement('ul');
  list.className = 'alerts-list';
  state.alerts.slice().reverse().forEach(alert => {
    const li = document.createElement('li');
    li.className = `alert-item alert-${alert.severity}`;
    li.setAttribute('role', 'alert');
    li.setAttribute('aria-live', 'assertive');
    li.innerHTML = `
      <div class="alert-header"><strong>${escapeHtml(alert.type)}</strong> — <span>${PLATFORM_LABELS[alert.platform]}</span></div>
      <div class="alert-body">${escapeHtml(alert.message)}</div>
      <div class="alert-meta">Detected: ${new Date(alert.detectedAt).toLocaleString()}</div>
      <div class="alert-actions">
        <button class="alert-ack-btn" data-alert="${alert.id}">Acknowledge</button>
        <button class="alert-investigate-btn" data-alert="${alert.id}">Investigate</button>
      </div>
    `;
    list.appendChild(li);
  });

  container.appendChild(list);

  // Attach handlers
  $$('.alert-ack-btn', container).forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-alert');
      state.alerts = state.alerts.filter(a => a.id !== id);
      persistState();
      renderAlerts();
      announce('Alert acknowledged.');
    });
  });

  $$('.alert-investigate-btn', container).forEach(btn => {
    btn.addEventListener('click', async (e) => {
      const id = e.currentTarget.getAttribute('data-alert');
      const alertObj = state.alerts.find(a => a.id === id);
      if (!alertObj) return;
      // Simulate opening investigation modal (we'll render minimal inline details)
      const modal = ensureElement('investigation-modal');
      if (!modal) return;
      modal.querySelector('.modal-title').textContent = `Investigate: ${alertObj.type} on ${PLATFORM_LABELS[alertObj.platform]}`;
      modal.querySelector('.modal-body').textContent = `Message: ${alertObj.message}\nDetected at: ${alertObj.detectedAt}\nSeverity: ${alertObj.severity}`;
      modal.style.display = 'block';
      modal.setAttribute('aria-hidden', 'false');
      const closeBtn = modal.querySelector('.modal-close');
      closeBtn?.focus();
    });
  });
}

// Investigation modal close handler
function initInvestigationModal() {
  const modal = ensureElement('investigation-modal');
  if (!modal) return;
  modal.querySelector('.modal-close')?.addEventListener('click', () => {
    modal.style.display = 'none';
    modal.setAttribute('aria-hidden', 'true');
    announce('Closed investigation modal.');
  });
  modal.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      modal.style.display = 'none';
      modal.setAttribute('aria-hidden', 'true');
    }
  });
}

// -------------------------------
// Monitoring (Polling Simulation)
// -------------------------------

function startMonitoring() {
  if (state.monitoring.running) return;
  state.monitoring.running = true;
  announce('Brand monitoring started.');

  // Polling function
  const poll = async () => {
    try {
      // For each connected platform, fetch small delta or re-fetch
      const prevSnapshot = {};
      for (const [p, info] of Object.entries(state.connectedPlatforms)) {
        prevSnapshot[p] = { postsCount: (info.data?.posts || []).length };
      }

      for (const [platform, info] of Object.entries(state.connectedPlatforms)) {
        try {
          const data = await fetchPlatformData(platform, info.handle, state.analysisConfig.lookbackDays);
          state.connectedPlatforms[platform].data = data;
          state.connectedPlatforms[platform].lastSynced = data.lastFetched;
        } catch (err) {
          console.error(`Monitoring fetch failed for ${platform}`, err);
        }
      }

      // Run light analysis and detect alerts
      const platformMap = Object.fromEntries(Object.entries(state.connectedPlatforms).map(([k, v]) => [k, { ...v.data, platform: k }]));
      const alerts = detectCrisisEvents(platformMap, prevSnapshot);
      if (alerts.length) {
        state.alerts.push(...alerts);
        persistState();
        renderAlerts();
        for (const a of alerts) announce(`Alert: ${a.type} on ${PLATFORM_LABELS[a.platform]}.`, false);
      }
    } catch (err) {
      console.error('Monitoring poll error:', err);
    }
  };

  // Start interval
  const id = setInterval(poll, state.analysisConfig.pollingIntervalMs);
  state.monitoring.intervalId = id;
}

// Stop monitoring
function stopMonitoring() {
  if (!state.monitoring.running) return;
  clearInterval(state.monitoring.intervalId);
  state.monitoring.intervalId = null;
  state.monitoring.running = false;
  announce('Brand monitoring stopped.');
}

// Toggle monitoring button handler
function handleMonitorToggle() {
  const btn = ensureElement('monitor-toggle-btn');
  if (!btn) return;
  if (state.monitoring.running) {
    stopMonitoring();
    btn.textContent = 'Start Monitoring';
    btn.setAttribute('aria-pressed', 'false');
  } else {
    startMonitoring();
    btn.textContent = 'Stop Monitoring';
    btn.setAttribute('aria-pressed', 'true');
  }
}

// -------------------------------
// Compose & Scheduling UI
// -------------------------------

// Simple composition form: validate and schedule posts (simulated)
function handleComposeSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const contentInput = form.querySelector('[name="content"]');
  const keywordsInput = form.querySelector('[name="keywords"]');
  const platformSelect = form.querySelector('[name="platform-target"]');
  const scheduleInput = form.querySelector('[name="schedule-datetime"]');

  const content = contentInput?.value?.trim() || '';
  const keywords = keywordsInput?.value?.split(',').map(s => s.trim()).filter(Boolean);
  const platform = platformSelect?.value;
  const scheduleTime = scheduleInput?.value;

  // Validate
  if (!content || content.length < 10) {
    announce('Compose content must be at least 10 characters.');
    contentInput?.focus();
    return;
  }
  if (!platform || !state.connectedPlatforms[platform]) {
    announce('Please select a connected platform to schedule the post.');
    platformSelect?.focus();
    return;
  }

  // Simulate scheduling
  const job = {
    id: uid('job_'),
    platform,
    content,
    keywords,
    scheduledAt: scheduleTime || new Date().toISOString(),
    createdAt: new Date().toISOString(),
    status: 'scheduled'
  };

  // Persist scheduled jobs in localStorage under pba_jobs_v1
  const raw = localStorage.getItem('pba_jobs_v1');
  const jobs = safeJsonParse(raw, []);
  jobs.push(job);
  localStorage.setItem('pba_jobs_v1', JSON.stringify(jobs));
  announce(`Post scheduled on ${PLATFORM_LABELS[platform]}.`);
  form.reset();
  renderScheduledJobs();
}

// Render scheduled jobs
function renderScheduledJobs() {
  const container = ensureElement('scheduled-jobs');
  if (!container) return;
  container.innerHTML = '';
  const raw = localStorage.getItem('pba_jobs_v1');
  const jobs = safeJsonParse(raw, []);
  if (!jobs || !jobs.length) {
    container.textContent = 'No scheduled posts.';
    return;
  }

  const ul = document.createElement('ul');
  jobs.forEach(j => {
    const li = document.createElement('li');
    li.className = 'job-item';
    li.innerHTML = `
      <div><strong>${PLATFORM_LABELS[j.platform]}</strong> — ${new Date(j.scheduledAt).toLocaleString()}</div>
      <div>${escapeHtml(j.content.slice(0, 200))}${j.content.length > 200 ? '…' : ''}</div>
      <div class="job-actions">
        <button class="job-cancel" data-job="${j.id}">Cancel</button>
        <button class="job-edit" data-job="${j.id}">Edit</button>
      </div>
    `;
    ul.appendChild(li);
  });
  container.appendChild(ul);

  $$('.job-cancel', container).forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-job');
      const filtered = jobs.filter(j => j.id !== id);
      localStorage.setItem('pba_jobs_v1', JSON.stringify(filtered));
      renderScheduledJobs();
      announce('Scheduled post canceled.');
    });
  });

  $$('.job-edit', container).forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.currentTarget.getAttribute('data-job');
      const job = jobs.find(j => j.id === id);
      if (!job) return;
      // Populate compose form for editing (simple approach: remove job and prefill)
      const composeForm = ensureElement('compose-form');
      if (!composeForm) return;
      composeForm.querySelector('[name="content"]').value = job.content;
      composeForm.querySelector('[name="keywords"]').value = (job.keywords || []).join(', ');
      composeForm.querySelector('[name="platform-target"]').value = job.platform;
      composeForm.querySelector('[name="schedule-datetime"]').value = new Date(job.scheduledAt).toISOString().slice(0, 16);
      // Remove old job
      const filtered = jobs.filter(j => j.id !== id);
      localStorage.setItem('pba_jobs_v1', JSON.stringify(filtered));
      renderScheduledJobs();
      announce('Editing scheduled post. Make changes and save.');
    });
  });
}

// -------------------------------
// Export / Share Functionality
// -------------------------------

// Export current analysis summary as JSON for download
function handleExportAnalysis() {
  if (!state.latestAnalysis) {
    announce('No analysis available to export.');
    return;
  }
  try {
    const blob = new Blob([JSON.stringify(state.latestAnalysis, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pba_analysis_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    announce('Analysis exported as JSON.');
  } catch (err) {
    console.error('Export failed:', err);
    announce('Export failed.', false);
  }
}

// Copy summary to clipboard (text)
async function handleCopySummary() {
  if (!state.latestAnalysis) {
    announce('No analysis to copy.');
    return;
  }
  try {
    const { analysis } = state.latestAnalysis;
    const text = `Brand Strength: ${analysis.brandStrength}/100\nFollowers: ${analysis.totals.globalFollowers}\nEngagement: ${analysis.totals.globalEngagement}\nTotal Posts: ${analysis.totals.totalPosts}`;
    await navigator.clipboard.writeText(text);
    announce('Analysis summary copied to clipboard.');
  } catch (err) {
    console.error('Copy failed:', err);
    announce('Failed to copy summary.', false);
  }
}

// -------------------------------
// Settings & Validation
// -------------------------------

function handleSettingsSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const lookback = Number(form.querySelector('[name="lookbackDays"]')?.value) || DEFAULT_ANALYSIS_CONFIG.lookbackDays;
  const minEng = Number(form.querySelector('[name="minEngagementThreshold"]')?.value) || DEFAULT_ANALYSIS_CONFIG.minEngagementThreshold;
  const pollingMs = Number(form.querySelector('[name="pollingIntervalMs"]')?.value) || DEFAULT_ANALYSIS_CONFIG.pollingIntervalMs;

  // simple validation
  if (lookback < 7 || lookback > 365) {
    announce('Lookback days must be between 7 and 365.');
    return;
  }
  if (minEng < 0) {
    announce('Min engagement must be non-negative.');
    return;
  }
  if (pollingMs < 1000) {
    announce('Polling interval must be at least 1000 ms.');
    return;
  }

  state.analysisConfig.lookbackDays = lookback;
  state.analysisConfig.minEngagementThreshold = minEng;
  state.analysisConfig.pollingIntervalMs = pollingMs;
  persistState();
  announce('Settings saved.');
}

// -------------------------------
// File Upload & Data Ingestion
// -------------------------------

// Allow user to upload CSV of posts or JSON export to ingest into analysis (basic parsing)
async function handleDataUpload(event) {
  const input = event.currentTarget;
  const file = input.files?.[0];

  if (!file) {
    announce('No file selected.');
    return;
  }

  try {
    const text = await file.text();
    let posts = [];

    if (file.type === 'application/json' || file.name.endsWith('.json')) {
      const data = safeJsonParse(text, null);
      if (data && Array.isArray(data)) {
        posts = data;
      } else {
        throw new Error('Invalid JSON format');
      }
    } else if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
      // Basic CSV parsing (simplified)
      const lines = text.split('\n').filter(line => line.trim());
      const headers = lines[0].split(',').map(h => h.trim());
      posts = lines.slice(1).map(line => {
        const values = line.split(',');
        const post = {};
        headers.forEach((header, i) => {
          post[header] = values[i]?.trim() || '';
        });
        return post;
      });
    } else {
      throw new Error('Unsupported file type. Please upload CSV or JSON.');
    }

    // Store uploaded data for analysis
    const uploadedData = {
      platform: 'uploaded',
      handle: 'data-upload',
      posts: posts.map(p => ({
        id: uid('upload_'),
        createdAt: p.createdAt || p.date || new Date().toISOString(),
        likes: Number(p.likes) || 0,
        comments: Number(p.comments) || 0,
        shares: Number(p.shares) || 0,
        sentiment: Number(p.sentiment) || 0,
        format: p.format || 'text',
        text: p.text || p.content || '',
        keywords: p.keywords ? p.keywords.split(',').map(k => k.trim()) : []
      })),
      lastFetched: new Date().toISOString()
    };

    state.connectedPlatforms['uploaded'] = uploadedData;
    persistState();
    renderConnectedPlatforms();
    announce(`Uploaded ${posts.length} posts for analysis.`);

  } catch (error) {
    console.error('File upload failed:', error);
    announce(`Upload failed: ${error.message}`, false);
  }
}

// -------------------------------
// Enhanced UX Features
// -------------------------------

// Loading state management
function setLoadingState(element, isLoading, loadingText = 'Loading...') {
  if (!element) return;

  if (isLoading) {
    element.setAttribute('aria-busy', 'true');
    element.disabled = true;
    element.dataset.originalText = element.textContent;
    element.textContent = loadingText;
  } else {
    element.setAttribute('aria-busy', 'false');
    element.disabled = false;
    if (element.dataset.originalText) {
      element.textContent = element.dataset.originalText;
      delete element.dataset.originalText;
    }
  }
}

// Smooth scroll to element
function smoothScrollTo(element, offset = 0) {
  if (!element) return;

  const elementPosition = element.offsetTop - offset;
  window.scrollTo({
    top: elementPosition,
    behavior: 'smooth'
  });
}

// Debounced function utility
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Enhanced error handling with user-friendly messages
function handleError(error, context = 'Operation') {
  console.error(`${context} failed:`, error);

  let userMessage = `${context} failed. `;
  if (error.message.includes('network') || error.message.includes('fetch')) {
    userMessage += 'Please check your internet connection.';
  } else if (error.message.includes('permission')) {
    userMessage += 'Permission denied. Please try again.';
  } else {
    userMessage += 'Please try again later.';
  }

  announce(userMessage, false);
}

// -------------------------------
// Initialization & Event Binding
// -------------------------------

// Enhanced initialization with error handling and performance optimizations
document.addEventListener('DOMContentLoaded', function() {
  try {
    // Initialize all components
    initializeEventListeners();
    loadInitialState();

    // Performance: Lazy load non-critical features
    requestIdleCallback(() => {
      initializeAdvancedFeatures();
    });

    console.log('Professional Brand Analyzer initialized successfully');
  } catch (error) {
    console.error('Initialization failed:', error);
    announce('Application failed to initialize. Please refresh the page.', false);
  }
});

function initializeEventListeners() {
  // Connect form
  const connectForm = ensureElement('connect-form');
  if (connectForm) {
    connectForm.addEventListener('submit', handleConnectSubmit);
  }

  // Monitoring controls
  const monitorBtn = ensureElement('monitor-toggle-btn');
  if (monitorBtn) {
    monitorBtn.addEventListener('click', handleMonitorToggle);
  }

  const analysisBtn = ensureElement('run-analysis-btn');
  if (analysisBtn) {
    analysisBtn.addEventListener('click', handleRunAnalysis);
  }

  // Compose form
  const composeForm = ensureElement('compose-form');
  if (composeForm) {
    composeForm.addEventListener('submit', handleComposeSubmit);
  }

  // Export buttons
  const exportBtn = ensureElement('export-analysis-btn');
  if (exportBtn) {
    exportBtn.addEventListener('click', handleExportAnalysis);
  }

  const copyBtn = ensureElement('copy-summary-btn');
  if (copyBtn) {
    copyBtn.addEventListener('click', handleCopySummary);
  }

  // Settings form
  const settingsForm = ensureElement('settings-form');
  if (settingsForm) {
    settingsForm.addEventListener('submit', handleSettingsSubmit);
  }

  // File upload
  const fileInput = ensureElement('data-upload');
  if (fileInput) {
    fileInput.addEventListener('change', handleDataUpload);
  }

  // Modal handling
  const modal = ensureElement('investigation-modal');
  if (modal) {
    const closeButtons = modal.querySelectorAll('.modal-close');
    closeButtons.forEach(btn => {
      btn.addEventListener('click', () => hideModal(modal));
    });

    // Close on escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.getAttribute('aria-hidden') === 'false') {
        hideModal(modal);
      }
    });
  }
}

function loadInitialState() {
  // Render initial UI state
  renderConnectedPlatforms();
  renderScheduledJobs();
  updateMonitoringUI();

  // Load saved analysis if available
  if (state.latestAnalysis) {
    renderAnalysisSummary(state.latestAnalysis);
  }

  if (state.recommendations.length > 0) {
    renderRecommendations(state.recommendations);
  }

  if (state.alerts.length > 0) {
    renderAlerts(state.alerts);
  }
}

function initializeAdvancedFeatures() {
  // Add keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey) {
      switch (e.key) {
        case 'r':
          e.preventDefault();
          handleRunAnalysis();
          break;
        case 'e':
          e.preventDefault();
          handleExportAnalysis();
          break;
        case 'c':
          if (e.shiftKey) {
            e.preventDefault();
            handleCopySummary();
          }
          break;
      }
    }
  });

  // Add tooltips for keyboard shortcuts
  const analysisBtn = ensureElement('run-analysis-btn');
  if (analysisBtn) {
    analysisBtn.title = 'Run Analysis (Ctrl+R)';
  }

  const exportBtn = ensureElement('export-analysis-btn');
  if (exportBtn) {
    exportBtn.title = 'Export Analysis (Ctrl+E)';
  }

  const copyBtn = ensureElement('copy-summary-btn');
  if (copyBtn) {
    copyBtn.title = 'Copy Summary (Ctrl+Shift+C)';
  }
}

// Modal utilities
function showModal(modal, title, content) {
  if (!modal) return;

  const titleEl = modal.querySelector('.modal-title');
  const bodyEl = modal.querySelector('.modal-text');

  if (titleEl) titleEl.textContent = title;
  if (bodyEl) bodyEl.textContent = content;

  modal.style.display = 'flex';
  modal.setAttribute('aria-hidden', 'false');

  // Focus management
  const firstFocusable = modal.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  if (firstFocusable) {
    firstFocusable.focus();
  }
}

function hideModal(modal) {
  if (!modal) return;

  modal.style.display = 'none';
  modal.setAttribute('aria-hidden', 'true');
}

// Performance monitoring (development helper)
if (typeof performance !== 'undefined' && performance.mark) {
  performance.mark('pba-script-end');
  performance.measure('pba-script-execution', 'pba-script-start', 'pba-script-end');
}

// Export for potential module usage
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    state,
    handleConnectSubmit,
    handleRunAnalysis,
    handleMonitorToggle,
    handleComposeSubmit,
    handleExportAnalysis,
    handleCopySummary,
    handleSettingsSubmit,
    handleDataUpload
  };
}