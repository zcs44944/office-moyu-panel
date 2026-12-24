<div align="center">

# 🐟 office-moyu-panel

**打工人摸鱼工作台 · 多套办公伪装壳 + 一键保命 + 经典小游戏 + 实用小工具**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Zero Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](./index.html)
[![Frontend Only](https://img.shields.io/badge/stack-Vanilla%20JS-orange.svg)](./js)
[![GitHub Pages](https://img.shields.io/badge/deploy-GitHub%20Pages-2ea44f.svg)](https://pages.github.com/)

> **免责声明**：本项目仅作为前端技术学习与趣味演示，**请勿在企业明令禁止休闲娱乐的工作场景使用，风险自行承担**。纯前端实现，无后端、无数据上传、无外部接口请求，所有配置与记录仅保存在浏览器 `localStorage`；它只做视觉伪装，无法防御正式审查。

</div>

---

## ✨ 为什么做这个

老板路过的一瞬间，你需要的不是一个「小游戏网站」，而是一个**看起来正在认真干活**的屏幕。

- **零依赖、零构建**：不用 Node、不用 `npm install`、不用打包，clone 下来双击 `index.html` 就能跑，离线可用。
- **6 套高拟真办公外壳**：Excel 经营报表、VS Code 代码编辑器、Word 需求规格说明书、服务器日志控制台、数据库查询面板、BI 经营看板。
- **保命优先**：`Esc` 一键切回纯伪装，同步改写浏览器标题与 favicon，自动暂停游戏与音效；还支持自定义快捷键、失焦自动切换、鼠标极速甩到左上角触发。
- **9 款游戏 + 17 个工具**：扫雷、蜘蛛纸牌、贪吃蛇、2048、俄罗斯方块等经典游戏，加上取色、抽签、吃什么、番茄钟、JSON/Cron 等真能用的小工具，摸鱼也能顺手把活干了。
- **为 Fork 友好而生**：原生 JS 按模块拆分，新增一套伪装壳 / 一个游戏 / 一个工具只需注册一行，适合练手和提 PR。

## 🔗 在线预览

👉 **[https://zcs44944.github.io/office-moyu-panel/](https://zcs44944.github.io/office-moyu-panel/)**（GitHub Pages 已开启，纯静态免安装）

## 📷 效果预览

**伪装状态（老板视角）**

| Excel 经营报表 | VS Code 代码编辑器 |
| --- | --- |
| <img src="docs/preview-mask.png" alt="Excel 伪装效果" /> | <img src="docs/preview-code.png" alt="VS Code 伪装效果" /> |

**摸鱼状态（自己视角）**

<img src="docs/preview-play.png" alt="蜘蛛纸牌工作台效果" width="720" />

`Alt+M` 呼出工作台，`Esc` 瞬间切回上面的纯伪装界面（不弹任何提示）。

## 🚀 快速开始

```bash
# 方式一：最简单 —— 直接双击 index.html
# 方式二：本地静态服务（推荐，URL 分享功能体验更完整）
python -m http.server 8080
# 然后打开 http://localhost:8080
```

不需要 `npm install`，不需要任何构建工具。

## ⌨️ 操作速查

| 操作 | 说明 |
| --- | --- |
| `Esc` / `Ctrl+Shift+M` | 一键切回纯伪装界面（均可自定义） |
| `Alt+M` | 打开 / 关闭摸鱼工作台 |
| 鼠标极速甩到左上角 | 物理保命触发（可在设置中关闭） |
| `Alt+1` ~ `Alt+9` | 伪装态下直接打开第 N 款游戏 |
| Excel 名称框输入 `MOYU` 回车 | 彩蛋入口 |
| 状态栏最右侧小圆点 `·` | 隐蔽工作台入口 |

## 🧩 功能清单

### 伪装外壳（6 套，已上线）

| 外壳 | 适用场景 | 拟真细节 |
| --- | --- | --- |
| 📗 Excel 经营报表 | 通用 / 财务 / 运营 | 列标行号、单元格选中、公式栏可编辑、多 Sheet 切换、业务数据 |
| 💻 VS Code 代码编辑器 | 程序员 | 文件树切换、语法高亮、代码可编辑、小地图、终端实时滚动、状态栏 |
| 📘 Word 需求文档 | 产品 / 项目 | 可编辑正文、导航目录跳转、需求表格、修订元信息 |
| ⌨️ 服务器日志控制台 | 运维 / 后端 | 实时滚动 INFO/WARN/ERROR/SQL 日志、可输入 `help/status/top/clear` 等命令 |
| 🗄️ 数据库查询面板 | 开发 / DBA | 表列表、可编写 SQL、执行与 EXPLAIN 模拟结果集 |
| 📊 BI 经营看板 | 管理层 | KPI 卡片、SVG 趋势图与柱状图、周期切换、明细表 |

### 保命机制

- [x] 一键保命：隐藏工作台 + 动态改写 `document.title` + 动态切换 SVG favicon + 静音
- [x] 自定义主 / 备用快捷键
- [x] 失焦与标签页切换自动伪装（可开关）
- [x] 鼠标极速甩到左上角触发（可开关）
- [x] 水印开关与自定义水印文字
- [x] 工作台透明度调节、右下角拖拽缩放、最小化悬浮球
- [x] 配置导出 / 导入、URL 参数分享伪装配置

### 经典小游戏（9 款）

- [x] 扫雷（初级/中级/高级、首击安全、右键插旗、双击展开）
- [x] 蜘蛛纸牌（1/2/4 套花色、发牌、自动收牌、撤销、计分）
- [x] 贪吃蛇（穿墙开关、速度档位、最高分）
- [x] 2048（撤销一步、最高分）
- [x] 俄罗斯方块 / 五子棋 / 打砖块 / 记忆翻牌 / 井字棋

### 实用小工具（17 个）

- [x] 屏幕取色器（EyeDropper API）+ HEX/RGB/HSL 转换 + 渐变生成
- [x] 随机抽签卡 / 今天吃什么（转盘）
- [x] 番茄钟
- [x] 待办清单 / 骰子与随机数
- [x] 计算器 / 单位换算 / 文本处理
- [x] JSON 格式化 / 时间戳 / Base64 / 正则测试 / Cron 预览 / 进制转换 / 密码生成

## 📁 目录结构

```text
office-moyu-panel/
├── index.html            # 单页入口，双击即可运行
├── css/
│   ├── base.css          # 变量与通用组件
│   ├── masks.css         # 6 套伪装壳样式
│   └── panel.css         # 工作台与设置抽屉
├── js/
│   ├── core.js           # 状态、localStorage、事件总线、工具函数
│   ├── favicon.js        # 动态 SVG favicon 与标题
│   ├── hotkey.js         # 快捷键 / 失焦 / 甩鼠标触发
│   ├── audio.js          # Web Audio 合成音效（无音频文件）
│   ├── masks.js          # 6 套伪装壳渲染与交互
│   ├── panel.js          # 工作台、设置、统计、分享
│   ├── games/            # 9 款小游戏（registry + 各游戏独立文件）
│   └── tools/            # 17 个小工具（registry + 分类模块）
├── docs/                 # 真实效果图与赞赏码
├── LICENSE               # MIT
└── README.md
```

## 🌐 部署到 GitHub Pages

纯静态站点，无需 Actions 或构建：

1. Fork 本仓库（或直接 push 到你自己的仓库）
2. 打开仓库 **Settings → Pages**
3. **Build and deployment → Source** 选择 `Deploy from a branch`
4. 分支选 `main`，目录选 `/ (root)`，点击 **Save**
5. 等待 1~2 分钟，访问 `https://<你的用户名>.github.io/office-moyu-panel/`

## 🔒 隐私与浏览器限制

- **完全离线**：不发任何网络请求（除可选自定义 favicon 外链），不接入统计、广告、登录，所有数据留在你自己的浏览器里。
- **快捷键限制**：部分企业浏览器或安全插件会拦截按键监听，`Esc` 并非万无一失。
- **失焦监听不稳定**：`visibilitychange` / `blur` 在部分环境不触发，仅作锦上添花，不要作为唯一防线。
- **favicon 动态切换**：少数旧浏览器支持不佳。
- **不做移动端适配**：定位 PC 浏览器。

## 🤝 贡献指南

欢迎 Star、Fork 和 PR！特别欢迎：

- 新增伪装外壳（如 Jira、飞书文档、 Grafana、邮件客户端）
- 新增轻量小游戏或小工具
- 提升伪装拟真度与交互细节

新增模块只需在 `js/games/` 或 `js/tools/` 下实现 `{ id, name, icon, mount(parent, ctx) }` 并调用 `M.registerGame(...)` / `M.registerTool(...)`，然后在 `index.html` 引入脚本即可。详见后续贡献文档。

## 🗺️ Roadmap

- [x] v0.1 6 套伪装壳 + 保命机制 + 工作台骨架
- [x] v0.2 9 款经典小游戏（含完整蜘蛛纸牌）
- [x] v0.3 17 个实用小工具
- [x] v1.0 真实效果图、赞赏码、静默切回
- [ ] 后续：自定义伪装背景图、模拟导出进度条、更多伪装壳与小游戏

## ☕ 支持一下

如果这个项目让你在工位上多了一丝安全感，欢迎自愿请作者喝杯咖啡～

<img src="docs/reward-code.png" width="240" alt="赞赏码" />

## 📄 License

[MIT](./LICENSE) © 2026 zcs44944
