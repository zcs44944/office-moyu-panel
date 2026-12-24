/* 工具注册表与公共辅助 */
(function (M) {
  'use strict';
  M.registerTool = function (def) {
    M.tools.push(def);
    M.bus.emit('register:tool', def);
  };
  M.toolWrap = function (parent, title, desc) {
    var w = document.createElement('div');
    w.className = 'tool-wrap';
    w.innerHTML = '<h2 class="tool-title">' + title + '</h2><p class="tool-desc">' + desc + '</p>';
    parent.appendChild(w);
    return w;
  };
})(window.Moyu);
