// Pure routine-engine logic. No DOM, no storage. Works in browser (window.TaalEngine) and node (tests).
(function (root) {
  "use strict";

  // Session length tiers by sessions completed (from the handoff doc). Never resets on missed days.
  function durationTier(completed) {
    if (completed >= 15) return 10;
    if (completed >= 8) return 7;
    if (completed >= 4) return 5;
    return 3;
  }
  function unlockedDurations(completed) {
    var top = durationTier(completed);
    return [3, 5, 7, 10].filter(function (d) { return d <= top; });
  }

  // The next length tier still ahead: { minutes, at, remaining, from }, or null at the longest tier.
  function nextTier(completed) {
    var steps = [[0, 3], [4, 5], [8, 7], [15, 10]];
    for (var i = 1; i < steps.length; i++) {
      if (completed < steps[i][0]) return { minutes: steps[i][1], at: steps[i][0], remaining: steps[i][0] - completed, from: steps[i - 1][0] };
    }
    return null;
  }

  function avgDelta(history, tag, routineId) {
    var xs = history.filter(function (h) { return h.mood_tag === tag && h.routine_id === routineId; });
    if (!xs.length) return null;
    return xs.reduce(function (a, h) { return a + h.mood_delta; }, 0) / xs.length;
  }

  // Index of last use (higher = more recent); -1 if never used.
  function lastUsedIndex(history, tag, routineId) {
    for (var i = history.length - 1; i >= 0; i--) {
      if (history[i].mood_tag === tag && history[i].routine_id === routineId) return i;
    }
    return -1;
  }

  /**
   * Pick a routine for a mood tag.
   * 1. No-repeat: drop routine_ids used in the last `window` sessions of the same mood tag.
   *    With a tiny library the window is shrunk to (pool size - 1) so something is always eligible.
   * 2. Among eligible: untried routines first (so each gets one trial), then highest average
   *    mood_delta, then least-recently-used, then random (rng).
   */
  function pickRoutine(tag, routines, history, opts) {
    opts = opts || {};
    var rng = opts.rng || Math.random;
    var win = opts.window == null ? 2 : opts.window;
    var pool = routines.filter(function (r) { return r.mood_tag === tag; });
    if (!pool.length) return null;
    var effWin = Math.min(win, pool.length - 1);
    var tagHist = history.filter(function (h) { return h.mood_tag === tag; });
    var recent = tagHist.slice(Math.max(0, tagHist.length - effWin)).map(function (h) { return h.routine_id; });
    var eligible = pool.filter(function (r) { return recent.indexOf(r.id) === -1; });
    if (!eligible.length) eligible = pool; // cannot happen when effWin <= pool-1, kept as a safe guard

    var scored = eligible.map(function (r) {
      return { r: r, avg: avgDelta(history, tag, r.id), last: lastUsedIndex(history, tag, r.id) };
    });
    function better(a, b) { // true if a should rank ahead of b
      var aNew = a.avg === null, bNew = b.avg === null;
      if (aNew !== bNew) return aNew;
      if (!aNew && a.avg !== b.avg) return a.avg > b.avg;
      if (a.last !== b.last) return a.last < b.last;
      return false;
    }
    var best = [scored[0]];
    for (var i = 1; i < scored.length; i++) {
      var s = scored[i];
      if (better(s, best[0])) best = [s];
      else if (!better(best[0], s)) best.push(s);
    }
    var chosen = best[Math.min(best.length - 1, Math.floor(rng() * best.length))];
    return { routine: chosen.r, eligibleCount: eligible.length, excluded: recent, tiedCount: best.length };
  }

  /**
   * Turn a routine into timed cues for a given length.
   * Shape: grounding 10%, core 60%, slow settle 20%, closing cue 10% (then the check-in screen).
   * Grounding/settle cues are spread evenly. Core cues cycle (repeating) in fixed slots.
   */
  function buildTimeline(routine, totalSec, opts) {
    opts = opts || {};
    var seated = !!opts.seated;
    var P = [["grounding", 0, 0.10], ["core", 0.10, 0.70], ["settle", 0.70, 0.90], ["closing", 0.90, 1.0]];
    var phases = P.map(function (p) { return { name: p[0], start: Math.round(totalSec * p[1]), end: Math.round(totalSec * p[2]) }; });
    var events = [];
    function txt(c) { return seated && c.seated ? c.seated : c.text; }
    phases.forEach(function (ph) {
      var len = ph.end - ph.start;
      if (ph.name === "closing") {
        events.push({ at: ph.start, phase: "closing", text: routine.closing });
        return;
      }
      var cues = routine[ph.name];
      if (ph.name === "core") {
        var slot = routine.coreCueSeconds || 18;
        var n = Math.max(1, Math.floor(len / slot));
        for (var i = 0; i < n; i++) {
          var c = cues[i % cues.length];
          var prefix = i >= cues.length ? "Once more. " : "";
          events.push({ at: ph.start + Math.round(i * len / n), phase: "core", text: prefix + txt(c) });
        }
      } else {
        cues.forEach(function (c, i) {
          events.push({ at: ph.start + Math.round(i * len / cues.length), phase: ph.name, text: txt(c) });
        });
      }
    });
    return { phases: phases, events: events, total: totalSec };
  }

  function computeDelta(before, after) { return after - before; } // positive = feeling better

  var api = { durationTier: durationTier, unlockedDurations: unlockedDurations, nextTier: nextTier, avgDelta: avgDelta,
              pickRoutine: pickRoutine, buildTimeline: buildTimeline, computeDelta: computeDelta };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.TaalEngine = api;
})(typeof window !== "undefined" ? window : globalThis);
