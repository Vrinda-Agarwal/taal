// Optional ambient sound, synthesised with Web Audio: a quiet tanpura-like drone and a soft bell.
// Off by default, never saved, and lowered while a spoken cue is playing.
(function (root) {
  "use strict";
  var AC = root.AudioContext || root.webkitAudioContext;
  var ctx = null, master = null, bus = null, timer = 0, offTimer = 0, duckTimer = 0;
  var on = false, held = false, ducked = false, nextAt = 0, step = 0;
  var LEVEL = 0.16, DUCK = 0.28; // kept well under a speaking voice
  var SA = 138.59; // C#3
  var PATTERN = [SA * 0.75, SA, SA * 1.002, SA * 0.5]; // Pa, Sa, Sa, low Sa
  var GAP = 1.25;

  function build() {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    bus = ctx.createBiquadFilter(); bus.type = "lowpass"; bus.frequency.value = 1500; bus.Q.value = 0.4;
    var delay = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain();
    delay.delayTime.value = 0.37; fb.gain.value = 0.35; wet.gain.value = 0.4;
    bus.connect(master); bus.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);
    master.connect(ctx.destination);
  }

  function voice(freq, type, at, peak, attack, length, sweep) {
    var o = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
    o.type = type; o.frequency.value = freq;
    flt.type = "lowpass"; flt.Q.value = 3;
    flt.frequency.setValueAtTime(freq * 2, at);
    if (sweep) { flt.frequency.linearRampToValueAtTime(freq * 9, at + length * 0.3); flt.frequency.exponentialRampToValueAtTime(freq * 2, at + length); }
    else flt.frequency.setValueAtTime(freq * 6, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    o.connect(flt); flt.connect(g); g.connect(bus);
    o.start(at); o.stop(at + length + 0.05);
    o.onended = function () { o.disconnect(); flt.disconnect(); g.disconnect(); };
  }

  function schedule() {
    if (!ctx) return;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.6) {
      var f = PATTERN[step % PATTERN.length];
      voice(f, "sawtooth", nextAt, 0.16, 0.12, 4.6, true);
      voice(f * 1.004, "triangle", nextAt + 0.02, 0.22, 0.2, 5.2, false);
      nextAt += GAP; step++;
    }
  }

  function level() { return on && !held ? LEVEL * (ducked ? DUCK : 1) : 0; }
  function ramp(secs) {
    if (!ctx) return;
    var t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(level(), t + secs);
  }
  function run() {
    clearTimeout(offTimer);
    if (!timer) { schedule(); timer = setInterval(schedule, 200); }
    if (ctx.state === "suspended") { var p = ctx.resume(); if (p && p.catch) p.catch(function () {}); }
  }
  function halt(after) {
    clearTimeout(offTimer);
    offTimer = setTimeout(function () {
      clearInterval(timer); timer = 0;
      if (ctx && ctx.state === "running") { var p = ctx.suspend(); if (p && p.catch) p.catch(function () {}); }
    }, after);
  }

  var api = {
    supported: !!AC,
    isOn: function () { return on; },
    // Must be called from a click or key press the first time (browser autoplay rules).
    set: function (v) {
      if (!AC) return false;
      on = !!v;
      try {
        if (on) { if (!ctx) build(); run(); ramp(1.6); }
        else if (ctx) { ramp(0.5); halt(700); }
      } catch (e) { on = false; }
      return on;
    },
    hold: function (v) { held = !!v; ramp(held ? 0.6 : 1.2); },   // session paused
    duck: function (v, maxMs) {                                   // a cue is being spoken
      clearTimeout(duckTimer); ducked = !!v; ramp(v ? 0.25 : 1.4);
      if (v && maxMs) duckTimer = setTimeout(function () { api.duck(false); }, maxMs);
    },
    chime: function () {
      if (!on || !ctx) return;
      try {
        var t = ctx.currentTime + 0.05;
        [[SA * 4, 0.2], [SA * 6, 0.12], [SA * 8.04, 0.07], [SA * 12.1, 0.03]].forEach(function (p, i) { voice(p[0], "sine", t + i * 0.07, p[1] * 2.2, 0.02, 3.8, false); });
      } catch (e) { /* sound is optional */ }
    }
  };
  root.document.addEventListener("visibilitychange", function () {
    if (!ctx || !on) return;
    if (root.document.hidden) { ramp(0.1); halt(150); }
    else { run(); ramp(1.2); }
  });
  root.TaalAudio = api;
})(window);
