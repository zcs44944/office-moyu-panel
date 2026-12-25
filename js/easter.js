/* 彩蛋：Konami Code ↑↑↓↓←→←→BA -> 老板来了模拟器 */
(function (M) {
  'use strict';
  var SEQ = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  var pos = 0, overlay = null, timer = null;

  function closeBossSim() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (overlay) { overlay.remove(); overlay = null; }
  }
  M.closeBossSim = closeBossSim;

  function showBossSim() {
    closeBossSim();
    M.escape();
    if (M.recordActivity) M.recordActivity('konami');
    overlay = document.createElement('div');
    overlay.className = 'boss-sim';
    overlay.innerHTML =
      '<div class="boss-card">' +
        '<div class="boss-emoji">👔</div>' +
        '<h2>老板来了！</h2>' +
        '<p>已自动切换为「认真工作」模式，请保持微笑并继续敲键盘…</p>' +
        '<div class="boss-bar"><i></i></div>' +
        '<small>Konami Code 彩蛋 · 按 Esc 立即关闭</small>' +
      '</div>';
    document.body.appendChild(overlay);
    timer = setTimeout(closeBossSim, 2600);
  }

  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    var k = e.key.toLowerCase();
    if (k === SEQ[pos]) {
      pos++;
      if (pos >= SEQ.length) { pos = 0; showBossSim(); }
    } else {
      pos = (k === SEQ[0]) ? 1 : 0;
    }
  });

  M.addCss('easter', `
  .boss-sim{position:fixed;inset:0;z-index:250;background:rgba(15,23,42,.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;animation:boss-in .18s ease}
  .boss-card{width:420px;max-width:90vw;background:#fff;border:2px solid #ef4444;border-radius:14px;padding:30px 26px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.35);animation:boss-pop .28s cubic-bezier(.2,1.3,.4,1)}
  .boss-emoji{font-size:64px;line-height:1}
  .boss-card h2{margin:10px 0 8px;font-size:26px;color:#dc2626}
  .boss-card p{margin:0 0 18px;font-size:13.5px;color:#475569;line-height:1.7}
  .boss-bar{height:8px;border-radius:8px;background:#fee2e2;overflow:hidden;margin-bottom:14px}
  .boss-bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#f87171,#dc2626);animation:boss-fill 2.4s linear forwards}
  .boss-card small{font-size:11px;color:#94a3b8}
  @keyframes boss-in{from{opacity:0}to{opacity:1}}
  @keyframes boss-pop{from{transform:scale(.86);opacity:0}to{transform:scale(1);opacity:1}}
  @keyframes boss-fill{to{width:100%}}
  `);
})(window.Moyu);
