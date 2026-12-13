# 个人OS · 小程序

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Platform: WeChat MiniProgram](https://img.shields.io/badge/Platform-微信小程序-07C160.svg)](https://developers.weixin.qq.com/miniprogram/dev/)
[![CI](https://github.com/laurachencn/personal-os/actions/workflows/ci.yml/badge.svg)](https://github.com/laurachencn/personal-os/actions/workflows/ci.yml)
[![Version](https://img.shields.io/badge/version-1.0.0-informational.svg)](./CHANGELOG.md)

一个本地存储的**六维每日记录 + 金句想法速记**微信小程序。零后端、零 LLM、服务器成本 ¥0，数据只存在你自己的手机里。

## 为什么做这个

市面上的打卡工具要么"广而浅"（覆盖多但不沉淀想法），要么"深而窄"（只盯一个习惯）。这个项目把**时间 / 精力 / 工作 / 家庭 / 运动 / 阅读**六个维度放进同一屏，并允许随手记下金句和念头——从 track 自己开始，逐步管理时间、精力与身心健康。

## 功能

- **六维打卡**：时间 / 精力 / 工作 / 家庭 / 运动 / 阅读，点一下切换完成状态
- **统计卡**：今日完成 X/6、完成度百分比、连续达标天数
- **金句 · 想法速记**：按当天日期存文本，支持新增、删除（二次确认）
- **数据边界**：仅存本机（`wx.setStorageSync`），清除微信缓存会重置；无账号、无云同步、无网络请求

## 快速开始

```bash
# 0. 克隆仓库
git clone https://github.com/laurachencn/personal-os.git
cd personal-os

# 1. 安装依赖（访问统计 SDK）
npm install

# 2. 用微信开发者工具打开当前目录（AppID 选「测试号」即可本地预览）
#    项目根目录：本仓库根目录（含 app.json）

# 3. 在模拟器或真机预览
```

## 交互演示（Demo）

![个人OS 交互演示](./docs/assets/demo-hero.png)

- **在线试用**：<https://laurachencn.github.io/personal-os/demo/index.html>（GitHub Pages 托管，打开即可点）
- **项目主页**：<https://laurachencn.github.io/personal-os/>（一页介绍 + 入口）
- **本地查看**：点 **[demo/index.html](./demo/index.html)**，单文件、零依赖

这是一个 **1:1 复刻小程序界面**的交互演示，可直接点六维打卡、记金句、看统计实时重算。

- **非真机**：演示页用浏览器 `localStorage` 模拟存储，真机为 `wx.setStorageSync`；差异清单与源码映射见页面内说明
- **可直接嵌入**：静态 HTML，零 CDN、离线可开、A4 可打印，适合 GitHub Pages 托管
- **交互已测**：9 条 DOM 交互断言覆盖打卡/取消/统计/金句增删/删除确认/持久化

## 测试

```bash
npm test              # 数据层 15 项 + 演示页 9 项，期望全过
npm run test:store    # 只跑数据层逻辑测试
npm run test:demo     # 只跑演示页交互测试
npm run check         # 静态校验 + 两套测试，期望 ALL CHECKS PASSED
```

测试脚本已固化在 `tests/`，clone 后可直接复现；用例矩阵、通过线与未覆盖缺口见 [04-测试文档.md](./docs/04-测试文档.md)。

> 说明：源码中 `app.js` 的 `__WORKBUDDY_APPLICATION_ID__` 是占位符，由 WorkBuddy 面板发布时填入，本地开发可忽略；`project.config.json` 使用 `touristappid`（游客号），非真实 AppID。

## 数据口径

| 指标 | 定义 |
|---|---|
| 完成度 | 已完成维度数 / 6，四舍五入取整 |
| 连续天数 | 当天至少完成一个维度即达标；今天未打卡时从昨天起算，避免白天误清零 |

## 目录结构

```
personal-os/
├── app.js / app.json / app.wxss   # 全局配置 + 基础访问统计
├── pages/index/                   # 唯一页面：统计卡 + 六维网格 + 金句速记
│   ├── index.wxml / .wxss / .js / .json
├── utils/
│   ├── daily-store.js             # 六维每日记录 + 完成度/连续天数
│   └── note-store.js              # 金句想法按日期存取
├── project.config.json / sitemap.json
├── package.json
├── index.html                     # GitHub Pages 项目主页（一页介绍 + 入口）
├── demo/index.html                # 单文件交互演示页（零依赖，可 GitHub Pages）
├── tests/                         # 固化的测试与自检脚本
│   ├── store.test.js              # 15 条数据层逻辑测试
│   ├── demo-dom-test.js           # 9 条演示页 DOM 交互测试
│   └── run-all.sh                 # 静态校验 + 逻辑测试一键脚本
├── .github/workflows/ci.yml       # CI：Node 18/20/22 三版本跑全量自检
├── docs/                          # SDLC 文档（规格 / 设计 / 测试 / 追溯）
│   └── assets/demo-hero.png       # README 首屏演示截图
├── CONTRIBUTING.md                # 贡献流程（spec-first，不接受 code-first）
├── CHANGELOG.md                   # 版本变更记录
└── LICENSE
```

## 文档（SDLC）

按 SDD（Spec-Driven Development，规格驱动开发）组织的完整文档，从 [00-SDD 说明](./docs/00-SDD-说明.md) 开始读：

| 文档 | 内容 |
|---|---|
| [00-SDD-说明.md](./docs/00-SDD-说明.md) | 本仓库的规格驱动实践（含"先写代码后补规格"的偏差记录与后续规则） |
| [01-需求规格.md](./docs/01-需求规格.md) | 五要素、范围边界、FR-01~06 功能需求、NFR 非功能需求、验收标准 |
| [02-架构设计.md](./docs/02-架构设计.md) | C3 判断、分层、数据契约、5 条 ADR、上云演进 |
| [03-详细设计.md](./docs/03-详细设计.md) | 数据模型、接口契约、连续天数算法、页面状态流转、错误处理 |
| [04-测试文档.md](./docs/04-测试文档.md) | 测试策略、15 条用例矩阵、运行方式、未覆盖缺口 |
| [05-追溯矩阵.md](./docs/05-追溯矩阵.md) | 需求→设计→代码→测试双向追溯 |
| [06-真机E2E清单.md](./docs/06-真机E2E清单.md) | 真机验收清单：带下载链接与逐步操作的可执行版，逐项状态标记 |
| [07-分发与体验版.md](./docs/07-分发与体验版.md) | 让别人也能用：网页链接 / 体验版 / 正式发布三条路径与逐步操作 |
| [08-CI入库方案对比.md](./docs/08-CI入库方案对比.md) | `ci.yml` 入库的三种方式对比：网页开 PR / 补 `workflow` scope / 不做 CI |
| [09-发布流水线与自动化边界.md](./docs/09-发布流水线与自动化边界.md) | CI 能做到哪一步：四段链路、自动上传体验版的代价、为什么「自动发布」做不到 |
| [10-发布上线操作手册.md](./docs/10-发布上线操作手册.md) | **上线全流程**：备案 5 环节、提审前 6 项自查、上传/提审/发布逐步操作、驳回对策 |

## 贡献

流程不接受"先改代码后补文档"：先在 `docs/01-需求规格.md` 加 `FR` 条目 → 设计 → **先写测试（此时应失败）** → 实现 → 更新 `docs/05-追溯矩阵.md` → `npm run check` 全绿。

细节、代码约定与提交信息格式见 [CONTRIBUTING.md](./CONTRIBUTING.md)；版本变更见 [CHANGELOG.md](./CHANGELOG.md)。

## 上云替换点

`daily-store.js` 与 `note-store.js` 按 `{ data, error }` 接口封装。将来上云只需替换这两个文件的读写实现，页面调用方式不变。

## 隐私

所有数据仅保存在本地设备，不上传、不联网、不收集个人信息。唯一的网络行为是可选的匿名访问统计（由 WorkBuddy 发布面板注入应用 ID），不影响数据归属。

## 许可

[MIT](./LICENSE) © 2026 laurachencn

## 免责声明

本项目为个人学习与自用项目，按"现状"提供，不保证适用于任何特定场景。使用风险自负。
