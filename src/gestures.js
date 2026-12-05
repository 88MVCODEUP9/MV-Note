/* MV Note — gestos multitoque (camada independente, sem dependências).
   Toque rápido com 2 dedos = Desfazer · com 3 dedos = Refazer.
   Só vale sobre a folha (.touch-paint); ignora caneta, palma e pinça/arraste. */
(function () {
  "use strict";
  var MAX_MS = 280;    // duração máxima do toque
  var MAX_MOVE = 12;   // px de tolerância (acima disso é pinça/arraste)
  var JOIN_MS = 120;   // os dedos precisam encostar quase juntos
  var PEN_GRACE = 1200;
  var pts = {}, count = 0, peak = 0, t0 = 0, bad = false, lastPen = -1e9;

  function onSheet(e) { var t = e.target; return !!(t && t.closest && t.closest(".touch-paint")); }
  function fire(label) {
    var list = document.querySelectorAll('button[aria-label="' + label + '"]');
    for (var i = 0; i < list.length; i++) {
      if (!list[i].disabled) {
        list[i].click();
        try { if (navigator.vibrate) navigator.vibrate(10); } catch (x) {}
        return;
      }
    }
  }
  function reset() { pts = {}; count = 0; peak = 0; bad = false; }

  window.addEventListener("pointerdown", function (e) {
    var now = performance.now();
    if (e.pointerType === "pen") { lastPen = now; return; }
    if (e.pointerType !== "touch" || !onSheet(e)) return;
    if (count === 0) { reset(); t0 = now; }
    else if (now - t0 > JOIN_MS) bad = true;
    if (!pts[e.pointerId]) count++;
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (count > peak) peak = count;
  }, true);

  window.addEventListener("pointermove", function (e) {
    var p = pts[e.pointerId];
    if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > MAX_MOVE) bad = true;
  }, true);

  function end(e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId];
    count--;
    if (e.type === "pointercancel") bad = true;
    if (count > 0) return;
    var ok = !bad && peak >= 2 && peak <= 3 &&
      performance.now() - t0 < MAX_MS && performance.now() - lastPen > PEN_GRACE;
    var n = peak;
    reset();
    if (ok) fire(n === 2 ? "Desfazer" : "Refazer");
  }
  window.addEventListener("pointerup", end, true);
  window.addEventListener("pointercancel", end, true);
})();
