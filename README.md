# 良率99% · GOOD FACTORY

一款原创工厂卡牌 Roguelite。玩家在五个班次内接单、排程、采购设备、交付和对账。首检、返修复检与申报分别记录，客户按合同复核首检溢价。通关需要至少交满四份订单、累计交付至少 38 件，并在终局留下至少 26 金币。

## 运行

推荐 Node.js 22.18 或更新版本。

| 命令 | 用途 |
| --- | --- |
| npm ci | 按锁文件安装依赖 |
| npm run dev | 在本机浏览器运行并实时更新 |
| npm test | 检查生产、采购、现金、种子和审计规则 |
| npm run build | 类型检查并生成可部署的 dist 目录 |
| npm run build:portable | 生成可直接双击打开的 portable/良率99.html |

项目可以导入 EdgeOne Makers 的 Git 集成。项目根目录对应本文件的位置，构建命令为 npm run build，输出目录为 dist。游戏运行只用静态文件。绑定已备案子域名后，可用手机数据网络检查页面访问和全屏行为。

## 操作

点击或拖动手牌到工位，键盘 1 到 6 也能选牌。从左到右的输入顺序对应工位编号，在工位列表用前移或后移调整。浏览器内自动保存当前局，首页可继续。输入种子 GOOD99 可复现固定演示局，适合比较返修构筑、精密构筑与虚报后被复核的结果。

开工前可看加工量与来料风险。实际首检、返修和出货在生产后揭晓。首批缺件时可按现有数量结算，也可以花现金为本单补产一次。补产使用一批新料和一手新牌，合同按两批的真实记录结算。

班后商店同时提供设备和工序图纸。本局最多选两张图纸，每张都会进入后续每一批手牌。可以搭配并联供料与冷却设备追求产量，或用闭环检修消化返修。下一班的订单预告会显示来料风险，选设备和图纸时可以提前针对它。

在 GOOD99 的前三班选择第二张订单。第一班按高速冲压、全量终检出牌，班后买精密夹具并领自适应冲压。第二班继续高速冲压、全量终检，如实领取首检溢价。第三班换用自适应冲压、全量终检，首批会交 7/10 件，可花 2 金币追加一批来料。补产继续用自适应冲压和全量终检，交满且拿到溢价。第四、五班可接第一张订单，用缓存供料、自适应冲压、全量终检交满。

手机浏览器竖着时，游戏画面按横向排版并旋转显示。浏览器或系统切到横屏时，游戏页面随屏幕恢复正常方向。顶栏有全屏按钮，支持浏览器全屏 API 时会进入原生全屏，其他环境使用页内全屏模式。

## 实现

- React 和 TypeScript 界面，Vite 构建静态网页。
- src/game.ts 提供独立的游戏状态和纯规则函数。订单、商店、出牌、逐件生产记录、终局审核都来自种子和操作。
- src/App.tsx 与 src/panels.tsx 提供手牌、工位、商店、合同、原始记录和订单台账。
- src/FactoryStage.tsx 负责动态产线。二维场景沿着工件行进方向显示加工、检验、返修和装箱。
- src/display.tsx 负责旋转、全屏和同一页面内的滚动。src/session.ts 负责本机存档和合成音效。

## 美术与 AI 使用记录

两张插画使用 Codex 内置图像生成工具，分别转成 WebP。标题排版和产线动画由项目代码绘制，图标来自 Lucide。项目的代码、界面和示例玩法也有 Codex 生成及修改。参赛通知列出的 AI 辅助范围与此制作记录需要一并核对。

### public/factory-cover.webp

> Create one ORIGINAL retro-industrial game key artwork for a Chinese indie factory deck-building roguelite. Landscape 16:9 illustration, no text no numbers no symbols no watermark. A detailed compact isometric automated assembly line diorama from 3/4 top camera: safety-orange stamping press, teal automated inspection gantry, yellow articulated repair robot, moving small square steel casings and ribbed navy belts, atop a parchment ivory blueprint floor with very faint grid. Machinery concentrated in center and right with ample open parchment especially left. Flat cream backdrop toward outside edges. Stylized industrial product render, bespoke toy-like machined metal, tactile material, soft ambient shadows, crisp geometric forms, deep midnight ink details. Warm cream, burnt orange, deep muted indigo, petrol teal. Striking composition usable as a game title illustration. Original, no logos and no UI overlays.

### public/factory-cards.webp

> A single square 3-by-3 sprite atlas of exactly nine ORIGINAL industrial game card illustrations, equal square cells in a perfectly orthogonal 3x3 grid. No grid lines, no text, no labels, no logos, no characters. Each cell uses seamless uniform deep blue-black background (#141d24), no floor horizon. Every illustration is centered in its own equal square cell with wide padding (object fills 65 percent). Detailed clean 3D/isometric miniature product-style illustration, crisp side light, charming chunky metal toys, worn enamel, coordinated restrained industrial palette of baked orange, ivory, sea green and gunmetal. Row 1 left to right: (1) compact manual industrial stamping press with handwheel, yellow; (2) ordinary factory pressing machine with two gray support posts, green; (3) high-speed orange stamping machine with round flywheel and silver ram. Row 2 left to right: (4) ice-blue industrial cooling fan with vented grille and small frosty detail; (5) calibration machine with brass adjustment dial and probe; (6) stacked silver feeder trays with components. Row 3 left to right: (7) orange repair workbench with wrench and a vice; (8) teal optical inspection gantry with a bright mint scanning beam over a gray workpiece; (9) fast in-line scanning head with a motion trail over a dark belt. Each object one distinct silhouette. This sprite atlas is an original reusable game asset and will be cropped into exactly nine equal areas.
