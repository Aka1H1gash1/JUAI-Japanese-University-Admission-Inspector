<p align="center">
  <strong>简体中文</strong> · <a href="README.en.md">English</a> · <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web-antd/public/juai-logo-dark.png" />
    <img src="apps/web-antd/public/juai-logo.png" alt="JUAI" width="184" />
  </picture>
</p>

<h1 align="center">JUAI · 看清出愿，走向合适的研究。</h1>

<p align="center">
  <strong>Japan University Admission-Inspector</strong> × <strong>Japan University AI</strong><br />
  面向日本大学院（修士 / 博士）申请者的现代一站式考学工作台。<br />
  把官网与募集要项读清，把院校与研究室理顺，把书信、材料与下一步落到日程。
</p>

<p align="center">
  <a href="https://gotojuai.online"><strong>打开在线工作台 (gotojuai.online)</strong></a> ·
  <a href="https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector/releases"><strong>下载本地便携版</strong></a> ·
  <a href="#界面速览">界面速览</a> ·
  <a href="#使用方式">使用方式</a> ·
  <a href="#从源码运行">源码开发</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181b?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Frontend-Vue_3_·_TypeScript-2563eb?style=flat-square" alt="Vue 3 / TypeScript" />
  <img src="https://img.shields.io/badge/Storage-MySQL_8.4_·_SQLite-0284c7?style=flat-square" alt="MySQL 8.4 & SQLite" />
  <img src="https://img.shields.io/badge/Catalog-819_Universities-3f3f46?style=flat-square" alt="819 Japanese Universities" />
  <img src="https://img.shields.io/badge/AI-Bring_Your_Own_API-1d4ed8?style=flat-square" alt="Bring Your Own Model API" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/juai-readme-hero-dark.svg" />
    <img src="docs/assets/juai-readme-hero-light.svg" alt="JUAI — Japan University Admission-Inspector & Japan University AI" width="100%" />
  </picture>
</p>

---

## 一个名字，两层含义

- **Japan University Admission-Inspector**：让分散在大学官网、募集要项 PDF、历年过去问与教授往来邮件里的出愿信息**有据可查、可溯源对照**。
- **Japan University AI**：让 AI 辅助你发现官方来源、阅读日英资料、结构化提取科目与日程、润色联络草稿，再**由你亲自核对与拍板**。

从第一所感兴趣的大学，到具体的研究科、专攻、研究室、指导教员与每一次出愿批次，JUAI 将**院校情报库、7 阶段申请推进、教授书信舱、PDF 批注研读与日程日历**融合在同一个清爽的光感工作台（Optical Workspace）中。

---

## 界面速览

全新 **Optical Workspace** 采用无嵌套方框堆叠的开放画布、可收起现代左侧边栏（支持 `[` 快捷键与移动端抽屉）、底部悬浮毛玻璃命令坞与原生浅色 / 深色双主题（GitHub 页面将随你的系统外观自动切换对应主题截图）：

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-overview-dark.jpg" />
    <img src="docs/assets/showcase-overview-light.jpg" alt="JUAI 申请总览与全景轨迹" width="100%" />
  </picture>
  <br />
  <sub><strong>申请总览轨迹</strong> · 同心双环进度仪、Horizon 考试日程标尺与 7 节点贯通目标流向图</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-universities-dark.jpg" />
        <img src="docs/assets/showcase-universities-light.jpg" alt="JUAI 院校光谱与首年费用组成" width="100%" />
      </picture>
      <p align="center"><sub><strong>院校光谱清单</strong> · 内置 819 校名录与校徽、首年入学金/学费/生活费光谱对比</sub></p>
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-workbench-dark.jpg" />
        <img src="docs/assets/showcase-workbench-light.jpg" alt="JUAI 7阶段申请工作台与教授书信舱" width="100%" />
      </picture>
      <p align="center"><sub><strong>7 阶段申请与书信工作台</strong> · 阶段记录、材料完成度与 ZIP 打包、往来邮件与未发送草稿</sub></p>
    </td>
  </tr>
</table>

---

## 人在回路：由人驱动，AI 辅助

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/juai-workflow-dark.svg" />
    <img src="docs/assets/juai-workflow-light.svg" alt="JUAI 人在回路工作流闭环" width="100%" />
  </picture>
</p>

**人是整个系统的核心驱动者。** 你来设定考学目标、主动发起解析任务、对照原件核验 AI 输出、修订内容、选择采纳入档，并决定下一步行动：

> [!IMPORTANT] **AI 负责整理溯源，你掌握每一次确认与发信。**
>
> - **原件优先**：招生资格、提交材料、考试科目与截止日期均保留来源并须以大学最新官方原文为准；未经核实的学生构成或日期明确保持「待确认」，绝不伪造或置零。
> - **只新增不静默覆盖**：AI 导入默认采用只新增（`create_only`）与人工核对策略，重新解析不会静默覆盖你已确认的档案字段。
> - **绝不自动发信**：AI 辅助起草的套磁或回复内容仅保存至目标专属的「未发送草稿」，由你审核修改后自行发送。

---

## 核心能力矩阵

| 考学场景 | JUAI 提供的能力 |
| :-- | :-- |
| **819 校目录与五级档案** | 内置 819 所日本大学公共目录与本地校徽（与个人记录严格隔离）；按 **大学 → 研究科 → 专攻 → 研究室 → 教授** 建立结构化档案，支持最多 4 校横向对比与首年预算光谱测算。 |
| **7 阶段申请推进与书信舱** | 围绕目标研究室打通 **资料准备 → 联系教授 → 教授面谈 → 内诺确认 → 出愿提交 → 笔试与面试 → 结果与入学** 全流程；独立管理材料完成度与一键导出材料 ZIP，集中归档往来邮件与 AI 辅助草稿。 |
| **官网与募集要项解析** | 支持从官方网址或上传文件发起解析，接入 DeepSeek 原生 OCR、Files 与官方联网搜索；结构化提取出愿时间、考试科目、免试条件与材料清单供人工逐项采纳。 |
| **工作区内 PDF 研读与过去问** | 按学校、研究科、专攻、年份与类型管理募集要项、过去问、参考答案与论文；内置 PDF 阅读器支持全文检索、缩放、高亮批注与笔记，支持带原文引用的文档 AI 问答。 |
| **前辈经验帖专栏** | 按大学进入独立经验帖视图，跨研究科与专攻汇总申请复盘；并排卡片清晰展示年份、来源与核心摘要，支持多维筛选、手动记录与搜索核对收录。 |
| **总览日历与多格式阶段导出** | 申请总览、修考之路、7 列月历与时间线同源联动；支持 `⌘K` / `Ctrl+K` 全局搜索直达与 12 / 24 / 48 条分页；大学、备选与心仪研究室支持导出 **Excel** 与浏览器本地生成的中日文内嵌字体 **A4 PDF**（概览版 / 阶段版 / 详细版），内容不上传第三方。 |

---

## 使用方式

JUAI 提供**在线云端版**与**本地便携浏览器版**两种独立使用形态，可根据隐私偏好与跨设备需求自由选择：

| 对比维度 | 在线云端版 (`gotojuai.online`) | 本地便携版 (`GitHub Releases`) |
| :-- | :-- | :-- |
| **适用场景** | 多设备随时登录查看、手机端浏览管理 | 资料完全留在本地电脑、离线整理归档 |
| **数据存储** | 服务器独立隔离个人空间（MySQL 8.4），支持个人完整导出并转为便携 SQLite | 本机独立目录 `~/Documents/JapanGradWorkspace`（SQLite），与浏览器缓存解耦 |
| **多端访问** | 电脑与手机网页直接登录访问 | 电脑运行期间可按需临时开启同 Wi-Fi 局域网访问 |
| **AI 与采集** | 用户自带模型 API（BYOK）；公开网页由服务端抓取，需登录态网页可配对 Chrome 连接器 | 用户自带模型 API，或接入本机可用的 Codex / Agent 等本地能力 |
| **安装要求** | 浏览器打开即用 | 解压即用（内置运行时，无需安装 Node.js、pnpm 或数据库） |

> [!NOTE]
>
> - **独立版本无自动同步**：在线版与本地便携版相互独立，不提供后台自动云同步。
> - **在线版登录态连接器说明**：公开网页可直接读取；需要复用日常 Chrome 登录态采集时，可在「设备」页下载并配对桌面连接器（当前已完整验证 **macOS Apple Silicon + Chrome 144+**，使用 ad-hoc 签名尚未 Apple 公证，首次启动需在「系统设置 → 隐私与安全性」手动允许；Windows 与 Intel Mac 连接器尚未完成交付验证）。
> - **本地便携版快速启动**：前往 [GitHub Releases](https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector/releases) 下载对应平台（Windows x64 / macOS Apple Silicon / macOS Intel）便携包，解压后双击 **JUAI** 即可自动拉起本地服务并在浏览器打开工作台。备份与恢复详见[本地使用说明](local-server/USER_GUIDE.md)，版本记录见[本地版发布说明](browser/RELEASE_NOTES.md)。

---

## AI 与资料安全边界

- **连续溯源链路**：官方搜索、网页抓取、PDF 研读与草稿核对构成完整闭环；搜索引擎摘要仅作线索发现，不直接作为档案入库依据。
- **扫描件核验提示**：影印版或扫描 PDF 依赖 OCR / 视觉识别，可能存在字符误差；课程科目附表、英语成绩有效期与免试条款请务必对照原件核实。
- **模型兼容状态**：DeepSeek 官方联网搜索、OCR 与文件接口已完成真实调用验证；OpenAI 原生搜索具备契约测试覆盖（实际可用性取决于账号权限与模型支持）。
- **公网与本机权限隔离**：本机 Codex、STDIO MCP 等本地执行能力仅存在于本地版，绝不会在公网在线服务器上开放为任意命令执行入口。

---

## 从源码运行

开发环境需安装 **Node.js 24** 与项目锁定的 **pnpm** 版本：

```sh
git clone https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector.git
cd JUAI-Japanese-University-Admission-Inspector
pnpm install
pnpm setup:japangrad-server
```

启动本地开发服务器（使用两个终端）：

```sh
# 终端 1：启动本地数据与解析服务
pnpm dev:japangrad

# 终端 2：启动前端开发热更新
pnpm --filter @vben/web-antd dev --host 127.0.0.1 --port 5666
```

随后在浏览器访问 `http://127.0.0.1:5666/japan-grad/overview`。

构建生产前端并启动本地便携浏览器模式：

```sh
pnpm build:japangrad
pnpm start:browser
```

> 此公开仓库维护完整的本地产品与共享业务核心；在线多租户平台的账号体系、管理后台与部署编排由独立私有服务仓库通过固定 submodule 维护。

<details>
<summary><strong>项目目录结构与参考文档</strong></summary>

```text
apps/web-antd/       Vue 3 前端应用、Optical Workspace 视图与静态校徽资源
browser/            本地便携浏览器版启动器、打包脚本与发行校验
local-server/       Node.js 本地 API、SQLite 持久化、文件归档与 AI 解析服务
packages/           工作区共享组件、图标、偏好与基础设施包
internal/           构建配置、TypeScript 规范与代码质量工具链
docs/               设计规范、架构记录与 README 视觉资产 (docs/assets/)
design/             界面演进存档与早期视觉预览
LICENSES/           第三方开源组件许可声明
```

- [本地版用户使用与备份指南](local-server/USER_GUIDE.md)
- [业务模块开发与数据结构说明](apps/web-antd/src/views/japan-grad/README.md)
- [本地浏览器版发布记录](browser/RELEASE_NOTES.md)
- [早期产品需求归档](docs/japangrad/PRD.md)
- [界面重设计记录](design/REDESIGN.md)

</details>

---

## 技术栈与开源许可

- **技术栈**：Vue 3 · TypeScript · Ant Design Vue · Vite · Node.js 24 · SQLite（本地便携版）/ MySQL 8.4（在线平台）。
- **开源协议**：本项目基于 [Vue Vben Admin](https://github.com/vbenjs/vue-vben-admin) 构建，采用 [MIT License](LICENSE) 开源；共享底座的第三方声明详见 [LICENSES/Vue-Vben-Admin.txt](LICENSES/Vue-Vben-Admin.txt)。
- **字体许可说明**：浏览器端离线 PDF 导出所使用的内嵌中日文字体，由 [Google Fonts Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) 可变字体实例化为 400 字重静态 TrueType（遵循 [SIL Open Font License 1.1](apps/web-antd/public/fonts/OFL.txt)），按需加载并完整嵌入以保障跨平台阅读器排版一致（导出 PDF 体积通常约 6 MB 起）。

<p align="center">
  <br />
  <strong>JUAI · Japan University Admission-Inspector</strong><br />
  <sub>让每一次出愿，都更接近真正想做的研究。</sub>
</p>
