const test = require("node:test"); const assert = require("node:assert/strict");
const E = require("../app/engine.js"); const ROUTINES = require("../app/routines.js");
const mk = (id, tag) => ({ id, mood_tag: tag });
const h = (tag, id, d) => ({ mood_tag: tag, routine_id: id, mood_delta: d });
const first = () => 0;

test("length tiers", () => {
  const cases = [[0,3],[1,3],[3,3],[4,5],[7,5],[8,7],[14,7],[15,10],[40,10]];
  for (const [n, m] of cases) assert.equal(E.durationTier(n), m, "n=" + n);
  assert.deepEqual(E.unlockedDurations(9), [3,5,7]);
});
test("next tier: sessions remaining agrees with durationTier, null at the longest", () => {
  assert.deepEqual(E.nextTier(0), { minutes: 5, at: 4, remaining: 4, from: 0 });
  assert.deepEqual(E.nextTier(9), { minutes: 10, at: 15, remaining: 6, from: 8 });
  for (let n = 0; n < 15; n++) {
    const t = E.nextTier(n);
    assert.equal(E.durationTier(n + t.remaining), t.minutes, "n=" + n);
    assert.notEqual(E.durationTier(n + t.remaining - 1), t.minutes, "n=" + n);
  }
  assert.equal(E.nextTier(15), null); assert.equal(E.nextTier(99), null);
});
test("no-repeat: last 2 same-tag routines excluded", () => {
  const pool = ["a","b","c","d"].map(i => mk(i, "x"));
  const hist = [h("x","a",1), h("x","b",1)];
  for (let i = 0; i < 50; i++) {
    const r = E.pickRoutine("x", pool, hist, { rng: Math.random }).routine.id;
    assert.ok(r === "c" || r === "d");
  }
});
test("no-repeat is per mood tag (other tags' history ignored)", () => {
  const pool = [mk("a","x"), mk("b","x"), mk("c","x")];
  const hist = [h("y","a",1), h("y","b",1)];
  const ids = new Set(); for (let i=0;i<100;i++) ids.add(E.pickRoutine("x", pool, hist).routine.id);
  assert.equal(ids.size, 3);
});
test("small library (2 routines): window shrinks, never repeats immediately", () => {
  const pool = [mk("a","x"), mk("b","x")];
  const r = E.pickRoutine("x", pool, [h("x","a",2), h("x","b",2), h("x","a",2)]);
  assert.equal(r.routine.id, "b");
  assert.equal(E.pickRoutine("x", pool, [h("x","b",5)]).routine.id, "a");
});
test("single routine in pool still returned", () => {
  assert.equal(E.pickRoutine("x", [mk("a","x")], [h("x","a",1)]).routine.id, "a");
});
test("unknown tag returns null", () => assert.equal(E.pickRoutine("zz", [mk("a","x")], []), null));
test("untried routine preferred over tried one", () => {
  const pool = [mk("a","x"), mk("b","x"), mk("c","x"), mk("d","x")];
  const hist = [h("x","a",9), h("x","b",9), h("x","c",1)]; // window 2 excludes b,c; eligible: a (tried), d (untried)
  assert.equal(E.pickRoutine("x", pool, hist, { rng: first }).routine.id, "d");
});
test("higher average mood_delta preferred (all tried, none recent)", () => {
  const pool = ["a","b","c","d","e"].map(i => mk(i, "x"));
  const hist = [h("x","a",1), h("x","b",4), h("x","c",-1), h("x","d",2), h("x","e",0)];
  // recent window excludes d,e -> eligible a(1), b(4), c(-1) -> b
  assert.equal(E.pickRoutine("x", pool, hist).routine.id, "b");
});
test("average uses all history, not just last", () => {
  const pool = ["a","b","c","d"].map(i => mk(i, "x"));
  const hist = [h("x","a",5), h("x","a",-5), h("x","b",1), h("x","c",1), h("x","d",1)];
  // recent: c,d. eligible a (avg 0), b (avg 1) -> b
  assert.equal(E.pickRoutine("x", pool, hist).routine.id, "b");
});
test("tie on delta -> least recently used", () => {
  const pool = ["a","b","c","d"].map(i => mk(i, "x"));
  const hist = [h("x","a",2), h("x","b",2), h("x","c",5), h("x","d",5)];
  // recent c,d excluded; a,b tie at 2; a older -> a
  assert.equal(E.pickRoutine("x", pool, hist).routine.id, "a");
});
test("full tie -> random among tied (both reachable, injected rng)", () => {
  const pool = ["a","b","c"].map(i => mk(i, "x"));
  assert.equal(E.pickRoutine("x", pool, [], { rng: () => 0 }).routine.id, "a");
  assert.equal(E.pickRoutine("x", pool, [], { rng: () => 0.99 }).routine.id, "c");
  assert.equal(E.pickRoutine("x", pool, [], { rng: () => 0 }).tiedCount, 3);
});
test("mood_delta = after - before", () => { assert.equal(E.computeDelta(3, 7), 4); assert.equal(E.computeDelta(6, 4), -2); });

test("timeline: phases 10/60/20/10, events sorted and inside the session", () => {
  const r = ROUTINES.find(x => x.id === "anger-tatkar");
  for (const total of [180, 300, 420, 600]) {
    const t = E.buildTimeline(r, total);
    assert.deepEqual(t.phases.map(p => p.name), ["grounding","core","settle","closing"]);
    assert.equal(t.phases[0].end, Math.round(total * 0.1)); assert.equal(t.phases[1].end, Math.round(total * 0.7));
    assert.equal(t.events[0].at, 0);
    for (let i = 1; i < t.events.length; i++) assert.ok(t.events[i].at >= t.events[i-1].at);
    assert.ok(t.events.every(e => e.at >= 0 && e.at < total));
    assert.equal(t.events[t.events.length-1].phase, "closing");
  }
});
test("timeline: longer session = more core cues, repeats flagged; seated variant used", () => {
  const r = ROUTINES.find(x => x.id === "anger-tatkar");
  const core = s => E.buildTimeline(r, s).events.filter(e => e.phase === "core");
  assert.ok(core(600).length > core(180).length);
  assert.ok(core(600).some(e => e.text.startsWith("Once more.")));
  assert.match(E.buildTimeline(r, 180, { seated: true }).events.find(e => e.phase === "core").text, /heel/);
});
test("library: >=2 routines per tag, all DRAFT, unique ids, all phases non-empty", () => {
  const tags = ["anger","grief","anxious","isolation","identity"]; const ids = new Set();
  for (const t of tags) assert.ok(ROUTINES.filter(r => r.mood_tag === t).length >= 2, t);
  for (const r of ROUTINES) { assert.ok(!ids.has(r.id)); ids.add(r.id); assert.equal(r.status, "DRAFT");
    for (const p of ["grounding","core","settle"]) assert.ok(r[p].length > 0); assert.ok(r.closing); }
});
test("simulated 12 sessions: 2-routine library alternates, never repeats back-to-back", () => {
  const tag = "anger"; const hist = []; const deltas = { "anger-tatkar": 4, "anger-chakkar": 1 }; const seq = [];
  for (let i = 0; i < 12; i++) { const r = E.pickRoutine(tag, ROUTINES, hist).routine; seq.push(r.id); hist.push(h(tag, r.id, deltas[r.id])); }
  for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i-1]); // 2-routine library: alternates
});
