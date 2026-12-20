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
  const CLOCK_TABS = [
    { id: 'stopwatch', label: 'Stopwatch' },
    { id: 'pomodoro', label: 'Pomodoro' },
    { id: 'reminders', label: 'Reminders' }
  ];

  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const CALENDAR_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const NAV_ITEMS = [
    { id: 'home', label: 'Home', icon: 'house', href: '#/home' },
    { id: 'tasks', label: 'Tasks', icon: 'list-todo', href: '#/tasks' },
    { id: 'stats', label: 'Stats', icon: 'chart-column-increasing', href: '#/stats' },
    { id: 'settings', label: 'Settings', icon: 'settings', href: '#/settings' }
  ];

  const VIEW_TITLES = {
    home: 'DaySched — Plan your week. Stay productive.',
    tasks: 'Tasks — DaySched',
    stats: 'Stats — DaySched',
    settings: 'Settings — DaySched'
  };

  const PAGE_COPY = {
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
    if (meta) meta.setAttribute('content', state.theme === 'light' ? '#eef3ef' : '#050807');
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
    animate: false,
    restoreSearchFocus: false,
    refocusSelector: null,
    clockCustomOpen: false
  };

  let modalState = null;
  let confirmState = null;
  let modalReturnFocus = null;
  let confirmReturnFocus = null;
  let toastTimer = null;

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
          <path d="M-90 590 C 210 410, 430 730, 770 560 S 1230 320, 1540 470" />
          <path d="M-90 680 C 250 520, 450 820, 800 660 S 1270 430, 1540 570" />
          <path d="M-90 510 C 190 350, 450 660, 760 480 S 1220 250, 1540 390" />
          <path d="M860 -70 C 990 170, 1220 170, 1530 40" />
          <path d="M960 -90 C 1080 110, 1280 100, 1540 -10" />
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
            <span class="weekly-status weekly-status--${momentum.tone}"><i class="status-dot" aria-hidden="true"></i>${esc(momentum.label)}</span>
          </div>
          <div class="weekly-value-row">
            <strong class="weekly-value">${stats.percent}%</strong>
            <span class="weekly-fraction">${stats.completed}/${stats.total}</span>
          </div>
          <div class="progress-bar progress-bar--weekly" role="progressbar" aria-label="Weekly completion" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${stats.percent}">
            <span style="width:${stats.percent}%"></span>
          </div>
          <p class="weekly-note">${stats.total ? `${stats.completed} of ${stats.total} tasks complete` : 'Add a task to start your week'}</p>
        </div>
        <div class="weekly-compact" aria-hidden="true">
          <span class="weekly-compact-label">WEEK</span>
          <strong>${stats.percent}%</strong>
          <span class="weekly-compact-bar"><i style="height:${stats.percent}%"></i></span>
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
        ${tab === 'pomodoro' ? PomodoroPanel(now) : tab === 'reminders' ? RemindersPanel(now) : StopwatchPanel(now)}
      </div>`;
  }

  function ClockSection() {
    return `<section class="clock-section" aria-label="Clock, timers and reminders">${ClockTools(false)}</section>`;
  }

  function ClockTrigger() {
    const reminderCount = state.clock.reminders.length;
    const label = `Open clock tools${reminderCount ? `, ${reminderCount} ${reminderCount === 1 ? 'reminder' : 'reminders'} saved` : ''}`;
    return `<button type="button" class="icon-btn clock-trigger" data-action="open-clock" aria-label="${label}" title="Clock, timers and reminders">
      ${icon('timer')}${reminderCount ? '<span class="clock-trigger-dot" aria-hidden="true"></span>' : ''}
    </button>`;
  }

  function Sidebar(view, stats) {
    return `
      <aside class="sidebar" aria-label="DaySched sidebar">
        <div class="sidebar-top">
          <a class="brand" href="#/home" aria-label="DaySched home">
            <span class="brand-mark">${icon('calendar-days')}</span>
            <span class="brand-name">DaySched<span class="brand-dot">.</span></span>
          </a>
          <p class="brand-tagline">PLAN <span>·</span> FOCUS <span>·</span> ACHIEVE</p>

          <nav class="side-nav" aria-label="Main navigation">
            ${NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return `<a class="nav-item${active ? ' is-active' : ''}" href="${item.href}" title="${item.label}"${active ? ' aria-current="page"' : ''}>
                ${icon(item.icon)}
                <span class="nav-label">${item.label}</span>
              </a>`;
            }).join('')}
          </nav>
          ${ClockSection()}
          <button type="button" class="rail-clock" data-action="open-clock" aria-label="Open clock tools" title="Clock, timers and reminders">
            ${icon('timer')}
            <span class="rail-clock-time" data-clock-now>${formatClockNow()}</span>
          </button>
        </div>

        <div class="sidebar-bottom">
          ${WeeklyProgress(stats)}
          <p class="sidebar-save-note">${icon('shield-check')}<span>Saved on this device</span></p>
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
        <a class="brand brand--mobile" href="#/home" aria-label="DaySched home">
          <span class="brand-mark brand-mark--sm">${icon('calendar-days')}</span>
          <span class="brand-name">DaySched<span class="brand-dot">.</span></span>
        </a>
        <div class="mobile-topbar-actions">
          ${ClockTrigger()}
          ${TopActions()}
        </div>
      </header>`;
  }

  function MobileNav(view) {
    return `
      <nav class="mobile-nav" aria-label="Mobile navigation">
        ${NAV_ITEMS.map((item) => {
          const active = view === item.id;
          return `<a class="mobile-nav-item${active ? ' is-active' : ''}" href="${item.href}"${active ? ' aria-current="page"' : ''}>
            ${icon(item.icon)}
            <span>${item.label}</span>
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

  function Header(view) {
    if (view === 'home') {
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
          <span style="width:${stats.percent}%"></span>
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
  function HomeView(stats, enterClass) {
    return `
      <section class="view ${enterClass}" aria-label="Weekly dashboard">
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

  function TasksView(stats, enterClass) {
    const groups = getFilteredGroups();
    const hasAnyTasks = stats.total > 0;
    const counts = { all: stats.total, pending: stats.pending, completed: stats.completed };
    const filterLabels = { all: 'All', pending: 'Pending', completed: 'Completed' };
    const firstDayId = state.days[0] ? state.days[0].id : '';

    return `
      <section class="view ${enterClass}" aria-label="All tasks">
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
            <div class="progress-bar"><span style="width:${stats.percent}%"></span></div>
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
                          <div class="chart-fill" style="height:${entry.percent}%">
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
                <div class="progress-bar progress-bar--top"><span style="width:${top.percent}%"></span></div>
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

  function StatsView(stats, enterClass) {
    return `
      <section class="view ${enterClass}" aria-label="Statistics">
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

  function SettingsView(enterClass) {
    const name = state.profile.name || '';
    return `
      <section class="view ${enterClass}" aria-label="Settings">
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
                      <span class="theme-option-name"><span>${isDark ? 'Dark' : 'Light'}</span>${active ? icon('check') : ''}</span>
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
              <span class="mini-label">CLOCK</span>
              <h2 class="modal-title" id="clock-modal-title">Clock tools</h2>
            </div>
            <span class="clock-modal-time" data-clock-now aria-label="Current time">${formatClockNow()}</span>
            <button type="button" class="modal-close" data-action="close-modal" aria-label="Close clock tools">${icon('x')}</button>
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
    modalRoot.innerHTML = '';
    syncBodyLock();
    if (restoreFocus && modalReturnFocus && modalReturnFocus.isConnected) {
      modalReturnFocus.focus({ preventScroll: true });
    }
    if (restoreFocus) modalReturnFocus = null;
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

  function openClockModal() {
    openModal({ type: 'clock', focusSelector: '.clock-tab.is-active' });
  }

  function renderConfirm() {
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
    confirmRoot.innerHTML = '';
    syncBodyLock();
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
    confirmRoot.innerHTML = '';
    syncBodyLock();
    if (typeof callback === 'function') callback();
    syncBodyLock();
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
    toastTimer = window.setTimeout(() => {
      toastRoot.innerHTML = '';
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     Mutations
     ------------------------------------------------------------------------ */
  function setTheme(theme) {
    if (theme !== 'dark' && theme !== 'light') return;
    if (state.theme === theme) return;
    state.theme = theme;
    saveState();
    applyTheme();
    renderApp();
    const target = document.querySelector(`[data-action="set-theme"][data-theme-choice="${theme}"]`);
    if (target) target.focus({ preventScroll: true });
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
    ui.refocusSelector = `.task-row[data-day-id="${cssEscape(dayId)}"][data-task-id="${cssEscape(taskId)}"] .task-check`;
    renderApp();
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
      modalState = null;
      modalRoot.innerHTML = '';
      modalReturnFocus = null;
      syncBodyLock();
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
      modalState = null;
      modalRoot.innerHTML = '';
      modalReturnFocus = null;
    }
    syncBodyLock();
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
    modalState = null;
    modalRoot.innerHTML = '';
    modalReturnFocus = null;
    syncBodyLock();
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
    closeModal(false);
    if (ui.view !== 'home') {
      window.location.hash = '#/home';
      window.setTimeout(() => scrollToDayCard(dayId, true), 160);
    } else {
      window.setTimeout(() => scrollToDayCard(dayId, true), 60);
    }
  }

  function switchCalendarMonth(delta) {
    if (!modalState || modalState.type !== 'calendar') return;
    modalState.monthOffset = (Number(modalState.monthOffset) || 0) + delta;
    modalState.focusSelector = `[data-action="calendar-month"][data-delta="${delta}"]`;
    renderModal();
  }

  /* ------------------------------------------------------------------------
     App render
     ------------------------------------------------------------------------ */
  function renderApp() {
    applyTheme();
    const stats = getStats();
    const view = ui.view;
    const enterClass = ui.animate ? 'view-enter' : '';
    let content = '';

    if (view === 'home') content = HomeView(stats, enterClass);
    else if (view === 'tasks') content = TasksView(stats, enterClass);
    else if (view === 'stats') content = StatsView(stats, enterClass);
    else content = SettingsView(enterClass);

    app.innerHTML = `
      ${Ambient()}
      ${MobileTopbar()}
      ${Sidebar(view, stats)}
      <main class="main" id="main-content" tabindex="-1">
        <div class="page">
          ${Header(view)}
          ${content}
        </div>
      </main>
      ${MobileNav(view)}
    `;

    document.title = VIEW_TITLES[view] || VIEW_TITLES.home;
    createIconsIn(app);
    ui.animate = false;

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

    switch (action) {
      case 'toggle-theme':
        setTheme(state.theme === 'dark' ? 'light' : 'dark');
        break;

      case 'open-clock':
        openClockModal();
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
      if (confirmState) {
        event.preventDefault();
        closeConfirm();
      } else if (modalState) {
        event.preventDefault();
        closeModal();
      }
      return;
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
    const nextView = parseRoute();
    const changed = nextView !== ui.view;
    ui.view = nextView;
    if (changed) ui.animate = true;
    renderApp();
    if (changed) window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  });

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

  applyTheme();
  renderApp();
  startClockLoop();
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) clockTick();
  });
})();
