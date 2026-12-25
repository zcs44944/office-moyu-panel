/* 多标签页同步伪装：一个标签换壳/改标题/保命，其它标签跟着切 */
(function (M) {
  'use strict';
  var CH = 'office-moyu-panel:sync';
  var TAB = String(Date.now()) + '-' + Math.random().toString(36).slice(2);
  var bc = null, suppress = false, last = '';
  try { bc = new BroadcastChannel(CH); } catch (e) {}

  function emit(msg) {
    if (suppress || M.store.tabSync === false) return;
    msg.from = TAB;
    var s = JSON.stringify(msg);
    if (s === last) return;
    last = s;
    if (bc) { try { bc.postMessage(msg); } catch (e) {} }
    try { localStorage.setItem(CH, s); } catch (e) {}
  }
  function handle(msg) {
    if (!msg || msg.from === TAB || M.store.tabSync === false) return;
    var s = JSON.stringify(msg);
    if (s === last) return;
    last = s;
    suppress = true;
    try {
      if (msg.type === 'mask' && M.masks[msg.mask]) {
        M.mountMask(msg.mask);
      } else if (msg.type === 'meta') {
        Object.assign(M.store, msg.meta);
        M.mountMask(M.getCurrentMask());
      } else if (msg.type === 'escape') {
        origEscape();
      }
    } finally { suppress = false; }
  }

  var origEscape = M.escape;
  M.escape = function () {
    emit({ type: 'escape' });
    return origEscape.apply(this, arguments);
  };
  M.bus.on('mask', function (id) { emit({ type: 'mask', mask: id }); });
  M.bus.on('config', function (s) {
    emit({ type: 'meta', meta: {
      customTitle: s.customTitle, customFavicon: s.customFavicon,
      watermark: s.watermark, watermarkText: s.watermarkText,
      escapeLevel: s.escapeLevel, idleActivity: s.idleActivity, quietMode: s.quietMode
    } });
  });

  if (bc) bc.onmessage = function (e) { handle(e.data); };
  window.addEventListener('storage', function (e) {
    if (e.key !== CH || !e.newValue) return;
    try { handle(JSON.parse(e.newValue)); } catch (err) {}
  });
})(window.Moyu);
