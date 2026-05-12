// ===== State & Storage =====
const STORAGE_KEY = 'healthtrack_data';
const GOALS_KEY = 'healthtrack_goals';

const defaultGoals = {
  steps: 8000,
  water: 2000,
  sleep: 7,
  weight: null,
};

let state = {
  records: {},  // { "2026-05-13": { weight, steps, sleep, water, memo } }
  goals: { ...defaultGoals },
  currentView: 'dashboard',
  activeChart: 'weight',
  activeHistoryChart: 'weight',
  weeklyChart: null,
  historyChart: null,
};

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state.records = JSON.parse(raw);
    const goals = localStorage.getItem(GOALS_KEY);
    if (goals) state.goals = { ...defaultGoals, ...JSON.parse(goals) };
  } catch (e) {
    console.error('Failed to load data', e);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.records));
}

// ===== Date Utils =====
function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDate(dateStr, short = false) {
  const d = new Date(dateStr + 'T00:00:00');
  if (short) {
    return `${d.getMonth() + 1}/${d.getDate()}`;
  }
  const days = ['日', '月', '火', '水', '木', '金', '土'];
  return `${d.getMonth() + 1}月${d.getDate()}日(${days[d.getDay()]})`;
}

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push(str);
  }
  return days;
}

function getLast30Days() {
  const days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    days.push(str);
  }
  return days;
}

// ===== View Navigation =====
function switchView(viewName) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  document.getElementById(`view-${viewName}`).classList.add('active');
  document.getElementById(`nav-${viewName}`).classList.add('active');
  state.currentView = viewName;

  if (viewName === 'dashboard') updateDashboard();
  if (viewName === 'history') updateHistory();
  if (viewName === 'goals') updateGoalsView();
}

// ===== Header =====
function updateHeader() {
  const now = new Date();
  const days = ['日', '月', '火', '水', '木', '金', '土'];
  const dateStr = `${now.getMonth() + 1}月${now.getDate()}日(${days[now.getDay()]})`;
  document.getElementById('headerDate').textContent = dateStr;
}

function updateGreeting() {
  const h = new Date().getHours();
  let greeting;
  if (h < 6) greeting = 'おはようございます🌙';
  else if (h < 11) greeting = 'おはようございます☀️';
  else if (h < 14) greeting = 'こんにちは😊';
  else if (h < 18) greeting = 'こんにちは🌤️';
  else if (h < 22) greeting = 'こんばんは🌆';
  else greeting = 'お疲れ様でした🌟';
  document.getElementById('greetingText').textContent = greeting;
}

// ===== Dashboard =====
function updateDashboard() {
  const todayStr = today();
  const todayData = state.records[todayStr] || {};

  // Update metric values
  document.getElementById('today-weight').textContent =
    todayData.weight != null ? `${todayData.weight} kg` : '-- kg';
  document.getElementById('today-steps').textContent =
    todayData.steps != null ? `${todayData.steps.toLocaleString()} 歩` : '-- 歩';
  document.getElementById('today-sleep').textContent =
    todayData.sleep != null ? `${todayData.sleep} 時間` : '-- 時間';
  document.getElementById('today-water').textContent =
    todayData.water != null ? `${todayData.water} ml` : '-- ml';

  // Trends vs yesterday
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
  const yData = state.records[yStr] || {};

  updateTrend('weight', todayData.weight, yData.weight, true);
  updateTrend('steps', todayData.steps, yData.steps);
  updateTrend('sleep', todayData.sleep, yData.sleep);
  updateTrend('water', todayData.water, yData.water);

  // Goals
  updateGoalsProgress(todayData);

  // Chart
  renderWeeklyChart(state.activeChart);

  // Streak
  updateStreak();
}

function updateTrend(metric, today, yesterday, invertGood = false) {
  const el = document.getElementById(`trend-${metric}`);
  if (today == null || yesterday == null) {
    el.textContent = '';
    return;
  }
  const diff = today - yesterday;
  if (Math.abs(diff) < 0.01) {
    el.textContent = '→ 変化なし';
    el.className = 'metric-trend';
    return;
  }
  const arrow = diff > 0 ? '↑' : '↓';
  const isGood = invertGood ? diff < 0 : diff > 0;
  el.textContent = `${arrow} ${Math.abs(metric === 'weight' ? diff.toFixed(1) : Math.round(diff))}`;
  el.className = `metric-trend ${isGood ? '' : 'down'}`;
}

function updateGoalsProgress(todayData) {
  const goals = state.goals;

  // Steps
  const stepsVal = todayData.steps || 0;
  const stepsGoal = goals.steps || 8000;
  const stepsPct = Math.min(100, (stepsVal / stepsGoal) * 100);
  document.getElementById('goal-steps-status').textContent = `${stepsVal.toLocaleString()} / ${stepsGoal.toLocaleString()} 歩`;
  document.getElementById('goal-steps-bar').style.width = `${stepsPct}%`;

  // Water
  const waterVal = todayData.water || 0;
  const waterGoal = goals.water || 2000;
  const waterPct = Math.min(100, (waterVal / waterGoal) * 100);
  document.getElementById('goal-water-status').textContent = `${waterVal} / ${waterGoal} ml`;
  document.getElementById('goal-water-bar').style.width = `${waterPct}%`;

  // Sleep
  const sleepVal = todayData.sleep || 0;
  const sleepGoal = goals.sleep || 7;
  const sleepPct = Math.min(100, (sleepVal / sleepGoal) * 100);
  document.getElementById('goal-sleep-status').textContent = `${sleepVal} / ${sleepGoal} 時間`;
  document.getElementById('goal-sleep-bar').style.width = `${sleepPct}%`;
}

function updateStreak() {
  let streak = 0;
  const d = new Date();

  for (let i = 0; i < 365; i++) {
    const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const rec = state.records[str];
    if (!rec || (rec.weight == null && rec.steps == null && rec.sleep == null && rec.water == null)) {
      if (i === 0) { break; }
      break;
    }
    streak++;
    d.setDate(d.getDate() - 1);
  }

  document.getElementById('streakCount').textContent = streak;
  const msg = streak === 0 ? '今日も記録しよう' :
              streak < 3 ? 'いい調子！' :
              streak < 7 ? '継続は力なり！' :
              streak < 30 ? '素晴らしい！' : '最高だ！';
  document.getElementById('streakMessage').textContent = msg;
}

// ===== Charts =====
const chartColors = {
  weight: { bg: 'rgba(79, 142, 247, 0.15)', border: 'rgb(79, 142, 247)' },
  steps: { bg: 'rgba(52, 199, 89, 0.15)', border: 'rgb(52, 199, 89)' },
  sleep: { bg: 'rgba(175, 82, 222, 0.15)', border: 'rgb(175, 82, 222)' },
  water: { bg: 'rgba(0, 122, 255, 0.15)', border: 'rgb(0, 122, 255)' },
};

const chartLabels = {
  weight: '体重 (kg)',
  steps: '歩数',
  sleep: '睡眠 (時間)',
  water: '水分 (ml)',
};

function getChartOptions(metric) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const v = ctx.raw;
            if (v == null) return 'データなし';
            if (metric === 'weight') return `${v} kg`;
            if (metric === 'steps') return `${v.toLocaleString()} 歩`;
            if (metric === 'sleep') return `${v} 時間`;
            if (metric === 'water') return `${v} ml`;
            return v;
          }
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { font: { size: 11 }, color: '#9CA3AF' }
      },
      y: {
        grid: { color: 'rgba(0,0,0,0.05)' },
        ticks: { font: { size: 11 }, color: '#9CA3AF' },
        beginAtZero: metric !== 'weight',
      }
    },
    elements: {
      point: { radius: 4, hoverRadius: 6 },
      line: { tension: 0.4 }
    }
  };
}

function renderWeeklyChart(metric) {
  const days = getLast7Days();
  const labels = days.map(d => formatDate(d, true));
  const data = days.map(d => state.records[d]?.[metric] ?? null);

  const ctx = document.getElementById('weeklyChart').getContext('2d');

  if (state.weeklyChart) state.weeklyChart.destroy();

  state.weeklyChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: chartColors[metric].bg,
        borderColor: chartColors[metric].border,
        borderWidth: 2.5,
        fill: true,
        spanGaps: true,
      }]
    },
    options: getChartOptions(metric),
  });
}

function switchChart(metric) {
  state.activeChart = metric;
  document.querySelectorAll('#view-dashboard .chart-tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  renderWeeklyChart(metric);
}

function renderHistoryChart(metric) {
  const days = getLast30Days();
  const labels = days.map(d => formatDate(d, true));
  const data = days.map(d => state.records[d]?.[metric] ?? null);

  const ctx = document.getElementById('historyChart').getContext('2d');

  if (state.historyChart) state.historyChart.destroy();

  state.historyChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: chartColors[metric].bg,
        borderColor: chartColors[metric].border,
        borderWidth: 2,
        fill: true,
        spanGaps: true,
        pointRadius: 2,
      }]
    },
    options: {
      ...getChartOptions(metric),
      scales: {
        ...getChartOptions(metric).scales,
        x: {
          ...getChartOptions(metric).scales.x,
          ticks: {
            ...getChartOptions(metric).scales.x.ticks,
            maxTicksLimit: 8,
          }
        }
      }
    },
  });
}

function switchHistoryChart(metric) {
  state.activeHistoryChart = metric;
  document.querySelectorAll('#view-history .chart-tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  renderHistoryChart(metric);
  updateStats(metric);
}

// ===== History View =====
function updateHistory() {
  renderHistoryChart(state.activeHistoryChart);
  updateStats(state.activeHistoryChart);
  renderHistoryList();
}

function updateStats(metric) {
  const days = getLast30Days();
  const values = days.map(d => state.records[d]?.[metric]).filter(v => v != null);

  const grid = document.getElementById('statsGrid');
  if (values.length === 0) {
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
      <div class="empty-state-icon">📊</div>
      <div class="empty-state-text">データがありません</div>
      <div class="empty-state-sub">記録タブからデータを入力しましょう</div>
    </div>`;
    return;
  }

  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const count = values.length;

  const units = { weight: 'kg', steps: '歩', sleep: '時間', water: 'ml' };
  const u = units[metric] || '';

  const fmt = (v) => metric === 'weight' ? v.toFixed(1) :
                     metric === 'steps' ? Math.round(v).toLocaleString() :
                     metric === 'sleep' ? v.toFixed(1) : Math.round(v);

  grid.innerHTML = `
    <div class="stat-card">
      <div class="stat-label">平均</div>
      <div class="stat-value">${fmt(avg)}</div>
      <div class="stat-sub">${u}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">記録日数</div>
      <div class="stat-value">${count}</div>
      <div class="stat-sub">過去30日</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">最高値</div>
      <div class="stat-value">${fmt(max)}</div>
      <div class="stat-sub">${u}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">最低値</div>
      <div class="stat-value">${fmt(min)}</div>
      <div class="stat-sub">${u}</div>
    </div>
  `;
}

function renderHistoryList() {
  const list = document.getElementById('historyList');
  const allDays = Object.keys(state.records).sort().reverse().slice(0, 30);

  if (allDays.length === 0) {
    list.innerHTML = `<div class="empty-state">
      <div class="empty-state-icon">📋</div>
      <div class="empty-state-text">記録がありません</div>
      <div class="empty-state-sub">「記録」タブから健康データを入力しましょう</div>
    </div>`;
    return;
  }

  list.innerHTML = allDays.map(dateStr => {
    const rec = state.records[dateStr];
    const badges = [];
    if (rec.weight != null) badges.push(`<span class="history-metric-badge"><span>⚖️</span>${rec.weight}kg</span>`);
    if (rec.steps != null) badges.push(`<span class="history-metric-badge"><span>🚶</span>${rec.steps.toLocaleString()}歩</span>`);
    if (rec.sleep != null) badges.push(`<span class="history-metric-badge"><span>🌙</span>${rec.sleep}h</span>`);
    if (rec.water != null) badges.push(`<span class="history-metric-badge"><span>💧</span>${rec.water}ml</span>`);
    const memoHtml = rec.memo ? `<div class="history-memo">${escapeHtml(rec.memo)}</div>` : '';
    return `<div class="history-item">
      <div class="history-date">${formatDate(dateStr)}</div>
      <div class="history-metrics">${badges.join('')}</div>
      ${memoHtml}
    </div>`;
  }).join('');
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ===== Log =====
function openLog(metric) {
  switchView('log');
  setTimeout(() => {
    const el = document.getElementById(`log-${metric}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 100);
}

function adjustValue(inputId, delta) {
  const input = document.getElementById(inputId);
  const current = parseFloat(input.value) || 0;
  const step = parseFloat(input.step) || 1;
  const newVal = Math.round((current + delta) / step) * step;
  const min = parseFloat(input.min);
  const max = parseFloat(input.max);
  if (!isNaN(min) && newVal < min) return;
  if (!isNaN(max) && newVal > max) return;
  input.value = parseFloat(newVal.toFixed(2));
}

function addWater(ml) {
  const input = document.getElementById('waterInput');
  const current = parseFloat(input.value) || 0;
  input.value = current + ml;
}

function saveMetric(metric) {
  const inputMap = {
    weight: 'weightInput',
    steps: 'stepsInput',
    sleep: 'sleepInput',
    water: 'waterInput',
  };
  const input = document.getElementById(inputMap[metric]);
  const val = parseFloat(input.value);

  if (isNaN(val) || val < 0) {
    showToast('正しい値を入力してください');
    return;
  }

  const todayStr = today();
  if (!state.records[todayStr]) state.records[todayStr] = {};
  state.records[todayStr][metric] = val;
  saveData();

  const labels = { weight: '体重', steps: '歩数', sleep: '睡眠', water: '水分' };
  showToast(`${labels[metric]}を記録しました ✓`);
  input.value = '';

  checkBadges();
}

function saveMemo() {
  const memo = document.getElementById('memoInput').value.trim();
  if (!memo) {
    showToast('メモを入力してください');
    return;
  }
  const todayStr = today();
  if (!state.records[todayStr]) state.records[todayStr] = {};
  state.records[todayStr].memo = memo;
  saveData();
  showToast('メモを保存しました ✓');
  document.getElementById('memoInput').value = '';
}

// ===== Goals =====
function updateGoalsView() {
  const goals = state.goals;
  if (goals.steps) document.getElementById('goalSteps').value = goals.steps;
  if (goals.water) document.getElementById('goalWater').value = goals.water;
  if (goals.sleep) document.getElementById('goalSleep').value = goals.sleep;
  if (goals.weight) document.getElementById('goalWeight').value = goals.weight;
  renderBadges();
}

function saveGoals() {
  const steps = parseFloat(document.getElementById('goalSteps').value);
  const water = parseFloat(document.getElementById('goalWater').value);
  const sleep = parseFloat(document.getElementById('goalSleep').value);
  const weight = parseFloat(document.getElementById('goalWeight').value);

  state.goals = {
    steps: isNaN(steps) ? defaultGoals.steps : steps,
    water: isNaN(water) ? defaultGoals.water : water,
    sleep: isNaN(sleep) ? defaultGoals.sleep : sleep,
    weight: isNaN(weight) ? null : weight,
  };
  localStorage.setItem(GOALS_KEY, JSON.stringify(state.goals));
  showToast('目標を保存しました ✓');
}

// ===== Badges =====
const BADGES = [
  { id: 'first_record', emoji: '🌱', name: '初記録', desc: '初めての記録' },
  { id: 'streak_3', emoji: '🔥', name: '3日連続', desc: '3日連続記録' },
  { id: 'streak_7', emoji: '💪', name: '1週間', desc: '7日連続記録' },
  { id: 'streak_30', emoji: '🏆', name: '1ヶ月', desc: '30日連続記録' },
  { id: 'steps_goal', emoji: '🚶', name: '歩数達成', desc: '歩数目標を達成' },
  { id: 'water_goal', emoji: '💧', name: '水分達成', desc: '水分目標を達成' },
  { id: 'sleep_goal', emoji: '😴', name: '睡眠達成', desc: '睡眠目標を達成' },
  { id: 'weight_goal', emoji: '⚖️', name: '体重目標', desc: '目標体重を達成' },
  { id: 'all_today', emoji: '⭐', name: '完璧な一日', desc: '全項目を記録' },
];

function getBadgesEarned() {
  const earned = new Set(JSON.parse(localStorage.getItem('healthtrack_badges') || '[]'));

  // Check first record
  if (Object.keys(state.records).length > 0) earned.add('first_record');

  // Check streaks
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 365; i++) {
    const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const rec = state.records[str];
    if (!rec || (rec.weight == null && rec.steps == null && rec.sleep == null && rec.water == null)) break;
    streak++;
    d.setDate(d.getDate() - 1);
  }
  if (streak >= 3) earned.add('streak_3');
  if (streak >= 7) earned.add('streak_7');
  if (streak >= 30) earned.add('streak_30');

  // Check today's goals
  const todayData = state.records[today()] || {};
  if (todayData.steps >= state.goals.steps) earned.add('steps_goal');
  if (todayData.water >= state.goals.water) earned.add('water_goal');
  if (todayData.sleep >= state.goals.sleep) earned.add('sleep_goal');
  if (state.goals.weight && todayData.weight && todayData.weight <= state.goals.weight) earned.add('weight_goal');
  if (todayData.weight != null && todayData.steps != null && todayData.sleep != null && todayData.water != null) earned.add('all_today');

  localStorage.setItem('healthtrack_badges', JSON.stringify([...earned]));
  return earned;
}

function checkBadges() {
  const before = new Set(JSON.parse(localStorage.getItem('healthtrack_badges') || '[]'));
  const after = getBadgesEarned();
  after.forEach(id => {
    if (!before.has(id)) {
      const badge = BADGES.find(b => b.id === id);
      if (badge) showToast(`${badge.emoji} バッジ獲得！「${badge.name}」`);
    }
  });
}

function renderBadges() {
  const earned = getBadgesEarned();
  const grid = document.getElementById('badgesGrid');
  grid.innerHTML = BADGES.map(b => `
    <div class="badge-item ${earned.has(b.id) ? '' : 'locked'}">
      <div class="badge-emoji">${b.emoji}</div>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
    </div>
  `).join('');
}

// ===== Data Management =====
function exportData() {
  const data = {
    records: state.records,
    goals: state.goals,
    exportedAt: new Date().toISOString(),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `healthtrack_${today()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('データをエクスポートしました');
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      if (data.records) {
        state.records = { ...state.records, ...data.records };
        saveData();
      }
      if (data.goals) {
        state.goals = { ...state.goals, ...data.goals };
        localStorage.setItem(GOALS_KEY, JSON.stringify(state.goals));
      }
      showToast('データをインポートしました ✓');
      updateDashboard();
    } catch (err) {
      showToast('インポートに失敗しました');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

function clearAllData() {
  if (!confirm('すべてのデータを削除しますか？この操作は取り消せません。')) return;
  state.records = {};
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem('healthtrack_badges');
  showToast('データを削除しました');
  updateDashboard();
}

// ===== Modal =====
function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

// ===== Toast =====
let toastTimer;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

// ===== Init =====
function init() {
  loadData();
  updateHeader();
  updateGreeting();
  updateDashboard();

  // Add sample data for demo if no data exists
  if (Object.keys(state.records).length === 0) {
    loadSampleData();
  }
}

function loadSampleData() {
  const samples = [
    { days: 6, weight: 63.5, steps: 7200, sleep: 6.5, water: 1800 },
    { days: 5, weight: 63.2, steps: 8500, sleep: 7, water: 2100 },
    { days: 4, weight: 63.4, steps: 6800, sleep: 6, water: 1500 },
    { days: 3, weight: 63.1, steps: 9200, sleep: 7.5, water: 2300 },
    { days: 2, weight: 63.0, steps: 7800, sleep: 7, water: 2000 },
    { days: 1, weight: 62.8, steps: 10500, sleep: 8, water: 2500 },
  ];

  samples.forEach(s => {
    const d = new Date();
    d.setDate(d.getDate() - s.days);
    const str = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    state.records[str] = { weight: s.weight, steps: s.steps, sleep: s.sleep, water: s.water };
  });

  saveData();
  updateDashboard();
}

document.addEventListener('DOMContentLoaded', init);
