/* MV Note — Precisão profissional (caneta inteligente, tablet e celular)
   Camada independente: configurações + painel + filtros. O motor de desenho
   (assets/index-*.js) consulta window.__MVP. Sem dependências. */
(function () {
  "use strict";
  var KEY = "mvnote.precisao.v1";
  var PEN_KEY = "mvnote.penSeen";
  var DEFAULTS = {
    stab: 25,          // estabilização do traço (0–100)
    pressure: 85,      // sensibilidade à pressão (0–100)
    curve: "normal",   // suave | normal | firme
    palm: "auto",      // auto | pen | off
    holdLine: true,    // segurar no fim do traço = endireitar
    holdMs: 600,
    angle: true,       // ímã de ângulo (15°) e quadrado/círculo perfeito
    grid: 0,           // ímã na grade: 0 | 12 | 24 | 48
    barrel: true,      // botão lateral / ponta-borracha da caneta apaga
    hover: true,       // prévia do pincel ao pairar a caneta
    lowLat: true       // canvas de baixa latência (vale ao reabrir)
  };

  function load() {
    var c = {}, k;
    for (k in DEFAULTS) c[k] = DEFAULTS[k];
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "{}");
      for (k in DEFAULTS) if (k in s && typeof s[k] === typeof DEFAULTS[k]) c[k] = s[k];
    } catch (e) {}
    return c;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(M.cfg)); } catch (e) {}
  }

  /* ---------- Filtro One Euro (estabilização adaptativa à velocidade) ---------- */
  function LowPass() { this.y = null; }
  LowPass.prototype.go = function (x, a) {
    this.y = this.y === null ? x : this.y + a * (x - this.y);
    return this.y;
  };
  function Axis() { this.x = new LowPass(); this.dx = new LowPass(); this.t = null; this.px = null; }
  function alpha(te, cut) { var r = 2 * Math.PI * cut * te; return r / (r + 1); }
  Axis.prototype.go = function (v, t, minCut, beta) {
    if (this.t === null) { this.t = t; this.px = v; this.x.go(v, 1); this.dx.go(0, 1); return v; }
    var te = Math.max(0.001, (t - this.t) / 1000);
    this.t = t;
    var d = (v - this.px) / te;
    this.px = v;
    var ed = this.dx.go(d, alpha(te, 1));
    var cut = minCut + beta * Math.abs(ed);
    return this.x.go(v, alpha(te, cut));
  };

  var M = (window.__MVP = {
    cfg: load(),
    lastPen: 0,
    penSeen: false,
    snap: null,   // traço atualmente endireitado (segurar)
    ht: 0,
    hp: null,
    fx: null,
    fy: null,
    DEFAULTS: DEFAULTS,

    /* Decide qual ferramenta vale para este toque. null = ignorar (palma). */
    tool: function (e, t, placing) {
      var c = this.cfg, now = performance.now();
      if (e.pointerType === "pen") {
        this.lastPen = now;
        if (c.barrel && (e.button === 5 || e.button === 2 || (e.buttons & 32) || (e.buttons & 2)))
          return "eraser";
        return t;
      }
      if (e.pointerType === "touch") {
        if (placing || t === "pan" || c.palm === "off") return t;
        var big = (e.width >= 34 || e.height >= 34);
        if (big) return null;                                   // palma
        if (now - this.lastPen < 1200) return null;             // caneta por perto
        var penMode = c.palm === "pen" || (c.palm === "auto" && this.penSeen);
        return penMode ? "pan" : t;                             // dedo só move
      }
      return t;
    },

    /* Largura relativa por pressão (1 = tamanho escolhido). */
    pw: function (p) {
      var s = this.cfg.pressure / 100;
      var g = { suave: 0.7, normal: 1, firme: 1.5 }[this.cfg.curve] || 1;
      return (1 - s) + s * (0.1 + 1.8 * Math.pow(Math.min(1, Math.max(0, p)), g));
    },

    begin: function () {
      this.fx = new Axis(); this.fy = new Axis(); this.hp = null;
      clearTimeout(this.ht); this.snap = null;
    },

    /* Suaviza um ponto (coordenadas de tela). */
    smooth: function (x, y, t) {
      var s = this.cfg.stab / 100;
      if (s <= 0 || !this.fx) return { x: x, y: y };
      var minCut = 0.3 + 12 * (1 - s) * (1 - s), beta = 0.01 + 0.04 * s;
      return { x: this.fx.go(x, t, minCut, beta), y: this.fy.go(y, t, minCut, beta) };
    }
  });

  /* ---------- Detecção de caneta (também pairando) ---------- */
  try { M.penSeen = localStorage.getItem(PEN_KEY) === "1"; } catch (e) {}
  var live = null;
  function seePen(e) {
    if (e.pointerType !== "pen") return;
    M.lastPen = performance.now();
    if (!M.penSeen) {
      M.penSeen = true;
      try { localStorage.setItem(PEN_KEY, "1"); } catch (x) {}
    }
  }
  ["pointerdown", "pointermove", "pointerover", "pointerenter"].forEach(function (n) {
    window.addEventListener(n, function (e) { seePen(e); if (live) live(e); }, true);
  });

  /* ---------- Interface ---------- */
  var css = [
    "#mvp-fab{position:fixed;z-index:2147483000;left:12px;bottom:96px;width:44px;height:44px;border-radius:50%;",
    "border:1px solid rgba(255,255,255,.7);background:rgba(255,255,255,.82);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);",
    "box-shadow:0 6px 22px rgba(0,37,248,.22);color:#0025f8;font:700 20px/1 Manrope,system-ui,sans-serif;display:none;",
    "place-items:center;touch-action:none;user-select:none;-webkit-user-select:none;cursor:pointer;padding:0}",
    "#mvp-panel{position:fixed;z-index:2147483001;width:min(320px,calc(100vw - 24px));max-height:calc(100dvh - 24px);overflow:auto;",
    "border-radius:20px;padding:14px 14px 12px;background:rgba(255,255,255,.94);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);",
    "box-shadow:0 18px 50px rgba(5,7,28,.28);border:1px solid rgba(0,37,248,.12);color:#0a1029;display:none;",
    "font:500 13px/1.35 Manrope,system-ui,sans-serif;touch-action:pan-y;overscroll-behavior:contain}",
    "#mvp-panel h3{margin:0 0 8px;font:800 14px/1 Manrope,system-ui,sans-serif;display:flex;justify-content:space-between;align-items:center}",
    "#mvp-panel h4{margin:12px 0 4px;font:700 11px/1 Manrope,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5b6690}",
    "#mvp-panel .row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:6px 0}",
    "#mvp-panel .row b{font-weight:700}",
    "#mvp-panel input[type=range]{width:100%;accent-color:#0025f8;height:28px}",
    "#mvp-panel .seg{display:flex;gap:4px;background:rgba(0,37,248,.06);border-radius:12px;padding:3px;width:100%}",
    "#mvp-panel .seg button{flex:1;border:0;border-radius:9px;padding:7px 4px;background:transparent;color:#0a1029;font:700 12px Manrope,system-ui,sans-serif;cursor:pointer;min-height:34px}",
    "#mvp-panel .seg button.on{background:#0025f8;color:#fff}",
    "#mvp-panel .sw{position:relative;width:46px;height:28px;flex:none}",
    "#mvp-panel .sw input{opacity:0;position:absolute;inset:0;width:100%;height:100%;margin:0;cursor:pointer;z-index:1}",
    "#mvp-panel .sw i{position:absolute;inset:0;border-radius:99px;background:#c9cfe6;transition:.15s}",
    "#mvp-panel .sw i:after{content:'';position:absolute;left:3px;top:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:.15s;box-shadow:0 1px 3px rgba(0,0,0,.3)}",
    "#mvp-panel .sw input:checked+i{background:#0025f8}",
    "#mvp-panel .sw input:checked+i:after{left:21px}",
    "#mvp-panel small{color:#5b6690;display:block;font-weight:500}",
    "#mvp-panel .test{margin-top:6px;border-radius:12px;background:rgba(0,37,248,.06);padding:9px 10px}",
    "#mvp-panel .bar{height:8px;border-radius:9px;background:rgba(0,37,248,.15);overflow:hidden;margin-top:6px}",
    "#mvp-panel .bar span{display:block;height:100%;width:0;background:#0025f8;transition:width .05s}",
    "#mvp-panel .x{border:0;background:rgba(0,37,248,.08);color:#0025f8;width:30px;height:30px;border-radius:50%;font:700 16px/1 system-ui;cursor:pointer}",
    "#mvp-panel .reset{margin-top:12px;width:100%;border:0;border-radius:12px;padding:10px;background:rgba(0,37,248,.08);color:#0025f8;font:800 12px Manrope,system-ui,sans-serif;cursor:pointer}",
    "canvas.touch-paint{-webkit-touch-callout:none;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}",
    "html,body{overscroll-behavior:none}"
  ].join("");

  var fab, panel, pos = { x: 12, y: null };

  function el(tag, props, kids) {
    var n = document.createElement(tag), k;
    for (k in props || {}) { if (k === "text") n.textContent = props[k]; else n.setAttribute(k, props[k]); }
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  function slider(label, key, unit) {
    var out = el("b", { text: M.cfg[key] + unit });
    var inp = el("input", { type: "range", min: 0, max: 100, step: 1, value: M.cfg[key] });
    inp.addEventListener("input", function () { M.cfg[key] = +inp.value; out.textContent = inp.value + unit; save(); });
    return el("div", {}, [el("div", { class: "row" }, [el("span", { text: label }), out]), inp]);
  }
  function seg(key, opts) {
    var wrap = el("div", { class: "seg" });
    function paint() { Array.prototype.forEach.call(wrap.children, function (b) { b.className = String(b.dataset.v) === String(M.cfg[key]) ? "on" : ""; }); }
    opts.forEach(function (o) {
      var b = el("button", { type: "button", text: o[1] });
      b.dataset.v = o[0];
      b.addEventListener("click", function () { M.cfg[key] = typeof DEFAULTS[key] === "number" ? +o[0] : o[0]; save(); paint(); });
      wrap.appendChild(b);
    });
    paint();
    return wrap;
  }
  function toggle(label, hint, key) {
    var inp = el("input", { type: "checkbox" });
    inp.checked = !!M.cfg[key];
    inp.addEventListener("change", function () { M.cfg[key] = inp.checked; save(); });
    var left = el("div", {}, [el("b", { text: label })]);
    if (hint) left.appendChild(el("small", { text: hint }));
    return el("div", { class: "row" }, [left, el("label", { class: "sw" }, [inp, el("i")])]);
  }

  function build() {
    if (fab) return;
    document.head.appendChild(el("style", { text: css }));
    fab = el("button", { id: "mvp-fab", type: "button", "aria-label": "Precisão da caneta", title: "Precisão" , text: "◎" });
    panel = el("div", { id: "mvp-panel", role: "dialog", "aria-label": "Precisão do desenho" });
    document.body.appendChild(fab);
    document.body.appendChild(panel);
    fab.style.top = ""; 
    drag();
    render();
  }

  function render() {
    panel.innerHTML = "";
    var close = el("button", { class: "x", type: "button", "aria-label": "Fechar", text: "×" });
    close.addEventListener("click", function () { panel.style.display = "none"; live = null; });
    panel.appendChild(el("h3", {}, [el("span", { text: "Precisão do traço" }), close]));

    panel.appendChild(el("h4", { text: "Traço" }));
    panel.appendChild(slider("Estabilização", "stab", "%"));
    panel.appendChild(el("small", { text: "Suaviza tremores sem atrasar movimentos rápidos." }));
    panel.appendChild(slider("Sensibilidade à pressão", "pressure", "%"));
    panel.appendChild(seg("curve", [["suave", "Suave"], ["normal", "Normal"], ["firme", "Firme"]]));

    panel.appendChild(el("h4", { text: "Palma e dedo" }));
    panel.appendChild(seg("palm", [["auto", "Automático"], ["pen", "Só caneta"], ["off", "Dedo + caneta"]]));
    panel.appendChild(el("small", { text: "Com caneta ativa, o dedo move a folha e a palma é ignorada." }));

    panel.appendChild(el("h4", { text: "Caneta inteligente" }));
    panel.appendChild(toggle("Botão e ponta apagam", "Botão lateral ou ponta-borracha viram borracha.", "barrel"));
    panel.appendChild(toggle("Prévia ao pairar", "Mostra o pincel antes de encostar.", "hover"));

    panel.appendChild(el("h4", { text: "Réguas invisíveis" }));
    panel.appendChild(toggle("Segurar para endireitar", "Pare no fim de um traço reto.", "holdLine"));
    panel.appendChild(toggle("Ímã de ângulo", "15°, quadrado e círculo perfeitos.", "angle"));
    panel.appendChild(el("div", { class: "row" }, [el("b", { text: "Ímã na grade" })]));
    panel.appendChild(seg("grid", [[0, "Off"], [12, "12"], [24, "24"], [48, "48"]]));

    panel.appendChild(el("h4", { text: "Desempenho" }));
    panel.appendChild(toggle("Baixa latência", "Aplica ao reabrir o app.", "lowLat"));

    panel.appendChild(el("h4", { text: "Teste da caneta" }));
    var t1 = el("div", { text: "Encoste a caneta na folha…" });
    var bar = el("span");
    panel.appendChild(el("div", { class: "test" }, [t1, el("div", { class: "bar" }, [bar])]));
    live = function (e) {
      if (panel.style.display === "none") return;
      var nome = { pen: "Caneta", touch: "Dedo", mouse: "Mouse" }[e.pointerType] || e.pointerType;
      var p = e.pressure || 0;
      var tilt = Math.round(Math.max(Math.abs(e.tiltX || 0), Math.abs(e.tiltY || 0)));
      t1.textContent = nome + " · pressão " + Math.round(p * 100) + "%" + (e.pointerType === "pen" ? " · inclinação " + tilt + "°" : "");
      bar.style.width = Math.round(p * 100) + "%";
    };

    var reset = el("button", { class: "reset", type: "button", text: "Restaurar padrão" });
    reset.addEventListener("click", function () {
      for (var k in DEFAULTS) M.cfg[k] = DEFAULTS[k];
      save(); render(); panel.style.display = "block";
    });
    panel.appendChild(reset);
  }

  function place() {
    var r = fab.getBoundingClientRect();
    var w = Math.min(320, window.innerWidth - 24);
    var left = Math.min(Math.max(12, r.left), window.innerWidth - w - 12);
    var top = r.top - panel.offsetHeight - 10;
    if (top < 12) top = Math.min(r.bottom + 10, window.innerHeight - panel.offsetHeight - 12);
    panel.style.left = left + "px";
    panel.style.top = Math.max(12, top) + "px";
  }

  function drag() {
    var sx, sy, ox, oy, moved, id = null;
    fab.addEventListener("pointerdown", function (e) {
      id = e.pointerId; fab.setPointerCapture(id);
      var r = fab.getBoundingClientRect();
      sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top; moved = false;
    });
    fab.addEventListener("pointermove", function (e) {
      if (e.pointerId !== id) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.hypot(dx, dy) < 6) return;
      moved = true;
      fab.style.left = Math.min(Math.max(6, ox + dx), window.innerWidth - 50) + "px";
      fab.style.top = Math.min(Math.max(6, oy + dy), window.innerHeight - 50) + "px";
      fab.style.bottom = "auto";
      if (panel.style.display === "block") place();
    });
    function up(e) {
      if (e.pointerId !== id) return;
      id = null;
      if (!moved) {
        var open = panel.style.display === "block";
        panel.style.display = open ? "none" : "block";
        if (!open) { render(); panel.style.display = "block"; place(); }
        else live = null;
      }
    }
    fab.addEventListener("pointerup", up);
    fab.addEventListener("pointercancel", function () { id = null; });
  }

  /* Só aparece quando há uma folha aberta para desenhar */
  function sync() {
    if (!document.body) return;
    build();
    var has = !!document.querySelector("canvas.touch-paint");
    fab.style.display = has ? "grid" : "none";
    if (!has) panel.style.display = "none";
  }
  var raf = 0;
  function schedule() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; sync(); }); }
  function start() {
    sync();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
