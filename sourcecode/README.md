# 我用 AI 统治了世界 · 模拟器

面向短视频传播的 2.5D AI 接管世界模拟器（MVP 源码）。

## 技术栈

- React 19 + TypeScript
- Vite 6
- Vitest + Testing Library

## 环境要求

- Node.js 20+
- npm 10+

## 本地开发

```bash
cd sourcecode
npm install
npm run dev
```

浏览器访问终端输出的本地地址（默认 `http://localhost:5173`）。

## 常用命令

```bash
npm run dev        # 启动开发服务器
npm run build      # 类型检查 + 生产构建
npm run preview    # 预览生产构建
npm run test       # 运行全部测试
npm run typecheck  # 仅 TypeScript 类型检查
```

## 目录结构

```
sourcecode/
├── index.html          # 入口 HTML
├── src/
│   ├── App.tsx         # 应用主页面（第十二步基础页）
│   ├── constants.ts    # 项目常量
│   ├── main.tsx        # React 挂载入口
│   ├── styles/         # 全局样式（第三步视觉规范）
│   └── test/           # 测试配置与用例
├── vite.config.ts
└── vitest.config.ts
```

## 当前进度

- [x] 第十二步：应用基础项目 + 主页面壳
- [ ] 第十三步：主界面五区布局
- [ ] 后续：状态模型、地图、策略交互

策划与原型文档见仓库 `/status` 与 `/prototype` 目录。
