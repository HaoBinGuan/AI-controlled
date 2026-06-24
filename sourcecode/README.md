# 我用 AI 统治了世界 · 模拟器

面向短视频传播的 2.5D AI 接管世界模拟器（正式源码）。

## 技术栈

- React 19 + TypeScript + Three.js (R3F)
- Vite 6
- Vitest + Testing Library

## 本地开发

```bash
cd sourcecode
npm install
npm run dev
```

浏览器访问 `http://localhost:5173`，完整流程：开场 → 选 AI → 选落点 → 主循环 → 结局报告。

## 常用命令

```bash
npm run dev        # 启动开发服务器
npm run build      # 类型检查 + 生产构建
npm run test       # 55 项测试
npm run typecheck  # TypeScript 检查
```

## 目录结构

```
sourcecode/src/
├── game/           # 引擎、反制、GameProvider
├── screens/        # 开场 / 选原型 / 落点 / 结局
├── components/     # HUD、地图、面板
├── models/         # WorldState、Ending 等
└── data/           # 策略卡静态数据
```

## 当前进度

执行清单第十五至三十步已在源码中实现，详见 `/status/15-30-完整玩法闭环.md`（待人工审核打勾）。

可玩 HTML 参考实现见 `/demo`。
