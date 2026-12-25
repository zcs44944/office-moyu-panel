/* 动态 favicon —— 内联 SVG，无需 ico 文件，随伪装壳切换 */
(function (M) {
  'use strict';
  var ICONS = {
    excel: "<rect width='32' height='32' rx='6' fill='#1f6e43'/><path d='M9 8h10l5 5v11H9z' fill='#fff'/><path d='M19 8v5h5' fill='#a8dfc0'/><text x='11' y='22' font-size='9' fill='#1f6e43' font-family='Arial' font-weight='bold'>X</text>",
    code: "<rect width='32' height='32' rx='6' fill='#1e293b'/><path d='M12 11l-5 5 5 5M20 11l5 5-5 5M18 9l-4 14' stroke='#38bdf8' stroke-width='2.4' fill='none' stroke-linecap='round' stroke-linejoin='round'/>",
    word: "<rect width='32' height='32' rx='6' fill='#185abd'/><path d='M9 8h10l5 5v11H9z' fill='#fff'/><path d='M19 8v5h5' fill='#b9d3ff'/><text x='11' y='22' font-size='9' fill='#185abd' font-family='Arial' font-weight='bold'>W</text>",
    console: "<rect width='32' height='32' rx='6' fill='#0b1220'/><path d='M8 11l5 5-5 5M16 21h8' stroke='#4ade80' stroke-width='2.4' fill='none' stroke-linecap='round' stroke-linejoin='round'/>",
    db: "<rect width='32' height='32' rx='6' fill='#0f766e'/><ellipse cx='16' cy='10' rx='8' ry='3' fill='#ccfbf1'/><path d='M8 10v12c0 1.7 3.6 3 8 3s8-1.3 8-3V10' stroke='#ccfbf1' stroke-width='1.8' fill='none'/><path d='M8 16c0 1.7 3.6 3 8 3s8-1.3 8-3' stroke='#ccfbf1' stroke-width='1.5' fill='none'/>",
    dashboard: "<rect width='32' height='32' rx='6' fill='#4338ca'/><rect x='8' y='16' width='4' height='9' fill='#c7d2fe'/><rect x='14' y='11' width='4' height='14' fill='#e0e7ff'/><rect x='20' y='7' width='4' height='18' fill='#fff'/>",
    mail: "<rect width='32' height='32' rx='6' fill='#185abd'/><rect x='6' y='9' width='20' height='14' rx='2' fill='#fff'/><path d='M6 10l10 8 10-8' stroke='#185abd' stroke-width='2' fill='none'/>"
  };
  function svgUrl(inner) {
    return 'data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'>" + inner + '</svg>');
  }
  function setForMask(maskId) {
    var link = document.getElementById('dyn-favicon');
    if (!link) return;
    var custom = M.store.customFavicon;
    if (custom) { link.href = custom; return; }
    link.href = svgUrl(ICONS[maskId] || ICONS.excel);
  }
  function setTitle(maskId) {
    document.title = M.store.customTitle ||
      (maskId === 'custom' && M.store.customMask && M.store.customMask.title) ||
      (M.masks[maskId] && M.masks[maskId].title) || '2026年度经营数据分析表.xlsx';
  }
  function apply(maskId) { setForMask(maskId); setTitle(maskId); }
  M.favicon = { apply: apply, ICONS: ICONS, svgUrl: svgUrl };
})(window.Moyu);
