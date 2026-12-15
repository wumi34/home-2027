<div align="center">

# <img src="assets/favicon.png" width="32" height="32" alt="GitHub" align="absmiddle">  GitHub 项目管理工具

**无服务器的 GitHub 仓库管理工作台**

上传 · 浏览 · 编辑 · 删除 · 恢复，一个网页全搞定

[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-F38020?logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)
[![GitHub API](https://img.shields.io/badge/GitHub-API-181717?logo=github&logoColor=white)](https://docs.github.com/rest)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](#-许可证)

🌐 在线地址：[github.52wa.top](https://github.52wa.top/)

</div>

---

## ✨ 功能一览

| 功能 | 说明 |
| --- | --- |
| 🚀 极速上传 | 文件 / 文件夹 / ZIP 拖拽上传，ZIP 自动解压并保留目录层级 |
| 📁 仓库浏览 | 在线浏览目录、查看与编辑文件、复制路径 |
| 🗑️ 删除清理 | 单文件删除、整个文件夹一次提交删除、清空仓库 |
| ↩️ 历史恢复 | 填入历史 Commit SHA 或 Tree SHA，一键恢复到任意历史版本 |
| 🌿 分支管理 | 一键获取分支列表，快速切换目标分支或上传目录 |
| 📊 仪表盘 | 电脑端状态卡片：当前仓库、连接状态、GitHub API 实时延迟 |
| 📱 双端适配 | 手机端单列布局，电脑端仪表盘布局，跑马灯流光边框 |

## 🚀 上传引擎

针对大批量文件上传做了专门优化，告别 GitHub 二级限流（403）：

- **文本文件内嵌提交**：通过 Tree API 合并内嵌，单批最多 1000 个文件 / 16 MB（超限时多批串联构建同一个 Tree，最终仍仅 1 次 Commit）
- **二进制文件并发创建 Blob**：并发 50，请求间隔 50ms（兼容模式自动串行防冲突）
- **限流自动等待**：撞到限流按 `Retry-After` 自动等待后只重试当前请求，不用重复点上传
- **断点续传**：已成功创建的 Blob 会缓存，失败重试不重复上传
- **权限智能提示**：写操作被拒时自动提示 PAT 权限问题（见下方说明）

> 实测：351 个文件（13 MB）整包上传，一次完成。

## ↩️ 历史恢复

误删、清空、传错版本都不用慌：

1. 在 GitHub 提交记录里复制目标版本的完整 SHA（Commit SHA 或 Tree SHA 都可以）
2. 粘贴到工具的「历史恢复」输入框
3. 二次确认后，当前分支内容即恢复为该历史版本

恢复会生成一次新提交，中间的提交记录完整保留，恢复错了还能再恢复回来。

## 🔑 PAT 权限说明

工具通过你自己的 GitHub Personal Access Token 操作仓库，PAT 仅加密转发，服务端零存储。

创建 PAT 时请注意权限，缺权限是上传失败最常见的原因：

- **经典 PAT**：同时勾选 **仓库 (repo)** 和 **工作流程 (workflow)**
  > 仓库包含 `.github/workflows` 文件时，缺 workflow 权限会被 GitHub 拒绝更新分支，常见表现为 404
- **精细 PAT**：选中目标仓库，**Contents** 和 **Workflows** 都设为 **Read and write**

## 🖥️ 界面

- **手机端**：单列布局，上传、日志一屏完成，分支列表限高滚动
- **电脑端**：仪表盘布局，顶部状态卡片，上传区与日志并排对齐
- 提交说明默认隐藏，**双击「🚀 上传部署」**呼出 / 收起
- 深蓝黑玻璃拟态 + 跑马灯流光边框，支持关闭特效省电

## 🛠️ 技术栈

- **前端**：原生 HTML / CSS / JavaScript，无构建步骤
- **后端**：Cloudflare Pages Functions（`functions/process.js`）
- **接口**：GitHub REST API（Git Data API：Blob / Tree / Commit / Ref）
- **部署**：Cloudflare Pages，推送到 `main` 分支自动部署

## 📦 本地结构

```text
Github-52/
├── index.html            # 页面入口
├── assets/
│   ├── css/style.css     # 全部样式（手机端 + 电脑端）
│   └── js/
│       ├── main.js       # 前端逻辑
│       └── particles.js  # 背景粒子特效
└── functions/
    └── process.js        # Cloudflare Pages Function，转发 GitHub API
```

## 🚀 部署

1. Fork 或克隆本仓库
2. 在 Cloudflare Pages 新建项目，连接该仓库
3. 构建命令留空，输出目录为根目录 `/`
4. 部署完成后打开页面，填入 PAT 和目标仓库即可使用

## 🔒 安全

- PAT 只在浏览器与 Cloudflare Function 之间加密转发，服务端不存储
- 可选择 PAT 本地持久保存或仅当前会话保存
- 页面提供「清除凭证」一键删除本地已存 PAT

## 📄 许可证

MIT
