// Living backdrop: a dusk sky with flowing silk, hills and water (WebGL), plus drifting
// petals and stars (2D canvas). Decorative only. Falls back to CSS + 2D canvas without WebGL.
// One animation loop, capped at ~30fps, stopped when the tab is hidden or motion is off.
(function (root) {
  "use strict";

  // Sky palettes. top/mid/low = sky from zenith to horizon, glow = light, silk = fabric.
  var PALETTES = {
    dusk:      { top: "#0a0820", mid: "#251447", low: "#6d2a5c", glow: "#f2a766", silk: "#c4527a", accent: "#f3cd8b" },
    anger:     { top: "#100718", mid: "#34102f", low: "#7e2630", glow: "#ff8d58", silk: "#d4493f", accent: "#ffc08f" },
    grief:     { top: "#050c1a", mid: "#0f2443", low: "#294d70", glow: "#a5cdee", silk: "#4f7fc0", accent: "#b9dcf5" },
    anxious:   { top: "#041014", mid: "#0b2c34", low: "#17575a", glow: "#a6e6c8", silk: "#2f9c93", accent: "#aeead2" },
    isolation: { top: "#0e0920", mid: "#2b1648", low: "#66336a", glow: "#f6b4bd", silk: "#a85fb0", accent: "#f7c3cc" },
    identity:  { top: "#120a22", mid: "#34143c", low: "#7a3f34", glow: "#f6c862", silk: "#c0568a", accent: "#f8d483" }
  };
  // How lively the scene is in each part of the flow.
  var PHASES = {
    idle:      { energy: 0.55, stars: 0.55, moon: 0.0 },
    grounding: { energy: 0.30, stars: 0.35, moon: 0.0 },
    core:      { energy: 1.00, stars: 0.60, moon: 0.1 },
    settle:    { energy: 0.35, stars: 0.90, moon: 0.45 },
    closing:   { energy: 0.20, stars: 1.00, moon: 0.9 },
    complete:  { energy: 0.45, stars: 1.00, moon: 1.0 }
  };

  var VERT = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FRAG = [
    "precision mediump float;",
    "uniform vec2 uRes;uniform float uT,uEnergy,uMoon;",
    "uniform vec3 uTop,uMid,uLow,uGlow,uSilk;",
    "float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}",
    "float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);",
    " return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}",
    "float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(7.1,3.7);a*=.5;}return v;}",
    // sky colour at height y (0 = horizon, 1 = top)
    "vec3 skyCol(float y){vec3 c=mix(uLow,uMid,smoothstep(0.,.36,y));return mix(c,uTop,smoothstep(.3,.92,y));}",
    // flowing fabric: a few ribbons with fine thread lines
    "vec3 silk(vec2 q,float t){vec3 acc=vec3(0.);",
    " for(int i=0;i<4;i++){float fi=float(i);",
    "  float w=noise(vec2(q.x*1.3+fi*4.2,t*.35+fi));",
    "  float c=.20+fi*.17+.075*sin(q.x*(2.1+fi*.55)+t*(.55+fi*.12)+fi*1.9)+(w-.5)*.17;",
    "  float n2=noise(vec2(q.x*2.2-t*.22,fi*9.));float th=.014+.085*n2*n2;",
    "  float d=q.y-c;float body=exp(-d*d/(th*th));",
    "  float weave=.5+.5*sin(d*(230.+fi*30.)/(1.+th*6.)+sin(q.x*6.+t+fi)*2.4);",
    "  weave=pow(weave,7.);",
    "  float edge=exp(-pow((d-th*.85)/.0022,2.));",
    "  vec3 col=mix(uSilk,uGlow,.5+.5*sin(q.x*1.7+fi*2.+t*.2));",
    "  float fold=.55+.45*sin(d/th*2.6+q.x*4.-t*.7+fi*2.);",
    "  float fade=.52-fi*.07;",
    "  acc+=col*(body*(.12+.26*fold+.34*weave)+edge*.36)*fade;}",
    " return acc;}",
    "float box(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return 1.-smoothstep(-.0012,.0012,max(d.x,d.y));}",
    "float chhatri(vec2 p){",
    " if(abs(p.x)>.07||p.y<-.01||p.y>.16)return 0.;",
    " float m=box(p,vec2(0.,.008),vec2(.052,.008));",
    " m=max(m,box(p,vec2(-.032,.032),vec2(.0033,.020)));m=max(m,box(p,vec2(.032,.032),vec2(.0033,.020)));",
    " m=max(m,box(p,vec2(-.011,.032),vec2(.0022,.020)));m=max(m,box(p,vec2(.011,.032),vec2(.0022,.020)));",
    " m=max(m,box(p,vec2(0.,.056),vec2(.050,.0042)));",
    " vec2 d=(p-vec2(0.,.060))/vec2(.034,.036);float taper=1.+smoothstep(.45,1.,d.y)*.9;",
    " m=max(m,(1.-smoothstep(.95,1.03,length(vec2(d.x*taper,d.y))))*step(0.,d.y));",
    " m=max(m,box(p,vec2(0.,.106),vec2(.0016,.013)));",
    " m=max(m,1.-smoothstep(.0032,.0048,length(p-vec2(0.,.104))));",
    " return m;}",
    "void main(){",
    " vec2 uv=gl_FragCoord.xy/uRes.xy;float asp=uRes.x/uRes.y;",
    " vec2 q=vec2(uv.x*asp,uv.y);float t=uT;",
    " float hz=.205;",
    " float water=step(uv.y,hz);",
    " float ry=uv.y;float rx=q.x;",
    " if(water>.5){float dp=(hz-uv.y);",
    "  ry=hz+dp*1.25;",
    "  rx+=sin(uv.y*210.-t*1.4)*.006*(.3+dp*6.)+(noise(vec2(q.x*5.,uv.y*60.-t*.5))-.5)*.05*dp*5.;}",
    " vec2 rq=vec2(rx,ry);",
    " float h=clamp((ry-hz)/(1.-hz),0.,1.);",
    " vec3 col=skyCol(h);",
    // soft clouds
    " float cl=fbm(vec2(rq.x*1.6+t*.025,rq.y*4.2));",
    " col=mix(col,mix(uLow,uSilk,.5),smoothstep(.48,.86,cl)*.28*(1.-h));",
    // low sun that turns to a pale moon as the session settles
    " vec2 sp=vec2(asp*(asp>1.?.80:.76),mix(hz+.045,hz+.135,uMoon));",
    " float sd=length(rq-sp);",
    " float rad=mix(.078,.044,uMoon);",
    " vec3 discCol=mix(uGlow,vec3(.93,.9,.86),uMoon);",
    " col+=uGlow*exp(-sd*sd*17.)*.30;",
    // in the water the disc breaks into slivers
    " float sliver=water>.5?smoothstep(-.35,.45,sin(uv.y*330.-t*2.2+sin(uv.y*90.)*2.)):1.;",
    " col=mix(col,discCol,smoothstep(rad+.004,rad-.004,sd)*.78*sliver);",
    " col+=uGlow*exp(-pow((ry-hz)*13.,2.))*.17;",
    " col+=silk(rq,t)*(.50+.42*uEnergy)*smoothstep(1.,.35,h*.9);",
    // two ranges of hills
    " float r1=hz+.020+.085*fbm(vec2(rq.x*1.7+3.,1.3))*(.55+.45*abs(sin(rq.x*1.9+.7)));",
    " float r2=hz+.004+.060*fbm(vec2(rq.x*3.1+11.,4.2))*(.4+.6*abs(cos(rq.x*2.4)));",
    " col=mix(col,mix(uMid,uLow,.28),smoothstep(r1+.0025,r1-.0025,ry)*.88);",
    " col=mix(col,mix(uTop,uMid,.46),smoothstep(r2+.0025,r2-.0025,ry)*.94);",
    // a small domed pavilion (chhatri) on the near ridge
    " float cx=asp*(asp>1.?.13:.15);float base=hz+.004+.060*fbm(vec2(cx*3.1+11.,4.2))*(.4+.6*abs(cos(cx*2.4)));",
    " col=mix(col,mix(uTop,uMid,.30),chhatri((rq-vec2(cx,base-.006))/(asp>1.?1.:.8))*.96);",
    " if(water>.5){float dp=(hz-uv.y)/hz;",
    "  col*=mix(.86,.42,dp);",
    "  float gl=pow(noise(vec2(q.x*9.+sin(uv.y*40.),uv.y*190.-t*.9)),6.);",
    "  col+=uGlow*gl*exp(-pow((q.x-sp.x)*4.2,2.))*(1.-dp*.7)*.9;",
    "  col+=uSilk*gl*.18;}",
    " col+=uGlow*exp(-pow((uv.y-hz)*340.,2.))*.10;",
    " col*=1.-.22*pow(length((uv-.5)*vec2(.9,.8)),2.);",
    " col+=(hash(gl_FragCoord.xy+fract(t))-.5)/150.;",
    " gl_FragColor=vec4(col,1.);}"
  ].join("\n");

  function rgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function mixTo(cur, target, k) { for (var i = 0; i < cur.length; i++) cur[i] += (target[i] - cur[i]) * k; }

  var doc = root.document;
  var skyEl, moteEl, gl, uni = {}, ctx, raf = 0, last = 0, clock = 12, W = 0, H = 0, dpr = 1;
  var mood = "dusk", phase = "idle", motion = true, hushed = false, glOK = false;
  var cur = {}, curP = { energy: 0.55, stars: 0.55, moon: 0 };
  var stars = [], petals = [], burstUntil = 0, sprite = null, spriteMood = "";
  var KEYS = ["top", "mid", "low", "glow", "silk"];

  function setupGL() {
    glOK = false;
    try {
      gl = skyEl.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power", preserveDrawingBuffer: false });
      if (!gl) return false;
      function sh(type, src) {
        var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error("shader");
        return s;
      }
      var pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error("link");
      gl.useProgram(pr);
      var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ["uRes", "uT", "uEnergy", "uMoon", "uTop", "uMid", "uLow", "uGlow", "uSilk"].forEach(function (n) { uni[n] = gl.getUniformLocation(pr, n); });
      glOK = true;
    } catch (e) { glOK = false; }
    return glOK;
  }

  function resize() {
    var w = moteEl.clientWidth || root.innerWidth, h = moteEl.clientHeight || root.innerHeight;
    if (w === W && h === H) return;
    W = w; H = h;
    dpr = Math.min(root.devicePixelRatio || 1, 1.5);
    moteEl.width = Math.round(W * dpr); moteEl.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (glOK) {
      // The sky is soft, so render it small and let the browser scale it up.
      var scale = Math.min(0.75, Math.sqrt(420000 / Math.max(1, W * H)));
      skyEl.width = Math.max(1, Math.round(W * scale)); skyEl.height = Math.max(1, Math.round(H * scale));
      gl.viewport(0, 0, skyEl.width, skyEl.height);
    }
    seed();
  }

  function rand(a, b) { return a + Math.random() * (b - a); }
  function seed() {
    var nS = Math.min(70, Math.round(W * H / 11000)), nP = Math.min(26, Math.max(10, Math.round(W * H / 38000)));
    stars = []; petals = [];
    for (var i = 0; i < nS; i++) stars.push({ x: Math.random() * W, y: Math.pow(Math.random(), 1.5) * H * 0.6, r: rand(0.4, 1.4), p: rand(0, 6.28), s: rand(0.3, 1.1) });
    for (var j = 0; j < nP; j++) petals.push(newPetal(true));
  }
  function newPetal(anywhere) {
    return { x: Math.random() * W, y: anywhere ? Math.random() * H : H + 20, v: rand(4, 13), sway: rand(8, 30), p: rand(0, 6.28),
      a: rand(0, 6.28), va: rand(-0.35, 0.35), size: rand(3, 8), dot: Math.random() < 0.55, alpha: rand(0.25, 0.65) };
  }

  function makeSprite() {
    var c = doc.createElement("canvas"); c.width = c.height = 48; var g = c.getContext("2d");
    var pal = PALETTES[mood];
    g.translate(24, 24);
    var gr = g.createLinearGradient(0, -20, 0, 20); gr.addColorStop(0, pal.accent); gr.addColorStop(1, pal.silk);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -20); g.bezierCurveTo(14, -8, 11, 13, 0, 20); g.bezierCurveTo(-11, 13, -14, -8, 0, -20); g.fill();
    sprite = c; spriteMood = mood;
  }

  function drawFallbackLand(t) {
    var pal = PALETTES[mood], base = H * 0.8;
    function ridge(off, amp, freq, color, alpha) {
      ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, H);
      for (var x = 0; x <= W + 12; x += 12) ctx.lineTo(x, base + off - amp * (0.6 + 0.4 * Math.sin(x * freq + off)) * Math.abs(Math.sin(x * freq * 0.37 + off * 0.1)));
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    }
    ridge(0, H * 0.075, 0.011, pal.mid, 0.9); ridge(H * 0.025, H * 0.05, 0.019, pal.top, 0.92);
    ctx.lineWidth = 1; ctx.strokeStyle = pal.glow;
    for (var i = 0; i < 7; i++) {
      ctx.globalAlpha = 0.14 - i * 0.015; ctx.beginPath();
      var y = base + H * 0.04 + i * H * 0.022;
      for (var x = 0; x <= W; x += 14) ctx.lineTo(x, y + Math.sin(x * 0.03 + t * 0.6 + i) * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function draw(dt) {
    var pal = PALETTES[mood], tgtP = PHASES[phase], k = motion ? Math.min(1, dt * 1.6) : 1;
    KEYS.forEach(function (key) { mixTo(cur[key], rgb(pal[key]), k); });
    curP.energy += (tgtP.energy * (hushed ? 0.15 : 1) - curP.energy) * k;
    curP.stars += (tgtP.stars - curP.stars) * k;
    curP.moon += (tgtP.moon - curP.moon) * (motion ? Math.min(1, dt * 0.35) : 1);
    var speed = 0.12 + curP.energy * 0.30;
    if (motion) clock += dt * speed;

    if (glOK) {
      gl.uniform2f(uni.uRes, skyEl.width, skyEl.height); gl.uniform1f(uni.uT, clock);
      gl.uniform1f(uni.uEnergy, curP.energy); gl.uniform1f(uni.uMoon, curP.moon);
      gl.uniform3fv(uni.uTop, cur.top); gl.uniform3fv(uni.uMid, cur.mid); gl.uniform3fv(uni.uLow, cur.low);
      gl.uniform3fv(uni.uGlow, cur.glow); gl.uniform3fv(uni.uSilk, cur.silk);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    ctx.clearRect(0, 0, W, H);
    if (!glOK) drawFallbackLand(clock * 3);
    var now = performance.now() / 1000;
    ctx.fillStyle = "#fff4e2";
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var tw = motion ? 0.65 + 0.35 * Math.sin(now * s.s + s.p) : 0.8;
      ctx.globalAlpha = Math.max(0, curP.stars * tw * (1 - s.y / (H * 0.68)));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.2832); ctx.fill();
    }
    if (!sprite || spriteMood !== mood) makeSprite();
    var flow = hushed ? 0.15 : 0.4 + curP.energy;
    for (var j = 0; j < petals.length; j++) {
      var p = petals[j];
      if (motion) {
        p.y -= p.v * dt * flow; p.p += dt * 0.5 * flow; p.a += p.va * dt * flow;
        if (p.y < -24) petals[j] = p = newPetal(false);
      }
      var px = p.x + Math.sin(p.p) * p.sway;
      ctx.globalAlpha = p.alpha * Math.min(1, p.y / (H * 0.25) + 0.15);
      if (p.dot) { ctx.fillStyle = pal.accent; ctx.beginPath(); ctx.arc(px, p.y, p.size * 0.2, 0, 6.2832); ctx.fill(); }
      else {
        ctx.save(); ctx.translate(px, p.y); ctx.rotate(p.a); ctx.scale(Math.max(0.2, Math.abs(Math.cos(p.p * 1.7))), 1);
        ctx.globalAlpha *= 0.7; ctx.drawImage(sprite, -p.size, -p.size, p.size * 2, p.size * 2); ctx.restore();
      }
    }
    // completion: one slow shower of petals from above
    if (motion && burstUntil) {
      var left = burstUntil - now;
      if (left <= 0) burstUntil = 0;
      else {
        var age = 7 - left;
        for (var b = 0; b < 34; b++) {
          var bx = ((b * 0.618) % 1) * W + Math.sin(age + b) * 26;
          var by = -30 - (b % 9) * 34 + age * (70 + (b % 5) * 16);
          ctx.save(); ctx.globalAlpha = 0.6 * Math.min(1, left / 2); ctx.translate(bx, by); ctx.rotate(age * 0.7 + b);
          ctx.scale(Math.max(0.25, Math.abs(Math.cos(age * 1.3 + b))), 1);
          ctx.drawImage(sprite, -8, -8, 16, 16); ctx.restore();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function loop(ts) {
    raf = root.requestAnimationFrame(loop);
    if (ts - last < 32) return; // ~30fps is plenty for slow motion
    var dt = Math.min(0.1, (ts - last) / 1000); last = ts;
    resize(); draw(dt);
  }
  function stop() { if (raf) root.cancelAnimationFrame(raf); raf = 0; }
  function refresh() {
    if (!moteEl) return;
    stop();
    if (doc.hidden) return;
    resize();
    if (motion) { last = performance.now(); draw(0.016); raf = root.requestAnimationFrame(loop); }
    else draw(1);
  }

  function applyCSS() {
    var el = doc.documentElement, pal = PALETTES[mood];
    el.setAttribute("data-mood", mood);
    el.style.setProperty("--sky-top", pal.top); el.style.setProperty("--sky-mid", pal.mid);
    el.style.setProperty("--sky-low", pal.low); el.style.setProperty("--glow", pal.glow);
    el.style.setProperty("--silk", pal.silk); el.style.setProperty("--accent", pal.accent);
  }

  var api = {
    PALETTES: PALETTES,
    init: function (sky, motes) {
      skyEl = sky; moteEl = motes; ctx = motes.getContext("2d");
      KEYS.forEach(function (k) { cur[k] = rgb(PALETTES[mood][k]); });
      if (!ctx) return;
      if (!setupGL()) doc.documentElement.classList.add("no-webgl");
      sky.addEventListener("webglcontextlost", function (e) { e.preventDefault(); glOK = false; doc.documentElement.classList.add("no-webgl"); refresh(); });
      sky.addEventListener("webglcontextrestored", function () { if (setupGL()) { doc.documentElement.classList.remove("no-webgl"); W = 0; } refresh(); });
      var rt = 0;
      root.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(refresh, 120); });
      doc.addEventListener("visibilitychange", refresh);
      applyCSS(); refresh();
    },
    setMood: function (m) { m = PALETTES[m] ? m : "dusk"; if (m === mood) return; mood = m; applyCSS(); if (!motion) refresh(); },
    setPhase: function (p) { p = PHASES[p] ? p : "idle"; if (p === phase) return; phase = p; if (!motion) refresh(); },
    setHushed: function (v) { hushed = !!v; },
    setMotion: function (v) { motion = !!v; if (!motion) burstUntil = 0; refresh(); },
    burst: function () { if (motion) burstUntil = performance.now() / 1000 + 7; },
    usingWebGL: function () { return glOK; },
    running: function () { return !!raf; }
  };
  root.TaalArt = api;
})(window);
