/* 轻量音效：Web Audio 合成，无外部音频文件，默认关闭 */
(function (M) {
  'use strict';
  var ac = null;
  function ctx() {
    if (!ac) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ac = new AC();
    }
    if (ac && ac.state === 'suspended') ac.resume().catch(function () {});
    return ac;
  }
  function tone(freq, dur, type, vol, delay) {
    if (!M.store.sound) return;
    var c = ctx(); if (!c) return;
    var t = c.currentTime + (delay || 0);
    var osc = c.createOscillator(), g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.06, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (dur || 0.09));
    osc.connect(g); g.connect(c.destination);
    osc.start(t); osc.stop(t + (dur || 0.09) + 0.02);
  }
  var api = {
    click: function () { tone(520, 0.05, 'triangle', 0.04); },
    pop: function () { tone(680, 0.07, 'sine', 0.05); },
    tick: function () { tone(880, 0.04, 'square', 0.025); },
    win: function () { tone(523, 0.12, 'sine', 0.06, 0); tone(659, 0.12, 'sine', 0.06, 0.1); tone(784, 0.2, 'sine', 0.07, 0.2); },
    fail: function () { tone(220, 0.16, 'sawtooth', 0.05, 0); tone(160, 0.22, 'sawtooth', 0.05, 0.12); },
    alarm: function () { tone(880, 0.12, 'sine', 0.07, 0); tone(660, 0.12, 'sine', 0.07, 0.15); tone(880, 0.12, 'sine', 0.07, 0.3); }
  };
  M.ctx.audio = api;
  M.audio = api;
})(window.Moyu);
