/* 工具注册表与公共辅助 */
(function (M) {
  'use strict';
  var GROUPS = {
    fun: ['excuse', 'fake-shot'],
    dev: ['json', 'timestamp', 'base64', 'regex', 'cron', 'radix', 'password', 'hash', 'img-base64', 'mock-data']
  };
  M.registerTool = function (def) {
    def.group = def.group || (GROUPS.fun.indexOf(def.id) >= 0 ? 'fun' : GROUPS.dev.indexOf(def.id) >= 0 ? 'dev' : 'daily');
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
