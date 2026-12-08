# 雪夜圣诞树

一个以 [Aurora Tree Studio](https://github.com/2766792840/christmas-tree-gesture) 为技术基础改造的轻量 3D 圣诞树网页。

项目目标是保留原项目出色的粒子树与手势交互能力，同时去除编辑器等重功能，聚焦于“雪夜氛围、拖拽环绕、可选手势操控”这三项核心体验。

![雪夜粒子圣诞树实际预览](previews/snow-night-tree.png)

快速跳转：[完整实施步骤](#完整实施步骤) · [云服务器部署](#阶段-15部署到云服务器) · [域名解析与-https](#阶段-16域名解析与-https) · [上线检查清单](#上线后检查清单)

## 原始需求

> 以这个开源项目为基础，做出雪夜下的圣诞树。正常情况下可以拖动旋转，然后可以勾选手势进行操控分散和聚拢。

## 项目目标

- 营造沉浸式的雪夜圣诞场景。
- 默认支持鼠标和触屏拖拽，让视角围绕树干旋转。
- 手势功能默认关闭，由用户主动勾选后开启。
- 手势支持两种核心动作：手掌张开使粒子分散，握拳使粒子聚拢成树。
- 摄像头不可用、拒绝授权或模型加载失败时，不影响正常拖拽浏览。
- 保持轻量，不引入后端、数据库或不必要的 3D 模型资源。

## 核心体验

### 场景

- 深蓝至紫黑的夜空渐变，配一轮柔和月光。
- 散布在远、中、近三层的星光与飘雪。
- 积雪地面或轻量雪丘，避免复杂地形和高面数模型。
- 粒子聚成圣诞树主体，搭配暖金、冰蓝和少量圣诞红。
- 树顶星芒、地面光晕和轻微雾气增强层次感。
- 雪、星光和树体保持克制的呼吸动画，不使用大面积高频闪烁。

### 拖拽旋转

- 鼠标左键拖动或单指拖动控制水平旋转。
- 相机围绕树干的竖直轴旋转，支持完整 360° 环绕。
- 垂直拖动只提供有限俯仰，防止相机穿入地面或倒置。
- 开启惯性缓动，松手后平滑减速。
- 拖拽期间暂停自动旋转和粒子聚散过渡，避免争夺控制权。
- 桌面端可保留轻微滚轮缩放；移动端可选择双指缩放。
- 摄像头功能未开启时，页面启动不得请求摄像头权限。

### 手势操控

页面上提供一个明确的手势开关：

```text
[ ] 启用手势操控
```

开关行为：

1. 默认关闭。
2. 用户勾选后，先显示摄像头用途说明。
3. 用户确认后请求摄像头权限，并异步加载 MediaPipe。
4. 加载完成后显示摄像头状态和当前识别到的手势。
5. 取消勾选后立即停止手势推理、释放摄像头，并让粒子平滑回到聚拢状态。
6. 权限被拒绝或加载失败时，开关恢复为关闭状态，并继续保留拖拽交互。

核心手势映射：

| 手势 | 状态变化 |
|---|---|
| 张开手掌 | 粒子从圣诞树形态平滑分散为星云 |
| 握拳 | 分散粒子平滑聚拢，重新形成圣诞树 |
| 未检测到手 | 保持最后一次稳定状态，避免画面抖动 |

识别策略：

- 使用手部关键点特征判断，不依赖手掌在画面中的绝对位置。
- 使用 One Euro Filter 平滑关键点抖动。
- 使用连续帧确认与迟滞阈值，避免张手和握拳频繁误切换。
- 手势识别运行频率控制在 15～20 FPS，渲染帧率独立。
- 摄像头画面仅在浏览器本地处理，不上传、不保存。

## 技术栈

| 层级 | 技术 | 用途 |
|---|---|---|
| 构建工具 | Vite | 开发服务器与生产构建 |
| 开发语言 | TypeScript | 场景状态、交互与类型约束 |
| 3D 渲染 | Three.js | 相机、粒子、材质、雪花和场景渲染 |
| 基础图形 API | WebGL2 | 浏览器兼容性优先 |
| 加速后端 | WebGPU（可选） | 支持设备上的粒子计算加速 |
| 手势识别 | MediaPipe Tasks Vision Hand Landmarker | 21 点手部关键点与手势特征 |
| 平滑算法 | One Euro Filter | 降低手势抖动 |
| 动画 | requestAnimationFrame + 状态插值 | 拖拽缓动与粒子聚散 |
| UI | 原生 HTML/CSS/TypeScript | 轻量控制面板与状态反馈 |
| 部署 | Nginx 静态托管 | 不依赖 Node.js 运行时 |

首版不引入 React、Vue、Babylon.js 或 Unity WebGL。

## 系统架构

```text
┌─────────────────────────────────────────────────────────┐
│                        浏览器                           │
├─────────────────────────────────────────────────────────┤
│ Pointer / Touch ──> Orbit Controller ──> Camera         │
│                                                     │   │
│ Gesture Checkbox ──> Camera Permission              │   │
│       │                                             │   │
│       └──> getUserMedia ──> MediaPipe ──> FSM       │   │
│                                      │              │   │
│                                      ▼              │   │
│                           Gather / Disperse Target   │   │
│                                      │              │   │
│ Scene State ──> Particle Morph ──> Three.js Renderer│   │
│                        │                            │   │
│                        └──> Snow / Stars / Lights   │   │
└─────────────────────────────────────────────────────────┘
                           │
                           ▼
                  Nginx 静态文件服务器
```

### 交互优先级

```text
主动拖拽 > 手势聚散 > 空闲呼吸动画 > 自动旋转
```

拖拽只改变相机，不改变树体形态。手势只改变粒子聚散状态，不抢占相机控制。

### 状态模型

```ts
type SceneMode = 'tree' | 'nebula';

type GestureMode =
  | 'off'
  | 'requesting-camera'
  | 'loading-model'
  | 'active'
  | 'error';
```

## 建议目录结构

```text
.
├── README.md
├── LICENSE
├── NOTICE.md
├── app/
│   ├── index.html
│   ├── public/
│   │   └── mediapipe/
│   │       ├── models/
│   │       └── wasm/
│   ├── src/
│   │   ├── main.ts
│   │   ├── config/
│   │   │   ├── scene.ts
│   │   │   └── quality.ts
│   │   ├── scene/
│   │   │   ├── SceneApp.ts
│   │   │   ├── tree.ts
│   │   │   ├── snow.ts
│   │   │   ├── sky.ts
│   │   │   └── lighting.ts
│   │   ├── interaction/
│   │   │   ├── OrbitDragController.ts
│   │   │   └── InputArbiter.ts
│   │   ├── particles/
│   │   │   ├── ParticleField.ts
│   │   │   ├── ParticleMorph.ts
│   │   │   └── webgl/
│   │   ├── gestures/
│   │   │   ├── GestureSession.ts
│   │   │   ├── GestureController.ts
│   │   │   └── OneEuroFilter.ts
│   │   └── ui/
│   │       ├── Controls.ts
│   │       └── GestureStatus.ts
│   ├── package.json
│   └── vite.config.ts
└── previews/
```

## 渲染与手势数据流

### 拖拽

```text
pointerdown
  -> 记录初始位置
pointermove
  -> 计算 yaw / pitch 增量
  -> 更新球面相机坐标
pointerup
  -> 保留角速度
  -> 惯性阻尼收敛
```

### 手势

```text
勾选开关
  -> getUserMedia
  -> HandLandmarker.detectForVideo()
  -> 关键点归一化
  -> One Euro Filter
  -> 手势分类
  -> 连续帧确认
  -> state = tree | nebula
  -> 粒子目标位置插值
```

## 性能预算

| 指标 | 目标 |
|---|---:|
| 基础部署产物 | 小于 1.5 MiB |
| 首屏压缩传输 | 小于 300 KB |
| 桌面端粒子数 | 20,000～26,000 |
| 移动端粒子数 | 12,000～16,000 |
| 手势推理频率 | 15～20 FPS |
| 设备像素比上限 | 桌面 2.0，移动端 1.5 |
| 默认实时阴影 | 关闭 |
| 默认 HDR 环境贴图 | 不使用 |
| 手势资源 | 勾选后异步加载 |

摄像头资源参考体积：

- MediaPipe WASM：约 9.4 MB。
- Hand Landmarker 模型：约 7.8 MB。
- 单个用户首次启用手势时，约增加 17.3 MB 下载量。

手势资源不会进入首屏。对于国内网络环境，建议将 WASM 与模型部署到自有 OSS/CDN，或放在 Nginx 静态目录中并配置长期缓存。

## 云服务器部署

目标环境为 2 核 2 GB 内存云服务器。

服务器只负责提供 HTML、JavaScript、CSS、WASM 和模型文件；3D 渲染和摄像头识别均在用户浏览器中执行。

建议流程：

```text
本地 npm run build
  -> 上传 app/dist/
  -> Nginx 静态托管
  -> 配置 HTTPS
  -> 开启 Brotli/Gzip
  -> 静态资源长期缓存
```

注意事项：

- 摄像头只能在 HTTPS 或 localhost 下使用。
- 服务器无需安装 Node.js，也不需要部署 GPU。
- 用户关闭手势功能后，页面不应继续访问摄像头。
- 手势视频流不得上传服务器。
- 若将手势资源放在自有服务器，应在 CDN 或 Nginx 层做缓存。

## 无障碍与降级

- 所有核心操作都可以在没有摄像头的情况下完成浏览。
- 手势开关必须有可读标签和键盘焦点样式。
- 支持 `prefers-reduced-motion`，关闭自动旋转和强动画。
- WebGL2 不可用时显示静态海报与提示，而不是黑屏。
- 摄像头权限拒绝时显示明确说明和重新尝试入口。

## 验收标准

- 页面加载后默认显示雪夜圣诞树，不自动请求摄像头权限。
- 鼠标和触屏均可围绕树干平滑旋转。
- 拖拽结束后具有自然的惯性减速。
- 勾选“启用手势操控”后才加载摄像头和 MediaPipe。
- 张开手掌可稳定分散粒子。
- 握拳可稳定聚拢为圣诞树。
- 取消勾选后摄像头指示灯关闭，粒子回到树形态。
- 拒绝摄像头权限后，拖拽功能仍正常。
- 手机端没有页面滚动与拖拽冲突。
- 首屏资源与粒子数量满足性能预算。

## 首版范围

首版包含：

- 雪夜场景。
- 粒子圣诞树。
- 鼠标与触屏拖拽旋转。
- 手势开关。
- 单手张开与握拳聚散。
- 摄像头不可用时的降级。
- Nginx 静态部署。

首版暂不包含：

- 用户账号和云端存储。
- 照片上传与云端相册。
- 场景编辑器。
- 视频录制与分享。
- 多手势形态扩展。
- 后端服务与数据库。

## 开发阶段

1. 引入 Aurora Tree Studio 的粒子树与渲染核心，移除无关编辑器功能。
2. 完成雪夜环境、三层雪花、月光与地面光晕。
3. 实现围绕树干的拖拽相机与惯性控制。
4. 增加手势复选框、摄像头生命周期和权限降级。
5. 接入张开手掌与握拳状态机，完成粒子聚散。
6. 做移动端画质分档、性能测试和 Nginx 部署。

## 开源来源与许可证

项目基于：

- [2766792840/christmas-tree-gesture](https://github.com/2766792840/christmas-tree-gesture)
- 原作者版本：Aurora Tree Studio V2.2.0
- 原项目许可证：MIT

正式迁移源码时需要保留原项目 `LICENSE` 和版权说明，并在 `NOTICE.md` 中记录本次修改范围。

第三方组件：

- Three.js — MIT
- MediaPipe Tasks Vision — Apache-2.0
- Vite — MIT

## 当前状态

本地首版已经完成，并已推送到 GitHub 仓库。

已经实现：

- 深蓝雪夜、星空、程序化月轮、飘雪与雪地光晕。
- 默认围绕树干拖拽旋转，带有限俯仰、惯性和滚轮/双指缩放。
- 鼠标和触屏均可操作，未启用摄像头时不会请求权限。
- 独立的“启用手势操控”开关。
- MediaPipe WASM 与模型已本地化，勾选后才加载。
- 张开手掌分散、握拳聚拢，其他手形不会改变场景。
- 取消手势后停止摄像头并让粒子回到树形态。
- 桌面与手机聚焦界面。
- WebGL2 默认兼容路径和 WebGPU 可选加速。

验证状态：

- TypeScript 类型检查通过。
- 25 个单元测试通过。
- 5 个 Playwright E2E 测试通过。
- 桌面 1440×900 和手机 390×844 实际截图检查通过。
- 基础页面约 0.85 MiB；手势资源按需加载，部署总量约 26.5 MiB。

尚未完成：

- 绑定实际云服务器地址和正式域名。
- 配置生产 Nginx、HTTPS 和 DNS。

部署操作继续参考下方“阶段 15”和“阶段 16”。

## 完整实施步骤

以下步骤按“一次只完成一个可验证目标”组织。每一步完成后都应提交一次 Git commit，确保出错时可以单独回退，不要把场景、相机、手势和部署改动混在同一个提交中。

### 实施总览

| 阶段 | 目标 | 主要改动 | 提交信息 |
|---|---|---|---|
| 0 | 准备环境 | 检查 Node、Git、浏览器和服务器 | `chore: initialize snow tree workspace` |
| 1 | 导入基础项目 | 复制 Aurora Tree Studio 源码和许可证 | `chore: import aurora tree baseline` |
| 2 | 建立可运行基线 | 安装依赖、构建、记录原始表现 | `test: verify imported baseline` |
| 3 | 精简原项目 | 移除编辑器、照片、画笔、录制 | `refactor: reduce app to core experience` |
| 4 | 雪夜环境 | 月亮、星空、雪花、雪地和雾 | `feat: add snowy night environment` |
| 5 | 拖拽相机 | 围绕树干旋转、俯仰限制、惯性 | `feat: add orbit drag controls` |
| 6 | 交互状态 | 手势开关、场景状态和输入仲裁 | `feat: add interaction state controller` |
| 7 | 手势资源本地化 | WASM 与模型放入项目 | `chore: self-host mediapipe assets` |
| 8 | 摄像头生命周期 | 授权、启动、停止与释放资源 | `feat: manage optional camera session` |
| 9 | 手势识别 | 张开手掌与握拳分类 | `feat: classify open-palm and fist gestures` |
| 10 | 粒子聚散 | 树形态与星云形态平滑插值 | `feat: morph particles on gesture` |
| 11 | UI 与状态反馈 | 标题、开关、提示和错误状态 | `feat: add focused gesture controls` |
| 12 | 自适应与性能 | 移动端画质分档、降级与暂停 | `perf: tune desktop and mobile rendering` |
| 13 | 自动化验证 | 单元测试、构建检查和交互回归 | `test: cover controls and gesture flow` |
| 14 | 发布准备 | 清理产物、检查资源体积与许可证 | `release: prepare v1.0.0` |
| 15 | 云服务器部署 | Nginx、安全组、目录和 HTTPS | 无代码提交 |
| 16 | 域名解析 | A 记录、备案、访问验证 | 无代码提交 |

## 阶段 0：开发环境与项目准备

### 0.1 确认本机工具

在 Windows PowerShell 中执行：

```powershell
node --version
npm --version
git --version
```

要求：

- Node.js 20.19 或更高版本。
- npm 10 或更高版本。
- Git 可用。
- Chrome、Edge 或 Safari 的较新版本。

### 0.2 确认项目基础信息

先把以下信息记录到自己的部署笔记中：

```text
云服务器公网 IP：__________________
服务器登录用户：__________________
服务器系统：Ubuntu _______________
主域名：__________________________
www 域名：________________________
域名注册商：______________________
DNS 服务商：______________________
服务器所在地域：__________________
```

如果使用中国大陆地域的云服务器，公网网站还需要完成 ICP 备案。香港或海外服务器通常不需要大陆 ICP 备案，但访问速度、域名合规和实名认证要求仍需按服务商规则确认。

### 0.3 创建实施分支

在项目根目录执行：

```powershell
git switch -c codex/snow-night-tree
```

如果当前目录还没有初始化 Git：

```powershell
git init
git add README.md previews
git commit -m "docs: add snow tree specification"
git switch -c codex/snow-night-tree
```

完成标准：

- 后续每个阶段都可以通过 Git 回退。
- README、预览图和源码分别管理。

## 阶段 1：导入 Aurora Tree Studio

### 1.1 拉取上游源码

在项目根目录执行：

```powershell
git clone --depth 1 https://github.com/2766792840/christmas-tree-gesture.git _upstream
New-Item -ItemType Directory -Force app
Copy-Item .\_upstream\app\* .\app\ -Recurse
Copy-Item .\_upstream\LICENSE .\LICENSE
```

不要复制以下内容作为首版部署文件：

- `_upstream\legacy`
- `_upstream\docs`
- `_upstream\app\docs`
- 上游的截图、视频和 benchmark 历史数据

### 1.2 锁定来源

查看上游提交号：

```powershell
git -C .\_upstream rev-parse HEAD
```

新建 `NOTICE.md`，记录：

- 上游仓库地址。
- 使用的提交号。
- Aurora Tree Studio V2.2.0。
- 本项目修改了哪些模块。
- Three.js 和 MediaPipe 的第三方许可证。

完成标准：

- `_upstream` 仅在迁移核对期间保留，确认完成后不要提交到本项目。
- `LICENSE` 和 `NOTICE.md` 已存在。
- `app/package.json`、`app/package-lock.json`、`app/src` 已导入。

提交：

```powershell
git add app LICENSE NOTICE.md
git commit -m "chore: import aurora tree baseline"
```

## 阶段 2：建立可运行基线

### 2.1 安装并运行原项目

```powershell
Set-Location .\app
npm ci
npm run typecheck
npm run dev
```

浏览器打开：

```text
http://127.0.0.1:8782
```

### 2.2 记录原始表现

在修改视觉和交互前记录以下基线：

- 桌面浏览器是否正常显示粒子树。
- 鼠标拖拽是否旋转。
- 滚轮是否缩放。
- 摄像头是否只在点击后启动。
- 控制台是否有错误。
- 生产构建是否成功。

执行一次生产构建：

```powershell
npm run build
```

查看构建结果：

```powershell
Get-ChildItem .\dist -Recurse -File |
  Select-Object FullName, Length |
  Sort-Object Length -Descending
```

本项目第 4 个开源项目在当前版本下的参考基线：

- `dist`：约 0.84 MiB。
- 首屏 gzip 后：约 0.20 MB。
- 手势 WASM 和模型：首次开启时约 17.3 MB。

完成标准：

- 未开始改视觉前，原项目可以稳定运行和构建。
- 已记录一台台式机和一台手机的表现。

提交：

```powershell
git add app
git commit -m "test: verify imported baseline"
```

## 阶段 3：精简为雪夜圣诞树

### 3.1 删除首版不需要的功能

从 UI 和代码入口中移除：

- 场景编辑器。
- 照片上传、照片星球和照片面板。
- 3D 粒子签名画笔。
- PNG、WebM 导出。
- 分享链接。
- 多形态编辑与自定义预设。
- 音乐盒。

暂时保留：

- Three.js 场景和粒子系统。
- MediaPipe 手势基础代码。
- 聚拢与分散粒子状态。
- 渲染质量分档。

### 3.2 简化入口

调整 `app/index.html` 和对应 TypeScript：

- 页面打开后直接显示圣诞树。
- 不再显示“开启摄像头 / 仅鼠标”强制二选一引导层。
- 去掉厚重编辑器面板。
- 只保留一个小型手势复选框和状态提示。

目标界面：

```text
┌──────────────────────────────────────────┐
│ 雪夜圣诞树                   [ ] 手势操控 │
│                                          │
│                  ★                       │
│                 /|\                      │
│                / | \                     │
│               /  |  \                    │
│                                          │
│       拖动旋转 · 滚轮 / 双指缩放          │
└──────────────────────────────────────────┘
```

### 3.3 拆分大文件

`app/src/app/engine.ts` 当前包含较多职责，本阶段只做必要的模块拆分：

- 场景创建与相机控制拆到 `scene/`。
- 手势识别与摄像头生命周期拆到 `gestures/`。
- UI 开关和状态显示拆到 `ui/`。
- 画质与场景参数集中到 `config/`。

不要在同一提交中同时重构算法和改变视觉效果，避免无法定位回归原因。

完成标准：

- 页面启动后直接看到树。
- 页面中不存在照片、笔刷、编辑器和导出入口。
- 原粒子树视觉仍然能够正常渲染。

提交：

```powershell
git add app
git commit -m "refactor: reduce app to core experience"
```

## 阶段 4：制作雪夜场景

### 4.1 建立场景配置

新增：

```text
app/src/config/scene.ts
app/src/config/quality.ts
```

集中定义：

```ts
export const sceneConfig = {
  background: {
    top: '#050817',
    bottom: '#241a3f',
  },
  camera: {
    targetY: 2.4,
    minPolarAngle: Math.PI * 0.28,
    maxPolarAngle: Math.PI * 0.62,
    minDistance: 6,
    maxDistance: 13,
  },
  snow: {
    desktop: 1500,
    mobile: 800,
  },
  particles: {
    desktop: 26000,
    mobile: 14000,
  },
}
```

数字不是最终视觉参数，应在手机上实际调优，但必须通过配置文件管理，不能散落在渲染代码中。

### 4.2 新增夜空与月光

新增 `app/src/scene/sky.ts`：

- 深蓝至紫色渐变天空。
- 远景星点。
- 一轮低亮度暖白月光。
- 地平线附近的雾化层。

不要使用大型天空盒纹理，优先使用程序化渐变和点粒子。

### 4.3 新增雪花

新增 `app/src/scene/snow.ts`：

- 使用 `THREE.Points` 或单个 GPU 粒子系统。
- 分为远、中、近三层。
- 不同层使用不同大小、速度和透明度。
- 雪花循环复用，不持续创建新对象。
- 页面隐藏时暂停雪花更新。

### 4.4 新增雪地与光晕

新增 `app/src/scene/lighting.ts`：

- 树底部使用柔和径向光晕。
- 雪地使用低复杂度平面或程序化雪丘。
- 不开实时阴影。
- 雪地亮度与月光、树顶星芒保持同一色调。

### 4.5 调整树的视觉

保留原粒子树结构，调整：

- 主体颜色为深绿、青绿和少量暖金。
- 局部点缀圣诞红。
- 增加树顶星芒脉动。
- 增加围绕树干的螺旋灯带或光点。
- 不允许大面积高频闪烁。

完成标准：

- 1920×1080 下雪夜层次清晰。
- 390×844 手机竖屏下树完整可见。
- 雪花运动不会遮挡拖拽操作。
- 页面在目标设备上保持可接受帧率。

提交：

```powershell
git add app
git commit -m "feat: add snowy night environment"
```

## 阶段 5：实现围绕树干的拖拽相机

### 5.1 配置相机轨道中心

新增 `app/src/interaction/OrbitDragController.ts`。

相机必须围绕树干中心而不是世界原点：

```ts
controls.target.set(0, sceneConfig.camera.targetY, 0)
```

参数要求：

```ts
controls.enableDamping = true
controls.dampingFactor = 0.06
controls.enablePan = false
controls.minPolarAngle = sceneConfig.camera.minPolarAngle
controls.maxPolarAngle = sceneConfig.camera.maxPolarAngle
controls.minDistance = sceneConfig.camera.minDistance
controls.maxDistance = sceneConfig.camera.maxDistance
```

### 5.2 实现交互行为

- 左键或单指拖动旋转。
- 水平方向支持完整 360°。
- 垂直方向受上下限约束。
- 相机不能穿入雪地。
- 桌面端保留滚轮缩放。
- 移动端按需要保留双指缩放。
- 拖动期间暂停空闲自动旋转。
- 松手后通过阻尼自然停下。
- 画布设置 `touch-action: none`。

### 5.3 添加输入仲裁

新增 `app/src/interaction/InputArbiter.ts`：

```text
拖拽中          -> 暂停自动旋转
拖拽结束        -> 允许空闲呼吸动画
手势切换形态    -> 不改变相机 yaw / pitch
摄像头加载失败  -> 不阻塞指针控制
页面失焦        -> 停止惯性旋转
```

完成标准：

- 未开启摄像头时也能完整旋转。
- 鼠标和触屏行为一致。
- 松开后没有突然停止或持续漂移。
- 相机始终围绕树干中心。

提交：

```powershell
git add app
git commit -m "feat: add orbit drag controls"
```

## 阶段 6：建立场景与手势状态

### 6.1 定义状态

新增 `app/src/interaction/SceneState.ts`：

```ts
type SceneMode = 'tree' | 'nebula'
type GestureMode =
  | 'off'
  | 'requesting-camera'
  | 'loading-model'
  | 'active'
  | 'error'
```

原则：

- `SceneMode` 只控制粒子目标形态。
- `GestureMode` 只控制摄像头和手势识别生命周期。
- UI 不能直接操作 Three.js 对象，只能发送状态事件。

### 6.2 添加工势复选框

在 `app/index.html` 增加：

```html
<label class="gesture-toggle">
  <input id="gestureEnabled" type="checkbox" />
  <span>启用手势操控</span>
</label>
```

状态行为：

| 用户操作 | 系统响应 |
|---|---|
| 页面初次打开 | 复选框关闭，不请求摄像头 |
| 勾选 | 显示用途说明并请求摄像头权限 |
| 授权成功 | 加载模型，进入 `active` |
| 拒绝授权 | 开关恢复关闭，显示错误提示 |
| 取消勾选 | 停止推理、释放摄像头、粒子回到树 |

完成标准：

- 页面加载时 DevTools 网络面板中不会加载 WASM 和模型。
- 取消勾选后摄像头设备指示灯关闭。
- 所有状态都可以通过 UI 和代码观察。

提交：

```powershell
git add app
git commit -m "feat: add interaction state controller"
```

## 阶段 7：把 MediaPipe 资源放进项目

### 7.1 复制 WASM

执行 `npm ci` 后，从：

```text
app/node_modules/@mediapipe/tasks-vision/wasm/
```

复制到：

```text
app/public/mediapipe/wasm/
```

至少保留浏览器运行所需的 SIMD 与 non-SIMD 文件，以兼容更多设备。

### 7.2 下载模型

下载：

```text
https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task
```

保存到：

```text
app/public/mediapipe/models/hand_landmarker.task
```

### 7.3 替换外部地址

在 `app/src/app/engine.ts` 或新的手势配置文件中替换：

```ts
const WASM_BASE = '/mediapipe/wasm'
const MODEL_URL = '/mediapipe/models/hand_landmarker.task'
```

不要继续依赖 jsDelivr 和 Google 模型地址，避免国内网络不稳定。

参考磁盘占用：

- WASM 兼容文件：约 18.7 MB。
- 模型：约 7.8 MB。
- 客户端实际通常只下载其中一套 WASM，加模型约 17.3 MB。

完成标准：

- 打开页面不会加载这些资源。
- 勾选手势后能从本站 `/mediapipe/` 成功加载。
- 服务器无需访问 Google 模型资源。

提交：

```powershell
git add app/public app/src
git commit -m "chore: self-host mediapipe assets"
```

## 阶段 8：实现摄像头生命周期

### 8.1 新建会话控制器

新增 `app/src/gestures/GestureSession.ts`，负责：

- 调用 `navigator.mediaDevices.getUserMedia()`。
- 只请求视频，不请求音频。
- 优先使用前置摄像头。
- 初始化 Hand Landmarker。
- 保存 video、canvas 和检测回调。
- 提供 `start()`、`stop()`、`dispose()`。

建议约束：

```ts
{
  audio: false,
  video: {
    facingMode: 'user',
    width: { ideal: 640 },
    height: { ideal: 480 },
    frameRate: { ideal: 24, max: 30 },
  },
}
```

### 8.2 严格释放资源

`stop()` 必须执行：

```ts
stream.getTracks().forEach((track) => track.stop())
```

同时：

- 停止手势检测循环。
- 停止 `requestVideoFrameCallback`。
- 清空摄像头状态。
- 释放模型引用或关闭 session。
- 将复选框恢复到关闭状态。

### 8.3 错误处理

需要区分：

- 页面不是 HTTPS。
- 用户拒绝摄像头权限。
- 没有摄像头。
- 摄像头被其他应用占用。
- WASM 下载失败。
- 模型加载失败。
- WebGL/GPU 推理失败后切换到 CPU。

完成标准：

- 多次开启和关闭不会保留摄像头流。
- 拒绝权限不会黑屏。
- 断网重试有明确提示。

提交：

```powershell
git add app
git commit -m "feat: manage optional camera session"
```

## 阶段 9：实现张开手掌与握拳识别

### 9.1 保留手部关键点

使用 MediaPipe Hand Landmarker 返回的 21 个关键点。

计算：

- 各手指伸展状态。
- 拇指与食指距离。
- 手掌中心。
- 手掌包围盒尺寸。
- 手腕到中指指根距离。

不要使用画布绝对坐标判断手势。

### 9.2 接入 One Euro Filter

新增或保留 `app/src/gestures/OneEuroFilter.ts`：

- 对关键点坐标和时间戳进行平滑。
- 静止时减少抖动。
- 快速移动时避免明显延迟。

### 9.3 手势分类

新增 `app/src/gestures/GestureController.ts`。

分类规则：

- 四指以上伸展：候选 `open-palm`。
- 四指以上弯曲且拇指收拢：候选 `fist`。
- 连续 6～10 帧保持同一候选后再确认。
- 状态切换使用迟滞阈值。
- 两种状态切换之间设置约 300～500 ms 冷却。
- 超过约 500 ms 未检测到手时，保持最后稳定状态。

手势与场景状态映射：

| 稳定手势 | 场景状态 |
|---|---|
| 张开手掌 | `nebula` |
| 握拳 | `tree` |

完成标准：

- 正面手掌可以稳定触发分散。
- 握拳可以稳定触发聚拢。
- 轻微手抖不会来回切换。
- 手离开画面时形态不会随机跳变。

提交：

```powershell
git add app
git commit -m "feat: classify open-palm and fist gestures"
```

## 阶段 10：实现粒子分散与聚拢

### 10.1 定义两套目标位置

粒子需要保留：

```text
treePosition   -> 圣诞树目标位置
nebulaPosition -> 球体或星云目标位置
mix            -> 0 表示树，1 表示星云
```

不要每帧重建数组，复用 `Float32Array` 和手写 GLSL uniform。

### 10.2 处理过渡

- 手势确认后，`mix` 用 ease-in-out 插值到 0 或 1。
- 过渡时间约 0.8～1.5 秒。
- 每个粒子增加少量随机延迟，避免机械同步移动。
- 过渡期间保持柔和亮度变化。
- 过渡结束后停止无意义的高频计算。

### 10.3 交互规则

- 手势聚散不改变相机位置。
- 拖拽旋转不会打断聚散过渡。
- 取消手势开关时，在 1 秒内平滑回到 `tree`。
- 页面切到后台时，保存目标状态并暂停动画。

完成标准：

- 聚散过程没有整块粒子突然跳跃。
- 低端设备上过渡仍然流畅。
- 分散后仍能辨认出雪夜场景。

提交：

```powershell
git add app
git commit -m "feat: morph particles on gesture"
```

## 阶段 11：完成最终 UI

### 11.1 界面层级

建议只保留三层：

1. 全屏 Three.js 画布。
2. 左上角标题或简短祝福语。
3. 右上角手势复选框与识别状态。

默认隐藏：

- 摄像头预览画面。
- 调试统计数据。
- FPS 面板。
- 粒子编辑器。
- 大段操作说明。

### 11.2 状态反馈

手势开关四周显示简洁状态：

```text
[ ] 手势关闭
[ ] 正在请求摄像头
[ ] 正在加载模型
[✓] 手势已开启 · 等待手
[✓] 手势已开启 · 张开手掌
[✓] 手势已开启 · 握拳
[ ] 摄像头不可用
```

不要把摄像头视频作为背景，以免破坏雪夜氛围。

### 11.3 操作提示

首次打开时可显示一次轻量提示：

```text
拖动旋转
勾选右上角“手势操控”后，可张开手掌分散、握拳聚拢
```

用户主动拖动或关闭提示后，不再重复弹出。

提交：

```powershell
git add app
git commit -m "feat: add focused gesture controls"
```

## 阶段 12：移动端、性能与降级

### 12.1 设备分档

根据以下因素选择画质：

- 屏幕宽度。
- `devicePixelRatio`。
- `navigator.hardwareConcurrency`。
- WebGL2 与 WebGPU 支持情况。
- 页面是否可见。

建议档位：

| 档位 | 粒子数 | 雪花 | DPR |
|---|---:|---:|---:|
| 桌面高画质 | 26,000 | 1,500 | 最大 2.0 |
| 桌面低画质 | 18,000 | 1,000 | 最大 1.5 |
| 手机高画质 | 16,000 | 900 | 最大 1.5 |
| 手机低画质 | 12,000 | 600 | 最大 1.25 |

### 12.2 自动降级

- WebGPU 初始化失败：切换到 WebGL2 FBO。
- WebGL2 不可用：显示静态预览和浏览器兼容提示。
- 连续多秒帧率低于阈值：减少粒子或降低 DPR。
- 页面 `visibilitychange` 为隐藏：暂停渲染与摄像头推理。
- `prefers-reduced-motion`：关闭自动旋转和强脉冲动画。

### 12.3 手机适配

在以下尺寸测试：

- 390×844。
- 360×800。
- 430×932。
- 横屏 844×390。

检查：

- 树顶和雪地没有被裁切。
- 复选框不遮挡树的主体。
- 手势识别状态不换行溢出。
- 单指拖动不会触发页面滚动。
- 双指缩放不会缩放整个网页。

提交：

```powershell
git add app
git commit -m "perf: tune desktop and mobile rendering"
```

## 阶段 13：测试与验收

### 13.1 每次提交前必须执行

```powershell
Set-Location .\app
npm run typecheck
npm run test
npm run build
```

### 13.2 单元测试

至少覆盖：

- 手势状态机。
- 张开手掌与握拳分类。
- 迟滞阈值。
- 连续帧确认。
- 摄像头释放逻辑。
- 画质档位选择。
- `tree` 与 `nebula` 状态转换。

### 13.3 浏览器回归

用 Playwright 覆盖：

- 页面加载后不会自动请求摄像头。
- 默认可以拖拽旋转。
- 复选框关闭时不会加载 MediaPipe。
- 勾选后进入请求授权状态。
- 模拟授权被拒绝时界面仍可操作。
- 检测到张开手掌时进入 `nebula`。
- 检测到握拳时回到 `tree`。
- 取消勾选后摄像头流被停止。

建议在 Chromium 启动参数中使用假摄像头：

```text
--use-fake-device-for-media-stream
--use-fake-ui-for-media-stream
```

### 13.4 人工验收

| 项目 | 通过标准 |
|---|---|
| 首屏 | 不出现黑屏和等待摄像头提示 |
| 拖拽 | 鼠标、触屏均可 360° 环绕 |
| 手势开关 | 只有勾选后才请求权限 |
| 张开手掌 | 粒子平滑分散 |
| 握拳 | 粒子平滑聚拢 |
| 取消手势 | 摄像头关闭并恢复树 |
| 权限拒绝 | 拖拽继续可用 |
| 手机性能 | 中端手机保持可接受帧率 |
| HTTPS | 摄像头可以正常调用 |

提交：

```powershell
git add app
git commit -m "test: cover controls and gesture flow"
```

## 阶段 14：发布构建

### 14.1 最终检查

```powershell
Set-Location .\app
npm ci
npm run typecheck
npm run test
npm run build
```

检查 `dist`：

```powershell
$dist = Get-ChildItem .\dist -Recurse -File |
  Measure-Object Length -Sum

[PSCustomObject]@{
  Files = $dist.Count
  MiB = [math]::Round($dist.Sum / 1MB, 2)
}
```

首版目标：

- 基础 `dist` 小于 1.5 MiB。
- 不含文档、截图、源码和 benchmark 数据。
- 手势资源放在 `dist/mediapipe/`。
- 所有外部字体和资源要么本地化，要么确认可长期访问。

### 14.2 版本与许可证

- 更新 `README.md` 中的当前状态。
- 确认 `LICENSE`。
- 确认 `NOTICE.md`。
- 为 Three.js 和 MediaPipe 保留许可证说明。
- 创建 Git tag：

```powershell
git add .
git commit -m "release: prepare v1.0.0"
git tag v1.0.0
git push origin codex/snow-night-tree
git push origin v1.0.0
```

## 阶段 15：部署到云服务器

仓库已经提供可直接使用的部署材料：

- Nginx 模板：[`deploy/nginx/snow-tree.conf`](deploy/nginx/snow-tree.conf)
- Windows 发布脚本：[`deploy/deploy.ps1`](deploy/deploy.ps1)

完成服务器初始化和 SSH 配置后，可在项目根目录执行：

```powershell
.\deploy\deploy.ps1 -Server 203.0.113.10 -User deploy
```

需要连同 E2E 一起验证时：

```powershell
.\deploy\deploy.ps1 -Server 203.0.113.10 -User deploy -RunE2E
```

脚本会构建、运行类型检查与单元测试、上传到新的时间戳目录，并切换 `current` 软链接。Nginx 首次安装和证书申请仍按下文执行。

以下命令默认服务器为 Ubuntu，域名使用示例占位符：

```text
SERVER_IP = 203.0.113.10
DOMAIN = example.com
WWW_DOMAIN = www.example.com
```

### 15.1 配置云安全组

在云服务器控制台添加入站规则：

| 端口 | 协议 | 来源 | 用途 |
|---:|---|---|---|
| 22 | TCP | 你的固定公网 IP/32 | SSH，尽量不开放给全网 |
| 80 | TCP | 0.0.0.0/0 | HTTP 和证书申请 |
| 443 | TCP | 0.0.0.0/0 | HTTPS |

不要向公网开放：

- `8782`：Vite 开发端口。
- `8783`：Vite Preview 端口。
- Node.js 动态服务端口。

如果同时启用了云安全组和系统防火墙，两处都需要放行。

### 15.2 登录服务器并安装软件

```bash
ssh root@SERVER_IP
apt update
apt upgrade -y
apt install -y nginx certbot python3-certbot-nginx curl
systemctl enable --now nginx
```

如果启用了 UFW：

```bash
ufw allow OpenSSH
ufw allow "Nginx Full"
ufw enable
ufw status
```

如果 SSH 不是 22 端口，应先放行实际 SSH 端口，避免把自己锁在服务器外。

确认 Nginx：

```bash
systemctl status nginx --no-pager
curl -I http://127.0.0.1
```

### 15.3 创建部署用户和目录

建议不要用 root 日常上传文件。

```bash
adduser deploy
usermod -aG sudo deploy
mkdir -p /var/www/snow-tree/releases
chown -R deploy:deploy /var/www/snow-tree
```

后续上传使用 `deploy` 用户：

```bash
ssh deploy@SERVER_IP
```

### 15.4 在本地重新构建

```powershell
Set-Location .\app
npm ci
npm run typecheck
npm run test
npm run build
```

不要上传：

```text
node_modules/
src/
docs/
tests/
*.map
```

只上传：

```text
dist/index.html
dist/assets/
dist/mediapipe/
```

### 15.5 创建带时间戳的发布目录

在服务器执行：

```bash
RELEASE=$(date +%Y%m%d-%H%M%S)
mkdir -p /var/www/snow-tree/releases/$RELEASE
echo $RELEASE
```

记下输出的发布目录名，例如：

```text
20261208-153000
```

### 15.6 从 Windows 上传

在本地 PowerShell 执行：

```powershell
scp -r .\app\dist\* deploy@SERVER_IP:/var/www/snow-tree/releases/20261208-153000/
```

把 `SERVER_IP` 和发布目录名替换成实际值。

上传后检查：

```bash
find /var/www/snow-tree/releases/20261208-153000 -type f
du -sh /var/www/snow-tree/releases/20261208-153000
```

### 15.7 切换当前版本

第一次发布：

```bash
ln -sfn /var/www/snow-tree/releases/20261208-153000 \
  /var/www/snow-tree/current
```

后续发布：

```bash
ln -sfn /var/www/snow-tree/releases/新目录 \
  /var/www/snow-tree/current
```

### 15.8 配置 Nginx

创建：

```text
/etc/nginx/sites-available/snow-tree
```

内容：

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name example.com www.example.com;

    root /var/www/snow-tree/current;
    index index.html;

    gzip on;
    gzip_comp_level 5;
    gzip_min_length 1024;
    gzip_types
        text/plain
        text/css
        application/javascript
        application/json
        application/wasm
        image/svg+xml;

    location /assets/ {
        try_files $uri =404;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location /mediapipe/ {
        try_files $uri =404;
        expires 30d;
        add_header Cache-Control "public";
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(self)" always;
}
```

启用站点：

```bash
sudo ln -s /etc/nginx/sites-available/snow-tree \
  /etc/nginx/sites-enabled/snow-tree
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

验证：

```bash
curl -I -H "Host: example.com" http://127.0.0.1/
curl -I -H "Host: example.com" \
  http://127.0.0.1/mediapipe/models/hand_landmarker.task
```

### 15.9 日志检查

```bash
sudo tail -n 100 /var/log/nginx/access.log
sudo tail -n 100 /var/log/nginx/error.log
```

常见问题：

- `403`：目录权限或 SELinux。
- `404`：发布目录或 `root` 路径错误。
- `502`：本项目不应出现，通常是 Nginx 配成了反向代理。
- 摄像头不可用：HTTPS、权限策略或被其他应用占用。

## 阶段 16：域名解析与 HTTPS

### 16.1 完成域名实名与备案

如果使用中国大陆地域服务器：

1. 在域名注册商完成域名实名认证。
2. 在云服务商完成 ICP 备案。
3. 等待备案通过后再将正式网站域名解析到大陆服务器。
4. 备案主体、网站名称和实际内容应保持一致。

如果服务器在香港或海外，通常不走大陆 ICP 备案流程，但需要确认域名注册商的实名政策和目标访问地区的合规要求。

### 16.2 添加 DNS A 记录

进入域名解析控制台，添加：

| 主机记录 | 类型 | 记录值 | TTL |
|---|---|---|---:|
| `@` | A | 云服务器公网 IPv4 | 600 |
| `www` | A | 云服务器公网 IPv4 | 600 |

示例：

```text
example.com      A  203.0.113.10
www.example.com  A  203.0.113.10
```

如果服务器没有 IPv6，应删除旧的 AAAA 记录，避免部分用户走 IPv6 后失败。

### 16.3 验证解析

Windows：

```powershell
Resolve-DnsName example.com
Resolve-DnsName www.example.com
```

Linux：

```bash
dig +short example.com A
dig +short www.example.com A
```

解析得到的地址必须与云服务器公网 IPv4 一致。

### 16.4 验证 HTTP

```bash
curl -I http://example.com
curl -I http://www.example.com
```

如果 DNS 已生效但无法访问：

- 检查云安全组是否放行 80。
- 检查 Ubuntu 防火墙。
- 检查 Nginx 是否运行。
- 检查 `server_name` 是否包含主域名和 `www`。
- 大陆服务器检查 ICP 备案状态。

### 16.5 申请 HTTPS 证书

DNS 生效且 HTTP 可访问后，在服务器执行：

```bash
sudo certbot --nginx \
  -d example.com \
  -d www.example.com \
  --redirect
```

检查自动续期：

```bash
systemctl status certbot.timer --no-pager
certbot renew --dry-run
```

验证：

```bash
curl -I https://example.com
curl -I https://www.example.com
```

HTTPS 成功后：

- 摄像头权限提示才能正常出现。
- 配置 `Strict-Transport-Security` 之前，先确认所有子域名都可以使用 HTTPS。
- 正式上线时访问 `https://example.com`，不要继续分享 HTTP 或服务器 IP。

## 后续更新与回滚

### 更新流程

1. 本地修改代码。
2. 执行类型检查、测试和生产构建。
3. 上传到一个新的时间戳目录。
4. 上传后先用临时域名或本机 Host 检查。
5. 切换 `current` 软链接。
6. 执行 `nginx -t` 和 `systemctl reload nginx`。
7. 检查首页、静态资源、HTTPS 和摄像头。

### 回滚

查看历史发布：

```bash
ls -lt /var/www/snow-tree/releases
```

切换回上一个版本：

```bash
ln -sfn /var/www/snow-tree/releases/上一个目录 \
  /var/www/snow-tree/current
sudo nginx -t
sudo systemctl reload nginx
```

至少保留最近三个发布目录，确认新版本稳定后再清理更早的版本。

## 上线后检查清单

- [ ] 域名 A 记录正确。
- [ ] HTTP 自动跳转 HTTPS。
- [ ] 页面可以直接显示雪夜圣诞树。
- [ ] 摄像头资源在勾选前不会请求。
- [ ] 勾选手势后浏览器出现权限提示。
- [ ] 拒绝权限后仍可拖拽旋转。
- [ ] 张开手掌可以分散粒子。
- [ ] 握拳可以聚拢粒子。
- [ ] 取消勾选后摄像头关闭。
- [ ] iPhone Safari 和 Android Chrome 至少各测试一次。
- [ ] 桌面浏览器测试鼠标拖拽和滚轮。
- [ ] 服务器 80、443 正常，22 未开放给全网。
- [ ] 证书自动续期检查通过。
- [ ] 首页无 JavaScript 控制台错误。
- [ ] `dist` 不包含源码、测试和文档。
- [ ] 已保留可回滚的上一版本。
