(function () {
  "use strict";
  var CFG = window.TAAL_CONFIG, E = window.TaalEngine, ROUTINES = window.TAAL_ROUTINES;
  var Art = window.TaalArt, M = window.TaalMandala, Sound = window.TaalAudio;
  var FAST = /[?&]fast=1/.test(location.search); // testing only: runs session clock 20x faster
  var MOODS = [
    { tag: "anger", short: "Anger", label: "Anger or injustice", hint: "Something felt unfair" },
    { tag: "grief", short: "Grief", label: "Grief or low mood", hint: "Heavy, sad, or flat" },
    { tag: "anxious", short: "Anxious", label: "Racing, anxious thoughts", hint: "Hard to slow down" },
    { tag: "isolation", short: "Isolation", label: "Isolation or shame", hint: "Cut off or small" },
    { tag: "identity", short: "Identity", label: "Identity loss", hint: "Unsure who I am without my role" }
  ];
  var REASONS = ["Job loss", "Toxic workplace", "Burnout", "Career transition anxiety", "General stress"];
  var PHASES = ["grounding", "core", "settle", "closing"];
  var PHASE_LABEL = { grounding: "Grounding", core: "Core phrase", settle: "Slow settle", closing: "Closing" };

  var doc = document, html = doc.documentElement;
  function $(id) { return doc.getElementById(id); }
  var main = $("main"), dock = $("dock");
  $("brandName").textContent = CFG.APP_NAME;
  $("brand").setAttribute("aria-label", CFG.APP_NAME + " home");
  $("helpline").textContent = CFG.HELPLINE_PLACEHOLDER;
  doc.title = CFG.APP_NAME + "";

  // ---------- storage (local only) ----------
  function load() {
    try {
      var d = JSON.parse(localStorage.getItem(CFG.STORAGE_KEY));
      if (d && Array.isArray(d.history) && d.profile) {
        if (!Array.isArray(d.profile.reasons)) d.profile.reasons = [];
        if (!Array.isArray(d.profile.constraints)) d.profile.constraints = [];
        return d;
      }
    } catch (e) { /* fall through */ }
    return { profile: { onboarded: false, reasons: [], constraints: [] }, history: [] };
  }
  var storageOK = true;
  try { localStorage.setItem(CFG.STORAGE_KEY + ".probe", "1"); localStorage.removeItem(CFG.STORAGE_KEY + ".probe"); }
  catch (e) { storageOK = false; }
  var store = load();
  function save() { try { localStorage.setItem(CFG.STORAGE_KEY, JSON.stringify(store)); } catch (e) { storageOK = false; } }

  // ---------- tiny DOM helper (text only; no innerHTML) ----------
  function h(tag, attrs) {
    var el = doc.createElement(tag);
    for (var k in (attrs || {})) {
      if (k === "class") el.className = attrs[k];
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] === true) el.setAttribute(k, "");
      else if (attrs[k] !== false && attrs[k] != null) el.setAttribute(k, attrs[k]);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i]; if (c == null || c === false) continue;
      el.appendChild(typeof c === "string" ? doc.createTextNode(c) : c);
    }
    return el;
  }
  function css(el, props) { for (var k in props) el.style.setProperty(k, props[k]); return el; }
  function icon(d) {
    return M.s("svg", { class: "ico", viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" }, M.s("path", { d: d }));
  }
  var ICON = {
    next: "M5 12h13M13 6.5l5.5 5.5-5.5 5.5", back: "M19 12H6M11 6.5L5.5 12l5.5 5.5",
    play: "M8 5.500v13l11-6.500Z", pause: "M8.500 5.500v13M15.500 5.500v13", stop: "M7 7h10v10H7Z"
  };
  function btn(label, fn, cls, ico) {
    var b = h("button", { type: "button", class: "btn " + (cls || "btn--primary"), onclick: fn });
    if (ico === "back") b.appendChild(icon(ICON.back));
    b.appendChild(h("span", {}, label));
    if (ico && ico !== "back") b.appendChild(icon(ICON[ico]));
    return b;
  }

  var announcer = $("announce"), announceT = 0;
  function announce(text) { clearTimeout(announceT); announcer.textContent = ""; announceT = setTimeout(function () { announcer.textContent = text; }, 80); }

  // ---------- motion preference ----------
  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var userStill = false;
  function motionOn() { return !reduceMQ.matches && !userStill; }
  function applyMotion() {
    html.classList.toggle("still", !motionOn());
    var b = $("motionBtn");
    b.disabled = !!reduceMQ.matches;
    b.setAttribute("aria-pressed", String(!motionOn()));
    b.textContent = reduceMQ.matches ? "Motion reduced by your device setting" : userStill ? "Resume background motion" : "Pause background motion";
    Art.setMotion(motionOn());
    doc.dispatchEvent(new Event("taal:motion"));
  }

  // ---------- screen switching ----------
  var timers = [], cleanups = [], current = { name: "", back: null }, activeSession = null;
  function clearTimers() {
    timers.forEach(function (t) { clearInterval(t); clearTimeout(t); }); timers = [];
    cleanups.forEach(function (fn) { fn(); }); cleanups = [];
    activeSession = null; stopSpeech();
  }
  function deepState() { return !!(window.history.state && window.history.state.taalDeep); }
  function pushDeep() { try { if (!deepState()) window.history.pushState({ taalDeep: 1 }, ""); } catch (e) { /* history is optional */ } }

  // opts: mood, phase, nav (dock item), back (function for the device back button)
  function show(name, nodes, opts) {
    opts = opts || {};
    var first = !current.name;
    clearTimers();
    current = { name: name, back: opts.back || null };
    Art.setMood(opts.mood || "dusk"); Art.setPhase(opts.phase || "idle"); Art.setHushed(false); Sound.hold(false);
    var screen = h("div", { class: "screen screen--" + name });
    if (!storageOK && name !== "session") screen.appendChild(h("p", { class: "panel panel--error", role: "alert" },
      "This browser is blocking storage, so your answers and progress will not be kept after you close this page."));
    nodes.forEach(function (n) { if (n) screen.appendChild(n); });
    Array.prototype.forEach.call(screen.querySelectorAll(".rise"), function (el, i) { el.style.setProperty("--i", Math.min(i, 14)); });
    function swap() {
      main.replaceChildren(screen);
      doc.body.setAttribute("data-screen", name);
      var withDock = !!(opts.nav && store.profile.onboarded);
      dock.hidden = !withDock; doc.body.classList.toggle("has-dock", withDock);
      Array.prototype.forEach.call(dock.querySelectorAll("button"), function (b) {
        if (b.getAttribute("data-nav") === opts.nav) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
      });
      window.scrollTo(0, 0);
      if (!first) {
        var head = screen.querySelector("h1");
        if (head) { head.setAttribute("tabindex", "-1"); head.focus({ preventScroll: true }); } else main.focus({ preventScroll: true });
      }
    }
    if (!first && motionOn() && doc.startViewTransition) {
      var vt = doc.startViewTransition(swap), quiet = function () {};
      vt.ready.catch(quiet); vt.finished.catch(quiet); vt.updateCallbackDone.catch(quiet);
    } else swap();
    if (current.back) pushDeep();
  }

  // ---------- speech (with text fallback: cue is always shown on screen) ----------
  var speechOK = "speechSynthesis" in window && typeof window.SpeechSynthesisUtterance === "function";
  var speechToken = 0, utterance = null, onSpeechFail = null;
  function stopSpeech() { speechToken++; Sound.duck(false); if (speechOK) try { speechSynthesis.cancel(); } catch (e) { /* ignore */ } }
  function speak(text) {
    if (!speechOK) return;
    try {
      speechSynthesis.cancel();
      var token = ++speechToken;
      utterance = new SpeechSynthesisUtterance(text); utterance.rate = 0.9; utterance.lang = "en-IN";
      utterance.onend = function () { if (token === speechToken) Sound.duck(false); };
      utterance.onerror = function (ev) {
        if (token !== speechToken) return;
        Sound.duck(false);
        if (ev.error !== "canceled" && ev.error !== "interrupted" && onSpeechFail) onSpeechFail();
      };
      Sound.duck(true, Math.min(22000, 1500 + text.length * 90)); // timed fallback if no end event arrives
      speechSynthesis.speak(utterance);
    } catch (e) { Sound.duck(false); /* ignore: text is still on screen */ }
  }

  // ---------- ambient sound control ----------
  var soundBtn = $("soundBtn");
  function syncSound() {
    var v = Sound.isOn();
    soundBtn.setAttribute("aria-pressed", String(v)); soundBtn.title = "Ambient sound: " + (v ? "on" : "off");
    Array.prototype.forEach.call(doc.querySelectorAll("input[data-sound]"), function (i) { i.checked = v; });
  }
  function setSound(v) { Sound.set(v); if (activeSession) Sound.hold(activeSession.isPaused()); syncSound(); announce("Ambient sound " + (Sound.isOn() ? "on" : "off")); }

  // ---------- shared pieces ----------
  var session = {}; // transient: mood tag, before score, routine, etc.
  function goHome() { if (store.profile.onboarded) home(); else welcome(); }
  function moodOf(tag) { return MOODS.filter(function (m) { return m.tag === tag; })[0]; }
  function steps(n) {
    var names = ["Breath", "Reasons", "Comfort"];
    return h("ol", { class: "steps rise", "aria-label": "Setup, step " + (n + 1) + " of 3" }, h("li", { class: stepCls(0, n), "aria-current": n === 0 ? "step" : null }, h("i", {}), names[0]),
      h("li", { class: stepCls(1, n), "aria-current": n === 1 ? "step" : null }, h("i", {}), names[1]),
      h("li", { class: stepCls(2, n), "aria-current": n === 2 ? "step" : null }, h("i", {}), names[2]));
  }
  function stepCls(i, n) { return i < n ? "done" : i === n ? "now" : ""; }
  // A checkbox or radio presented as a large card; the real input stays in the page.
  function option(type, name, value, label, hint, opts) {
    opts = opts || {};
    var id = opts.id || name + "-" + value.replace(/\W+/g, "-");
    var inp = h("input", { type: type, id: id, value: value, name: name, checked: !!opts.checked, disabled: !!opts.disabled, onchange: opts.onchange, "data-sound": opts.sound || null, class: opts.switch ? "switch" : null });
    return h("label", { class: "opt " + (opts.cls || ""), for: id }, opts.art || null,
      h("span", { class: "opt__text" }, h("span", { class: "opt__label" }, label), hint ? h("small", {}, hint) : null), inp);
  }

  // ---------- screens ----------
  function welcome() {
    show("welcome", [
      h("div", { class: "hero rise" }, M.orb({ seed: "welcome", className: "orb--draw" })),
      h("div", { class: "copy" },
        h("h1", { class: "display rise" }, "Move through a hard moment."),
        h("div", { class: "rise" }, M.divider()),
        h("p", { class: "lead rise" }, "A short, voice-guided movement session inspired by Indian dance, matched to how you feel. You check in before and after, so you can see what helps you."),
        h("div", { class: "panel panel--notice rise" },
          h("p", {}, h("strong", {}, "This is not therapy."), " If you are in crisis, please contact local emergency services or a crisis line."),
          h("p", { class: "small" }, "This is an early version with a small library of routines.")),
        h("p", { class: "small rise center" }, "Your answers stay on this device only. No account, no tracking, no external requests."),
        h("div", { class: "actions rise" },
          btn("Begin", breathScreen, "btn--primary", "next"),
          btn("Crisis resources", crisis, "btn--quiet")))
    ]);
  }

  function breathScreen() {
    var label = h("span", { class: "breath__word" }, "In");
    var dots = [0, 1, 2, 3].map(function () { return h("i", {}); });
    dots[0].className = "on";
    var stage = h("div", { class: "breath rise" + (FAST ? " breath--fast" : "") },
      h("div", { class: "breath__ring", "aria-hidden": "true" }),
      M.orb({ seed: "breath", beads: false, className: "orb--breath" }),
      h("div", { class: "breath__label", "aria-hidden": "true" }, label, h("span", { class: "breath__count" }, dots[0], dots[1], dots[2], dots[3])));
    var status = h("p", { class: "lead center rise", role: "status" }, "Follow the circle. In through the nose, out slowly.");
    var next = btn("Continue", reasonsScreen, "btn--primary", "next"); next.disabled = true;
    var t = 0, total = FAST ? 2 : 15;
    show("breath", [steps(0), h("h1", { class: "rise center" }, "First, one breath."), stage, status,
      h("div", { class: "actions rise" }, next, btn("Skip", reasonsScreen, "btn--ghost"), btn("Back", welcome, "btn--quiet", "back"))],
      { back: welcome });
    stage.style.setProperty("--p", "0");
    timers.push(setInterval(function () {
      t++; label.textContent = (t % 8 < 4) ? "In" : "Out";
      dots.forEach(function (d, i) { d.className = i <= t % 4 ? "on" : ""; });
      stage.style.setProperty("--p", String(Math.min(1, t / total)));
      if (t === total) { next.disabled = false; stage.classList.add("is-done"); status.textContent = "Well done. Continue when ready."; }
    }, FAST ? 100 : 1000));
  }

  function checkedValues(root, name) {
    return Array.prototype.map.call(root.querySelectorAll("input[name=" + name + "]:checked"), function (i) { return i.value; });
  }

  function reasonsScreen() {
    var fs = h("fieldset", { class: "opts opts--chips rise" }, h("legend", {}, "Choose any that apply (optional)"));
    REASONS.forEach(function (r) { fs.appendChild(option("checkbox", "reason", r, r, null, { checked: store.profile.reasons.indexOf(r) >= 0 })); });
    function keep() { store.profile.reasons = checkedValues(fs, "reason"); }
    show("reasons", [steps(1), h("div", { class: "motif rise" }, M.orb({ seed: "reasons", beads: false })),
      h("h1", { class: "rise" }, "What brings you here?"), fs,
      h("div", { class: "actions rise" },
        btn("Continue", function () { keep(); save(); constraintsScreen(); }, "btn--primary", "next"),
        btn("Back", function () { keep(); breathScreen(); }, "btn--quiet", "back"))],
      { back: breathScreen });
  }

  function constraintsScreen() {
    var items = [
      { value: "injury", label: "I have an injury or pain", hint: "Skip anything that hurts. You can just listen and breathe." },
      { value: "mobility", label: "I have limited mobility", hint: "Cues will favour seated options where available." },
      { value: "seated", label: "I would rather stay seated", hint: "Seated versions of cues where the routine has them." }];
    var fs = h("fieldset", { class: "opts rise" }, h("legend", {}, "Anything we should know? (optional)"));
    items.forEach(function (it) { fs.appendChild(option("checkbox", "cons", it.value, it.label, it.hint, { checked: store.profile.constraints.indexOf(it.value) >= 0 })); });
    function keep() { store.profile.constraints = checkedValues(fs, "cons"); }
    show("constraints", [steps(2), h("h1", { class: "rise" }, "Your body, your pace."),
      h("p", { class: "panel panel--notice rise" }, "All movements here are gentle and low-impact. Stop any time, and only move as much as feels comfortable. Stay near a wall or chair if you are standing."),
      fs,
      h("div", { class: "actions rise" },
        btn("Finish setup", function () { keep(); store.profile.onboarded = true; save(); home(); }, "btn--primary", "next"),
        btn("Back", function () { keep(); reasonsScreen(); }, "btn--quiet", "back"))],
      { back: reasonsScreen });
  }

  // The path through the session lengths (3, 5, 7, 10 minutes).
  function tierPath(n) {
    var tier = E.durationTier(n), nx = E.nextTier(n);
    var all = [3, 5, 7, 10], idx = all.indexOf(tier);
    var frac = nx ? (idx + (n - nx.from) / (nx.at - nx.from)) / 3 : 1;
    var list = h("ol", { class: "path__stops" });
    all.forEach(function (m, i) {
      list.appendChild(h("li", { class: i < idx ? "done" : i === idx ? "now" : "ahead" }, h("i", { "aria-hidden": "true" }),
        h("span", {}, m + " min"), h("span", { class: "sr-only" }, i < idx ? ", open" : i === idx ? ", your level now" : ", not open yet")));
    });
    return h("section", { class: "path panel rise", "aria-label": "Session lengths" },
      css(h("div", { class: "path__line", "aria-hidden": "true" }, h("i", {})), { "--frac": frac.toFixed(3) }), list,
      h("p", { class: "small" }, nx ? nx.remaining + (nx.remaining === 1 ? " more session" : " more sessions") + " until " + nx.minutes + "-minute sessions open." : "10 minutes is the longest session length."));
  }

  function home() {
    var n = store.history.length, hour = new Date().getHours();
    var greet = hour < 5 ? "Late night" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
    show("home", [
      h("div", { class: "hero rise" }, M.orb({ seed: "home", className: "orb--draw" })),
      h("div", { class: "copy" },
        h("p", { class: "eyebrow rise" }, greet),
        h("h1", { class: "display rise" }, "How are you today?"),
        h("p", { class: "lead rise" }, "Sessions completed: " + n + ". Your next session is " + E.durationTier(n) + " minutes. A missed day never resets your progress."),
        h("div", { class: "actions rise" }, btn("Start a check-in", function () { checkin(); }, "btn--primary", "next")),
        tierPath(n),
        h("div", { class: "actions actions--pair rise" },
          btn("My progress", progress, "btn--ghost"),
          btn("Crisis resources", crisis, "btn--ghost")),
        h("p", { class: "small rise" }, "Early version: " + ROUTINES.length + " routines across " + MOODS.length + " mood types (2 each). A real version would need 4 or more per type."))
    ], { nav: "today" });
  }

  function scoreInput(id, value, labelText) {
    var bloom = M.moodBloom(value, motionOn);
    var num = h("span", { class: "score__num" }, String(value));
    var out = h("output", { for: id, class: "score__out" }, num, h("span", { class: "score__of" }, "of 10"));
    var r = h("input", { type: "range", id: id, class: "slider", min: "0", max: "10", step: "1", value: String(value),
      "aria-valuetext": value + " out of 10", oninput: function () {
        num.textContent = r.value; r.setAttribute("aria-valuetext", r.value + " out of 10");
        r.style.setProperty("--fill", String(r.value / 10)); bloom.set(Number(r.value));
      } });
    r.style.setProperty("--fill", String(value / 10));
    var wrap = h("div", { class: "score panel rise" },
      h("label", { for: id, class: "score__label" }, labelText),
      h("div", { class: "score__art" }, bloom.el, out), r,
      h("div", { class: "score__scale", "aria-hidden": "true" }, h("span", {}, "0 very distressed"), h("span", {}, "10 calm and okay")));
    return { wrap: wrap, input: r, destroy: bloom.destroy };
  }

  // restore: true when coming back from the preview, so choices are kept.
  function checkin(restore) {
    var keep = restore === true && session.tag;
    var sc = scoreInput("before", keep ? session.before : 5, "How are you feeling right now?"), chosen = keep ? session.tag : null;
    var hint = h("p", { class: "small center", id: "goHint" }, chosen ? "Ready when you are." : "Choose what fits to continue.");
    var go = btn("Find my routine", function () {
      session.tag = chosen; session.before = Number(sc.input.value); preview();
    }, "btn--primary", "next");
    go.disabled = !chosen; go.setAttribute("aria-describedby", "goHint");
    var fs = h("fieldset", { class: "opts opts--moods" }, h("legend", { class: "rise" }, "Which fits best right now?"));
    MOODS.forEach(function (m) {
      fs.appendChild(option("radio", "mood", m.tag, m.label, m.hint, {
        id: "m-" + m.tag, checked: chosen === m.tag, cls: "opt--mood opt--" + m.tag + " rise",
        art: h("span", { class: "opt__art" }, M.glyph(m.tag)),
        onchange: function () { chosen = m.tag; session.tag = m.tag; go.disabled = false; hint.textContent = "Ready when you are."; Art.setMood(m.tag); }
      }));
    });
    var low = h("p", { class: "panel panel--aside small rise" }, "If it feels like more than stress, ", h("button", { type: "button", class: "link", onclick: crisis }, "see support resources"), ".");
    show("checkin", [
      h("h1", { class: "rise" }, "Check in"),
      h("div", { class: "split" },
        h("div", { class: "split__a" }, sc.wrap),
        h("div", { class: "split__b" }, fs, low, h("div", { class: "actions actions--sticky" }, hint, go)))
    ], { nav: "checkin", back: home, mood: chosen });
    cleanups.push(sc.destroy);
  }

  function fmt(s) { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

  function preview() {
    var pick = E.pickRoutine(session.tag, ROUTINES, store.history, { window: CFG.NO_REPEAT_WINDOW });
    var n = store.history.length, durs = E.unlockedDurations(n);
    var r = pick.routine; session.routine = r;
    var mood = moodOf(session.tag);
    var seatedDefault = store.profile.constraints.indexOf("seated") >= 0 || store.profile.constraints.indexOf("mobility") >= 0;
    var shape = h("div", { class: "shape" });
    function drawShape(minutes) {
      var tl = E.buildTimeline(r, minutes * 60);
      var bar = h("div", { class: "shape__bar", "aria-hidden": "true" }), list = h("ul", { class: "shape__list" });
      tl.phases.forEach(function (p) {
        bar.appendChild(css(h("i", { class: "ph-" + p.name }), { "flex-grow": String(p.end - p.start) }));
        list.appendChild(h("li", { class: "ph-" + p.name }, h("i", { "aria-hidden": "true" }), h("span", {}, PHASE_LABEL[p.name]), h("b", {}, fmt(p.end - p.start))));
      });
      shape.replaceChildren(h("h2", { class: "label" }, "Shape of this session"), bar, list);
    }
    var lengths = h("fieldset", { class: "seg rise" }, h("legend", {}, "Length"));
    var row = h("div", { class: "seg__row" });
    durs.forEach(function (d) {
      var top = d === durs[durs.length - 1], id = "dur-" + d;
      row.appendChild(h("label", { class: "seg__item", for: id },
        h("input", { type: "radio", name: "dur", id: id, value: String(d), checked: top, onchange: function () { drawShape(d); } }),
        h("span", { class: "seg__face" }, h("span", { class: "seg__big" }, d + " minutes"), h("small", {}, top ? "your level" : "shorter"))));
    });
    lengths.appendChild(row);
    drawShape(durs[durs.length - 1]);

    var seated = option("checkbox", "seated", "seated", "Seated versions where available", null, { id: "seated", checked: seatedDefault, switch: true });
    var voice = option("checkbox", "voice", "voice", speechOK ? "Speak the cues aloud" : "Voice not available in this browser: cues will show as text", null,
      { id: "voice", checked: speechOK, disabled: !speechOK, switch: true });
    var ambient = Sound.supported ? option("checkbox", "ambient", "ambient", "Soft ambient drone", "Optional background sound, lowered while a cue is spoken.",
      { id: "ambient", checked: Sound.isOn(), sound: "1", switch: true, onchange: function (e) { setSound(e.target.checked); } }) : null;

    show("preview", [
      h("div", { class: "split" },
        h("div", { class: "split__a" },
          h("div", { class: "hero hero--routine rise" }, M.orb({ seed: r.id, className: "orb--draw" }), h("span", { class: "hero__glyph" }, M.glyph(session.tag))),
          h("p", { class: "eyebrow center rise" }, mood.label),
          h("h1", { class: "display center rise" }, r.title),
          h("p", { class: "panel panel--draft rise" }, "DRAFT routine text, awaiting review by a trained Kathak dancer. Movement mapping is design logic being tested, not a proven method.")),
        h("div", { class: "split__b" },
          r.adapted ? h("div", { class: "panel panel--notice rise" }, h("p", {}, h("strong", {}, "Adapted version."), " Isolation is usually eased with group movement, which a solo audio session cannot offer. This is an \"imagine a circle\" version: you move alone and picture others moving with you.")) : null,
          store.profile.constraints.indexOf("injury") >= 0 ? h("p", { class: "panel panel--notice rise" }, "You mentioned an injury or pain. Skip any movement that hurts, or just listen and breathe.") : null,
          lengths,
          h("div", { class: "panel rise" }, shape),
          h("div", { class: "opts opts--switches rise" }, seated, voice, ambient),
          h("p", { class: "small rise" }, "Chosen because it was not one of your last " + CFG.NO_REPEAT_WINDOW + " " + mood.label.toLowerCase() + " sessions; picked from " + pick.eligibleCount + " eligible."),
          h("div", { class: "actions rise" },
            btn("Start", function () {
              var d = main.querySelector("input[name=dur]:checked");
              startSession(Number(d.value), $("seated").checked, $("voice").checked);
            }, "btn--primary", "play"),
            btn("Back", function () { checkin(true); }, "btn--quiet", "back"))))
    ], { nav: "checkin", mood: session.tag, back: function () { checkin(true); } });
  }

  function startSession(minutes, seated, voiceOn) {
    var total = minutes * 60, tl = E.buildTimeline(session.routine, total, { seated: seated });
    var elapsed = 0, next = 0, paused = false, last = performance.now(), currentText = "", ended = false, phaseName = "grounding";
    var phase = h("p", { class: "phase" }, PHASE_LABEL.grounding), cue = h("p", { class: "cue", "aria-live": "polite", "aria-atomic": "true" });
    var clockEl = h("span", { class: "timer__num" }, fmt(total));
    var time = h("p", { class: "timer" }, clockEl, " ", h("span", { class: "timer__word" }, "left"));
    var dial = M.dial();
    var bar = h("div", { class: "ring", role: "progressbar", "aria-label": "Session progress", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": "0" },
      dial.el, M.orb({ seed: session.routine.id, beads: false, className: "orb--session" }));
    var segs = tl.phases.map(function (p) { return css(h("li", {}, h("i", {})), { "flex-grow": String(p.end - p.start) }); });
    var strip = h("ol", { class: "strip", "aria-hidden": "true" }, segs[0], segs[1], segs[2], segs[3]);

    var pauseLabel = h("span", {}, "Pause"), pauseIco = icon(ICON.pause);
    function setPaused(v) {
      if (ended || v === paused) return;
      paused = v; pauseLabel.textContent = paused ? "Resume" : "Pause";
      pauseIco.firstChild.setAttribute("d", paused ? ICON.play : ICON.pause);
      root.classList.toggle("is-paused", paused);
      state.textContent = paused ? "Paused" : "";
      Art.setHushed(paused); Sound.hold(paused);
      if (paused) stopSpeech(); else { last = performance.now(); if (voiceOn) speak(currentText); }
      announce(paused ? "Session paused" : "Session resumed");
    }
    var pauseBtn = h("button", { type: "button", class: "btn btn--primary btn--pause", onclick: function () { setPaused(!paused); } }, pauseIco, pauseLabel);
    var endBtn = h("button", { type: "button", class: "btn btn--ghost", onclick: function () { stopSpeech(); home(); } }, icon(ICON.stop), h("span", {}, "End session"));

    var voiceNote = h("p", { class: "panel panel--error panel--compact", role: "status", hidden: true }, "The voice could not play on this device. Every cue is shown on screen.");
    var voiceRow = option("checkbox", "v2", "v2", speechOK ? "Voice on" : "Voice not available in this browser: cues show as text", null,
      { id: "v2", checked: voiceOn && speechOK, disabled: !speechOK, switch: true,
        onchange: function (e) { voiceOn = e.target.checked; if (!voiceOn) stopSpeech(); else { voiceNote.hidden = true; if (!paused) speak(currentText); } } });
    var ambientRow = Sound.supported ? option("checkbox", "ambient2", "ambient2", "Ambient", null,
      { id: "ambient2", checked: Sound.isOn(), sound: "1", switch: true, onchange: function (e) { setSound(e.target.checked); } }) : null;
    var state = h("span", { class: "ring__state", "aria-hidden": "true" });
    var stage = h("div", { class: "stage rise" }, bar, state);

    var root = h("div", { class: "player", "data-phase": "grounding" },
      h("h1", { class: "sr-only" }, "Session: " + session.routine.title),
      h("div", { class: "player__top rise" }, h("p", { class: "player__title", "aria-hidden": "true" }, session.routine.title), strip, phase),
      h("div", { class: "player__stage" }, stage, time),
      h("div", { class: "player__side" },
        h("div", { class: "cuebox rise" }, cue), voiceNote,
        h("div", { class: "controls rise" }, pauseBtn, endBtn),
        h("div", { class: "opts opts--switches opts--inline rise" }, voiceRow, ambientRow),
        h("p", { class: "small center rise" }, "Move only as far as is comfortable. Stop if anything hurts or you feel dizzy." + (FAST ? " [fast test mode]" : ""))));

    show("session", [root], { mood: session.tag, phase: "grounding", back: function () { setPaused(true); } });
    activeSession = { pause: function () { setPaused(true); }, isPaused: function () { return paused; }, ended: function () { return ended; } };
    Sound.hold(false);
    onSpeechFail = function () { voiceNote.hidden = false; };
    cleanups.push(function () { onSpeechFail = null; });

    var lastPct = -1;
    function render() {
      clockEl.textContent = fmt(total - elapsed);
      var frac = Math.min(1, elapsed / total), pct = Math.round(frac * 100);
      dial.set(frac);
      if (pct !== lastPct) {
        lastPct = pct; bar.setAttribute("aria-valuenow", String(pct));
        bar.setAttribute("aria-valuetext", pct + " percent, " + fmt(total - elapsed) + " left");
      }
      tl.phases.forEach(function (p, i) {
        var f = Math.max(0, Math.min(1, (elapsed - p.start) / Math.max(1, p.end - p.start)));
        segs[i].style.setProperty("--f", f.toFixed(4));
        segs[i].classList.toggle("now", p.name === phaseName);
      });
    }
    render();
    // Speak the first cue straight from the Start tap (some browsers require that); its text appears on the first tick.
    var spokenFirst = false;
    if (voiceOn) { currentText = tl.events[0].text; speak(currentText); spokenFirst = true; }
    timers.push(setInterval(function () {
      var now = performance.now(), dt = (now - last) / 1000 * (FAST ? CFG.FAST_FACTOR : 1); last = now;
      if (paused || ended) return;
      elapsed += dt;
      while (next < tl.events.length && tl.events[next].at <= elapsed) {
        var first = next === 0, ev = tl.events[next++]; currentText = ev.text; cue.textContent = ev.text; phase.textContent = PHASE_LABEL[ev.phase];
        cue.classList.remove("in"); void cue.offsetWidth; cue.classList.add("in");
        if (ev.phase !== phaseName) { phaseName = ev.phase; root.setAttribute("data-phase", phaseName); Art.setPhase(phaseName); }
        if (voiceOn && !(first && spokenFirst)) speak(ev.text);
      }
      render();
      if (elapsed >= total) {
        ended = true; session.minutes = minutes; pauseBtn.disabled = true;
        root.classList.add("is-complete"); stage.appendChild(M.lotus());
        Art.setPhase("complete"); Art.burst(); Sound.chime();
        timers.push(setTimeout(afterScreen, FAST ? 300 : 4000));
      }
    }, 200));
  }

  function afterScreen() {
    var sc = scoreInput("after", session.before, "Score right now"), done = false;
    var saveBtn = btn("Save", function () {
      if (done) return; done = true; saveBtn.disabled = true;
      var after = Number(sc.input.value), delta = E.computeDelta(session.before, after);
      store.history.push({ date: new Date().toISOString(), mood_tag: session.tag, routine_id: session.routine.id,
        duration: session.minutes, mood_delta: delta, mood_before: session.before, mood_after: after });
      save();
      savedScreen(session.before, after, delta);
    });
    show("after", [
      h("h1", { class: "display center rise" }, "How do you feel now?"),
      h("p", { class: "lead center rise" }, "Before, you said " + session.before + " out of 10."),
      sc.wrap,
      h("div", { class: "actions rise" }, saveBtn)
    ], { mood: session.tag, phase: "settle", back: function () { /* stay here until saved */ } });
    cleanups.push(sc.destroy);
  }

  // Two beads on a 0 to 10 thread.
  function thread(before, after) {
    var line = h("div", { class: "thread__line" });
    for (var i = 0; i <= 10; i++) line.appendChild(css(h("i", { class: "thread__tick" }), { left: i * 10 + "%" }));
    line.appendChild(h("span", { class: "thread__span" }));
    line.appendChild(h("b", { class: "thread__before" })); line.appendChild(h("b", { class: "thread__after" }));
    return css(h("div", { class: "thread panel rise", "aria-hidden": "true" }, line,
      h("div", { class: "thread__ends" }, h("span", {}, "0"), h("span", {}, "10")),
      h("div", { class: "legend" }, h("span", {}, h("i", { class: "key key--before" }), "Before " + before), h("span", {}, h("i", { class: "key key--after" }), "After " + after))),
      { "--b": String(before / 10), "--a": String(after / 10), "--lo": String(Math.min(before, after) / 10), "--len": String(Math.abs(after - before) / 10) });
  }

  function savedScreen(before, after, delta) {
    show("saved", [
      h("div", { class: "hero hero--lotus rise" }, M.lotus()),
      h("h1", { class: "display center rise" }, "Saved."),
      h("p", { class: "lead center rise" }, "Before " + before + ", after " + after + " (change " + (delta > 0 ? "+" : "") + delta + "). One session is one data point, nothing more."),
      thread(before, after),
      h("div", { class: "actions rise" }, btn("See my progress", progress, "btn--primary", "next"), btn("Home", home, "btn--ghost"))
    ], { mood: session.tag, phase: "complete", nav: "today", back: home });
    Art.burst();
  }

  function when(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "").slice(0, 10);
    var o = { day: "numeric", month: "short" };
    if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric";
    try { return d.toLocaleDateString("en-GB", o); } catch (e) { return String(iso).slice(0, 10); }
  }
  function num(v) { return typeof v === "number" && isFinite(v) ? v : null; }
  function signed(v) { return (v > 0 ? "+" : "") + v; }

  // Chart of the most recent 20 sessions. mode "scores": before and after; mode "change": the difference.
  function chart(data) {
    var plot = h("div", { class: "chart__plot" }), axis = h("div", { class: "chart__y", "aria-hidden": "true" });
    var readout = h("p", { class: "chart__readout", "aria-live": "polite" });
    var legend = h("div", { class: "legend" });
    var wrap = h("div", { class: "chart", role: "group", tabindex: "0" }, axis, plot);
    var mode = "scores", sel = data.length - 1, cols = [];
    function describe(i) {
      var d = data[i], b = num(d.mood_before), a = num(d.mood_after);
      return "Session " + (i + 1) + " of " + data.length + ", " + when(d.date) + ": " +
        (b !== null && a !== null ? "before " + b + ", after " + a + ", " : "") + "change " + (num(d.mood_delta) === null ? "not recorded" : signed(d.mood_delta)) + ".";
    }
    function select(i) {
      sel = Math.max(0, Math.min(data.length - 1, i));
      cols.forEach(function (c, j) { c.classList.toggle("sel", j === sel); });
      readout.textContent = describe(sel);
    }
    function draw() {
      cols = []; plot.replaceChildren(); wrap.setAttribute("data-mode", mode);
      var ticks = mode === "scores" ? ["10", "5", "0"] : ["+10", "0", "-10"];
      axis.replaceChildren.apply(axis, ticks.map(function (t) { return h("span", {}, t); }));
      [0, 50, 100].forEach(function (p) { plot.appendChild(css(h("i", { class: "chart__grid" + (mode === "change" && p === 50 ? " zero" : "") }), { bottom: p + "%" })); });
      data.forEach(function (d, i) {
        var col = css(h("div", { class: "col", "aria-hidden": "true" }), { "--i": String(i) });
        var b = num(d.mood_before), a = num(d.mood_after), dl = num(d.mood_delta);
        if (mode === "scores" && b !== null && a !== null) {
          col.appendChild(css(h("span", { class: "col__link " + (a >= b ? "up" : "down") }), { bottom: Math.min(a, b) * 10 + "%", height: Math.abs(a - b) * 10 + "%" }));
          col.appendChild(css(h("span", { class: "col__dot col__dot--before" }), { bottom: b * 10 + "%" }));
          col.appendChild(css(h("span", { class: "col__dot col__dot--after" }), { bottom: a * 10 + "%" }));
        } else if (mode === "change" && dl !== null) {
          var len = Math.min(10, Math.abs(dl)) * 5, up = dl >= 0;
          col.appendChild(css(h("span", { class: "col__bar " + (dl === 0 ? "flat" : up ? "up" : "down") }), { bottom: (up ? 50 : 50 - len) + "%", height: len + "%" }));
        }
        cols.push(col); plot.appendChild(col);
      });
      for (var f = data.length; f < 8; f++) plot.appendChild(h("div", { class: "col col--blank" }));
      wrap.setAttribute("aria-label", (mode === "scores" ? "Chart of scores before and after each session" : "Bar chart of mood change per session") +
        ", most recent " + data.length + (data.length === 1 ? " session" : " sessions") + ". Use left and right arrow keys to read each one. The table below has the same data.");
      function key(cls, text) { return h("span", {}, h("i", { class: "key " + cls }), text); }
      legend.replaceChildren.apply(legend, mode === "scores" ? [key("key--before", "Before (ring)"), key("key--after", "After (filled)")]
        : [key("key--up", "Above the line: higher after"), key("key--down", "Below the line: lower after")]);
      select(sel);
    }
    wrap.addEventListener("keydown", function (e) {
      var to = e.key === "ArrowLeft" ? sel - 1 : e.key === "ArrowRight" ? sel + 1 : e.key === "Home" ? 0 : e.key === "End" ? data.length - 1 : null;
      if (to !== null) { e.preventDefault(); select(to); }
    });
    function point(e) {
      var best = -1, dist = 1e9;
      cols.forEach(function (c, i) { var r = c.getBoundingClientRect(), d = Math.abs(e.clientX - (r.left + r.width / 2)); if (d < dist) { dist = d; best = i; } });
      if (best >= 0 && best !== sel) select(best);
    }
    plot.addEventListener("pointerdown", point); plot.addEventListener("pointermove", point);
    var toggle = h("fieldset", { class: "seg seg--small" }, h("legend", { class: "sr-only" }, "Chart view"));
    var row = h("div", { class: "seg__row" });
    [["scores", "Before and after"], ["change", "Change"]].forEach(function (m) {
      var id = "view-" + m[0];
      row.appendChild(h("label", { class: "seg__item", for: id },
        h("input", { type: "radio", name: "view", id: id, value: m[0], checked: m[0] === mode, onchange: function () { mode = m[0]; draw(); } }),
        h("span", { class: "seg__face" }, m[1])));
    });
    toggle.appendChild(row);
    draw();
    return h("section", { class: "panel chartcard reveal", "aria-labelledby": "chartTitle" },
      h("h2", { id: "chartTitle" }, "Session by session"), toggle, wrap, legend, readout);
  }

  function table(caption, head, rows, cls) {
    var body = h("tbody", {});
    rows.forEach(function (cells) {
      var tr = h("tr", {});
      cells.forEach(function (c, i) { tr.appendChild(h(i === 0 ? "th" : "td", i === 0 ? { scope: "row" } : {}, c)); });
      body.appendChild(tr);
    });
    var hr = h("tr", {}); head.forEach(function (t) { hr.appendChild(h("th", { scope: "col" }, t)); });
    return h("div", { class: "tablewrap", tabindex: "0", role: "region", "aria-label": caption },
      h("table", { class: cls || null }, h("caption", { class: "sr-only" }, caption), h("thead", {}, hr), body));
  }

  function progress() {
    var hist = store.history, n = hist.length, kids = [h("h1", { class: "display rise" }, "My progress")];
    if (!n) kids.push(h("div", { class: "empty" },
      h("div", { class: "rise" }, M.emptyKolam()),
      h("p", { class: "lead center rise" }, "No sessions yet. After your first one, your before and after scores appear here."),
      h("div", { class: "actions rise" }, btn("Start a check-in", function () { checkin(); }, "btn--primary", "next"))));
    else {
      var avg = hist.reduce(function (a, x) { return a + x.mood_delta; }, 0) / n;
      var colors = { dusk: Art.PALETTES.dusk.accent };
      MOODS.forEach(function (m) { colors[m.tag] = Art.PALETTES[m.tag].silk; });
      colors.anger = "#ff7a5c"; colors.grief = "#78a9ee"; colors.anxious = "#58cdb4"; colors.isolation = "#cf8fe0"; colors.identity = "#f5c451";
      var used = MOODS.filter(function (m) { return hist.some(function (x) { return x.mood_tag === m.tag; }); });
      var legend = h("ul", { class: "legend legend--list" });
      used.forEach(function (m) {
        var c = hist.filter(function (x) { return x.mood_tag === m.tag; }).length;
        legend.appendChild(h("li", {}, css(h("i", { class: "key", "aria-hidden": "true" }), { background: colors[m.tag] }), m.short + " " + c));
      });
      kids.push(h("div", { class: "overview" },
        h("figure", { class: "overview__art rise" }, M.mala(hist, colors),
          h("figcaption", { class: "small center" }, (n > 120 ? "One bead for each of your latest 120 sessions" : "One bead for each session") + ", coloured by what you checked in with."), legend),
        h("div", { class: "overview__text rise" },
          h("div", { class: "figures", "aria-hidden": "true" },
            h("div", {}, h("b", {}, String(n)), h("span", {}, n === 1 ? "session" : "sessions")),
            h("div", {}, h("b", {}, (avg > 0 ? "+" : "") + avg.toFixed(1)), h("span", {}, "average change"))),
          h("p", { class: "lead" }, n + (n === 1 ? " session" : " sessions") + ". Average change in score: " + avg.toFixed(1) + ". Positive means you rated yourself higher afterwards."))));
      kids.push(chart(hist.slice(-20)));
      var rows = {}; hist.forEach(function (x) { (rows[x.routine_id] = rows[x.routine_id] || []).push(x.mood_delta); });
      var byRoutine = Object.keys(rows).map(function (id) {
        var a = rows[id], r = ROUTINES.filter(function (x) { return x.id === id; })[0];
        return [r ? r.title : id, String(a.length), (a.reduce(function (p, c) { return p + c; }, 0) / a.length).toFixed(1)];
      });
      kids.push(h("section", { class: "panel reveal" }, h("h2", {}, "Average change by routine"),
        table("Average change by routine", ["Routine", "Times", "Avg change"], byRoutine),
        h("p", { class: "small" }, "Once every routine for a mood type has been tried, the app prefers those with a better average change, after skipping recent repeats. With few sessions this is noisy.")));
      var recent = hist.slice(-20).reverse().map(function (x) {
        var m = moodOf(x.mood_tag);
        return [when(x.date), m ? m.short : String(x.mood_tag), String(x.duration), num(x.mood_before) === null ? "-" : String(x.mood_before),
          num(x.mood_after) === null ? "-" : String(x.mood_after), num(x.mood_delta) === null ? "-" : signed(x.mood_delta)];
      });
      kids.push(h("section", { class: "panel reveal" }, h("h2", {}, "Recent sessions"),
        table("Recent sessions", ["Date", "Mood", "Min", "Before", "After", "Change"], recent, "table--wide")));
    }
    kids.push(h("div", { class: "datazone reveal" },
      h("p", { class: "small center" }, "All of this is stored only in this browser on this device."),
      h("div", { class: "actions actions--pair" },
        btn("Home", home, "btn--ghost"),
        btn("Reset my data", askReset, "btn--quiet btn--warn"))));
    show("progress", kids, { nav: "progress", back: home });
  }

  // ---------- dialogs ----------
  var crisisDlg = $("crisisDlg"), resetDlg = $("resetDlg"), returnTo = null;
  function openDlg(d, focusEl) {
    returnTo = doc.activeElement;
    if (!d.open) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); }
    html.classList.add("has-dialog");
    focusEl.focus({ preventScroll: true }); d.scrollTop = 0;
  }
  function closeDlg(d) { if (typeof d.close === "function") d.close(); else { d.removeAttribute("open"); closed(); } }
  function closed() {
    html.classList.remove("has-dialog");
    if (returnTo && returnTo.isConnected && returnTo !== doc.body) returnTo.focus({ preventScroll: true });
  }
  crisisDlg.addEventListener("close", closed); resetDlg.addEventListener("close", closed);

  // Opens over the current screen, so "Back" returns exactly where you were. A running session is paused.
  function crisis() {
    var inSession = !!(activeSession && !activeSession.ended());
    if (inSession) activeSession.pause();
    $("crisisPaused").hidden = !inSession;
    openDlg(crisisDlg, $("crisisTitle"));
  }
  function askReset() { openDlg(resetDlg, $("resetKeep")); }

  $("crisisBack").addEventListener("click", function () { closeDlg(crisisDlg); });
  $("resetKeep").addEventListener("click", function () { closeDlg(resetDlg); });
  $("resetYes").addEventListener("click", function () {
    returnTo = null; closeDlg(resetDlg);
    try { localStorage.removeItem(CFG.STORAGE_KEY); } catch (e) { /* ignore */ }
    store = load(); session = {}; welcome(); announce("Your data was deleted.");
  });

  // ---------- chrome ----------
  $("crisisLink").addEventListener("click", crisis);
  $("helpBtn").addEventListener("click", crisis);
  $("brand").addEventListener("click", goHome);
  Array.prototype.forEach.call(dock.querySelectorAll("button"), function (b) {
    b.addEventListener("click", function () {
      var to = b.getAttribute("data-nav");
      if (to === "today") home(); else if (to === "checkin") checkin(); else progress();
    });
  });
  doc.querySelector(".skip").addEventListener("click", function (e) { e.preventDefault(); main.focus(); });
  if (Sound.supported) soundBtn.addEventListener("click", function () { setSound(!Sound.isOn()); }); else soundBtn.hidden = true;
  $("motionBtn").addEventListener("click", function () { userStill = !userStill; applyMotion(); });
  if (reduceMQ.addEventListener) reduceMQ.addEventListener("change", applyMotion);
  // Device back button: step back inside the app instead of leaving it.
  window.addEventListener("popstate", function () {
    if (deepState()) return;
    if (crisisDlg.open || resetDlg.open) { closeDlg(crisisDlg.open ? crisisDlg : resetDlg); if (current.back) pushDeep(); return; }
    if (current.back) { current.back(); if (current.back) pushDeep(); }
    else window.history.back();
  });
  doc.addEventListener("visibilitychange", function () { html.classList.toggle("tab-hidden", doc.hidden); });
  window.addEventListener("pagehide", stopSpeech);

  if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
  Art.init($("sky"), $("motes"));
  applyMotion(); syncSound();
  goHome();
})();
