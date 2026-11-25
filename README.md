# Christmas Tree · 粒子圣诞树

七种形态的 Three.js 粒子圣诞树。树形、星芒、飘雪与夜空全部由 GPU 粒子与着色器实时生成；切换时，星尘会按每棵树独有的方式消散与重聚，而不是简单淡入淡出。

![七种圣诞树形态](references/trees.webp)

## 特性

- **七种独立树形**：黄金螺旋、冰雪水晶、几何晶体、经典松树、丝带艺术、星光瀑布、梦幻雪夜，各自拥有独立的几何分布、配色和星芒。
- **形态化转场**：每棵树拥有自己的退场/入场力场、时长与缓动；切换过程中星芒先黯淡再点亮，强调色在两个树形之间过渡。
- **单一粒子系统**：桌面端最多 32,000 个粒子，通过 `aStart` / `aEnd` 双位置属性与 `uProgress` 完成形变，整棵树一次绘制。
- **实时氛围**：程序化夜空背景、闪烁星层、飘雪与浮尘，叠加 UnrealBloom 泛光和 ACES Filmic 色调映射。
- **直接操作**：拖拽旋转并带惯性、悬停点亮局部星尘、双击（触屏双击）绽放、键盘切换、静置自动旋转。
- **自适应性能**：按指针类型、屏幕宽度和 CPU 核心数选择粒子预算与 DPR 上限；树形逐帧渐进构建，避免首屏卡顿。
- **可访问性**：`prefers-reduced-motion` 降级、按钮与画布 aria 标注、树名切换的 `aria-live` 播报、WebGL 失败提示。

## 快速开始

需要 Node.js `^20.19.0` 或 `>=22.12.0`（Vite 8 要求）。

```bash
npm install
npm run dev      # 开发预览 http://localhost:5173
npm run build    # 构建到 dist/
npm run preview  # 本地预览构建产物
```

## 交互

| 操作 | 效果 |
| --- | --- |
| 拖拽 | 旋转圣诞树，松手后保留惯性 |
| 移动鼠标 | 悬停位置附近的星尘被点亮 |
| 双击 / 双击触屏 | 以点击位置为中心绽放星尘 |
| `←` / `→` 或 `A` / `D` | 上一棵 / 下一棵 |
| 点击左右箭头 | 切换树形，导航按钮在静置后自动隐藏 |

初始为星尘云凝聚成第一棵树的入场动画；切换动画进行中再次切换，会从当前形态直接开始新的转场。

## 七棵树

| # | 名称 | English | 消散 / 重聚方式 | 强调色 |
| --- | --- | --- | --- | --- |
| 01 | 黄金螺旋 | Golden Spiral | 沿螺旋解绕为上升涡流，再盘旋收拢 | `#ffcf7a` |
| 02 | 冰雪水晶 | Frost Crystal | 顺六向冰晶棱线碎裂，再沿棱线飞回 | `#9fd9ff` |
| 03 | 几何晶体 | Prism Lattice | 沿四条棱线弹开，再咔嗒合拢 | `#bcc6ff` |
| 04 | 经典松树 | Classic Pine | 如松针般向下散落，再从上方沉降 | `#ffd98c` |
| 05 | 丝带艺术 | Ribbon Waltz | 化为绸带横向舒展，再编织回归 | `#ffdcc6` |
| 06 | 星光瀑布 | Starlight Cascade | 光瀑直落，再向上回溯汇聚 | `#e4edff` |
| 07 | 梦幻雪夜 | Snow Dream | 雪絮上扬飘散，再缓缓落定 | `#ffb9bf` |

## 技术栈

| 类别 | 选型 |
| --- | --- |
| 渲染 | Three.js `0.187`（WebGLRenderer + EffectComposer） |
| 动画 | GSAP `3.15`（转场、光晕、UI 入场） |
| 构建 | Vite `8.3` |
| 语言 | 原生 JavaScript + GLSL |
| 后处理 | UnrealBloomPass + OutputPass |

## 项目结构

```
christmas/
├── index.html                  # 入口与启动占位
├── src/
│   ├── main.js                 # 组装场景、粒子、交互与 UI
│   ├── config.js               # 树形元数据与设备分级
│   ├── style.css               # 全局样式与 UI 动效
│   ├── core/
│   │   ├── SceneManager.js     # 渲染器、相机、泛光合成、主循环
│   │   ├── ParticleSystem.js   # 粒子着色器、转场/悬停/绽放 uniforms
│   │   ├── MorphController.js  # 树形切换时间线与转场编排
│   │   └── Interaction.js      # 拖拽、悬停、双击、键盘、惯性
│   ├── trees/
│   │   ├── index.js            # 逐帧渐进构建七棵树
│   │   ├── helpers.js          # 调色板、星芒、光晕等几何工具
│   │   └── *.js                # 七棵树各自的粒子分布
│   ├── background/
│   │   └── Background.js       # 程序化夜空、星层、飘雪、浮尘
│   └── ui/
│       └── Controls.js         # 品牌、切换按钮、树名状态
├── references/
│   └── trees.webp              # 视觉参考图
└── vite.config.js
```

## 渲染与性能

`config.js` 中的 `detectQuality()` 会在启动时选择档位：

| 档位 | 触发条件 | 粒子数 | DPR 上限 |
| --- | --- | --- | --- |
| Desktop | 默认 | 32,000 | 1.75 |
| Mobile | 粗指针或视口宽度 < 760px | 13,000 | 1.5 |
| Low power | 移动端且 CPU 核心 ≤ 4 | 9,000 | 1.5 |

背景的星星、雪花和浮尘数量同步降级。树形几何在启动后分帧构建，避免一次性占用主线程；像素比、相机距离与粒子尺寸会随窗口尺寸重新计算。

## 构建与部署

`npm run build` 输出纯静态文件到 `dist/`，可直接部署到任意静态托管（无需 SPA 路由回退）。

如果使用 Qoder Sites 发布，项目根目录会自动生成 `.Christmas Tree.qoder.site` 本地发布绑定（包含项目、发布与快照信息，与账号和环境相关）。该文件已通过 `.gitignore` 中的 `*.qoder.site` 排除，不进入 Git 仓库。

## 浏览器支持

需要支持 WebGL2 的现代浏览器（Chrome、Edge、Safari、Firefox 近两年版本）。若 WebGL 不可用，页面会显示启动提示而不是空白画布。界面字体优先使用 Google Fonts 的 Cormorant Garamond，离线时回退到系统衬线字体。