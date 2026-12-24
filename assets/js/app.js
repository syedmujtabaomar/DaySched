/* ==========================================================================
   DaySched — Weekly Day Planner
   A local-first planner: state lives in localStorage, the UI is rendered from it.
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     Constants
     ------------------------------------------------------------------------ */
  const STORAGE_KEY = 'daysched.state.v1';
  const ESTIMATE_MINUTES_PER_TASK = 45;
  const POMODORO_DEFAULT_STUDY = 25;
  const POMODORO_DEFAULT_BREAK = 5;
  const POMODORO_MIN_MINUTES = 1;
  const POMODORO_MAX_MINUTES = 240;
  const MAX_REMINDERS = 40;
  const TIMER_DEFAULT_MINUTES = 10;
  const TIMER_MAX_MINUTES = 240;
  const CLOCK_TABS = [
    { id: 'stopwatch', label: 'Stopwatch' },
    { id: 'pomodoro', label: 'Pomodoro' },
    { id: 'timer', label: 'Timer' },
    { id: 'reminders', label: 'Reminders' }
  ];

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const CALENDAR_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const NAV_GROUPS = [
    {
      label: 'MAIN',
      items: [
        { id: 'home', label: 'Home', icon: 'house', href: '#/home', mobile: true },
        { id: 'planner', label: 'Planner', icon: 'calendar-days', href: '#/planner', mobile: true },
        { id: 'tasks', label: 'Tasks', icon: 'list-todo', href: '#/tasks', mobile: true },
        { id: 'calendar', label: 'Calendar', icon: 'calendar', action: 'open-calendar' }
      ]
    },
    {
      label: 'PRODUCTIVITY',
      items: [
        { id: 'clock', label: 'Clock', icon: 'timer', action: 'open-clock', clock: true },
        { id: 'focus', label: 'Focus Mode', icon: 'brain', action: 'open-focus' },
        { id: 'habits', label: 'Habits & Streaks', icon: 'flame', href: '#/habits' },
        { id: 'stats', label: 'Statistics', icon: 'chart-column-increasing', href: '#/stats', mobile: true }
      ]
    },
    {
      label: 'PREFERENCES',
      items: [
        { id: 'settings', label: 'Settings', icon: 'settings', href: '#/settings' },
        { id: 'profile', label: 'Profile', icon: 'user-round', href: '#/profile' }
      ]
    }
  ];
  const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items.filter((item) => item.href));
  const VIEW_ORDER = ['home', 'planner', 'tasks', 'habits', 'stats', 'settings', 'profile'];
  const SIDEBAR_KEY = 'daysched.sidebar.v1';
  const INTRO_KEY = 'daysched.intro.v1';
  const DAY_SCENES = [
    { x: '84%', y: '8%', bx: '-4%', by: '4%', rot: -8, rgb: 'var(--accent-rgb)', rgbB: 'var(--lime-rgb)', alpha: '.085', artAlpha: '.16' },
    { x: '78%', y: '88%', bx: '68%', by: '-16%', rot: 12, rgb: 'var(--lime-rgb)', rgbB: 'var(--accent-rgb)', alpha: '.055', artAlpha: '.12' },
    { x: '14%', y: '12%', bx: '-10%', by: '28%', rot: 22, rgb: 'var(--accent-rgb)', rgbB: 'var(--lime-rgb)', alpha: '.07', artAlpha: '.14' },
    { x: '88%', y: '18%', bx: '62%', by: '6%', rot: -24, rgb: 'var(--lime-rgb)', rgbB: 'var(--accent-rgb)', alpha: '.06', artAlpha: '.13' },
    { x: '70%', y: '84%', bx: '-6%', by: '-12%', rot: 6, rgb: 'var(--accent-rgb)', rgbB: 'var(--lime-rgb)', alpha: '.085', artAlpha: '.15' },
    { x: '18%', y: '86%', bx: '70%', by: '24%', rot: -14, rgb: 'var(--lime-rgb)', rgbB: 'var(--accent-rgb)', alpha: '.05', artAlpha: '.12' },
    { x: '86%', y: '10%', bx: '-2%', by: '14%', rot: 16, rgb: 'var(--accent-rgb)', rgbB: 'var(--lime-rgb)', alpha: '.08', artAlpha: '.15' }
  ];

  const VIEW_TITLES = {
    home: 'DaySched — Daily planner',
    planner: 'Planner — DaySched',
    tasks: 'Tasks — DaySched',
    stats: 'Statistics — DaySched',
    habits: 'Habits & Streaks — DaySched',
    settings: 'Settings — DaySched',
    profile: 'Profile — DaySched'
  };

  const PAGE_COPY = {
    habits: {
      eyebrow: 'CONSISTENCY',
      lead: 'Small habits.',
      outline: 'Long streaks.',
      sub: 'A streak grows each day you complete at least one task.'
    },
    profile: {
      eyebrow: 'PROFILE',
      lead: 'Make it personal.',
      outline: 'Stay in flow.',
      sub: 'Your name, theme and preferences are saved on this device.'
    },
    tasks: {
      eyebrow: 'TASK LIBRARY',
      lead: 'Every task.',
      outline: 'One clear view.',
      sub: 'Review, filter and update everything on your plate.'
    },
    stats: {
      eyebrow: 'PERFORMANCE',
      lead: 'Small steps.',
      outline: 'Real momentum.',
      sub: 'A clear look at how your week is moving, one day at a time.'
    },
    settings: {
      eyebrow: 'PREFERENCES',
      lead: 'Make it yours.',
      outline: 'Stay in flow.',
      sub: 'Tune your space and your data. Everything is saved on this device.'
    }
  };

  const ICON_OPTIONS = [
    { name: 'laptop', label: 'Laptop' },
    { name: 'book-open', label: 'Book' },
    { name: 'code-xml', label: 'Code' },
    { name: 'flask-conical', label: 'Chemistry' },
    { name: 'calculator', label: 'Calculator' },
    { name: 'dumbbell', label: 'Workout' },
    { name: 'football', label: 'Football' },
    { name: 'monitor', label: 'Computer' },
    { name: 'chart-no-axes-column', label: 'Economics' },
    { name: 'users', label: 'Meeting' },
    { name: 'gift', label: 'Family' },
    { name: 'video', label: 'Lecture' },
    { name: 'trophy', label: 'Tournament' },
    { name: 'circle-check-big', label: 'Planning' },
    { name: 'heart', label: 'Relax' },
    { name: 'gamepad-2', label: 'Gaming' },
    { name: 'music', label: 'Music' },
    { name: 'palette', label: 'Creative' },
    { name: 'briefcase', label: 'Work' },
    { name: 'graduation-cap', label: 'Study' },
    { name: 'utensils', label: 'Food' },
    { name: 'plane', label: 'Travel' },
    { name: 'alarm-clock', label: 'Routine' },
    { name: 'brain', label: 'Focus' },
    { name: 'bike', label: 'Cycling' },
    { name: 'leaf', label: 'Wellbeing' },
    { name: 'notebook-pen', label: 'Journal' },
    { name: 'bed', label: 'Rest' }
  ];
  const VALID_TASK_ICONS = new Set(ICON_OPTIONS.map((item) => item.name));

  const SAMPLE_WEEK = [
    {
      key: 'mon',
      name: 'Monday',
      tasks: [
        { title: 'Study Chemistry', icon: 'laptop', time: '07:30', description: 'Review organic reaction mechanisms and tidy up your notes.', completed: true },
        { title: 'Football Practice', icon: 'football', time: '16:00', description: 'Warm up, drills and a short-sided match.', completed: true },
        { title: 'Read Book', icon: 'book-open', time: '20:00', description: 'Read two chapters before winding down.', completed: true }
      ]
    },
    {
      key: 'tue',
      name: 'Tuesday',
      tasks: [
        { title: 'Finish CS Project', icon: 'code-xml', time: '09:00', description: 'Complete the final feature and push your changes.', completed: true },
        { title: 'Workout', icon: 'dumbbell', time: '17:30', description: 'Upper body session — 45 minutes.', completed: true },
        { title: 'Maths Revision', icon: 'calculator', time: '19:30', description: 'Practice calculus past-paper questions.', completed: false }
      ]
    },
    {
      key: 'wed',
      name: 'Wednesday',
      tasks: [
        { title: 'Chemistry Past Paper', icon: 'flask-conical', time: '08:00', description: 'Timed paper. Mark it straight afterwards.', completed: true },
        { title: 'School Council Meeting', icon: 'users', time: '13:00', description: 'Bring your ideas for the end-of-term events.', completed: true },
        { title: 'Football Training', icon: 'football', time: '16:30', description: 'Focus on passing and positioning.', completed: false }
      ]
    },
    {
      key: 'thu',
      name: 'Thursday',
      tasks: [
        { title: 'Economics Notes', icon: 'chart-no-axes-column', time: '08:30', description: 'Summarise inflation and market structures.', completed: true },
        { title: 'Code Practice', icon: 'monitor', time: '18:00', description: 'Solve two data-structure problems.', completed: false },
        { title: 'Family Time', icon: 'gift', time: '19:30', description: 'Put the phone away and enjoy dinner together.', completed: true }
      ]
    },
    {
      key: 'fri',
      name: 'Friday',
      tasks: [
        { title: 'Physics Revision', icon: 'book-open', time: '08:00', description: 'Revise electricity and circuits.', completed: true },
        { title: 'Gym', icon: 'dumbbell', time: '17:00', description: 'Leg day — keep the pace steady.', completed: false },
        { title: 'Watch Lecture', icon: 'video', time: '20:30', description: 'Finish the recorded lecture and add questions.', completed: true }
      ]
    },
    {
      key: 'sat',
      name: 'Saturday',
      tasks: [
        { title: 'Tournament', icon: 'trophy', time: '09:30', description: 'Match day. Arrive early and stay focused.', completed: true },
        { title: 'Build Website', icon: 'laptop', time: '14:00', description: 'Polish the layout and finish the home page.', completed: false },
        { title: 'Read CS50', icon: 'book-open', time: '18:00', description: 'Read one chapter and write down key ideas.', completed: true }
      ]
    },
    {
      key: 'sun',
      name: 'Sunday',
      tasks: [
        { title: 'Plan Next Week', icon: 'circle-check-big', time: '10:00', description: 'Set three priorities and block time for them.', completed: true },
        { title: 'Relax & Unwind', icon: 'heart', time: '15:00', description: 'Take a walk, stretch and switch off.', completed: true },
        { title: 'Play FC 26', icon: 'gamepad-2', time: '20:00', description: 'A few matches with friends.', completed: false }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     Small utilities
     ------------------------------------------------------------------------ */
  const $ = (selector, root = document) => root.querySelector(selector);

  function uid(prefix) {
    const random = (window.crypto && typeof window.crypto.randomUUID === 'function')
      ? window.crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
    return `${prefix}-${random}`;
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char]));
  }

  function cssEscape(value) {
    return (window.CSS && typeof window.CSS.escape === 'function')
      ? window.CSS.escape(String(value))
      : String(value).replace(/["\\]/g, '\\$&');
  }

  function icon(name, extraClass = '') {
    const safeName = String(name || '').replace(/[^a-z0-9-]/g, '') || 'circle';
    return `<i data-lucide="${safeName}"${extraClass ? ` class="${extraClass}"` : ''}></i>`;
  }

  function createIconsIn(root) {
    if (!window.lucide || !root) return;
    window.lucide.createIcons({ root, attrs: { 'stroke-width': 1.8 } });
  }

  /* ------------------------------------------------------------------------
     Date helpers (local dates, no UTC surprises)
     ------------------------------------------------------------------------ */
  const pad2 = (number) => String(number).padStart(2, '0');

  function toISO(date) {
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
  }

  function fromISO(iso) {
    const parts = String(iso || '').split('-').map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
  }

  function isValidISODate(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = fromISO(value);
    return !Number.isNaN(date.getTime()) && toISO(date) === value;
  }

  function addDays(date, amount) {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
    copy.setDate(copy.getDate() + amount);
    return copy;
  }

  function startOfWeek(date) {
    const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0, 0);
    const offset = (copy.getDay() + 6) % 7; // Monday = 0
    copy.setDate(copy.getDate() - offset);
    return copy;
  }

  function todayISO() {
    return toISO(new Date());
  }

  function formatShort(iso) {
    const date = fromISO(iso);
    return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
  }

  function formatLong(date) {
    return `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} ${MONTHS_LONG[date.getMonth()]}`;
  }

  function formatFullDate(iso) {
    const date = fromISO(iso);
    return `${MONTHS_LONG[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  }

  function formatTaskTime(time) {
    if (!/^\d{2}:\d{2}$/.test(time || '')) return '';
    const [hours, minutes] = time.split(':').map(Number);
    const suffix = hours >= 12 ? 'PM' : 'AM';
    const hour = hours % 12 === 0 ? 12 : hours % 12;
    return `${hour}:${pad2(minutes)} ${suffix}`;
  }

  function weekdayShort(name) {
    const clean = String(name || '').trim();
    return clean.length > 3 ? clean.slice(0, 3) : clean;
  }

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  function createSeedDays(baseDate = new Date()) {
    const monday = startOfWeek(baseDate);
    return SAMPLE_WEEK.map((sample, dayIndex) => ({
      id: sample.key,
      name: sample.name,
      date: toISO(addDays(monday, dayIndex)),
      custom: false,
      tasks: sample.tasks.map((task, taskIndex) => ({
        id: `${sample.key}-t${taskIndex + 1}`,
        title: task.title,
        icon: task.icon,
        time: task.time,
        description: task.description,
        completed: Boolean(task.completed)
      }))
    }));
  }

  function createDefaultState() {
    return {
      version: 1,
      theme: 'dark',
      profile: { name: '' },
      preferences: { showDescriptions: false, confirmDelete: true },
      clock: createDefaultClock(),
      days: createSeedDays(new Date())
    };
  }

  function clampWholeMinutes(value, fallback) {
    const number = Number(value);
    if (!Number.isFinite(number)) return fallback;
    return Math.min(POMODORO_MAX_MINUTES, Math.max(POMODORO_MIN_MINUTES, Math.round(number)));
  }

  function createDefaultClock() {
    return {
      tab: 'stopwatch',
      stopwatch: { running: false, elapsedMs: 0, startedAt: null },
      pomodoro: {
        mode: 'study',
        running: false,
        remainingMs: POMODORO_DEFAULT_STUDY * 60000,
        endsAt: null,
        studyMin: POMODORO_DEFAULT_STUDY,
        breakMin: POMODORO_DEFAULT_BREAK
      },
      timer: {
        running: false,
        durationMs: TIMER_DEFAULT_MINUTES * 60000,
        remainingMs: TIMER_DEFAULT_MINUTES * 60000,
        endsAt: null
      },
      reminders: []
    };
  }

  function normalizeClock(raw) {
    const fallback = createDefaultClock();
    if (!raw || typeof raw !== 'object') return fallback;

    const rawStopwatch = raw.stopwatch && typeof raw.stopwatch === 'object' ? raw.stopwatch : {};
    const elapsedValue = Number(rawStopwatch.elapsedMs);
    const elapsedMs = Number.isFinite(elapsedValue) ? Math.max(0, elapsedValue) : 0;
    const startedValue = Number(rawStopwatch.startedAt);
    const stopwatchRunning = Boolean(rawStopwatch.running) && rawStopwatch.startedAt != null && Number.isFinite(startedValue);

    const rawPomodoro = raw.pomodoro && typeof raw.pomodoro === 'object' ? raw.pomodoro : {};
    const studyMin = clampWholeMinutes(rawPomodoro.studyMin, POMODORO_DEFAULT_STUDY);
    const breakMin = clampWholeMinutes(rawPomodoro.breakMin, POMODORO_DEFAULT_BREAK);
    const mode = rawPomodoro.mode === 'break' ? 'break' : 'study';
    const durationMs = (mode === 'study' ? studyMin : breakMin) * 60000;
    const remainingValue = Number(rawPomodoro.remainingMs);
    const endsValue = Number(rawPomodoro.endsAt);
    const pomodoroRunning = Boolean(rawPomodoro.running) && rawPomodoro.endsAt != null && Number.isFinite(endsValue);
    let remainingMs = Number.isFinite(remainingValue) ? Math.max(0, remainingValue) : durationMs;
    if (!pomodoroRunning && remainingMs <= 0) remainingMs = durationMs;

    const reminders = Array.isArray(raw.reminders) ? raw.reminders.map((reminder) => {
      if (!reminder || typeof reminder !== 'object') return null;
      const text = String(reminder.text || '').trim().slice(0, 80);
      const dueAt = Number(reminder.dueAt);
      if (!text || !Number.isFinite(dueAt) || dueAt <= 0) return null;
      return {
        id: String(reminder.id || uid('reminder')),
        text,
        dueAt,
        notified: Boolean(reminder.notified)
      };
    }).filter(Boolean).sort((a, b) => a.dueAt - b.dueAt).slice(0, MAX_REMINDERS) : [];

    const rawTimer = raw.timer && typeof raw.timer === 'object' ? raw.timer : {};
    const timerDurationValue = Number(rawTimer.durationMs);
    const timerDurationMs = Number.isFinite(timerDurationValue) && timerDurationValue > 0
      ? Math.min(TIMER_MAX_MINUTES * 60000, Math.max(1000, timerDurationValue))
      : TIMER_DEFAULT_MINUTES * 60000;
    const timerEndsValue = Number(rawTimer.endsAt);
    const timerRunning = Boolean(rawTimer.running) && rawTimer.endsAt != null && Number.isFinite(timerEndsValue);
    const timerRemainingValue = Number(rawTimer.remainingMs);
    let timerRemainingMs = Number.isFinite(timerRemainingValue)
      ? Math.min(timerDurationMs, Math.max(0, timerRemainingValue))
      : timerDurationMs;
    if (!timerRunning && timerRemainingMs <= 0) timerRemainingMs = timerDurationMs;

    const tab = CLOCK_TABS.some((item) => item.id === raw.tab) ? raw.tab : 'stopwatch';

    return {
      tab,
      stopwatch: {
        running: stopwatchRunning,
        elapsedMs,
        startedAt: stopwatchRunning ? startedValue : null
      },
      pomodoro: {
        mode,
        running: pomodoroRunning,
        remainingMs,
        endsAt: pomodoroRunning ? endsValue : null,
        studyMin,
        breakMin
      },
      timer: {
        running: timerRunning,
        durationMs: timerDurationMs,
        remainingMs: timerRemainingMs,
        endsAt: timerRunning ? timerEndsValue : null
      },
      reminders
    };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.days)) return null;

    const days = raw.days.map((day) => {
      if (!day || typeof day !== 'object' || day.id == null) return null;

      const tasks = Array.isArray(day.tasks) ? day.tasks.map((task) => {
        if (!task || typeof task !== 'object') return null;
        const title = String(task.title || '').trim().slice(0, 70);
        if (!title) return null;
        return {
          id: String(task.id || uid('task')),
          title,
          icon: VALID_TASK_ICONS.has(task.icon) ? task.icon : 'circle-check-big',
          time: /^\d{2}:\d{2}$/.test(task.time || '') ? task.time : '',
          description: String(task.description || '').slice(0, 240),
          completed: Boolean(task.completed)
        };
      }).filter(Boolean) : [];

      const fallbackDate = toISO(new Date());
      return {
        id: String(day.id),
        name: String(day.name || 'Untitled day').trim().slice(0, 60) || 'Untitled day',
        date: isValidISODate(day.date) ? day.date : fallbackDate,
        custom: Boolean(day.custom),
        tasks
      };
    }).filter(Boolean);

    if (!days.length) return null;

    return {
      version: 1,
      theme: raw.theme === 'light' ? 'light' : 'dark',
      profile: {
        name: raw.profile && typeof raw.profile.name === 'string' ? raw.profile.name.trim().slice(0, 32) : ''
      },
      preferences: {
        showDescriptions: Boolean(raw.preferences && raw.preferences.showDescriptions),
        confirmDelete: !(raw.preferences && raw.preferences.confirmDelete === false)
      },
      clock: normalizeClock(raw.clock),
      days
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const normalized = normalizeState(JSON.parse(raw));
        if (normalized) return normalized;
      }
    } catch (error) {
      // Storage can be blocked or contain invalid JSON. Fall through to a fresh state.
    }
    const fresh = createDefaultState();
    saveStateValue(fresh);
    return fresh;
  }

  function saveStateValue(value) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    } catch (error) {
      // The app still works in memory when storage is unavailable.
    }
  }

  function saveState() {
    saveStateValue(state);
  }

  function applyTheme() {
    document.documentElement.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', state.theme === 'light' ? '#f3f1ea' : '#060909');
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function parseRoute() {
    const requested = window.location.hash.replace(/^#\/?/, '').split(/[?/]/)[0].toLowerCase();
    return NAV_ITEMS.some((item) => item.id === requested) ? requested : 'home';
  }

  const state = loadState();
  const ui = {
    view: parseRoute(),
    filter: 'all',
    search: '',
    homeDayId: null,
    restoreSearchFocus: false,
    refocusSelector: null,
    clockCustomOpen: false,
    timerCustomOpen: false
  };

  let modalState = null;
  let confirmState = null;
  let modalReturnFocus = null;
  let confirmReturnFocus = null;
  let toastTimer = null;
  let toastExitTimer = null;
  let modalCloseTimer = null;
  let confirmCloseTimer = null;
  let themeTimer = null;
  let viewTransitionTimer = null;
  let viewTransitionToken = 0;
  let pendingView = null;
  let pageEnterTimer = null;
  let homeBound = false;
  let homeActiveId = null;
  let homeScrollFrame = 0;
  let homeScrollerEl = null;

  const app = document.getElementById('app');
  const modalRoot = document.getElementById('modal-root');
  const confirmRoot = document.getElementById('confirm-root');
  const toastRoot = document.getElementById('toast-root');

  /* ------------------------------------------------------------------------
     Calculations
     ------------------------------------------------------------------------ */
  function dayStats(day) {
    const total = day.tasks.length;
    const completed = day.tasks.filter((task) => task.completed).length;
    return {
      total,
      completed,
      pending: total - completed,
      percent: total ? Math.round((completed / total) * 100) : 0
    };
  }

  function getStats() {
    let total = 0;
    let completed = 0;

    const perDay = state.days.map((day) => {
      const stats = dayStats(day);
      total += stats.total;
      completed += stats.completed;
      return { day, ...stats };
    });

    let mostProductive = null;
    perDay.forEach((entry) => {
      if (entry.completed === 0) return;
      if (
        !mostProductive ||
        entry.completed > mostProductive.completed ||
        (entry.completed === mostProductive.completed && entry.percent > mostProductive.percent)
      ) {
        mostProductive = entry;
      }
    });

    return {
      total,
      completed,
      pending: total - completed,
      percent: total ? Math.round((completed / total) * 100) : 0,
      perDay,
      mostProductive,
      activeDays: perDay.filter((entry) => entry.total > 0).length
    };
  }

  function momentumInfo(stats) {
    if (!stats.total) return { label: 'No tasks yet', tone: 'idle' };
    if (stats.completed === stats.total) return { label: 'Week Complete', tone: 'good' };
    if (stats.percent >= 65) return { label: 'On Track', tone: 'good' };
    if (stats.percent > 0) return { label: 'Building Momentum', tone: 'mid' };
    return { label: 'Ready to Begin', tone: 'idle' };
  }

  function formatEstimate(minutes) {
    if (!minutes) return '0m';
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    if (hours && rest) return `${hours}h ${rest}m`;
    if (hours) return `${hours}h`;
    return `${rest}m`;
  }

  function locateTask(dayId, taskId) {
    const day = state.days.find((item) => item.id === dayId);
    if (!day) return null;
    const index = day.tasks.findIndex((task) => task.id === taskId);
    if (index < 0) return null;
    return { day, task: day.tasks[index], index };
  }

  function initialsFor(name) {
    const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '';
    const first = parts[0][0];
    const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
    return `${first}${last}`.toUpperCase();
  }

  function greetingText() {
    const hour = new Date().getHours();
    const part = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening';
    const name = String(state.profile.name || '').trim();
    return `Good ${part}${name ? `, ${esc(name)}` : ''}!`;
  }

  function avatarMarkup() {
    const initials = initialsFor(state.profile.name);
    return initials ? `<span class="avatar-initials">${esc(initials)}</span>` : icon('user-round');
  }

  /* ------------------------------------------------------------------------
     Clock helpers
     ------------------------------------------------------------------------ */
  let lastReminderTickSecond = -1;
  let clockLoopId = null;

  function formatClockNow(date = new Date()) {
    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
  }

  function formatStopwatch(ms) {
    const totalTenths = Math.floor(Math.max(0, ms) / 100);
    const tenths = totalTenths % 10;
    const totalSeconds = Math.floor(totalTenths / 10);
    const seconds = totalSeconds % 60;
    const minutes = Math.floor(totalSeconds / 60);
    return `${String(minutes).padStart(2, '0')}:${pad2(seconds)}.${tenths}`;
  }

  function formatPomodoro(ms) {
    const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, '0')}:${pad2(seconds)}`;
  }

  function timerRemainingMs(now = Date.now()) {
    const timer = state.clock.timer;
    if (timer.running && Number.isFinite(timer.endsAt)) {
      return Math.max(0, timer.endsAt - now);
    }
    return Math.min(timer.durationMs, Math.max(0, timer.remainingMs));
  }

  function timerProgress(now = Date.now()) {
    if (!state.clock.timer.durationMs) return 0;
    const remaining = timerRemainingMs(now);
    return Math.min(100, Math.max(0, ((state.clock.timer.durationMs - remaining) / state.clock.timer.durationMs) * 100));
  }

  function stopwatchElapsedMs(now = Date.now()) {
    const stopwatch = state.clock.stopwatch;
    const runningPart = stopwatch.running && Number.isFinite(stopwatch.startedAt)
      ? Math.max(0, now - stopwatch.startedAt)
      : 0;
    return Math.max(0, stopwatch.elapsedMs + runningPart);
  }

  function pomodoroDurationMs(mode = state.clock.pomodoro.mode) {
    const pomodoro = state.clock.pomodoro;
    return (mode === 'study' ? pomodoro.studyMin : pomodoro.breakMin) * 60000;
  }

  function pomodoroRemainingMs(now = Date.now()) {
    const pomodoro = state.clock.pomodoro;
    if (pomodoro.running && Number.isFinite(pomodoro.endsAt)) {
      return Math.max(0, pomodoro.endsAt - now);
    }
    const duration = pomodoroDurationMs();
    return Math.min(duration, Math.max(0, pomodoro.remainingMs));
  }

  function pomodoroProgress(now = Date.now()) {
    const duration = pomodoroDurationMs();
    if (!duration) return 0;
    const remaining = pomodoroRemainingMs(now);
    return Math.min(100, Math.max(0, ((duration - remaining) / duration) * 100));
  }

  function suggestedReminderTime(now = new Date()) {
    const next = new Date(now.getTime() + 15 * 60000);
    next.setSeconds(0, 0);
    next.setMinutes(Math.ceil(next.getMinutes() / 5) * 5);
    return formatClockNow(next);
  }

  function reminderDueAt(timeValue, now = new Date()) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(timeValue || '').trim());
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
    const due = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0, 0);
    if (due.getTime() <= now.getTime()) due.setDate(due.getDate() + 1);
    return due.getTime();
  }

  function formatReminderWhen(reminder, now = Date.now()) {
    const due = new Date(reminder.dueAt);
    const time = formatClockNow(due);
    const diff = reminder.dueAt - now;
    if (diff <= 0) return `${time} · Due now`;

    const today = new Date(now);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime();
    const dayDiff = Math.round((dueStart - todayStart) / 86400000);
    if (dayDiff === 1) return `${time} · Tomorrow`;
    if (dayDiff > 1) return `${time} · ${due.getDate()} ${MONTHS_SHORT[due.getMonth()]}`;

    const diffMinutes = Math.max(1, Math.round(diff / 60000));
    if (diffMinutes < 60) return `${time} · in ${diffMinutes} min`;
    const hours = Math.floor(diffMinutes / 60);
    const minutes = diffMinutes % 60;
    return `${time} · in ${hours}h${minutes ? ` ${minutes}m` : ''}`;
  }

  /* ------------------------------------------------------------------------
     Shared components
     ------------------------------------------------------------------------ */
  function Ambient() {
    return `
      <div class="ambient" aria-hidden="true">
        <div class="ambient-glow ambient-glow--a"></div>
        <div class="ambient-glow ambient-glow--b"></div>
        <div class="ambient-glow ambient-glow--c"></div>
        <svg class="ambient-waves" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" focusable="false">
          <path d="M 760 -120 C 850 70, 980 220, 1180 255 C 1310 278, 1430 220, 1540 120" />
          <path d="M 820 -150 C 910 20, 1020 160, 1190 190 C 1320 212, 1440 155, 1540 55" />
          <path d="M 900 -180 C 980 -20, 1090 90, 1230 105 C 1340 117, 1440 70, 1540 -20" />
          <path d="M 700 940 C 860 800, 1030 760, 1220 820 C 1340 856, 1430 905, 1500 960" />
          <path d="M 760 980 C 920 850, 1080 820, 1260 872 C 1370 903, 1440 950, 1510 1000" />
          <path d="M 610 900 C 800 760, 1010 720, 1210 780 C 1350 823, 1445 880, 1515 940" />
        </svg>
        <div class="ambient-grain"></div>
      </div>`;
  }

  function WeeklyProgress(stats) {
    const momentum = momentumInfo(stats);
    return `
      <section class="weekly-progress" aria-label="Weekly progress: ${stats.percent}% complete, ${esc(momentum.label)}">
        <div class="weekly-full">
          <div class="weekly-top">
            <span class="mini-label">THIS WEEK</span>
          </div>
          <div class="weekly-value-row">
            <strong class="weekly-value">${stats.percent}%</strong>
            <span class="weekly-fraction">${stats.completed}/${stats.total}</span>
          </div>
          <span class="weekly-status weekly-status--${momentum.tone}"><i class="status-dot" aria-hidden="true"></i>${esc(momentum.label)}</span>
          <div class="progress-bar progress-bar--weekly" role="progressbar" aria-label="Weekly completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.percent}">
            <span data-width="${stats.percent}" style="width:0%"></span>
          </div>
          <p class="weekly-note">${stats.total ? `${stats.completed} of ${stats.total} tasks complete` : 'Add a task to start your week'}</p>
        </div>
        <div class="weekly-compact" aria-hidden="true">
          <span class="weekly-compact-label">WEEK</span>
          <strong>${stats.percent}%</strong>
          <span class="weekly-compact-bar"><i data-height="${stats.percent}" style="height:0%"></i></span>
          <span class="weekly-compact-dot weekly-status--${momentum.tone}"><i class="status-dot"></i></span>
        </div>
      </section>`;
  }

  function StopwatchPanel(now) {
    const running = state.clock.stopwatch.running;
    const elapsed = stopwatchElapsedMs(now);
    const label = running ? 'Pause' : (elapsed > 0 ? 'Resume' : 'Start');
    return `
      <div class="clock-panel" role="region" aria-label="Stopwatch">
        <div class="clock-readout" data-stopwatch-display aria-label="Stopwatch time">${formatStopwatch(elapsed)}</div>
        <div class="clock-actions">
          <button type="button" class="clock-btn clock-btn--primary" data-action="stopwatch-toggle" aria-label="${label} stopwatch">
            ${icon(running ? 'pause' : 'play')}<span>${label}</span>
          </button>
          <button type="button" class="clock-btn" data-action="stopwatch-reset" aria-label="Reset stopwatch"${!running && elapsed === 0 ? ' disabled' : ''}>
            ${icon('rotate-ccw')}<span>Reset</span>
          </button>
        </div>
      </div>`;
  }

  function PomodoroCustomForm() {
    const pomodoro = state.clock.pomodoro;
    return `
      <form class="pomo-custom-form" data-clock-form="pomodoro-custom" novalidate>
        <div class="pomo-custom-fields">
          <label class="clock-mini-field">
            <span>Study min</span>
            <input class="clock-mini-input" type="number" inputmode="numeric" min="${POMODORO_MIN_MINUTES}" max="${POMODORO_MAX_MINUTES}" step="1" name="studyMinutes" value="${pomodoro.studyMin}" data-clock-field="study-minutes" autocomplete="off">
          </label>
          <label class="clock-mini-field">
            <span>Break min</span>
            <input class="clock-mini-input" type="number" inputmode="numeric" min="${POMODORO_MIN_MINUTES}" max="${POMODORO_MAX_MINUTES}" step="1" name="breakMinutes" value="${pomodoro.breakMin}" data-clock-field="break-minutes" autocomplete="off">
          </label>
        </div>
        <p class="form-error clock-error" role="alert" hidden></p>
        <div class="clock-custom-actions">
          <button type="button" class="clock-btn clock-btn--sm" data-action="pomodoro-custom-cancel">Cancel</button>
          <button type="submit" class="clock-btn clock-btn--primary clock-btn--sm">Save times</button>
        </div>
        <p class="clock-custom-hint">Saving pauses the timer and resets this session.</p>
      </form>`;
  }

  function PomodoroPanel(now) {
    const pomodoro = state.clock.pomodoro;
    const duration = pomodoroDurationMs();
    const remaining = pomodoroRemainingMs(now);
    const progress = pomodoroProgress(now);
    const actionLabel = pomodoro.running ? 'Pause' : (remaining < duration ? 'Resume' : 'Start');
    return `
      <div class="clock-panel" role="region" aria-label="Pomodoro timer">
        <div class="pomo-modes" role="group" aria-label="Pomodoro mode">
          <button type="button" class="pomo-mode${pomodoro.mode === 'study' ? ' is-active' : ''}" data-action="pomodoro-mode" data-mode="study" aria-pressed="${pomodoro.mode === 'study' ? 'true' : 'false'}">
            <span class="pomo-mode-name">Study</span><span class="pomo-mode-time">${pomodoro.studyMin}m</span>
          </button>
          <button type="button" class="pomo-mode${pomodoro.mode === 'break' ? ' is-active' : ''}" data-action="pomodoro-mode" data-mode="break" aria-pressed="${pomodoro.mode === 'break' ? 'true' : 'false'}">
            <span class="pomo-mode-name">Break</span><span class="pomo-mode-time">${pomodoro.breakMin}m</span>
          </button>
        </div>
        ${ui.clockCustomOpen ? PomodoroCustomForm() : `
          <div class="clock-readout clock-readout--pomo${pomodoro.mode === 'break' ? ' is-break' : ''}" data-pomodoro-display aria-label="Pomodoro time remaining">${formatPomodoro(remaining)}</div>
          <div class="clock-progress" role="progressbar" aria-label="${pomodoro.mode === 'study' ? 'Study' : 'Break'} timer progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress)}" data-pomodoro-progress>
            <span data-pomodoro-bar style="width:${progress}%"></span>
          </div>
          <div class="clock-actions">
            <button type="button" class="clock-btn clock-btn--primary" data-action="pomodoro-toggle" aria-label="${actionLabel} ${pomodoro.mode === 'study' ? 'study' : 'break'} timer">
              ${icon(pomodoro.running ? 'pause' : 'play')}<span>${actionLabel}</span>
            </button>
            <button type="button" class="clock-btn" data-action="pomodoro-reset" aria-label="Reset timer">
              ${icon('rotate-ccw')}<span>Reset</span>
            </button>
          </div>
          <button type="button" class="clock-custom-btn" data-action="pomodoro-custom" aria-label="Set custom study and break times">
            ${icon('sliders-horizontal')}<span>Custom times</span><span class="clock-custom-value">${pomodoro.studyMin}/${pomodoro.breakMin}m</span>
          </button>`}
      </div>`;
  }

  function RemindersPanel(now) {
    const defaultTime = suggestedReminderTime(new Date(now));
    const reminders = state.clock.reminders;
    return `
      <div class="clock-panel" role="region" aria-label="Reminders">
        <form class="reminder-form" data-clock-form="reminder" novalidate>
          <input class="reminder-input" type="text" name="reminderText" maxlength="80" placeholder="Remind me to..." autocomplete="off" spellcheck="false" aria-label="Reminder text" data-clock-field="reminder-text">
          <div class="reminder-form-row">
            <input class="reminder-time" type="time" name="reminderTime" value="${defaultTime}" aria-label="Reminder time" data-clock-field="reminder-time">
            <button type="submit" class="clock-btn clock-btn--primary clock-btn--sm reminder-add">${icon('plus')}<span>Add</span></button>
          </div>
          <p class="form-error clock-error" role="alert" hidden></p>
        </form>
        <div class="reminder-list">
          ${reminders.length ? reminders.map((reminder) => {
            const due = reminder.dueAt <= now;
            return `<div class="reminder-row${due ? ' is-due' : ''}" data-reminder-id="${esc(reminder.id)}">
              <span class="reminder-dot" aria-hidden="true"></span>
              <div class="reminder-copy">
                <span class="reminder-text" title="${esc(reminder.text)}">${esc(reminder.text)}</span>
                <span class="reminder-when">${esc(formatReminderWhen(reminder, now))}</span>
              </div>
              <button type="button" class="reminder-done" data-action="reminder-done" data-reminder-id="${esc(reminder.id)}" aria-label="Mark reminder as done: ${esc(reminder.text)}" title="Mark as done">${icon('check')}</button>
              <button type="button" class="reminder-remove" data-action="reminder-delete" data-reminder-id="${esc(reminder.id)}" aria-label="Delete reminder: ${esc(reminder.text)}" title="Delete reminder">${icon('x')}</button>
            </div>`;
          }).join('') : `<p class="reminder-empty">${icon('bell')}<span>No reminders yet. Add one above.</span></p>`}
        </div>
      </div>`;
  }

  function TimerCustomForm() {
    const timer = state.clock.timer;
    const totalSeconds = Math.round(timer.durationMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `
      <form class="pomo-custom-form timer-custom-form" data-clock-form="timer-custom" novalidate>
        <div class="pomo-custom-fields">
          <label class="clock-mini-field">
            <span>Minutes</span>
            <input class="clock-mini-input" type="number" inputmode="numeric" min="0" max="${TIMER_MAX_MINUTES}" step="1" name="timerMinutes" value="${minutes}" data-clock-field="timer-minutes" autocomplete="off">
          </label>
          <label class="clock-mini-field">
            <span>Seconds</span>
            <input class="clock-mini-input" type="number" inputmode="numeric" min="0" max="59" step="1" name="timerSeconds" value="${seconds}" data-clock-field="timer-seconds" autocomplete="off">
          </label>
        </div>
        <p class="form-error clock-error" role="alert" hidden></p>
        <div class="clock-custom-actions">
          <button type="button" class="clock-btn clock-btn--sm" data-action="timer-custom-cancel">Cancel</button>
          <button type="submit" class="clock-btn clock-btn--primary clock-btn--sm">Save timer</button>
        </div>
        <p class="clock-custom-hint">Saving stops the timer and sets a new countdown.</p>
      </form>`;
  }

  function TimerPanel(now) {
    const timer = state.clock.timer;
    const remaining = timerRemainingMs(now);
    const progress = timerProgress(now);
    const finished = !timer.running && remaining <= 0;
    const actionLabel = timer.running ? 'Pause' : (remaining > 0 && remaining < timer.durationMs ? 'Resume' : 'Start');
    return `
      <div class="clock-panel" role="region" aria-label="Countdown timer">
        ${ui.timerCustomOpen ? TimerCustomForm() : `
          <div class="clock-readout clock-readout--pomo${finished ? ' is-done' : ''}" data-timer-display aria-label="Timer time remaining">${formatPomodoro(remaining)}</div>
          <div class="clock-progress" role="progressbar" aria-label="Timer progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(progress)}" data-timer-progress>
            <span data-timer-bar style="width:${progress}%"></span>
          </div>
          <div class="clock-actions">
            <button type="button" class="clock-btn clock-btn--primary" data-action="timer-toggle" aria-label="${actionLabel} timer">
              ${icon(timer.running ? 'pause' : 'play')}<span>${actionLabel}</span>
            </button>
            <button type="button" class="clock-btn" data-action="timer-reset" aria-label="Reset timer">
              ${icon('rotate-ccw')}<span>Reset</span>
            </button>
          </div>
          <button type="button" class="clock-custom-btn" data-action="timer-custom" aria-label="Set a custom countdown timer">
            ${icon('sliders-horizontal')}<span>Set timer</span><span class="clock-custom-value">${formatPomodoro(timer.durationMs)}</span>
          </button>`}
      </div>`;
  }

  function ClockTools(inModal = false) {
    const now = Date.now();
    const tab = state.clock.tab;
    return `
      <div class="clock-tools${inModal ? ' clock-tools--modal' : ''}">
        ${inModal ? '' : `<div class="clock-head">
          <div class="clock-heading"><span class="clock-live-dot" aria-hidden="true"></span><span class="mini-label">CLOCK</span></div>
          <span class="clock-now" data-clock-now aria-label="Current time">${formatClockNow(new Date(now))}</span>
        </div>`}
        <div class="clock-tabs" role="group" aria-label="Clock tools">
          ${CLOCK_TABS.map((item) => {
            const active = item.id === tab;
            return `<button type="button" class="clock-tab${active ? ' is-active' : ''}" data-action="clock-tab" data-clock-tab="${item.id}" aria-pressed="${active ? 'true' : 'false'}" title="${item.label}">${item.label}</button>`;
          }).join('')}
        </div>
        ${tab === 'pomodoro' ? PomodoroPanel(now) : tab === 'timer' ? TimerPanel(now) : tab === 'reminders' ? RemindersPanel(now) : StopwatchPanel(now)}
      </div>`;
  }

  function ClockTrigger() {
    const reminderCount = state.clock.reminders.length;
    const label = `Open clock${reminderCount ? `, ${reminderCount} ${reminderCount === 1 ? 'reminder' : 'reminders'} saved` : ''}`;
    return `<button type="button" class="icon-btn clock-trigger" data-action="open-clock" aria-label="${label}" title="Clock: stopwatch, Pomodoro, timer and reminders">
      ${icon('timer')}${reminderCount ? '<span class="clock-trigger-dot" aria-hidden="true"></span>' : ''}
    </button>`;
  }

  function Sidebar(view, stats) {
    const isDark = state.theme === 'dark';
    const collapsed = document.documentElement.dataset.sidebar === 'collapsed';
    const reminderCount = state.clock.reminders.length;
    const collapseLabel = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
    return `
      <aside class="sidebar" aria-label="DaySched sidebar">
        <div class="sidebar-top">
          <a class="brand" href="#/home" aria-label="DaySched home">
            <span class="brand-mark">${icon('calendar-days')}</span>
            <span class="brand-name">DaySched</span>
          </a>
          <button type="button" class="sidebar-collapse" data-action="toggle-sidebar" aria-label="${collapseLabel}" aria-expanded="${collapsed ? 'false' : 'true'}" title="${collapseLabel}">
            ${icon('chevrons-left')}
          </button>
          <button type="button" class="sidebar-close" data-action="close-sidebar" aria-label="Close navigation menu" title="Close menu">
            ${icon('x')}
          </button>

          <nav class="side-nav" aria-label="Main navigation">
            <span class="nav-indicator" aria-hidden="true"></span>
            ${NAV_GROUPS.map((group) => `
              <div class="nav-group" role="group" aria-label="${group.label}">
                <p class="nav-group-label" aria-hidden="true">${group.label}</p>
                ${group.items.map((item) => {
                  const active = Boolean(item.href) && view === item.id;
                  const cls = `nav-item${active ? ' is-active' : ''}${item.clock ? ' nav-item--clock' : ''}`;
                  const title = item.clock ? 'Clock: stopwatch, Pomodoro, timer and reminders' : item.label;
                  const inner = `${icon(item.icon)}<span class="nav-label">${item.label}</span>${item.clock ? `<span class="nav-meta clock-nav-time" data-clock-now>${formatClockNow()}</span>${reminderCount ? '<span class="nav-dot" aria-hidden="true"></span>' : ''}` : ''}`;
                  if (item.href) {
                    return `<a class="${cls}" href="${item.href}" data-view="${item.id}" title="${esc(title)}"${active ? ' aria-current="page"' : ''}>
                      ${inner}
                    </a>`;
                  }
                  const aria = item.action === 'open-clock'
                    ? 'Open clock: stopwatch, Pomodoro, timer and reminders'
                    : item.action === 'open-calendar' ? 'Open calendar' : 'Open focus mode';
                  return `<button type="button" class="${cls}" data-action="${item.action}" title="${esc(title)}" aria-label="${esc(aria)}">
                    ${inner}
                  </button>`;
                }).join('')}
              </div>`).join('')}
          </nav>
        </div>

        <div class="sidebar-bottom">
          ${WeeklyProgress(stats)}
          <button type="button" class="theme-switch" data-action="toggle-theme" role="switch" aria-checked="${isDark ? 'true' : 'false'}" aria-label="${isDark ? 'Dark theme. Switch to light theme' : 'Light theme. Switch to dark theme'}" title="${isDark ? 'Switch to light theme' : 'Switch to dark theme'}">
            <span class="theme-switch-icon${!isDark ? ' is-active' : ''}">${icon('sun')}</span>
            <span class="theme-switch-divider" aria-hidden="true"></span>
            <span class="theme-switch-icon${isDark ? ' is-active' : ''}">${icon('moon')}</span>
          </button>
        </div>
      </aside>`;
  }

  function TopActions() {
    const isDark = state.theme === 'dark';
    const themeLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';
    return `
      <div class="top-actions">
        <button type="button" class="icon-btn theme-toggle" data-action="toggle-theme" aria-label="${themeLabel}" title="${themeLabel}">
          ${icon(isDark ? 'sun' : 'moon')}
        </button>
        <button type="button" class="avatar-btn" data-action="go-settings" aria-label="Open profile settings" title="Profile settings">
          ${avatarMarkup()}
        </button>
      </div>`;
  }

  function MobileTopbar() {
    return `
      <header class="mobile-topbar">
        <div class="mobile-topbar-left">
          <button type="button" class="icon-btn mobile-menu-btn" data-action="open-sidebar" aria-label="Open navigation menu" title="Open menu">${icon('menu')}</button>
          <a class="brand brand--mobile" href="#/home" aria-label="DaySched home">
            <span class="brand-mark brand-mark--sm">${icon('calendar-days')}</span>
            <span class="brand-name">DaySched<span class="brand-dot">.</span></span>
          </a>
        </div>
        <div class="mobile-topbar-actions">
          ${ClockTrigger()}
          ${TopActions()}
        </div>
      </header>`;
  }

  function MobileNav(view) {
    return `
      <nav class="mobile-nav" aria-label="Mobile navigation">
        ${NAV_ITEMS.filter((item) => item.mobile).map((item) => {
          const active = view === item.id;
          const label = item.id === 'stats' ? 'Stats' : item.label;
          return `<a class="mobile-nav-item${active ? ' is-active' : ''}" href="${item.href}" data-view="${item.id}"${active ? ' aria-current="page"' : ''}>
            ${icon(item.icon)}
            <span>${label}</span>
          </a>`;
        }).join('')}
      </nav>`;
  }

  function TodayOverview() {
    const now = new Date();
    const iso = toISO(now);
    const todaysDays = state.days.filter((day) => day.date === iso);
    const tasks = todaysDays.flatMap((day) => day.tasks);
    const estimate = formatEstimate(tasks.length * ESTIMATE_MINUTES_PER_TASK);

    return `
      <section class="today-card" aria-label="Today overview">
        <div class="today-top">
          <span class="today-glyph">${icon('calendar-days')}</span>
          <div class="today-copy">
            <span class="mini-label">TODAY</span>
            <strong class="today-date">${esc(formatLong(now))}</strong>
          </div>
        </div>
        <div class="today-bottom">
          <div class="today-stats">
            <div class="today-stat">
              <span>Tasks</span>
              <strong>${tasks.length}</strong>
            </div>
            <div class="today-stat">
              <span>Est. time</span>
              <strong title="Estimated at ${ESTIMATE_MINUTES_PER_TASK} minutes per task">${estimate}</strong>
            </div>
          </div>
          <button type="button" class="today-cta" data-action="open-calendar">
            ${icon('calendar')}<span>View Calendar</span>${icon('arrow-up-right', 'today-cta-arrow')}
          </button>
        </div>
      </section>`;
  }

  function HomeTopbar() {
    return `
      <header class="home-topbar day-topbar">
        <p class="home-greeting">${greetingText()}</p>
        <button type="button" class="avatar-btn home-profile" data-action="go-settings" aria-label="Open profile settings" title="Profile settings">
          ${avatarMarkup()}
        </button>
      </header>`;
  }

  function Header(view) {
    if (view === 'home') return '';

    if (view === 'planner') {
      return `
        <header class="hero">
          <div class="hero-copy">
            <p class="hero-greeting"><span class="greeting-dot" aria-hidden="true"></span>${greetingText()}</p>
            <h1 class="hero-title" aria-label="Plan Your Week. Stay Productive.">
              <span class="hero-line">Plan Your Week.</span>
              <span class="hero-line hero-line--outline" aria-hidden="true">Stay Productive.</span>
            </h1>
            <p class="hero-sub">Turn your goals into action, one day at a time.</p>
          </div>
          <div class="hero-side">
            ${TopActions()}
            ${TodayOverview()}
          </div>
        </header>`;
    }

    const copy = PAGE_COPY[view] || PAGE_COPY.tasks;
    return `
      <header class="page-header">
        <div class="page-header-top">
          <span class="eyebrow">${copy.eyebrow}</span>
          ${TopActions()}
        </div>
        <h1 class="page-title" aria-label="${copy.lead} ${copy.outline}">
          <span class="page-title-lead">${copy.lead}</span>
          <span class="page-title-outline" aria-hidden="true">${copy.outline}</span>
        </h1>
        <p class="page-sub">${copy.sub}</p>
      </header>`;
  }

  function TaskItem(task, day, context = 'card') {
    const showDescription = Boolean(task.description) && (context === 'wide' || state.preferences.showDescriptions);
    return `
      <div class="task-row${task.completed ? ' is-done' : ''}${context === 'wide' ? ' task-row--wide' : ''}" data-task-id="${esc(task.id)}" data-day-id="${esc(day.id)}">
        <button type="button" class="task-main" data-action="edit-task" title="Edit task" aria-label="Edit task: ${esc(task.title)}">
          <span class="task-icon">${icon(task.icon)}</span>
          <span class="task-body">
            <span class="task-title">${esc(task.title)}</span>
            ${task.time ? `<span class="task-time">${icon('clock')}<span>${esc(task.time)}</span></span>` : ''}
            ${showDescription ? `<span class="task-desc">${esc(task.description)}</span>` : ''}
          </span>
          ${context === 'wide' ? `<span class="task-edit-hint" aria-hidden="true">${icon('pencil')}</span>` : ''}
        </button>
        <button type="button" class="task-check" role="checkbox" aria-checked="${task.completed ? 'true' : 'false'}" aria-label="${task.completed ? 'Mark' : 'Mark'} ${esc(task.title)} as ${task.completed ? 'incomplete' : 'complete'}" data-action="toggle-task">
          ${icon('check')}
        </button>
      </div>`;
  }

  function DayEmpty() {
    return `
      <div class="day-empty">
        <span class="day-empty-glyph">${icon('circle-dashed')}</span>
        <p class="day-empty-title">No tasks yet</p>
        <span class="day-empty-text">Add your first task to shape this day.</span>
      </div>`;
  }

  function DayCard(day) {
    const stats = dayStats(day);
    const isToday = day.date === todayISO();
    return `
      <article class="day-card${isToday ? ' is-today' : ''}" data-day-id="${esc(day.id)}" aria-label="${esc(day.name)}, ${esc(formatShort(day.date))}">
        <header class="day-head">
          <div class="day-heading">
            <div class="day-name-row">
              ${isToday ? '<span class="today-dot" aria-hidden="true"></span>' : ''}
              <h3 class="day-name">${esc(day.name)}</h3>
            </div>
            <div class="day-date-row">
              <span class="day-date">${esc(formatShort(day.date))}</span>
              ${isToday ? '<span class="day-today-tag">Today</span>' : ''}
              ${day.custom ? '<span class="day-custom-tag">Custom</span>' : ''}
            </div>
          </div>
          <div class="day-head-right">
            <span class="day-percent" aria-label="${stats.percent}% complete">${stats.percent}%</span>
            <button type="button" class="day-edit" data-action="edit-day" data-day-id="${esc(day.id)}" aria-label="Edit ${esc(day.name)}" title="Edit day name and date">
              ${icon('pencil')}
            </button>
          </div>
        </header>

        <div class="progress-bar progress-bar--day" role="progressbar" aria-label="${esc(day.name)} completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.percent}">
          <span data-width="${stats.percent}" style="width:0%"></span>
        </div>

        <div class="day-tasks">
          ${day.tasks.length ? day.tasks.map((task) => TaskItem(task, day, 'card')).join('') : DayEmpty()}
        </div>

        <button type="button" class="add-task-btn" data-action="add-task" data-day-id="${esc(day.id)}">
          ${icon('plus')}<span>Add Task</span>
        </button>
      </article>`;
  }

  function AddDayCard() {
    return `
      <button type="button" class="add-day-card" data-action="add-day" aria-label="Add a new day">
        <span class="add-day-plus">${icon('plus')}</span>
        <strong class="add-day-title">Add a New Day</strong>
        <span class="add-day-text">Create a custom day or add more tasks.</span>
      </button>`;
  }

  function QuoteBanner() {
    return `
      <section class="quote-banner" aria-label="Motivational reminder">
        <div class="quote-copy">
          <span class="quote-glyph">${icon('sparkles')}</span>
          <div class="quote-copy-text">
            <span class="mini-label">A LITTLE REMINDER</span>
            <p class="quote-text">Discipline today, <span>freedom tomorrow.</span></p>
          </div>
        </div>
        <svg class="quote-art" viewBox="0 0 460 140" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M16 124 C 112 124, 148 26, 254 38 C 352 49, 366 116, 472 82" />
          <path d="M64 142 C 162 130, 198 58, 296 66 C 388 74, 408 128, 482 98" />
          <path d="M-8 100 C 102 104, 148 0, 264 14 C 364 26, 388 92, 474 58" />
          <circle cx="254" cy="38" r="3.5" />
          <circle cx="366" cy="110" r="2.5" />
        </svg>
      </section>`;
  }

  function PageFoot(note) {
    return `<p class="page-foot">${icon('shield-check')}<span>${esc(note)}</span></p>`;
  }

  /* ------------------------------------------------------------------------
     Views
     ------------------------------------------------------------------------ */
  function weekdayNavLabel(day) {
    const clean = String(day.name || '').trim();
    return (clean.length > 3 ? clean.slice(0, 3) : clean).toUpperCase();
  }

  function DailyProgress(day) {
    const stats = dayStats(day);
    return `
      <section class="daily-progress" aria-label="Daily progress">
        <div class="daily-progress-seg daily-progress-seg--ring">
          <div class="progress-ring" role="progressbar" aria-label="${esc(day.name)} completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.percent}" data-progress="${stats.percent}" style="--progress:0%">
            <span class="progress-ring-label">${stats.percent}%</span>
          </div>
        </div>
        <div class="daily-progress-seg">
          <strong class="daily-progress-value">${stats.completed} / ${stats.total}</strong>
          <span class="daily-progress-caption">Tasks Completed</span>
        </div>
        <div class="daily-progress-seg">
          <strong class="daily-progress-value">${stats.pending}</strong>
          <span class="daily-progress-caption">Remaining</span>
        </div>
      </section>`;
  }

  function DailyTaskRow(task, day, index = 0) {
    const timeLabel = formatTaskTime(task.time);
    const stateLabel = task.completed ? 'incomplete' : 'complete';
    return `
      <div class="daily-task${task.completed ? ' is-done' : ''}" data-task-id="${esc(task.id)}" data-day-id="${esc(day.id)}" style="--i:${index}">
        <button type="button" class="task-check daily-check" role="checkbox" aria-checked="${task.completed ? 'true' : 'false'}" aria-label="Mark ${esc(task.title)} as ${stateLabel}" data-action="toggle-task">
          ${icon('check')}
        </button>
        <button type="button" class="daily-task-main" data-action="edit-task" title="Edit task" aria-label="Edit task: ${esc(task.title)}">
          <span class="daily-task-icon">${icon(task.icon)}</span>
          <span class="daily-task-title">${esc(task.title)}</span>
          <span class="daily-task-time${timeLabel ? '' : ' is-empty'}">${timeLabel || 'No time set'}</span>
        </button>
      </div>`;
  }

  function WeekRail() {
    return `
      <nav class="week-rail" aria-label="Week scroll position">
        <span class="week-rail-track" aria-hidden="true"><span class="week-rail-fill"></span></span>
        <ol class="week-rail-list">
          ${state.days.map((item) => `<li class="week-rail-day" data-day-id="${esc(item.id)}"><span class="week-rail-label">${esc(weekdayNavLabel(item))}</span><span class="week-rail-dot" aria-hidden="true"></span></li>`).join('')}
        </ol>
        <span class="week-rail-indicator" aria-hidden="true"></span>
      </nav>`;
  }

  function DayScene() {
    return `
      <div class="day-scene" aria-hidden="true">
        <svg class="day-scene-art" viewBox="0 0 640 640" focusable="false">
          <circle cx="320" cy="320" r="142" />
          <circle cx="320" cy="320" r="226" />
          <path d="M52 468 C 168 402, 250 520, 360 452 S 542 386, 622 432" />
          <path d="M84 536 C 196 486, 276 574, 388 520 S 548 470, 616 504" />
          <circle class="day-scene-dot" cx="470" cy="118" r="5" />
          <circle class="day-scene-dot" cx="152" cy="512" r="3" />
        </svg>
      </div>`;
  }

  function DaySection(day, index) {
    const scene = DAY_SCENES[index % DAY_SCENES.length];
    const letters = Array.from(`${day.name}.`);
    const chars = letters.map((character, charIndex) => {
      const isDot = character === '.';
      const content = character === ' ' ? '&nbsp;' : esc(character);
      return `<span class="type-char${isDot ? ' type-char--dot' : ''}" style="--c:${charIndex}">${content}</span>`;
    }).join('');
    const taskCount = day.tasks.length;
    const sectionStyle = [
      `--type-count:${letters.length}`,
      `--task-count:${taskCount}`,
      `--scene-x:${scene.x}`,
      `--scene-y:${scene.y}`,
      `--scene-bx:${scene.bx}`,
      `--scene-by:${scene.by}`,
      `--scene-rot:${scene.rot}deg`,
      `--scene-rgb:${scene.rgb}`,
      `--scene-rgb-b:${scene.rgbB}`,
      `--scene-alpha:${scene.alpha}`,
      `--scene-art-alpha:${scene.artAlpha}`
    ].join(';');
    return `
      <section class="day-section" data-day-id="${esc(day.id)}" data-day-index="${index}" data-type-count="${letters.length}" aria-label="${esc(day.name)}, ${esc(formatFullDate(day.date))}" style="${sectionStyle}">
        ${DayScene()}
        <div class="day-inner">
          ${index === 0 ? HomeTopbar() : ''}
          <div class="daily-head">
            <h2 class="daily-title" aria-label="${esc(day.name)}.">
              <span class="type-word" aria-hidden="true">${chars}</span>
            </h2>
            <p class="daily-date">${esc(formatFullDate(day.date))}</p>
          </div>
          <div class="daily-rule" aria-hidden="true"></div>
          <div class="daily-body">
            <div class="daily-layout">
              <div class="daily-main">
                ${DailyProgress(day)}
                <div class="daily-tasks" aria-label="Tasks for ${esc(day.name)}">
                  ${taskCount ? day.tasks.map((task, taskIndex) => DailyTaskRow(task, day, taskIndex)).join('') : '<p class="daily-empty">No tasks for this day. Add a task below.</p>'}
                </div>
                <button type="button" class="daily-add" data-action="add-task" data-day-id="${esc(day.id)}">
                  ${icon('plus')}<span>Add Task</span>
                </button>
              </div>
            </div>
          </div>
          <footer class="daily-quote">
            <span class="daily-quote-line" aria-hidden="true"></span>
            <p>Discipline today, freedom tomorrow.</p>
          </footer>
        </div>
      </section>`;
  }

  function KeepCard() {
    return `
      <aside class="keep-card" aria-label="Motivational reminder">
        <svg class="keep-art" viewBox="0 0 72 72" aria-hidden="true" focusable="false">
          <rect x="48" y="0" width="22" height="22" />
          <rect x="32" y="18" width="16" height="16" />
          <rect x="18" y="34" width="13" height="13" />
          <rect x="3" y="49" width="10" height="10" />
        </svg>
        <p class="keep-copy">Keep going.<span class="keep-line" aria-hidden="true"></span></p>
      </aside>`;
  }

  function DayFabs() {
    return `
      <div class="day-fabs" role="group" aria-label="Day navigation">
        <button type="button" class="day-fab day-fab--prev is-hidden" data-action="day-prev" aria-label="Previous day" title="Previous day" aria-hidden="true" tabindex="-1" disabled>${icon('arrow-up')}</button>
        <button type="button" class="day-fab day-fab--next" data-action="day-next" aria-label="Next day" title="Next day">${icon('arrow-down')}</button>
      </div>`;
  }

  function HomeView() {
    if (!state.days.length) {
      return `<section class="view home-view" aria-label="Daily planner"><p class="daily-empty">Add a day in Planner to begin.</p></section>`;
    }
    return `
      <section class="view home-view home-week" aria-label="Daily planner">
        ${WeekRail()}
        <div class="home-days">
          ${state.days.map((day, index) => DaySection(day, index)).join('')}
        </div>
        ${DayFabs()}
      </section>`;
  }

  function PlannerView(stats) {
    return `
      <section class="view" aria-label="Weekly dashboard">
        <div class="section-head">
          <div class="section-heading">
            <span class="eyebrow">YOUR WEEK AT A GLANCE</span>
            <h2 class="section-title">Weekly Schedule</h2>
          </div>
          <div class="section-aside">
            <span class="meta-pill">${icon('calendar-days')}<span>${stats.activeDays} active ${stats.activeDays === 1 ? 'day' : 'days'}</span></span>
            <span class="section-count"><strong>${stats.completed}</strong> of ${stats.total} tasks complete</span>
          </div>
        </div>

        <div class="week-grid">
          ${state.days.map((day) => DayCard(day)).join('')}
          ${AddDayCard()}
        </div>

        ${QuoteBanner()}
        ${PageFoot('Your schedule is saved automatically on this device.')}
      </section>`;
  }

  function getFilteredGroups() {
    const query = ui.search.trim().toLowerCase();
    return state.days.map((day) => ({
      day,
      tasks: day.tasks.filter((task) => {
        const matchesFilter = ui.filter === 'all'
          || (ui.filter === 'completed' && task.completed)
          || (ui.filter === 'pending' && !task.completed);
        if (!matchesFilter) return false;
        if (!query) return true;
        return task.title.toLowerCase().includes(query)
          || (task.description || '').toLowerCase().includes(query)
          || (task.time || '').toLowerCase().includes(query);
      })
    })).filter((group) => group.tasks.length > 0);
  }

  function TasksEmpty(hasAnyTasks) {
    if (!hasAnyTasks) {
      const firstDay = state.days[0] ? state.days[0].id : '';
      return `
        <div class="empty-panel">
          <span class="empty-panel-glyph">${icon('inbox')}</span>
          <h2 class="empty-panel-title">No tasks yet</h2>
          <p class="empty-panel-text">Add your first task to start shaping your week.</p>
          <button type="button" class="btn btn-primary btn-sm" data-action="add-task" data-day-id="${esc(firstDay)}">${icon('plus')}<span>Add Task</span></button>
        </div>`;
    }

    const isSearching = Boolean(ui.search.trim());
    const title = isSearching
      ? 'No matching tasks'
      : ui.filter === 'completed'
        ? 'Nothing completed yet'
        : 'No pending tasks';
    const text = isSearching
      ? 'Try a different search or clear the filters.'
      : ui.filter === 'completed'
        ? 'Tick off a task and it will appear here.'
        : 'Everything is done. Take a moment to enjoy it.';

    return `
      <div class="empty-panel">
        <span class="empty-panel-glyph">${icon('list-filter')}</span>
        <h2 class="empty-panel-title">${title}</h2>
        <p class="empty-panel-text">${text}</p>
        <button type="button" class="btn btn-ghost btn-sm" data-action="clear-filters">${icon('rotate-ccw')}<span>Clear filters</span></button>
      </div>`;
  }

  function TasksView(stats) {
    const groups = getFilteredGroups();
    const hasAnyTasks = stats.total > 0;
    const counts = { all: stats.total, pending: stats.pending, completed: stats.completed };
    const filterLabels = { all: 'All', pending: 'Pending', completed: 'Completed' };
    const firstDayId = state.days[0] ? state.days[0].id : '';

    return `
      <section class="view" aria-label="All tasks">
        <div class="library-toolbar">
          <div class="filter-tabs" role="group" aria-label="Filter tasks">
            ${['all', 'pending', 'completed'].map((filter) => {
              const active = ui.filter === filter;
              return `<button type="button" class="filter-tab${active ? ' is-active' : ''}" data-action="filter-tasks" data-filter="${filter}" aria-pressed="${active ? 'true' : 'false'}">
                <span>${filterLabels[filter]}</span><span class="filter-count">${counts[filter]}</span>
              </button>`;
            }).join('')}
          </div>
          <div class="library-tools">
            <label class="search-box" for="task-search">
              ${icon('search')}
              <input id="task-search" type="search" placeholder="Search tasks..." autocomplete="off" spellcheck="false" value="${esc(ui.search)}" aria-label="Search tasks">
            </label>
            <button type="button" class="btn btn-primary btn-sm" data-action="add-task" data-day-id="${esc(firstDayId)}">
              ${icon('plus')}<span>Add Task</span>
            </button>
          </div>
        </div>

        ${groups.length ? `
          <div class="task-groups">
            ${groups.map(({ day, tasks }) => {
              const statsForDay = dayStats(day);
              const isToday = day.date === todayISO();
              return `
                <section class="task-group" aria-label="${esc(day.name)} tasks">
                  <header class="group-head">
                    <div class="group-title">
                      <h2 class="group-day">${esc(day.name)}</h2>
                      <span class="group-date">${esc(formatShort(day.date))}${isToday ? ' · Today' : ''}</span>
                    </div>
                    <span class="group-progress">${statsForDay.completed} of ${statsForDay.total} done</span>
                  </header>
                  <div class="group-panel">
                    ${tasks.map((task) => TaskItem(task, day, 'wide')).join('')}
                  </div>
                </section>`;
            }).join('')}
          </div>` : TasksEmpty(hasAnyTasks)}
        ${PageFoot('Changes here update your weekly dashboard instantly.')}
      </section>`;
  }

  function StatsDashboard(stats) {
    const top = stats.mostProductive;
    const chartLabel = `Daily completion chart. ${stats.perDay.map((entry) => `${entry.day.name}: ${entry.percent} percent`).join(', ')}.`;

    return `
      <div class="stats-dashboard">
        <div class="stat-tiles">
          <article class="stat-tile stat-tile--accent">
            <div class="stat-tile-head">
              <span class="stat-icon">${icon('target')}</span>
              <span class="stat-label">Weekly completion</span>
            </div>
            <div class="stat-value-row">
              <strong class="stat-value">${stats.percent}%</strong>
              <span class="stat-note">${stats.completed} of ${stats.total} done</span>
            </div>
            <div class="progress-bar"><span data-width="${stats.percent}" style="width:0%"></span></div>
          </article>

          <article class="stat-tile">
            <div class="stat-tile-head">
              <span class="stat-icon">${icon('layers')}</span>
              <span class="stat-label">Total tasks</span>
            </div>
            <div class="stat-value-row">
              <strong class="stat-value">${stats.total}</strong>
            </div>
            <p class="stat-caption">Across ${stats.activeDays} active ${stats.activeDays === 1 ? 'day' : 'days'}</p>
          </article>

          <article class="stat-tile">
            <div class="stat-tile-head">
              <span class="stat-icon">${icon('check-check')}</span>
              <span class="stat-label">Completed</span>
            </div>
            <div class="stat-value-row">
              <strong class="stat-value">${stats.completed}</strong>
            </div>
            <p class="stat-caption">${stats.total ? `${stats.percent}% of all tasks` : 'No tasks to complete yet'}</p>
          </article>

          <article class="stat-tile">
            <div class="stat-tile-head">
              <span class="stat-icon">${icon('clock')}</span>
              <span class="stat-label">Pending</span>
            </div>
            <div class="stat-value-row">
              <strong class="stat-value">${stats.pending}</strong>
            </div>
            <p class="stat-caption">${stats.pending ? `${formatEstimate(stats.pending * ESTIMATE_MINUTES_PER_TASK)} estimated` : 'All caught up'}</p>
          </article>
        </div>

        <div class="stats-grid">
          <section class="panel chart-panel" aria-label="Daily completion">
            <div class="panel-head">
              <div>
                <span class="mini-label">DAILY BREAKDOWN</span>
                <h2 class="panel-title">Daily completion</h2>
              </div>
              <span class="panel-chip">${icon('chart-column-increasing')}<span>By day</span></span>
            </div>

            <div class="chart-scroll">
              <div class="chart" role="img" aria-label="${esc(chartLabel)}">
                <div class="chart-y" aria-hidden="true">
                  <span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span>
                </div>
                <div class="chart-plot">
                  <div class="chart-lines" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>
                  <div class="chart-cols" style="--col-count:${Math.max(state.days.length, 7)}">
                    ${stats.perDay.map((entry) => {
                      const isToday = entry.day.date === todayISO();
                      const isZero = entry.percent === 0;
                      return `<div class="chart-col${isToday ? ' is-today' : ''}${isZero ? ' is-zero' : ''}" title="${esc(entry.day.name)}: ${entry.percent}% (${entry.completed}/${entry.total})">
                        <div class="chart-track">
                          <div class="chart-fill" data-height="${entry.percent}" style="height:0%">
                            <span class="chart-value">${entry.percent}%</span>
                          </div>
                        </div>
                        <span class="chart-day">${esc(weekdayShort(entry.day.name))}</span>
                      </div>`;
                    }).join('')}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section class="panel top-day-panel" aria-label="Most productive day">
            <div class="panel-head">
              <div>
                <span class="mini-label">YOUR MOMENTUM</span>
                <h2 class="panel-title">Most productive day</h2>
              </div>
              <span class="panel-chip panel-chip--icon" aria-hidden="true">${icon('trophy')}</span>
            </div>

            ${top ? `
              <div class="top-day-body">
                <span class="top-day-kicker">TOP PERFORMER</span>
                <h3 class="top-day-name">${esc(top.day.name)}</h3>
                <p class="top-day-meta">${esc(formatShort(top.day.date))} · ${top.completed} of ${top.total} tasks completed</p>
                <div class="progress-bar progress-bar--top"><span data-width="${top.percent}" style="width:0%"></span></div>
                <div class="top-day-foot">
                  <span class="top-day-percent">${top.percent}% complete</span>
                  <span class="top-day-badge">${icon('sparkles')}<span>${top.percent === 100 ? 'Perfect day' : 'Best of the week'}</span></span>
                </div>
                <p class="top-day-note">Your strongest day so far. Keep that rhythm going.</p>
              </div>` : `
              <div class="top-day-empty">
                <span class="empty-panel-glyph">${icon('flame')}</span>
                <h3 class="top-day-name top-day-name--empty">No clear winner yet</h3>
                <p class="top-day-meta">Complete a task and your most productive day will appear here.</p>
              </div>`}
          </section>
        </div>
      </div>`;
  }

  function streakInfo(stats) {
    const ordered = [...stats.perDay].sort((a, b) => a.day.date.localeCompare(b.day.date));
    let longest = 0;
    let run = 0;
    let previous = null;
    ordered.forEach((entry) => {
      if (!entry.completed) {
        run = 0;
        previous = null;
        return;
      }
      const date = fromISO(entry.day.date);
      if (previous && Math.round((date.getTime() - fromISO(previous).getTime()) / 86400000) === 1) run += 1;
      else run = 1;
      if (run > longest) longest = run;
      previous = entry.day.date;
    });

    const past = ordered.filter((entry) => entry.day.date <= todayISO());
    let current = 0;
    let expected = null;
    for (let index = past.length - 1; index >= 0; index -= 1) {
      const entry = past[index];
      if (!entry.completed) break;
      const date = fromISO(entry.day.date);
      if (expected) {
        const diff = Math.round((expected.getTime() - date.getTime()) / 86400000);
        if (diff !== 1) break;
      }
      current += 1;
      expected = date;
    }

    return {
      current,
      longest,
      activeDays: ordered.filter((entry) => entry.completed > 0).length
    };
  }

  function HabitsView(stats) {
    const streak = streakInfo(stats);
    const ordered = [...stats.perDay].sort((a, b) => a.day.date.localeCompare(b.day.date));
    return `
      <section class="view" aria-label="Habits and streaks">
        <div class="habit-tiles">
          <article class="stat-tile stat-tile--accent">
            <div class="stat-tile-head"><span class="stat-icon">${icon('flame')}</span><span class="stat-label">Current streak</span></div>
            <div class="stat-value-row"><strong class="stat-value">${streak.current}</strong><span class="stat-note">${streak.current === 1 ? 'day' : 'days'} in a row</span></div>
            <p class="stat-caption">${streak.current ? 'Complete one task today to keep it alive.' : 'Complete a task today to start a streak.'}</p>
          </article>
          <article class="stat-tile">
            <div class="stat-tile-head"><span class="stat-icon">${icon('trophy')}</span><span class="stat-label">Best streak</span></div>
            <div class="stat-value-row"><strong class="stat-value">${streak.longest}</strong><span class="stat-note">${streak.longest === 1 ? 'day' : 'days'}</span></div>
            <p class="stat-caption">Your longest run of productive days.</p>
          </article>
          <article class="stat-tile">
            <div class="stat-tile-head"><span class="stat-icon">${icon('circle-check-big')}</span><span class="stat-label">Active days</span></div>
            <div class="stat-value-row"><strong class="stat-value">${streak.activeDays}</strong><span class="stat-note">of ${stats.perDay.length}</span></div>
            <p class="stat-caption">Days with at least one completed task.</p>
          </article>
        </div>
        <section class="panel habit-panel">
          <div class="panel-head">
            <div><span class="mini-label">DAILY CONSISTENCY</span><h2 class="panel-title">This week</h2></div>
            <span class="panel-chip">${icon('flame')}<span>${streak.activeDays} active ${streak.activeDays === 1 ? 'day' : 'days'}</span></span>
          </div>
          <div class="habit-list">
            ${ordered.map((entry) => `
              <div class="habit-row${entry.completed ? ' is-active' : ''}">
                <div class="habit-row-main"><strong>${esc(entry.day.name)}</strong><span>${esc(formatShort(entry.day.date))}</span></div>
                <span class="habit-row-status">${entry.completed ? `${entry.completed} of ${entry.total} done` : 'No tasks done'}</span>
                <div class="progress-bar habit-row-bar" role="progressbar" aria-label="${esc(entry.day.name)} completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${entry.percent}"><span data-width="${entry.percent}" style="width:0%"></span></div>
              </div>`).join('')}
          </div>
        </section>
      </section>`;
  }

  function StatsView(stats) {
    return `
      <section class="view" aria-label="Statistics">
        ${StatsDashboard(stats)}
        ${PageFoot('Stats update automatically as you tick off tasks.')}
      </section>`;
  }

  function PreferenceRow(key, title, description) {
    const on = Boolean(state.preferences[key]);
    return `
      <div class="pref-row">
        <div class="pref-copy">
          <strong class="pref-title">${esc(title)}</strong>
          <p class="pref-text">${esc(description)}</p>
        </div>
        <button type="button" class="switch${on ? ' is-on' : ''}" role="switch" aria-checked="${on ? 'true' : 'false'}" aria-label="${esc(title)}" data-action="toggle-pref" data-pref="${key}">
          <span class="switch-thumb"></span>
        </button>
      </div>`;
  }

  function SettingsView() {
    const name = state.profile.name || '';
    return `
      <section class="view" aria-label="Settings">
        <div class="settings-grid">
          <div class="settings-col">
            <section class="panel settings-panel">
              <div class="panel-head">
                <div>
                  <span class="mini-label">PROFILE</span>
                  <h2 class="panel-title">Display name</h2>
                </div>
                <span class="panel-icon" aria-hidden="true">${icon('user-round')}</span>
              </div>
              <p class="panel-desc">This name appears in your greeting and profile badge.</p>
              <form id="profile-form" class="settings-form" novalidate>
                <label class="field-label" for="display-name">Name</label>
                <div class="name-row">
                  <input class="field-input" id="display-name" name="displayName" type="text" maxlength="32" placeholder="Enter your name" autocomplete="given-name" value="${esc(name)}">
                  <button class="btn btn-primary btn-sm" type="submit"><span>Save</span></button>
                </div>
                <p class="field-hint">Leave it empty to show the simple greeting.</p>
              </form>
            </section>

            <section class="panel settings-panel">
              <div class="panel-head">
                <div>
                  <span class="mini-label">APPEARANCE</span>
                  <h2 class="panel-title">Choose your theme</h2>
                </div>
                <span class="panel-icon" aria-hidden="true">${icon('palette')}</span>
              </div>
              <p class="panel-desc">Switch between midnight greens and a lighter, softer workspace.</p>
              <div class="theme-options" role="group" aria-label="Theme">
                ${['dark', 'light'].map((theme) => {
                  const active = state.theme === theme;
                  const isDark = theme === 'dark';
                  return `<button type="button" class="theme-option${active ? ' is-active' : ''}" data-action="set-theme" data-theme-choice="${theme}" aria-pressed="${active ? 'true' : 'false'}">
                    <span class="theme-preview theme-preview--${theme}" aria-hidden="true">
                      <span class="tp-side"></span>
                      <span class="tp-card tp-card--a"></span>
                      <span class="tp-card tp-card--b"></span>
                      <span class="tp-accent"></span>
                    </span>
                    <span class="theme-option-copy">
                      <span class="theme-option-name"><span>${isDark ? 'Dark' : 'Light'}</span><span class="theme-option-check${active ? ' is-shown' : ''}" aria-hidden="true">${icon('check')}</span></span>
                      <span class="theme-option-desc">${isDark ? 'Deep greens and glassy panels.' : 'Bright, calm and easy on the eyes.'}</span>
                    </span>
                  </button>`;
                }).join('')}
              </div>
            </section>
          </div>

          <div class="settings-col">
            <section class="panel settings-panel">
              <div class="panel-head">
                <div>
                  <span class="mini-label">PREFERENCES</span>
                  <h2 class="panel-title">How DaySched works</h2>
                </div>
                <span class="panel-icon" aria-hidden="true">${icon('sliders-horizontal')}</span>
              </div>
              <div class="pref-list">
                ${PreferenceRow('showDescriptions', 'Show task notes on day cards', 'Descriptions appear under each task on the weekly dashboard.')}
                ${PreferenceRow('confirmDelete', 'Confirm before deleting', 'Ask for confirmation before removing tasks, days or all data.')}
              </div>
            </section>

            <section class="panel settings-panel settings-panel--data">
              <div class="panel-head">
                <div>
                  <span class="mini-label">YOUR DATA</span>
                  <h2 class="panel-title">Schedule data</h2>
                </div>
                <span class="panel-icon" aria-hidden="true">${icon('database')}</span>
              </div>
              <p class="panel-desc">Resetting brings back the sample week. Clearing keeps your day cards but removes every task.</p>
              <div class="data-actions">
                <button type="button" class="btn btn-ghost" data-action="reset-schedule">${icon('rotate-ccw')}<span>Reset schedule data</span></button>
                <button type="button" class="btn btn-danger-ghost" data-action="clear-tasks">${icon('trash-2')}<span>Clear all tasks</span></button>
              </div>
              <p class="data-note">${icon('shield-check')}<span>Your data stays in this browser and never leaves this device.</span></p>
            </section>
          </div>
        </div>
        ${PageFoot('DaySched · Plan · Focus · Achieve')}
      </section>`;
  }

  /* ------------------------------------------------------------------------
     Modals
     ------------------------------------------------------------------------ */
  function TaskModalContent() {
    if (!modalState || modalState.type !== 'task') return '';
    const editing = modalState.mode === 'edit';
    const found = editing ? locateTask(modalState.dayId, modalState.taskId) : null;
    const task = found ? found.task : null;
    if (editing && !task) return '';

    const selectedIcon = VALID_TASK_ICONS.has(modalState.icon) ? modalState.icon : 'book-open';
    const selectedDayId = modalState.dayId;
    const title = task ? task.title : '';
    const time = task ? task.time : '';
    const description = task ? task.description : '';

    return `
      <div class="modal-layer" data-modal-layer>
        <div class="modal-backdrop" data-modal-backdrop></div>
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
          <div class="modal-head">
            <span class="modal-glyph">${icon(editing ? 'pencil' : 'plus')}</span>
            <div class="modal-heading">
              <span class="mini-label">${editing ? 'EDIT TASK' : 'NEW TASK'}</span>
              <h2 class="modal-title" id="task-modal-title">${editing ? 'Edit task' : 'Add a task'}</h2>
            </div>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close dialog">${icon('x')}</button>
          </div>

          <form id="task-form" novalidate>
            <input type="hidden" name="icon" id="task-icon-value" value="${esc(selectedIcon)}">

            <div class="field">
              <label class="field-label" for="task-title">Task name</label>
              <input class="field-input" id="task-title" name="title" type="text" maxlength="70" placeholder="What needs to get done?" autocomplete="off" value="${esc(title)}" required>
            </div>

            <div class="field">
              <span class="field-label" id="task-icon-label">Icon</span>
              <div class="icon-grid" role="group" aria-labelledby="task-icon-label">
                ${ICON_OPTIONS.map((option) => {
                  const selected = option.name === selectedIcon;
                  return `<button type="button" class="icon-option${selected ? ' is-selected' : ''}" data-action="pick-icon" data-icon-name="${option.name}" title="${esc(option.label)}" aria-label="${esc(option.label)}" aria-pressed="${selected ? 'true' : 'false'}">
                    ${icon(option.name)}
                  </button>`;
                }).join('')}
              </div>
            </div>

            <div class="form-row">
              <div class="field">
                <label class="field-label" for="task-day">Day</label>
                <div class="select-control">
                  <select class="field-input field-select" id="task-day" name="dayId">
                    ${state.days.map((day) => `<option value="${esc(day.id)}"${day.id === selectedDayId ? ' selected' : ''}>${esc(day.name)} · ${esc(formatShort(day.date))}</option>`).join('')}
                  </select>
                  <span class="select-chevron" aria-hidden="true">${icon('chevron-down')}</span>
                </div>
              </div>
              <div class="field">
                <label class="field-label" for="task-time">Time <span class="optional">Optional</span></label>
                <input class="field-input" id="task-time" name="time" type="time" value="${esc(time)}">
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="task-description">Description <span class="optional">Optional</span></label>
              <textarea class="field-input field-textarea" id="task-description" name="description" rows="3" maxlength="240" placeholder="Add a note, a goal or a reminder...">${esc(description)}</textarea>
            </div>

            <p class="form-error" id="task-error" role="alert" hidden></p>

            <div class="modal-actions">
              ${editing ? `<button type="button" class="btn-delete" data-action="delete-task">${icon('trash-2')}<span>Delete task</span></button>` : ''}
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">${editing ? 'Save Changes' : 'Save Task'}</button>
            </div>
          </form>
        </div>
      </div>`;
  }

  function AddTaskModal() {
    return TaskModalContent();
  }

  function suggestedNextDate() {
    let latest = null;
    state.days.forEach((day) => {
      if (!isValidISODate(day.date)) return;
      if (!latest || day.date > latest) latest = day.date;
    });
    const base = latest ? addDays(fromISO(latest), 1) : new Date();
    return toISO(base);
  }

  function DayModalContent() {
    if (!modalState || modalState.type !== 'day') return '';
    const editing = modalState.mode === 'edit';
    const day = editing ? state.days.find((item) => item.id === modalState.dayId) : null;
    if (editing && !day) return '';

    const nameValue = day ? day.name : '';
    const dateValue = day ? day.date : suggestedNextDate();
    const canDelete = Boolean(editing && day && day.custom);

    return `
      <div class="modal-layer" data-modal-layer>
        <div class="modal-backdrop" data-modal-backdrop></div>
        <div class="modal-card modal-card--small" role="dialog" aria-modal="true" aria-labelledby="day-modal-title">
          <div class="modal-head">
            <span class="modal-glyph">${icon(editing ? 'pencil' : 'calendar-days')}</span>
            <div class="modal-heading">
              <span class="mini-label">${editing ? (day.custom ? 'CUSTOM DAY' : 'EDIT DAY') : 'CUSTOM DAY'}</span>
              <h2 class="modal-title" id="day-modal-title">${editing ? 'Edit day' : 'Add a new day'}</h2>
            </div>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close dialog">${icon('x')}</button>
          </div>

          <p class="modal-intro">${editing ? (day.custom ? 'Update this day or remove it from your schedule.' : 'Rename this day or move it to another date.') : 'Create your own day for extra tasks, revision or anything else.'}</p>

          <form id="day-form" novalidate>
            <div class="field">
              <label class="field-label" for="day-name">Day name</label>
              <input class="field-input" id="day-name" name="dayName" type="text" maxlength="60" placeholder="e.g. Exam Prep Day" autocomplete="off" value="${esc(nameValue)}" required>
            </div>
            <div class="field">
              <label class="field-label" for="day-date">Date</label>
              <input class="field-input" id="day-date" name="date" type="date" value="${esc(dateValue)}" required>
              <p class="field-hint">This date is used for Today, the calendar and your stats.</p>
            </div>

            <p class="form-error" id="day-error" role="alert" hidden></p>

            <div class="modal-actions">
              ${canDelete ? `<button type="button" class="btn-delete" data-action="delete-day">${icon('trash-2')}<span>Delete day</span></button>` : ''}
              <button type="button" class="btn btn-ghost" data-action="close-modal">Cancel</button>
              <button type="submit" class="btn btn-primary">${editing ? 'Save Changes' : 'Create Day'}</button>
            </div>
          </form>
        </div>
      </div>`;
  }

  function CalendarModalContent() {
    if (!modalState || modalState.type !== 'calendar') return '';

    const now = new Date();
    const offset = Number(modalState.monthOffset) || 0;
    const monthDate = new Date(now.getFullYear(), now.getMonth() + offset, 1, 12);
    const year = monthDate.getFullYear();
    const month = monthDate.getMonth();
    const firstWeekday = (new Date(year, month, 1, 12).getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const today = todayISO();

    const scheduledByDate = new Map();
    state.days.forEach((day) => {
      if (!scheduledByDate.has(day.date)) scheduledByDate.set(day.date, day);
    });

    const cells = [];
    for (let i = 0; i < firstWeekday; i += 1) {
      cells.push('<span class="cal-cell cal-cell--blank" aria-hidden="true"></span>');
    }
    for (let dateNumber = 1; dateNumber <= daysInMonth; dateNumber += 1) {
      const date = new Date(year, month, dateNumber, 12);
      const iso = toISO(date);
      const scheduledDay = scheduledByDate.get(iso);
      const isToday = iso === today;
      const classes = ['cal-cell'];
      if (isToday) classes.push('is-today');
      if (scheduledDay) classes.push('has-day');
      if (scheduledDay && scheduledDay.tasks.length) classes.push('has-tasks');

      if (scheduledDay) {
        const label = `${dateNumber} ${MONTHS_LONG[month]}, ${scheduledDay.name}, ${scheduledDay.tasks.length} ${scheduledDay.tasks.length === 1 ? 'task' : 'tasks'}`;
        cells.push(`<button type="button" class="${classes.join(' ')}" data-action="calendar-open-day" data-day-id="${esc(scheduledDay.id)}" aria-label="${esc(label)}" title="${esc(label)}">
          <span class="cal-number">${dateNumber}</span>
          <span class="cal-mark" aria-hidden="true"></span>
        </button>`);
      } else {
        cells.push(`<span class="${classes.join(' ')}" aria-label="${dateNumber} ${MONTHS_LONG[month]}${isToday ? ', today' : ''}"><span class="cal-number">${dateNumber}</span></span>`);
      }
    }

    const monthLabel = `${MONTHS_LONG[month]} ${year}`;
    return `
      <div class="modal-layer" data-modal-layer>
        <div class="modal-backdrop" data-modal-backdrop></div>
        <div class="modal-card modal-card--calendar" role="dialog" aria-modal="true" aria-labelledby="calendar-modal-title">
          <div class="modal-head">
            <span class="modal-glyph">${icon('calendar-days')}</span>
            <div class="modal-heading">
              <span class="mini-label">CALENDAR</span>
              <h2 class="modal-title" id="calendar-modal-title">${monthLabel}</h2>
            </div>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close calendar">${icon('x')}</button>
          </div>

          <div class="cal-toolbar">
            <button type="button" class="cal-nav" data-action="calendar-month" data-delta="-1" aria-label="Previous month">${icon('chevron-left')}</button>
            <span class="cal-toolbar-label">${offset === 0 ? 'This month' : 'Browse months'}</span>
            <button type="button" class="cal-nav" data-action="calendar-month" data-delta="1" aria-label="Next month">${icon('chevron-right')}</button>
          </div>

          <div class="cal-weekdays" aria-hidden="true">
            ${CALENDAR_WEEKDAYS.map((day) => `<span>${day}</span>`).join('')}
          </div>
          <div class="cal-grid">
            ${cells.join('')}
          </div>
          <div class="cal-legend">
            <span><i class="cal-legend-dot" aria-hidden="true"></i>Day with tasks</span>
            <span>Select a day to view it on your dashboard.</span>
          </div>
        </div>
      </div>`;
  }

  function ClockModalContent() {
    if (!modalState || modalState.type !== 'clock') return '';
    return `
      <div class="modal-layer" data-modal-layer>
        <div class="modal-backdrop" data-modal-backdrop></div>
        <div class="modal-card modal-card--clock" role="dialog" aria-modal="true" aria-labelledby="clock-modal-title">
          <div class="modal-head">
            <span class="modal-glyph">${icon('timer')}</span>
            <div class="modal-heading">
              <span class="mini-label">FOCUS TOOLS</span>
              <h2 class="modal-title" id="clock-modal-title">Clock</h2>
            </div>
            <span class="clock-modal-time" data-clock-now aria-label="Current time">${formatClockNow()}</span>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close clock">${icon('x')}</button>
          </div>
          ${ClockTools(true)}
        </div>
      </div>`;
  }

  function renderModalContent() {
    if (!modalState) return '';
    if (modalState.type === 'task') return AddTaskModal();
    if (modalState.type === 'day') return DayModalContent();
    if (modalState.type === 'calendar') return CalendarModalContent();
    if (modalState.type === 'clock') return ClockModalContent();
    return '';
  }

  function syncBodyLock() {
    document.body.classList.toggle('modal-open', Boolean(modalState || confirmState));
  }

  function renderModal() {
    window.clearTimeout(modalCloseTimer);
    modalRoot.innerHTML = renderModalContent();
    if (modalState) {
      createIconsIn(modalRoot);
      const selector = modalState.focusSelector
        || (modalState.type === 'task' ? '#task-title' : modalState.type === 'day' ? '#day-name' : '.modal-close');
      modalState.focusSelector = null;
      window.requestAnimationFrame(() => {
        const target = modalRoot.querySelector(selector);
        if (target) target.focus({ preventScroll: true });
      });
    }
    syncBodyLock();
  }

  function openModal(nextState) {
    if (modalState || confirmState) return;
    modalReturnFocus = document.activeElement;
    modalState = nextState;
    renderModal();
  }

  function closeModal(restoreFocus = true) {
    if (!modalState) return;
    modalState = null;
    window.clearTimeout(modalCloseTimer);
    const layer = modalRoot.querySelector('.modal-layer');
    const finish = () => { modalRoot.innerHTML = ''; syncBodyLock(); };
    if (layer && !prefersReducedMotion()) {
      layer.classList.add('is-closing');
      modalCloseTimer = window.setTimeout(finish, 200);
    } else {
      finish();
    }
    if (restoreFocus && modalReturnFocus && modalReturnFocus.isConnected) {
      modalReturnFocus.focus({ preventScroll: true });
    }
    if (restoreFocus) modalReturnFocus = null;
  }

  function dismissModalNow() {
    modalState = null;
    modalReturnFocus = null;
    window.clearTimeout(modalCloseTimer);
    const layer = modalRoot.querySelector('.modal-layer');
    const finish = () => { modalRoot.innerHTML = ''; syncBodyLock(); };
    if (layer && !prefersReducedMotion()) {
      layer.classList.add('is-closing');
      modalCloseTimer = window.setTimeout(finish, 200);
    } else {
      finish();
    }
  }

  function openTaskModal(dayId = null, taskId = null) {
    let targetDayId = dayId || (state.days[0] ? state.days[0].id : null);
    let task = null;
    if (taskId) {
      const found = locateTask(dayId, taskId);
      if (!found) return;
      task = found.task;
      targetDayId = found.day.id;
    }
    if (!targetDayId) return;

    openModal({
      type: 'task',
      mode: task ? 'edit' : 'add',
      dayId: targetDayId,
      taskId: task ? task.id : null,
      icon: task ? task.icon : 'book-open'
    });
  }

  function openDayModal(dayId = null) {
    if (dayId) {
      const day = state.days.find((item) => item.id === dayId);
      if (!day) return;
      openModal({ type: 'day', mode: 'edit', dayId: day.id });
    } else {
      openModal({ type: 'day', mode: 'add', dayId: null });
    }
  }

  function openCalendarModal() {
    openModal({ type: 'calendar', monthOffset: 0 });
  }

  function openClockModal(tab = null) {
    if (tab && CLOCK_TABS.some((item) => item.id === tab)) {
      state.clock.tab = tab;
      ui.clockCustomOpen = false;
      ui.timerCustomOpen = false;
      saveState();
    }
    openModal({ type: 'clock', focusSelector: '.clock-tab.is-active' });
  }

  function renderConfirm() {
    window.clearTimeout(confirmCloseTimer);
    if (!confirmState) {
      confirmRoot.innerHTML = '';
      return;
    }
    confirmRoot.innerHTML = `
      <div class="modal-layer modal-layer--confirm">
        <div class="modal-backdrop" data-confirm-backdrop></div>
        <div class="modal-card modal-card--confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-text">
          <span class="confirm-glyph">${icon(confirmState.icon || 'trash-2')}</span>
          <h2 class="modal-title" id="confirm-title">${esc(confirmState.title)}</h2>
          <p class="confirm-text" id="confirm-text">${esc(confirmState.message)}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-action="close-confirm">Cancel</button>
            <button type="button" class="btn ${confirmState.tone === 'danger' ? 'btn-danger' : 'btn-primary'}" data-action="confirm-ok">${esc(confirmState.confirmLabel || 'Confirm')}</button>
          </div>
        </div>
      </div>`;
    createIconsIn(confirmRoot);
    window.requestAnimationFrame(() => {
      const cancel = confirmRoot.querySelector('[data-action="close-confirm"]');
      if (cancel) cancel.focus({ preventScroll: true });
    });
    syncBodyLock();
  }

  function openConfirm(options) {
    confirmReturnFocus = document.activeElement;
    confirmState = {
      title: 'Are you sure?',
      message: '',
      confirmLabel: 'Confirm',
      tone: 'danger',
      icon: 'trash-2',
      onConfirm: null,
      ...options
    };
    renderConfirm();
  }

  function closeConfirm(restoreFocus = true) {
    if (!confirmState) return;
    confirmState = null;
    window.clearTimeout(confirmCloseTimer);
    const layer = confirmRoot.querySelector('.modal-layer');
    const finish = () => { confirmRoot.innerHTML = ''; syncBodyLock(); };
    if (layer && !prefersReducedMotion()) {
      layer.classList.add('is-closing');
      confirmCloseTimer = window.setTimeout(finish, 200);
    } else {
      finish();
    }
    if (restoreFocus && confirmReturnFocus && confirmReturnFocus.isConnected) {
      confirmReturnFocus.focus({ preventScroll: true });
    }
    confirmReturnFocus = null;
  }

  function confirmAccepted() {
    if (!confirmState) return;
    const callback = confirmState.onConfirm;
    confirmState = null;
    confirmReturnFocus = null;
    window.clearTimeout(confirmCloseTimer);
    const layer = confirmRoot.querySelector('.modal-layer');
    const run = () => {
      confirmRoot.innerHTML = '';
      syncBodyLock();
      if (typeof callback === 'function') callback();
      syncBodyLock();
    };
    if (layer && !prefersReducedMotion()) {
      layer.classList.add('is-closing');
      confirmCloseTimer = window.setTimeout(run, 190);
    } else {
      run();
    }
  }

  /* ------------------------------------------------------------------------
     Toasts
     ------------------------------------------------------------------------ */
  function showToast(message, tone = 'success') {
    if (!toastRoot) return;
    toastRoot.innerHTML = `
      <div class="toast toast--${tone === 'danger' ? 'danger' : 'success'}" role="status">
        ${icon(tone === 'danger' ? 'circle-alert' : 'check')}
        <span>${esc(message)}</span>
      </div>`;
    createIconsIn(toastRoot);
    window.clearTimeout(toastTimer);
    window.clearTimeout(toastExitTimer);
    toastTimer = window.setTimeout(() => {
      const toast = toastRoot.querySelector('.toast');
      if (!toast || prefersReducedMotion()) {
        toastRoot.innerHTML = '';
        return;
      }
      toast.classList.add('is-leaving');
      toastExitTimer = window.setTimeout(() => {
        if (toast.isConnected) toastRoot.innerHTML = '';
      }, 200);
    }, 2400);
  }

  /* ------------------------------------------------------------------------
     Mutations
     ------------------------------------------------------------------------ */
  function updateThemeControls() {
    const isDark = state.theme === 'dark';
    document.querySelectorAll('.theme-switch').forEach((button) => {
      const label = isDark ? 'Dark theme. Switch to light theme' : 'Light theme. Switch to dark theme';
      button.setAttribute('aria-checked', isDark ? 'true' : 'false');
      button.setAttribute('aria-label', label);
      button.title = isDark ? 'Switch to light theme' : 'Switch to dark theme';
      const icons = button.querySelectorAll('.theme-switch-icon');
      if (icons[0]) icons[0].classList.toggle('is-active', !isDark);
      if (icons[1]) icons[1].classList.toggle('is-active', isDark);
    });
    document.querySelectorAll('.theme-toggle').forEach((button) => {
      const label = isDark ? 'Switch to light theme' : 'Switch to dark theme';
      button.setAttribute('aria-label', label);
      button.title = label;
      button.innerHTML = icon(isDark ? 'sun' : 'moon');
      createIconsIn(button);
    });
    document.querySelectorAll('[data-action="set-theme"]').forEach((button) => {
      const active = button.dataset.themeChoice === state.theme;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      const check = button.querySelector('.theme-option-check');
      if (check) check.classList.toggle('is-shown', active);
    });
  }

  function setTheme(theme) {
    if (theme !== 'dark' && theme !== 'light') return;
    if (state.theme === theme) return;
    state.theme = theme;
    saveState();
    const root = document.documentElement;
    window.clearTimeout(themeTimer);
    if (!prefersReducedMotion()) {
      root.classList.add('theme-transition');
      themeTimer = window.setTimeout(() => root.classList.remove('theme-transition'), 460);
    }
    applyTheme();
    updateThemeControls();
    const target = document.querySelector(`[data-action="set-theme"][data-theme-choice="${theme}"]`);
    if (target) target.focus({ preventScroll: true });
    else {
      const toggle = document.querySelector('.theme-switch') || document.querySelector('.theme-toggle');
      if (toggle) toggle.focus({ preventScroll: true });
    }
    showToast(theme === 'light' ? 'Light theme is on' : 'Dark theme is on');
  }

  function togglePreference(key) {
    if (key !== 'showDescriptions' && key !== 'confirmDelete') return;
    state.preferences[key] = !state.preferences[key];
    saveState();
    renderApp();
    const target = document.querySelector(`[data-action="toggle-pref"][data-pref="${key}"]`);
    if (target) target.focus({ preventScroll: true });
    if (key === 'showDescriptions') {
      showToast(state.preferences[key] ? 'Task notes shown on day cards' : 'Task notes hidden on day cards');
    }
  }

  function toggleTask(dayId, taskId) {
    const found = locateTask(dayId, taskId);
    if (!found) return;
    found.task.completed = !found.task.completed;
    saveState();
    ui.refocusSelector = `[data-day-id="${cssEscape(dayId)}"][data-task-id="${cssEscape(taskId)}"] .task-check`;
    renderApp();
    flashToggledTask(dayId, taskId);
  }

  function flashToggledTask(dayId, taskId) {
    if (prefersReducedMotion()) return;
    document.querySelectorAll(`[data-day-id="${cssEscape(dayId)}"][data-task-id="${cssEscape(taskId)}"]`).forEach((row) => {
      row.classList.add('is-toggled');
      window.setTimeout(() => row.classList.remove('is-toggled'), 460);
    });
  }

  function pickIcon(button) {
    if (!modalState || modalState.type !== 'task') return;
    const nextIcon = button.dataset.iconName;
    if (!VALID_TASK_ICONS.has(nextIcon)) return;
    modalState.icon = nextIcon;
    const hidden = document.getElementById('task-icon-value');
    if (hidden) hidden.value = nextIcon;
    const grid = button.closest('.icon-grid');
    if (grid) {
      grid.querySelectorAll('.icon-option').forEach((option) => {
        const selected = option === button;
        option.classList.toggle('is-selected', selected);
        option.setAttribute('aria-pressed', selected ? 'true' : 'false');
      });
    }
  }

  function showFormError(errorElement, message, focusSelector) {
    const form = errorElement ? errorElement.closest('form') : null;
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.hidden = false;
    }
    if (form && focusSelector) {
      const field = form.querySelector(focusSelector);
      if (field) field.focus({ preventScroll: false });
    }
  }

  function handleTaskSubmit(form) {
    if (!modalState || modalState.type !== 'task') return;
    const formData = new FormData(form);
    const title = String(formData.get('title') || '').trim();
    const dayId = String(formData.get('dayId') || '');
    const iconName = String(formData.get('icon') || 'book-open');
    const rawTime = String(formData.get('time') || '');
    const description = String(formData.get('description') || '').trim();
    const errorElement = form.querySelector('#task-error');

    if (!title) {
      showFormError(errorElement, 'Give your task a name.', '#task-title');
      return;
    }
    const targetDay = state.days.find((day) => day.id === dayId);
    if (!targetDay) {
      showFormError(errorElement, 'Choose a day for this task.', '#task-day');
      return;
    }

    const safeIcon = VALID_TASK_ICONS.has(iconName) ? iconName : 'circle-check-big';
    const safeTime = /^\d{2}:\d{2}$/.test(rawTime) ? rawTime : '';
    const safeTitle = title.slice(0, 70);
    const safeDescription = description.slice(0, 240);
    const editing = modalState.mode === 'edit';
    let message = '';

    if (editing) {
      const found = locateTask(modalState.dayId, modalState.taskId);
      if (!found) {
        closeModal(false);
        return;
      }
      const moved = found.day.id !== targetDay.id;
      if (moved) {
        found.day.tasks.splice(found.index, 1);
        targetDay.tasks.push(found.task);
      }
      Object.assign(found.task, {
        title: safeTitle,
        icon: safeIcon,
        time: safeTime,
        description: safeDescription
      });
      message = moved ? `Task moved to ${targetDay.name}` : 'Task updated';
    } else {
      targetDay.tasks.push({
        id: uid('task'),
        title: safeTitle,
        icon: safeIcon,
        time: safeTime,
        description: safeDescription,
        completed: false
      });
      message = `Task added to ${targetDay.name}`;
    }

    saveState();
    closeModal(true);
    renderApp();
    showToast(message);
  }

  function handleDaySubmit(form) {
    if (!modalState || modalState.type !== 'day') return;
    const formData = new FormData(form);
    const name = String(formData.get('dayName') || '').trim();
    const date = String(formData.get('date') || '');
    const errorElement = form.querySelector('#day-error');

    if (!name) {
      showFormError(errorElement, 'Give this day a name.', '#day-name');
      return;
    }
    if (!isValidISODate(date)) {
      showFormError(errorElement, 'Choose a valid date for this day.', '#day-date');
      return;
    }

    const safeName = name.slice(0, 60);

    if (modalState.mode === 'edit') {
      const day = state.days.find((item) => item.id === modalState.dayId);
      if (!day) {
        closeModal(false);
        return;
      }
      day.name = safeName;
      day.date = date;
      saveState();
      closeModal(true);
      renderApp();
      showToast('Day updated');
    } else {
      const newDay = {
        id: uid('day'),
        name: safeName,
        date,
        custom: true,
        tasks: []
      };
      state.days.push(newDay);
      saveState();
      dismissModalNow();
      renderApp();
      showToast(`${safeName} added to your schedule`);
      window.setTimeout(() => scrollToDayCard(newDay.id, true), 100);
    }
  }

  function handleProfileSubmit(form) {
    const input = form.querySelector('[name="displayName"]');
    const name = String(input ? input.value : '').trim().slice(0, 32);
    state.profile.name = name;
    saveState();
    renderApp();
    const field = document.getElementById('display-name');
    if (field) field.focus({ preventScroll: true });
    showToast(name ? 'Display name updated' : 'Display name cleared');
  }

  function deleteTaskNow(dayId, taskId) {
    const found = locateTask(dayId, taskId);
    if (!found) return;
    found.day.tasks.splice(found.index, 1);
    saveState();
    if (modalState && modalState.type === 'task') {
      dismissModalNow();
    } else {
      syncBodyLock();
    }
    renderApp();
    showToast('Task deleted');
  }

  function requestDeleteTask() {
    if (!modalState || modalState.type !== 'task' || modalState.mode !== 'edit') return;
    const found = locateTask(modalState.dayId, modalState.taskId);
    if (!found) return;
    const { dayId, taskId } = modalState;
    const action = () => deleteTaskNow(dayId, taskId);

    if (!state.preferences.confirmDelete) {
      action();
      return;
    }

    openConfirm({
      title: 'Delete this task?',
      message: `"${found.task.title}" will be removed from ${found.day.name}. You can't undo this.`,
      confirmLabel: 'Delete Task',
      tone: 'danger',
      icon: 'trash-2',
      onConfirm: action
    });
  }

  function deleteDayNow(dayId) {
    const index = state.days.findIndex((day) => day.id === dayId && day.custom);
    if (index < 0) return;
    const [removed] = state.days.splice(index, 1);
    saveState();
    dismissModalNow();
    renderApp();
    showToast(`${removed.name} removed`);
  }

  function requestDeleteDay() {
    if (!modalState || modalState.type !== 'day' || modalState.mode !== 'edit') return;
    const day = state.days.find((item) => item.id === modalState.dayId && item.custom);
    if (!day) return;
    const dayId = day.id;
    const action = () => deleteDayNow(dayId);

    if (!state.preferences.confirmDelete) {
      action();
      return;
    }

    openConfirm({
      title: 'Delete this day?',
      message: `"${day.name}" and all of its tasks will be removed from your schedule. You can't undo this.`,
      confirmLabel: 'Delete Day',
      tone: 'danger',
      icon: 'trash-2',
      onConfirm: action
    });
  }

  function clearTasksNow() {
    let removed = 0;
    state.days.forEach((day) => {
      removed += day.tasks.length;
      day.tasks = [];
    });
    ui.filter = 'all';
    ui.search = '';
    saveState();
    renderApp();
    showToast(removed ? 'All tasks cleared' : 'There were no tasks to clear');
  }

  function resetScheduleNow() {
    state.days = createSeedDays(new Date());
    ui.filter = 'all';
    ui.search = '';
    saveState();
    renderApp();
    showToast('Sample week restored');
  }

  function requestClearTasks() {
    const action = () => clearTasksNow();
    if (!state.preferences.confirmDelete) {
      action();
      return;
    }
    openConfirm({
      title: 'Clear all tasks?',
      message: 'Every task on every day will be removed. Your day cards and dates will stay.',
      confirmLabel: 'Clear Tasks',
      tone: 'danger',
      icon: 'trash-2',
      onConfirm: action
    });
  }

  function requestResetSchedule() {
    openConfirm({
      title: 'Reset schedule data?',
      message: 'This replaces your current days and tasks with the sample week. Your name, theme and preferences are kept.',
      confirmLabel: 'Reset Schedule',
      tone: 'danger',
      icon: 'rotate-ccw',
      onConfirm: resetScheduleNow
    });
  }

  /* ------------------------------------------------------------------------
     Clock actions and ticker
     ------------------------------------------------------------------------ */
  function refreshClockUi(focusSelector = null) {
    ui.refocusSelector = focusSelector;
    renderApp();
    if (modalState && modalState.type === 'clock') {
      modalState.focusSelector = focusSelector;
      renderModal();
    }
    updateClockDisplays(Date.now());
  }

  function setClockTab(tab) {
    if (!CLOCK_TABS.some((item) => item.id === tab)) return;
    ui.clockCustomOpen = false;
    ui.timerCustomOpen = false;
    state.clock.tab = tab;
    saveState();
    refreshClockUi(`[data-action="clock-tab"][data-clock-tab="${tab}"]`);
  }

  function toggleStopwatch() {
    const now = Date.now();
    const stopwatch = state.clock.stopwatch;
    if (stopwatch.running) {
      stopwatch.elapsedMs = stopwatchElapsedMs(now);
      stopwatch.running = false;
      stopwatch.startedAt = null;
    } else {
      stopwatch.startedAt = now;
      stopwatch.running = true;
    }
    saveState();
    refreshClockUi('[data-action="stopwatch-toggle"]');
  }

  function resetStopwatch() {
    const stopwatch = state.clock.stopwatch;
    stopwatch.running = false;
    stopwatch.elapsedMs = 0;
    stopwatch.startedAt = null;
    saveState();
    refreshClockUi('[data-action="stopwatch-toggle"]');
  }

  function togglePomodoro() {
    const now = Date.now();
    const pomodoro = state.clock.pomodoro;
    if (pomodoro.running) {
      const remaining = pomodoroRemainingMs(now);
      if (remaining <= 0) {
        completePomodoroPhase(now);
        return;
      }
      pomodoro.remainingMs = remaining;
      pomodoro.running = false;
      pomodoro.endsAt = null;
    } else {
      if (!(pomodoro.remainingMs > 0)) pomodoro.remainingMs = pomodoroDurationMs();
      pomodoro.endsAt = now + pomodoro.remainingMs;
      pomodoro.running = true;
    }
    saveState();
    refreshClockUi('[data-action="pomodoro-toggle"]');
  }

  function resetPomodoro() {
    const pomodoro = state.clock.pomodoro;
    pomodoro.running = false;
    pomodoro.endsAt = null;
    pomodoro.remainingMs = pomodoroDurationMs();
    saveState();
    refreshClockUi('[data-action="pomodoro-toggle"]');
  }

  function setPomodoroMode(mode) {
    if (mode !== 'study' && mode !== 'break') return;
    const pomodoro = state.clock.pomodoro;
    ui.clockCustomOpen = false;
    pomodoro.mode = mode;
    pomodoro.running = false;
    pomodoro.endsAt = null;
    pomodoro.remainingMs = pomodoroDurationMs(mode);
    saveState();
    refreshClockUi(`[data-action="pomodoro-mode"][data-mode="${mode}"]`);
  }

  function openPomodoroCustom() {
    const now = Date.now();
    const pomodoro = state.clock.pomodoro;
    if (pomodoro.running) {
      pomodoro.remainingMs = pomodoroRemainingMs(now);
      pomodoro.running = false;
      pomodoro.endsAt = null;
    }
    state.clock.tab = 'pomodoro';
    ui.clockCustomOpen = true;
    ui.timerCustomOpen = false;
    saveState();
    refreshClockUi('[data-clock-field="study-minutes"]');
  }

  function cancelPomodoroCustom() {
    ui.clockCustomOpen = false;
    refreshClockUi('[data-action="pomodoro-custom"]');
  }

  function handlePomodoroCustomSubmit(form) {
    const studyInput = form.querySelector('[name="studyMinutes"]');
    const breakInput = form.querySelector('[name="breakMinutes"]');
    const errorElement = form.querySelector('.form-error');
    const studyValue = String(studyInput ? studyInput.value : '').trim();
    const breakValue = String(breakInput ? breakInput.value : '').trim();
    const study = Number(studyValue);
    const breakTime = Number(breakValue);

    if (!studyValue || !Number.isInteger(study) || study < POMODORO_MIN_MINUTES || study > POMODORO_MAX_MINUTES) {
      showFormError(errorElement, `Study time must be a whole number from ${POMODORO_MIN_MINUTES} to ${POMODORO_MAX_MINUTES} minutes.`, '[name="studyMinutes"]');
      return;
    }
    if (!breakValue || !Number.isInteger(breakTime) || breakTime < POMODORO_MIN_MINUTES || breakTime > POMODORO_MAX_MINUTES) {
      showFormError(errorElement, `Break time must be a whole number from ${POMODORO_MIN_MINUTES} to ${POMODORO_MAX_MINUTES} minutes.`, '[name="breakMinutes"]');
      return;
    }

    const pomodoro = state.clock.pomodoro;
    pomodoro.studyMin = study;
    pomodoro.breakMin = breakTime;
    pomodoro.running = false;
    pomodoro.endsAt = null;
    pomodoro.remainingMs = pomodoroDurationMs(pomodoro.mode);
    ui.clockCustomOpen = false;
    saveState();
    refreshClockUi('[data-action="pomodoro-custom"]');
    showToast(`Timer set: ${study} min study, ${breakTime} min break`);
  }

  function toggleTimer() {
    const now = Date.now();
    const timer = state.clock.timer;
    if (timer.running) {
      timer.remainingMs = timerRemainingMs(now);
      timer.running = false;
      timer.endsAt = null;
    } else {
      if (!(timer.remainingMs > 0)) timer.remainingMs = timer.durationMs;
      timer.endsAt = now + timer.remainingMs;
      timer.running = true;
    }
    saveState();
    refreshClockUi('[data-action="timer-toggle"]');
  }

  function resetTimer() {
    const timer = state.clock.timer;
    timer.running = false;
    timer.endsAt = null;
    timer.remainingMs = timer.durationMs;
    saveState();
    refreshClockUi('[data-action="timer-toggle"]');
  }

  function openTimerCustom() {
    const now = Date.now();
    const timer = state.clock.timer;
    if (timer.running) {
      timer.remainingMs = timerRemainingMs(now);
      timer.running = false;
      timer.endsAt = null;
    }
    state.clock.tab = 'timer';
    ui.timerCustomOpen = true;
    ui.clockCustomOpen = false;
    saveState();
    refreshClockUi('[data-clock-field="timer-minutes"]');
  }

  function cancelTimerCustom() {
    ui.timerCustomOpen = false;
    refreshClockUi('[data-action="timer-custom"]');
  }

  function handleTimerCustomSubmit(form) {
    const minutesInput = form.querySelector('[name="timerMinutes"]');
    const secondsInput = form.querySelector('[name="timerSeconds"]');
    const errorElement = form.querySelector('.form-error');
    const minutesValue = String(minutesInput ? minutesInput.value : '').trim();
    const secondsValue = String(secondsInput ? secondsInput.value : '').trim();
    const minutes = minutesValue === '' ? 0 : Number(minutesValue);
    const seconds = secondsValue === '' ? 0 : Number(secondsValue);

    if (!Number.isInteger(minutes) || minutes < 0 || minutes > TIMER_MAX_MINUTES) {
      showFormError(errorElement, `Minutes must be a whole number from 0 to ${TIMER_MAX_MINUTES}.`, '[name="timerMinutes"]');
      return;
    }
    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 59) {
      showFormError(errorElement, 'Seconds must be a whole number from 0 to 59.', '[name="timerSeconds"]');
      return;
    }
    const totalSeconds = minutes * 60 + seconds;
    if (totalSeconds <= 0) {
      showFormError(errorElement, 'Set a timer longer than zero seconds.', '[name="timerMinutes"]');
      return;
    }

    const timer = state.clock.timer;
    timer.durationMs = totalSeconds * 1000;
    timer.remainingMs = timer.durationMs;
    timer.running = false;
    timer.endsAt = null;
    ui.timerCustomOpen = false;
    saveState();
    refreshClockUi('[data-action="timer-custom"]');
    showToast(`Timer set for ${minutes ? `${minutes} min` : ''}${seconds ? `${minutes ? ' ' : ''}${seconds} sec` : ''}`);
  }

  function handleReminderSubmit(form) {
    const textInput = form.querySelector('[data-clock-field="reminder-text"]');
    const timeInput = form.querySelector('[data-clock-field="reminder-time"]');
    const errorElement = form.querySelector('.form-error');
    const text = String(textInput ? textInput.value : '').trim().slice(0, 80);
    const time = String(timeInput ? timeInput.value : '').trim();
    if (!text) {
      showFormError(errorElement, 'Write what you want to be reminded about.', '[data-clock-field="reminder-text"]');
      return;
    }
    const dueAt = reminderDueAt(time);
    if (dueAt == null) {
      showFormError(errorElement, 'Choose a valid reminder time.', '[data-clock-field="reminder-time"]');
      return;
    }
    state.clock.reminders.push({
      id: uid('reminder'),
      text,
      dueAt,
      notified: false
    });
    state.clock.reminders.sort((a, b) => a.dueAt - b.dueAt);
    if (state.clock.reminders.length > MAX_REMINDERS) state.clock.reminders = state.clock.reminders.slice(0, MAX_REMINDERS);
    state.clock.tab = 'reminders';
    saveState();
    refreshClockUi('[data-clock-field="reminder-text"]');
    showToast(`Reminder set for ${formatClockNow(new Date(dueAt))}`);
  }

  function removeReminder(reminderId, mode = 'done') {
    const index = state.clock.reminders.findIndex((reminder) => reminder.id === reminderId);
    if (index < 0) return;
    state.clock.reminders.splice(index, 1);
    saveState();
    refreshClockUi('[data-clock-field="reminder-text"]');
    showToast(mode === 'delete' ? 'Reminder deleted' : 'Reminder marked done');
  }

  function updateClockDisplays(now = Date.now()) {
    const clockNow = formatClockNow(new Date(now));
    document.querySelectorAll('[data-clock-now]').forEach((element) => {
      if (element.textContent !== clockNow) element.textContent = clockNow;
    });

    const stopwatchText = formatStopwatch(stopwatchElapsedMs(now));
    document.querySelectorAll('[data-stopwatch-display]').forEach((element) => {
      if (element.textContent !== stopwatchText) element.textContent = stopwatchText;
    });

    const pomodoro = state.clock.pomodoro;
    document.querySelectorAll('[data-action="pomodoro-mode"]').forEach((button) => {
      const active = button.dataset.mode === pomodoro.mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    if (!ui.clockCustomOpen) {
      const remaining = pomodoroRemainingMs(now);
      const progress = pomodoroProgress(now);
      const pomodoroText = formatPomodoro(remaining);
      document.querySelectorAll('[data-pomodoro-display]').forEach((element) => {
        if (element.textContent !== pomodoroText) element.textContent = pomodoroText;
        element.classList.toggle('is-break', pomodoro.mode === 'break');
      });
      document.querySelectorAll('[data-pomodoro-progress]').forEach((element) => {
        element.setAttribute('aria-valuenow', String(Math.round(progress)));
        element.setAttribute('aria-label', `${pomodoro.mode === 'study' ? 'Study' : 'Break'} timer progress`);
        const bar = element.querySelector('[data-pomodoro-bar]');
        if (bar) bar.style.width = `${progress}%`;
      });
    }

    if (!ui.timerCustomOpen) {
      const timer = state.clock.timer;
      const remaining = timerRemainingMs(now);
      const progress = timerProgress(now);
      const timerText = formatPomodoro(remaining);
      document.querySelectorAll('[data-timer-display]').forEach((element) => {
        if (element.textContent !== timerText) element.textContent = timerText;
        element.classList.toggle('is-done', !timer.running && remaining <= 0);
      });
      document.querySelectorAll('[data-timer-progress]').forEach((element) => {
        element.setAttribute('aria-valuenow', String(Math.round(progress)));
        const bar = element.querySelector('[data-timer-bar]');
        if (bar) bar.style.width = `${progress}%`;
      });
    }

    const tickSecond = Math.floor(now / 1000);
    if (tickSecond !== lastReminderTickSecond) {
      lastReminderTickSecond = tickSecond;
      const reminderMap = new Map(state.clock.reminders.map((reminder) => [reminder.id, reminder]));
      document.querySelectorAll('.reminder-row[data-reminder-id]').forEach((row) => {
        const reminder = reminderMap.get(row.dataset.reminderId);
        if (!reminder) return;
        row.classList.toggle('is-due', reminder.dueAt <= now);
        const when = row.querySelector('.reminder-when');
        if (when) when.textContent = formatReminderWhen(reminder, now);
      });
    }
  }

  function completePomodoroPhase(now) {
    const pomodoro = state.clock.pomodoro;
    const finishedMode = pomodoro.mode;
    const nextMode = finishedMode === 'study' ? 'break' : 'study';
    pomodoro.mode = nextMode;
    pomodoro.remainingMs = pomodoroDurationMs(nextMode);
    pomodoro.running = true;
    pomodoro.endsAt = now + pomodoro.remainingMs;
    ui.clockCustomOpen = false;
    saveState();
    if (finishedMode === 'study') {
      showToast(`Study session complete. ${pomodoro.breakMin} min break started.`);
    } else {
      showToast(`Break complete. ${pomodoro.studyMin} min study started.`);
    }
    updateClockDisplays(now);
  }

  function completeTimer(now) {
    const timer = state.clock.timer;
    timer.running = false;
    timer.endsAt = null;
    timer.remainingMs = 0;
    saveState();
    showToast('Timer complete');
    updateClockDisplays(now);
  }

  function checkDueReminders(now) {
    let changed = false;
    const due = [];
    state.clock.reminders.forEach((reminder) => {
      if (!reminder.notified && reminder.dueAt <= now) {
        reminder.notified = true;
        changed = true;
        due.push(reminder);
      }
    });
    if (!changed) return;
    saveState();
    if (due.length === 1) {
      showToast(`Reminder: ${due[0].text}`);
    } else if (due.length > 1) {
      showToast(`${due.length} reminders are due: ${due[0].text}`);
    }
  }

  function clockTick() {
    const now = Date.now();
    const pomodoro = state.clock.pomodoro;
    if (pomodoro.running && Number.isFinite(pomodoro.endsAt) && now >= pomodoro.endsAt) {
      completePomodoroPhase(now);
    }
    const timer = state.clock.timer;
    if (timer.running && Number.isFinite(timer.endsAt) && now >= timer.endsAt) {
      completeTimer(now);
    }
    checkDueReminders(now);
    updateClockDisplays(now);
  }

  function startClockLoop() {
    if (clockLoopId != null) return;
    updateClockDisplays(Date.now());
    clockLoopId = window.setInterval(clockTick, 100);
  }

  /* ------------------------------------------------------------------------
     Navigation helpers
     ------------------------------------------------------------------------ */
  function scrollToDayCard(dayId, highlight = true) {
    const target = document.querySelector(`.day-card[data-day-id="${cssEscape(dayId)}"]`);
    if (!target) return;
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
    if (highlight) {
      target.classList.add('is-highlighted');
      window.setTimeout(() => target.classList.remove('is-highlighted'), 2200);
    }
  }

  function jumpToDayFromCalendar(dayId) {
    if (!state.days.some((day) => day.id === dayId)) return;
    const wasView = ui.view;
    closeModal(false);
    ui.homeDayId = dayId;
    if (wasView === 'home') {
      scrollToHomeDay(dayId, true);
    } else if (wasView === 'planner') {
      window.setTimeout(() => scrollToDayCard(dayId, true), 60);
    } else {
      window.location.hash = '#/home';
    }
  }

  function switchCalendarMonth(delta) {
    if (!modalState || modalState.type !== 'calendar') return;
    modalState.monthOffset = (Number(modalState.monthOffset) || 0) + delta;
    modalState.focusSelector = `[data-action="calendar-month"][data-delta="${delta}"]`;
    renderModal();
  }

  /* ------------------------------------------------------------------------
     Motion helpers: indicators, progress bars, page transitions
     ------------------------------------------------------------------------ */
  /* ------------------------------------------------------------------------
     Home scroll experience: one full-screen section per day
     ------------------------------------------------------------------------ */
  function setScrollInstant(top) {
    const y = Math.max(0, Math.round(top));
    try {
      window.scrollTo({ top: y, left: 0, behavior: 'instant' });
    } catch (error) {
      window.scrollTo(0, y);
    }
  }

  function scrollToViewTop(view) {
    if (view === 'home') return;
    setScrollInstant(0);
  }

  function homeScroller() {
    return app.querySelector('.home-days');
  }

  function homeSections() {
    return Array.from(app.querySelectorAll('.day-section'));
  }

  function scrollToHomeDay(dayId, smooth = false) {
    const scroller = homeScroller();
    const section = app.querySelector(`.day-section[data-day-id="${cssEscape(dayId)}"]`);
    if (!scroller || !section) return;
    const top = Math.max(0, Math.round(section.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop));
    if (smooth && !prefersReducedMotion()) {
      try {
        scroller.scrollTo({ top, left: 0, behavior: 'smooth' });
      } catch (error) {
        scroller.scrollTop = top;
      }
    } else {
      scroller.scrollTop = top;
    }
  }

  function homeScrollProgress() {
    const scroller = homeScroller();
    const sections = homeSections();
    if (!scroller || !sections.length) return 0;
    const scrollerRect = scroller.getBoundingClientRect();
    const first = sections[0];
    const last = sections[sections.length - 1];
    const start = first.getBoundingClientRect().top - scrollerRect.top + scroller.scrollTop;
    const end = last.getBoundingClientRect().bottom - scrollerRect.top + scroller.scrollTop - scroller.clientHeight;
    if (end <= start) return 1;
    return Math.min(1, Math.max(0, (scroller.scrollTop - start) / (end - start)));
  }

  function updateWeekRailFill() {
    const fill = app.querySelector('.week-rail-fill');
    if (!fill) return;
    fill.style.transform = `scaleY(${Math.max(0.03, homeScrollProgress()).toFixed(4)})`;
  }

  function syncWeekRail(activeId, animate = false) {
    const rail = app.querySelector('.week-rail');
    if (!rail) return;
    const items = Array.from(rail.querySelectorAll('.week-rail-day'));
    if (!items.length) return;
    let activeIndex = items.findIndex((item) => item.dataset.dayId === activeId);
    if (activeIndex < 0) activeIndex = 0;
    items.forEach((item, index) => {
      const active = index === activeIndex;
      item.classList.toggle('is-active', active);
      item.classList.toggle('is-past', index < activeIndex);
      if (active) item.setAttribute('aria-current', 'true');
      else item.removeAttribute('aria-current');
    });
    const indicator = rail.querySelector('.week-rail-indicator');
    if (!indicator) return;
    const dot = items[activeIndex].querySelector('.week-rail-dot');
    if (!dot) { indicator.style.opacity = '0'; return; }
    const railRect = rail.getBoundingClientRect();
    const dotRect = dot.getBoundingClientRect();
    const width = Math.round(dotRect.width * 100) / 100;
    const height = Math.max(2, Math.round(dotRect.height * 100) / 100);
    const x = Math.round((dotRect.left - railRect.left) * 100) / 100;
    const y = Math.round((dotRect.top - railRect.top + dotRect.height / 2 - height / 2) * 100) / 100;
    if (!animate) indicator.style.transition = 'none';
    indicator.style.opacity = '1';
    indicator.style.width = `${width}px`;
    indicator.style.height = `${height}px`;
    indicator.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    if (!animate) {
      void indicator.offsetWidth;
      indicator.style.transition = '';
    }
  }

  function syncDayFabs(activeIndex, total) {
    const fabs = app.querySelector('.day-fabs');
    if (!fabs) return;
    const setVisible = (button, visible) => {
      if (!button) return;
      button.classList.toggle('is-hidden', !visible);
      button.disabled = !visible;
      button.tabIndex = visible ? 0 : -1;
      button.setAttribute('aria-hidden', visible ? 'false' : 'true');
    };
    setVisible(fabs.querySelector('.day-fab--prev'), activeIndex > 0);
    setVisible(fabs.querySelector('.day-fab--next'), activeIndex < total - 1);
  }

  function playDayProgress(section, animate) {
    const rings = Array.from(section.querySelectorAll('[data-progress]'));
    if (!rings.length) return;
    window.clearTimeout(section._ringTimer);
    const setTarget = (ring) => ring.style.setProperty('--progress', `${Number(ring.dataset.progress) || 0}%`);
    if (!animate || prefersReducedMotion()) {
      rings.forEach((ring) => {
        ring.style.transition = 'none';
        setTarget(ring);
      });
      void section.offsetWidth;
      rings.forEach((ring) => { ring.style.transition = ''; });
      return;
    }
    rings.forEach((ring) => {
      ring.style.transition = 'none';
      ring.style.setProperty('--progress', '0%');
    });
    void section.offsetWidth;
    rings.forEach((ring) => { ring.style.transition = ''; });
    const count = Number(section.dataset.typeCount) || 7;
    section._ringTimer = window.setTimeout(() => {
      rings.forEach((ring) => {
        if (ring.isConnected) setTarget(ring);
      });
    }, count * 46 + 420);
  }

  function homeFocusLine() {
    const scroller = homeScroller();
    if (!scroller) return window.innerHeight * 0.5;
    return scroller.getBoundingClientRect().top + scroller.clientHeight * 0.5;
  }

  function homeCurrentIndex(sections) {
    const focusLine = homeFocusLine();
    let index = sections.findIndex((section) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= focusLine && rect.bottom > focusLine;
    });
    if (index === -1) {
      let best = Infinity;
      index = 0;
      sections.forEach((section, sectionIndex) => {
        const rect = section.getBoundingClientRect();
        const distance = Math.abs((rect.top + rect.height / 2) - focusLine);
        if (distance < best) { best = distance; index = sectionIndex; }
      });
    }
    return index;
  }

  function syncHomeDay(animate = false, forceProgress = false) {
    const sections = homeSections();
    if (!sections.length) return null;
    const activeIndex = homeCurrentIndex(sections);
    const active = sections[activeIndex];
    const activeId = active.dataset.dayId;
    const dayChanged = activeId !== homeActiveId;
    homeActiveId = activeId;
    ui.homeDayId = activeId;

    sections.forEach((section, index) => {
      section.classList.toggle('is-active', index === activeIndex);
      section.classList.toggle('is-before', index < activeIndex);
      section.classList.toggle('is-after', index > activeIndex);
      if (index !== activeIndex) section.classList.remove('is-entering');
    });

    if (dayChanged || forceProgress) {
      sections.forEach((section) => {
        if (section === active) return;
        window.clearTimeout(section._ringTimer);
        section.querySelectorAll('[data-progress]').forEach((ring) => {
          ring.style.transition = 'none';
          ring.style.setProperty('--progress', `${Number(ring.dataset.progress) || 0}%`);
        });
      });
      if (dayChanged && animate && !prefersReducedMotion()) {
        active.classList.remove('is-entering');
        void active.offsetWidth;
        active.classList.add('is-entering');
        playDayProgress(active, true);
      } else {
        active.classList.remove('is-entering');
        playDayProgress(active, false);
      }
      syncWeekRail(activeId, dayChanged);
      syncDayFabs(activeIndex, sections.length);
    }
    return activeId;
  }

  function onHomeScroll() {
    if (homeScrollFrame) return;
    homeScrollFrame = window.requestAnimationFrame(() => {
      homeScrollFrame = 0;
      if (ui.view !== 'home' || !homeBound) return;
      syncHomeDay(true);
      updateWeekRailFill();
    });
  }

  function mountHomeView(options = {}) {
    const { targetDayId = null, animate = true, preserveScroll = false } = options;
    document.documentElement.classList.add('home-scroll');
    if (homeScrollerEl) homeScrollerEl.removeEventListener('scroll', onHomeScroll);
    homeScrollerEl = homeScroller();
    homeBound = Boolean(homeScrollerEl);
    const sections = homeSections();
    if (!homeScrollerEl || !sections.length) {
      homeActiveId = null;
      return;
    }
    homeScrollerEl.addEventListener('scroll', onHomeScroll, { passive: true });
    if (preserveScroll) {
      syncHomeDay(false, true);
      updateWeekRailFill();
      return;
    }
    setScrollInstant(0);
    const wanted = targetDayId || ui.homeDayId;
    const target = wanted ? sections.find((section) => section.dataset.dayId === wanted) : null;
    homeActiveId = null;
    scrollToHomeDay(target ? target.dataset.dayId : sections[0].dataset.dayId, false);
    syncHomeDay(animate);
    updateWeekRailFill();
  }

  function unmountHomeView() {
    document.documentElement.classList.remove('home-scroll');
    if (homeScrollerEl) {
      homeScrollerEl.removeEventListener('scroll', onHomeScroll);
      homeScrollerEl = null;
    }
    homeBound = false;
    if (homeScrollFrame) {
      window.cancelAnimationFrame(homeScrollFrame);
      homeScrollFrame = 0;
    }
    homeActiveId = null;
  }

  function stepHomeDay(direction) {
    const sections = homeSections();
    if (!sections.length) return false;
    const current = homeCurrentIndex(sections);
    const next = Math.min(sections.length - 1, Math.max(0, current + direction));
    if (next === current) return false;
    scrollToHomeDay(sections[next].dataset.dayId, true);
    return true;
  }

  function syncNavIndicator(animate = false) {
    const nav = app.querySelector('.side-nav');
    const indicator = nav ? nav.querySelector('.nav-indicator') : null;
    if (!nav || !indicator) return;
    const active = nav.querySelector('.nav-item.is-active');
    if (!active) { indicator.style.opacity = '0'; return; }
    const navRect = nav.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    if (!animate) indicator.style.transition = 'none';
    indicator.style.opacity = '1';
    indicator.style.width = `${rect.width}px`;
    indicator.style.height = `${rect.height}px`;
    indicator.style.transform = `translate(${rect.left - navRect.left}px, ${rect.top - navRect.top}px)`;
    if (!animate) {
      void indicator.offsetWidth;
      indicator.style.transition = '';
    }
  }

  function updateNavState(view, animate = false) {
    app.querySelectorAll('.side-nav .nav-item[data-view]').forEach((item) => {
      const active = item.dataset.view === view;
      item.classList.toggle('is-active', active);
      if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
    });
    app.querySelectorAll('.mobile-nav-item[data-view]').forEach((item) => {
      const active = item.dataset.view === view;
      item.classList.toggle('is-active', active);
      if (active) item.setAttribute('aria-current', 'page'); else item.removeAttribute('aria-current');
    });
    syncNavIndicator(animate);
  }

  /* Bars start at zero in the markup and grow to their value after paint. */
  function playProgressAnimations() {
    const apply = () => {
      document.querySelectorAll('[data-width]').forEach((element) => {
        element.style.width = `${Number(element.dataset.width) || 0}%`;
      });
      document.querySelectorAll('[data-height]').forEach((element) => {
        element.style.height = `${Number(element.dataset.height) || 0}%`;
      });
      document.querySelectorAll('[data-progress]').forEach((element) => {
        if (element.closest('.day-section')) return;
        element.style.setProperty('--progress', `${Number(element.dataset.progress) || 0}%`);
      });
    };
    if (prefersReducedMotion()) { apply(); return; }
    window.requestAnimationFrame(() => window.requestAnimationFrame(apply));
  }

  function restoreFocusAfterRender() {
    if (ui.restoreSearchFocus) {
      const searchInput = document.getElementById('task-search');
      if (searchInput) {
        searchInput.focus({ preventScroll: true });
        const length = searchInput.value.length;
        try { searchInput.setSelectionRange(length, length); } catch (error) { /* Not all input types support selection. */ }
      }
      ui.restoreSearchFocus = false;
    } else if (ui.refocusSelector) {
      const target = document.querySelector(ui.refocusSelector);
      if (target) target.focus({ preventScroll: true });
      ui.refocusSelector = null;
    }
  }

  /* ------------------------------------------------------------------------
     Sidebar collapse & mobile drawer
     ------------------------------------------------------------------------ */
  function applySidebarState() {
    let stored = 'open';
    try { stored = localStorage.getItem(SIDEBAR_KEY) === 'collapsed' ? 'collapsed' : 'open'; } catch (error) { /* Storage may be blocked. */ }
    document.documentElement.dataset.sidebar = stored;
  }

  function setSidebarCollapsed(collapsed) {
    document.documentElement.dataset.sidebar = collapsed ? 'collapsed' : 'open';
    try { localStorage.setItem(SIDEBAR_KEY, collapsed ? 'collapsed' : 'open'); } catch (error) { /* Storage may be blocked. */ }
    const label = collapsed ? 'Expand sidebar' : 'Collapse sidebar';
    const button = document.querySelector('.sidebar-collapse');
    if (button) {
      button.setAttribute('aria-label', label);
      button.title = label;
      button.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    }
    window.setTimeout(() => syncNavIndicator(false), 360);
  }

  function openMobileSidebar() {
    if (window.matchMedia && window.matchMedia('(min-width: 821px)').matches) return;
    document.body.classList.add('sidebar-open');
    window.requestAnimationFrame(() => syncNavIndicator(false));
    const closeButton = document.querySelector('.sidebar-close');
    if (closeButton) closeButton.focus({ preventScroll: true });
  }

  function closeMobileSidebar(restoreFocus = false) {
    if (!document.body.classList.contains('sidebar-open')) return;
    document.body.classList.remove('sidebar-open');
    if (restoreFocus) {
      const menuButton = document.querySelector('.mobile-menu-btn');
      if (menuButton) menuButton.focus({ preventScroll: true });
    }
  }

  /* ------------------------------------------------------------------------
     App render
     ------------------------------------------------------------------------ */
  function viewContent(view, stats) {
    if (view === 'home') return HomeView(stats);
    if (view === 'planner') return PlannerView(stats);
    if (view === 'tasks') return TasksView(stats);
    if (view === 'stats') return StatsView(stats);
    if (view === 'habits') return HabitsView(stats);
    return SettingsView();
  }

  function renderApp(options = {}) {
    applyTheme();
    const stats = getStats();
    const view = ui.view;
    const keepHomePlace = view === 'home' && homeBound;
    const priorScroller = keepHomePlace ? homeScroller() : null;
    const priorScroll = priorScroller ? priorScroller.scrollTop : null;
    app.innerHTML = `
      ${Ambient()}
      ${MobileTopbar()}
      ${Sidebar(view, stats)}
      <div class="sidebar-scrim" data-action="close-sidebar" aria-hidden="true"></div>
      <main class="main${view === 'home' ? ' main--home' : ''}" id="main-content" tabindex="-1">
        <div class="page${view === 'home' ? ' page--home' : ''}">
          ${Header(view)}
          ${viewContent(view, stats)}
        </div>
      </main>
      ${MobileNav(view)}
    `;
    document.title = VIEW_TITLES[view] || VIEW_TITLES.home;
    createIconsIn(app);
    syncNavIndicator(false);
    if (view === 'home') {
      if (priorScroll != null) {
        const scroller = homeScroller();
        if (scroller) scroller.scrollTop = priorScroll;
        mountHomeView({ preserveScroll: true });
      } else {
        mountHomeView({ animate: !prefersReducedMotion(), targetDayId: ui.homeDayId });
      }
    } else {
      unmountHomeView();
      playProgressAnimations();
    }
    restoreFocusAfterRender();
    const sidebar = app.querySelector('.sidebar');
    if (sidebar) {
      sidebar.addEventListener('transitionend', (event) => {
        if (event.target === sidebar && (event.propertyName === 'width' || event.propertyName === 'transform')) syncNavIndicator(false);
      });
    }
  }

  /* Swap only the page content so the sidebar stays still during tab changes. */
  function renderPage(view, direction = 0) {
    const page = app.querySelector('.page');
    const main = app.querySelector('.main');
    if (!page) return;
    const stats = getStats();
    if (view !== 'home') unmountHomeView();
    page.classList.remove('is-leaving', 'leave-left', 'leave-right', 'page-enter-right', 'page-enter-left');
    if (main) main.classList.toggle('main--home', view === 'home');
    page.classList.toggle('page--home', view === 'home');
    page.innerHTML = `${Header(view)}${viewContent(view, stats)}`;
    document.title = VIEW_TITLES[view] || VIEW_TITLES.home;
    createIconsIn(page);
    window.clearTimeout(pageEnterTimer);
    if (direction && !prefersReducedMotion()) {
      page.classList.add(direction > 0 ? 'page-enter-right' : 'page-enter-left');
      pageEnterTimer = window.setTimeout(() => page.classList.remove('page-enter-right', 'page-enter-left'), 780);
    }
    if (view === 'home') {
      mountHomeView({ animate: !prefersReducedMotion(), targetDayId: ui.homeDayId });
    } else {
      playProgressAnimations();
    }
    updateNavState(view, false);
    restoreFocusAfterRender();
  }

  function viewDirection(fromView, toView) {
    const from = VIEW_ORDER.indexOf(fromView);
    const to = VIEW_ORDER.indexOf(toView);
    if (from === -1 || to === -1 || from === to) return 1;
    return to > from ? 1 : -1;
  }

  function handleRouteChange(nextView) {
    if (nextView === ui.view && !pendingView) return;
    window.clearTimeout(viewTransitionTimer);
    const token = ++viewTransitionToken;
    const page = app.querySelector('.page');

    // The user returned to the current view before the transition finished.
    if (nextView === ui.view) {
      pendingView = null;
      if (page) page.classList.remove('is-leaving', 'leave-left', 'leave-right');
      updateNavState(nextView, true);
      return;
    }

    const fromView = pendingView || ui.view;
    const direction = viewDirection(fromView, nextView);
    pendingView = nextView;

    if (!page || prefersReducedMotion()) {
      pendingView = null;
      ui.view = nextView;
      renderApp();
      closeMobileSidebar();
      scrollToViewTop(nextView);
      return;
    }

    updateNavState(nextView, true);
    page.classList.remove('page-enter-right', 'page-enter-left');
    page.classList.add('is-leaving', direction > 0 ? 'leave-left' : 'leave-right');

    viewTransitionTimer = window.setTimeout(() => {
      if (token !== viewTransitionToken) return;
      pendingView = null;
      ui.view = nextView;
      renderPage(nextView, direction);
      closeMobileSidebar();
      scrollToViewTop(nextView);
    }, 170);
  }

  /* ------------------------------------------------------------------------
     Events
     ------------------------------------------------------------------------ */
  document.addEventListener('click', (event) => {
    const skipLink = event.target.closest && event.target.closest('.skip-link');
    if (skipLink) {
      event.preventDefault();
      const main = document.getElementById('main-content');
      if (main) {
        main.focus({ preventScroll: true });
        main.scrollIntoView({ block: 'start' });
      }
      return;
    }

    if (event.target.matches && event.target.matches('[data-confirm-backdrop]')) {
      closeConfirm();
      return;
    }
    if (event.target.matches && event.target.matches('[data-modal-backdrop]')) {
      closeModal();
      return;
    }

    const actionElement = event.target.closest ? event.target.closest('[data-action]') : null;
    if (!actionElement) return;
    const action = actionElement.dataset.action;

    if (actionElement.closest('.sidebar') || actionElement.closest('.mobile-nav')) closeMobileSidebar();

    switch (action) {
      case 'toggle-sidebar':
        setSidebarCollapsed(document.documentElement.dataset.sidebar !== 'collapsed');
        break;

      case 'open-sidebar':
        openMobileSidebar();
        break;

      case 'close-sidebar':
        closeMobileSidebar(true);
        break;

      case 'toggle-theme':
        setTheme(state.theme === 'dark' ? 'light' : 'dark');
        break;

      case 'open-clock':
        openClockModal();
        break;

      case 'open-focus':
        openClockModal('pomodoro');
        break;

      case 'clock-tab':
        setClockTab(actionElement.dataset.clockTab);
        break;

      case 'stopwatch-toggle':
        toggleStopwatch();
        break;

      case 'stopwatch-reset':
        resetStopwatch();
        break;

      case 'pomodoro-toggle':
        togglePomodoro();
        break;

      case 'pomodoro-reset':
        resetPomodoro();
        break;

      case 'pomodoro-mode':
        setPomodoroMode(actionElement.dataset.mode);
        break;

      case 'pomodoro-custom':
        openPomodoroCustom();
        break;

      case 'pomodoro-custom-cancel':
        cancelPomodoroCustom();
        break;

      case 'timer-toggle':
        toggleTimer();
        break;

      case 'timer-reset':
        resetTimer();
        break;

      case 'timer-custom':
        openTimerCustom();
        break;

      case 'timer-custom-cancel':
        cancelTimerCustom();
        break;

      case 'day-next':
        stepHomeDay(1);
        break;

      case 'day-prev':
        stepHomeDay(-1);
        break;

      case 'reminder-done':
        removeReminder(actionElement.dataset.reminderId, 'done');
        break;

      case 'reminder-delete':
        removeReminder(actionElement.dataset.reminderId, 'delete');
        break;

      case 'go-settings':
        if (ui.view !== 'settings') window.location.hash = '#/settings';
        else window.scrollTo({ top: 0, behavior: 'smooth' });
        break;

      case 'open-calendar':
        openCalendarModal();
        break;

      case 'calendar-month':
        switchCalendarMonth(Number(actionElement.dataset.delta) || 0);
        break;

      case 'calendar-open-day':
        jumpToDayFromCalendar(actionElement.dataset.dayId);
        break;

      case 'close-modal':
        closeModal();
        break;

      case 'add-task':
        openTaskModal(actionElement.dataset.dayId || null);
        break;

      case 'edit-task': {
        const row = actionElement.closest('[data-task-id][data-day-id]');
        if (row) openTaskModal(row.dataset.dayId, row.dataset.taskId);
        break;
      }

      case 'toggle-task': {
        const row = actionElement.closest('[data-task-id][data-day-id]');
        if (row) toggleTask(row.dataset.dayId, row.dataset.taskId);
        break;
      }

      case 'delete-task':
        requestDeleteTask();
        break;

      case 'pick-icon':
        pickIcon(actionElement);
        break;

      case 'add-day':
        openDayModal();
        break;

      case 'edit-day':
        openDayModal(actionElement.dataset.dayId || null);
        break;

      case 'delete-day':
        requestDeleteDay();
        break;

      case 'close-confirm':
        closeConfirm();
        break;

      case 'confirm-ok':
        confirmAccepted();
        break;

      case 'filter-tasks': {
        const nextFilter = actionElement.dataset.filter;
        if (!['all', 'pending', 'completed'].includes(nextFilter)) break;
        ui.filter = nextFilter;
        renderApp();
        const focused = document.querySelector(`[data-action="filter-tasks"][data-filter="${nextFilter}"]`);
        if (focused) focused.focus({ preventScroll: true });
        break;
      }

      case 'clear-filters':
        ui.filter = 'all';
        ui.search = '';
        renderApp();
        break;

      case 'set-theme':
        setTheme(actionElement.dataset.themeChoice);
        break;

      case 'toggle-pref':
        togglePreference(actionElement.dataset.pref);
        break;

      case 'reset-schedule':
        requestResetSchedule();
        break;

      case 'clear-tasks':
        requestClearTasks();
        break;

      default:
        break;
    }
  });

  document.addEventListener('submit', (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;

    if (form.id === 'task-form') {
      event.preventDefault();
      handleTaskSubmit(form);
    } else if (form.id === 'day-form') {
      event.preventDefault();
      handleDaySubmit(form);
    } else if (form.id === 'profile-form') {
      event.preventDefault();
      handleProfileSubmit(form);
    } else if (form.dataset.clockForm === 'pomodoro-custom') {
      event.preventDefault();
      handlePomodoroCustomSubmit(form);
    } else if (form.dataset.clockForm === 'timer-custom') {
      event.preventDefault();
      handleTimerCustomSubmit(form);
    } else if (form.dataset.clockForm === 'reminder') {
      event.preventDefault();
      handleReminderSubmit(form);
    }
  });

  document.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    if (target.id === 'task-search') {
      ui.search = target.value || '';
      ui.restoreSearchFocus = true;
      renderApp();
      return;
    }

    const form = target.closest('form');
    if (form) {
      const errorElement = form.querySelector('.form-error');
      if (errorElement) errorElement.hidden = true;
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (document.body.classList.contains('sidebar-open')) {
        event.preventDefault();
        closeMobileSidebar(true);
        return;
      }
      if (confirmState) {
        event.preventDefault();
        closeConfirm();
      } else if (modalState) {
        event.preventDefault();
        closeModal();
      }
      return;
    }

    if (ui.view === 'home' && !modalState && !confirmState && !document.body.classList.contains('sidebar-open')) {
      const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || Boolean(event.target && event.target.isContentEditable);
      if (!typing && !event.altKey && !event.ctrlKey && !event.metaKey) {
        let direction = 0;
        if (event.key === 'ArrowDown' || event.key === 'PageDown') direction = 1;
        else if (event.key === 'ArrowUp' || event.key === 'PageUp') direction = -1;
        if (direction && stepHomeDay(direction)) {
          event.preventDefault();
          return;
        }
      }
    }

    if (event.key !== 'Tab') return;
    const activeLayer = confirmState ? confirmRoot : (modalState ? modalRoot : null);
    if (!activeLayer) return;

    const card = activeLayer.querySelector('.modal-card');
    if (!card) return;

    const focusable = Array.from(card.querySelectorAll('button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter((element) => element.offsetParent !== null);
    if (!focusable.length) {
      event.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey) {
      if (active === first || !card.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last || !card.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener('hashchange', () => {
    handleRouteChange(parseRoute());
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      syncNavIndicator(false);
      if (ui.view === 'home' && homeBound) {
        syncHomeDay(false);
        syncWeekRail(homeActiveId, false);
        updateWeekRailFill();
      }
    }, 120);
  });

  /* ------------------------------------------------------------------------
     Opening intro (plays once per session)
     ------------------------------------------------------------------------ */
  function markIntroSeen() {
    try { window.sessionStorage.setItem(INTRO_KEY, 'seen'); } catch (error) { /* Storage may be blocked. */ }
  }

  function playIntro() {
    const intro = document.getElementById('intro');
    if (!intro) return;
    if (document.documentElement.classList.contains('intro-skip') || prefersReducedMotion()) {
      intro.remove();
      return;
    }
    markIntroSeen();
    window.requestAnimationFrame(() => {
      intro.classList.add('is-playing');
      window.setTimeout(() => {
        intro.classList.add('is-leaving');
        window.setTimeout(() => {
          intro.classList.add('is-open');
          window.setTimeout(() => intro.remove(), 900);
        }, 340);
      }, 2000);
    });
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */
  try {
    const initialRoute = parseRoute();
    ui.view = initialRoute;
    if (window.location.hash !== `#/${initialRoute}`) {
      window.history.replaceState(null, '', `#/${initialRoute}`);
    }
  } catch (error) {
    // History can be restricted for local files; hash routing still works without it.
  }

  applySidebarState();
  applyTheme();
  renderApp();
  playIntro();
  startClockLoop();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) clockTick();
  });
})();
