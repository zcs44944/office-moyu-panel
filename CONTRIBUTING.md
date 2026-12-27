# 贡献指南 · office-moyu-panel

欢迎 Star、Fork 和 PR！这个项目最适合「顺手加一个小玩法 / 一套伪装」式的贡献。

## 项目约定（提交前请遵守）

1. **零依赖、零构建**：不要引入 npm 包、框架或 CDN 外链；所有脚本用普通 `<script src>` 按顺序加载，保证 `file://` 双击可用。
2. **不联网、不上传**：任何功能都不得发起外部请求（除用户在设置里主动填写的自定义 favicon），配置与存档只写 `localStorage`。
3. **不写真实身份信息**：示例姓名、邮箱、文件名请使用虚构内容，不要出现真实个人姓名、手机号或公司内部数据。
4. **保命优先**：新功能不得在保命切回时弹窗、闪烁或改写 `document.title`；音效默认关闭。

## 新增一个小工具 / 小游戏

在 `js/tools/` 或 `js/games/` 下新建文件，实现注册对象并在 `index.html` 引入：

```js
(function (M) {
  'use strict';
  M.registerTool({ // 游戏用 M.registerGame
    id: 'my-tool',            // 唯一 id
    name: '我的工具',
    icon: '✨',
    desc: '一句话说明',
    mount: function (parent, ctx) {
      // parent 是挂载容器，ctx 提供以下能力：
      // ctx.save(key, obj) / ctx.load(key, fallback) / ctx.remove(key)  —— 键名自动加命名空间
      // ctx.toast(msg) / ctx.copy(text) / ctx.download(name, text)
      // ctx.audio.click() / pop() / win() / fail() / tick()
      // ctx.escape() / ctx.close() / ctx.rand(lo,hi) / ctx.fmtTime(sec)
      parent.innerHTML = '<div class="tool-wrap">...</div>';
      // 返回清理函数（可选）：切换模块或按 Esc 时会自动调用，请务必清理定时器与事件监听
      return function () {};
    }
  });
})(window.Moyu);
```

样式需要定制时，用 `M.addCss('my-tool', '...')` 注入，避免污染全局样式文件。

## 新增一套伪装壳

1. 在 `js/masks.js` 中编写 `render(root)` 函数，返回清理函数（可选）；
2. 注册到 `M.masks`：`{ id, name, icon, title, desc, render }`，其中 `title` 是保命时使用的浏览器标签标题；
3. 在 `js/favicon.js` 的 `ICONS` 中补一个同 id 的内联 SVG 图标；
4. 在 `css/masks.css` 中添加 `.m-<id>` 系列样式；
5. 在 `README.md` 的伪装外壳表格里补一行，必要时更新效果图。

伪装壳里的功能按钮（如「导出」）可加 `data-fe-export data-fe-name="文件名"`，自动接入「模拟导出进度条」；状态栏可放 `stealthBtn()` 作为隐蔽工作台入口。

## 提交信息规范

- `feat: 新增 XXX` —— 新功能 / 新模块
- `fix: 修复 XXX` —— 问题修复
- `docs: 更新 XXX` —— 文档与效果图
- `style: 调整 XXX` —— 样式与排版

## 本地验证

```bash
# 直接双击 index.html，或
python -m http.server 8080
```

**一键自检**：打开 `index.html?selfcheck=1`，会自动遍历全部伪装壳、游戏、工具、帮助页与设置页，逐项显示 ✅ / ❌，并在 `<body>` 写入 `data-selfcheck="PASS:47"` 之类的结果。提 PR 前跑一遍，把结果贴进 PR 描述能大幅节省 review 时间；自检结束后本地存档会自动还原，不会污染你的数据。新增脚本时只需在 `index.html` 引入，自检会自动覆盖。

建议再手动检查：打开页面 → 召唤工作台（`Alt+M`）→ 逐个点开新模块 → 按 `Esc` 确认静默切回且无报错 → 切到不同伪装壳确认标题与 favicon 同步变化。

---

再次提醒：本项目仅用于前端技术学习与趣味演示，请勿在企业明令禁止休闲娱乐的工作场景使用，风险自行承担。
