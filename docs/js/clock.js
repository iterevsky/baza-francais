import {localDate, sections} from './state.js';

const GOAL = 60 * 60; // seconds, not a limit
const READING = 120_000;
const AUDIO_TAIL = 30_000;
const IDLE_CEILING = 300_000;
const MAX_GAP = 5000;
const MAX_DRIFT = 1000;

function total(day) {
  return Math.floor(sections.reduce((n, section) => n + (day?.[section] || 0), 0) / 1000);
}

export function timeSummary(time, now) {
  const date = localDate(now);
  const today = time[date] || {};
  const seconds = total(today);
  const local = new Date(now);
  const days = Array.from({length: 7}, (_, i) => {
    const key = localDate(new Date(local.getFullYear(), local.getMonth(), local.getDate() - 6 + i, 12));
    return {date: key, seconds: total(time[key])};
  });
  // Apportion incomplete seconds to keep the section chart equal to the total.
  const bySection = Object.fromEntries(sections.map(k => [k, Math.floor((today[k] || 0) / 1000)]));
  const extra = seconds - Object.values(bySection).reduce((a, b) => a + b, 0);
  const residual = key => (today[key] || 0) % 1000;
  const order = [...sections].sort((a, b) => residual(b) - residual(a));
  for (let i = 0; i < extra; i++) bySection[order[i]]++;
  return {
    date, seconds, sections: bySection, days, goalSeconds: GOAL,
    remainingSeconds: Math.max(0, GOAL - seconds), percent: Math.floor(seconds * 100 / GOAL)
  };
}

export function createClock(store, {
  section = () => null, onTick = () => {},
  document: doc = globalThis.document, window: win = globalThis.window,
  now = Date.now, monotonic = () => performance.now(),
  schedule = setInterval, cancel = clearInterval
} = {}) {
  const cleanups = [];
  const mediaPositions = new WeakMap();
  let started = false, blurred = false, away = false;
  let previous = null, lastAction = -Infinity, lastAudio = -Infinity;
  let requestedPause = null;
  let savedPause = store.state().settings.timerPaused;

  const focused = () => !away && !blurred && !doc?.hidden &&
    (!doc?.visibilityState || doc.visibilityState === 'visible') && (doc?.hasFocus?.() ?? true);
  const getSection = () => {
    const key = section();
    return sections.includes(key) ? key : null;
  };
  const paused = () => requestedPause?.value ?? savedPause;
  const deadline = () => Math.min(lastAction + IDLE_CEILING,
    Math.max(lastAction + READING, lastAudio + AUDIO_TAIL));

  function reason(key, t) {
    if (!started) return 'stopped';
    if (paused()) return 'paused';
    if (!focused()) return 'background';
    if (!key) return 'outside';
    return t >= deadline() ? 'idle' : 'active';
  }

  function summary() {
    const state = reason(getSection(), monotonic());
    return {...timeSummary(store.state().time, now()), reason: state, paused: paused(),
      active: state === 'active', idle: state === 'idle'};
  }

  function publish() {
    const value = summary();
    onTick(value);
    return value;
  }

  // Always measure the interval which just ended under its *previous* section
  // and deadline. Never grant an inactive gap retroactively on the next input.
  function sample({action = false, edge = false} = {}) {
    const t = Math.round(monotonic()), wall = now(), key = getSection();
    const prev = previous;
    if (action || (key && prev && key !== prev.key && focused())) {
      lastAction = t;
      lastAudio = -Infinity;
    }
    let slice = null, cursor = wall;
    if (prev) {
      const elapsed = t - prev.at;
      const expected = prev.cursor + elapsed;
      // A timer fired after suspension or the OS clock jumped. The gap has
      // no trustworthy placement; re-anchor rather than fabricate minutes.
      if (elapsed >= 0 && elapsed <= MAX_GAP && Math.abs(wall - expected) <= MAX_DRIFT) {
        cursor = expected;
        if (prev.active && (edge || focused())) {
          const span = Math.min(t, prev.until) - prev.at;
          if (span > 0) slice = {section: prev.key, end: prev.cursor + span, duration: span};
        }
      }
    }
    previous = started ? {at: t, cursor, key, active: reason(key, t) === 'active', until: deadline()} : null;
    return slice ? store.recordTime(slice, {boundary: edge || prev.key !== key}).then(publish)
      : Promise.resolve(publish());
  }

  function tick() { return sample(); }

  function activity() {
    if (!started || !focused() || paused() || !getSection()) return;
    const t = Math.round(monotonic());
    if (!previous?.active || previous.key !== getSection() || previous.until <= t || t - previous.at > MAX_GAP) {
      void sample({action: true});
    } else {
      // A scroll or a run of key presses must not trigger an IDB write per event.
      lastAction = t;
      lastAudio = -Infinity;
      previous.until = deadline();
    }
  }

  function onMedia(event) {
    const media = event.target;
    if (!media || !started || !focused() || paused() || !getSection()) return;
    const current = media.currentTime;
    const last = mediaPositions.get(media) || 0;
    mediaPositions.set(media, current);
    // A stuck, paused or looping player cannot keep the counter awake forever.
    if (media.paused || media.ended || media.seeking || !(current > last)) return;
    const t = Math.round(monotonic());
    if (t >= lastAction + IDLE_CEILING) return;
    lastAudio = t;
    if (previous?.active && t < previous.until) previous.until = deadline();
    else void sample();
  }

  function trackAudio(media) {
    media.addEventListener('timeupdate', onMedia);
    const off = () => media.removeEventListener('timeupdate', onMedia);
    cleanups.push(off);
    return off;
  }

  function listen(target, type, fn, capture = false) {
    if (!target?.addEventListener) return;
    target.addEventListener(type, fn, {capture, passive: true});
    cleanups.push(() => target.removeEventListener(type, fn, capture));
  }

  function resume() {
    void sample({action: focused(), edge: true});
    void store.refresh();
  }

  function start() {
    if (started) return tick();
    started = true;
    away = blurred = false;
    savedPause = store.state().settings.timerPaused;
    cleanups.push(store.subscribe((data, why) => {
      const changed = savedPause !== data.settings.timerPaused;
      savedPause = data.settings.timerPaused;
      if (why === 'import' || changed) {
        // Never append a pre-import interval to a restored history.
        previous = null;
        void sample({action: focused()});
      } else if (why === 'remote' || why === 'storage') publish();
    }));
    for (const kind of ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll', 'input', 'click'])
      listen(doc, kind, activity, true);
    listen(doc, 'timeupdate', e => {
      if (e.target?.matches?.('audio[data-study-audio]')) onMedia(e);
    }, true);
    listen(win, 'blur', () => { blurred = true; void sample({edge:true}); });
    listen(win, 'focus', () => { blurred = false; resume(); });
    listen(win, 'pagehide', () => { away = true; void sample({edge:true}); });
    listen(win, 'pageshow', () => { away = false; blurred = false; resume(); });
    listen(doc, 'visibilitychange', () => {
      if (doc.hidden) void sample({edge:true});
      else { blurred = false; resume(); }
    });
    const timer = schedule(() => { void tick(); }, 1000);
    cleanups.push(() => cancel(timer));
    return sample({action: true});
  }

  function stop() {
    if (!started) return Promise.resolve(summary());
    started = false;
    for (const off of cleanups.splice(0)) off();
    return sample({edge:true});
  }

  async function setPaused(value) {
    const pending = {value: Boolean(value)};
    requestedPause = pending;
    const flush = sample({action: true, edge: true});
    try {
      await Promise.all([flush, store.update(s => { s.settings.timerPaused = pending.value; })]);
    } finally {
      if (requestedPause === pending) requestedPause = null;
      savedPause = store.state().settings.timerPaused;
    }
    return publish();
  }

  return {start, stop, tick, setPaused, summary, trackAudio};
}
