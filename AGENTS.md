# AGENTS.md

本文件面向在本仓库工作的 AI 代理与协作者；README 面向访客，这里写维护约定。

## 项目速览

七种形态的 Three.js 粒子圣诞树，纯静态构建，部署在 GitHub Pages。技术栈为 Vite + Three.js + GSAP + 原生 JavaScript/GLSL。UI 文案、README 与提交信息正文均使用中文；源码注释沿用现有英文风格。

## 常用命令

Node.js 要求 `^20.19.0` 或 `>=22.12.0`（Vite 8）；CI 使用 Node 22。

```bash
npm install
npm run dev          # 开发服务器，默认 5173；端口被占用时顺延，以终端输出为准
npm run build        # 输出到 dist/
npm run preview      # 预览构建产物
npm run lint         # ESLint
npm run format       # Prettier 写入
npm run format:check # Prettier 校验（CI 门禁）
```

提交前必须让 `lint`、`format:check`、`build` 全部通过，与 CI 保持一致。开发构建会暴露 `window.__noel`（`sceneMgr/ps/morph/interaction/trees` 等），可用于调试；生产构建没有。

## 提交信息

- 格式：`type(scope): 中文描述`，例如 `feat(interaction): 双击效果改为星光涟漪`。
- `type` 保持英文（feat / fix / perf / refactor / docs / ci / style / chore / test），`scope` 可选，正文用中文，解释“为什么”而不是罗列改动。
- 2026-12-04 之前的历史提交是英文，保持原样。不要为统一语言重写历史或 force push，除非用户明确要求。

## 架构不变量

- **单一粒子系统**：`src/core/ParticleSystem.js` 用 `aStart` / `aEnd` + `uProgress` 做形变；主体与雪面反射共用同一份几何体、两套材质。
- **JS 与 GLSL 双实现必须同步**：`ParticleSystem.js` 顶部的 `exitField` / `enterField` / `idleField` / 星波公式与顶点着色器是两份等价实现，`_snapshotFull` / `_snapshotSettled` 用 JS 版本冻结切换瞬间的画面。任何一侧改动都必须同步另一侧，否则切换树形时会跳变；dev 模式有 settled 校验，出现 `snapshotSettled mismatch` 报错说明两版公式不一致。
- **树形注册**：`src/config.js` 的 `TREES`（id、名称、强调色）与 `src/trees/index.js` 的构建器按 id 一一对应；新增或调整树时同步更新，否则启动时报错。
- **转场节奏**：`MorphController.js` 中 `STYLE_DURATION` / `STYLE_EASE` 是每棵树的默认时长与缓动，`PAIR_TUNING` 覆盖特定手递手；改动后把七次切换（含反向）都跑一遍。
- **性能预算**：档位与粒子数见 `config.js` 的 `QUALITY_LEVELS`（桌面高 32,000）。首棵树同步构建以尽快点亮，其余六棵在入场结束后用 `requestIdleCallback` 渐进构建；不要在启动路径加入阻塞工作。
- **可访问性**：保留 `prefers-reduced-motion` 降级、按钮与画布的 aria 标注、树名切换的 `aria-live` 播报、WebGL 失败提示。

## 代码地图

| 任务                       | 位置                                                     |
| -------------------------- | -------------------------------------------------------- |
| 调整某棵树的粒子分布与配色 | `src/trees/<tree>.js` + `src/trees/helpers.js`           |
| 调整转场与节奏             | `src/core/MorphController.js` + `ParticleSystem.js` 力场 |
| 调整背景、星空、雪面       | `src/background/Background.js`                           |
| 调整 UI、动效与响应式      | `src/ui/Controls.js` + `src/style.css`                   |
| 修改交互                   | `src/core/Interaction.js`（拖拽、悬停、双击星波、键盘）  |
| 入口与组装                 | `src/main.js`                                            |
| 文档                       | `README.md`（中文），首图 `docs/preview.webp`            |

## 验证与质量

- 涉及 UI / 渲染的改动，必须启动 dev server 在浏览器实际验证：拖拽惯性、悬停点亮、双击星波、键盘切换、触屏双击、静置自动旋转，以及至少一次树形切换。
- 视觉以克制、电影感为准，避免卡通化、糖果色与过曝；效果类改动应截图或录屏自查，不要只看代码。
- 格式以 Prettier 为准（单引号、printWidth 100、LF），不要手写冲突格式。
- 修改行为后同步 README：交互表、七次切换表、项目结构、性能档位等描述必须与代码一致。
- 首图必须是实机截图：对本地 dev server 用无头浏览器截取（如 1582×804 转 WebP），不要用 AI 参考图或效果图代替。

## 仓库与发布

- GitHub Actions 分两个工作流：`ci.yml` 负责 PR 校验（lint、format、build，也可被复用）；`deploy.yml` 只在 `main` 推送或手动触发时运行，复用 `ci.yml` 作为门禁后才发布 Pages。PR 路径不得拥有部署权限，不要合并两个工作流或移除 `github.ref` 守卫。
- 发布地址：https://guhl0427.github.io/christmas-tree/ 。
- 不提交 `dist/`、`node_modules/`、`*.qoder.site`（本地发布绑定）与任何密钥。`references/` 目录已删除，不要重新引入参考图。
- 需要改写已发布历史（rebase / force push）时，先获得用户明确确认，并使用 `--force-with-lease`。
