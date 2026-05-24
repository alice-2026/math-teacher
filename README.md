# MathExplorer - 初中数学拓展自学平台

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)
[![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

## 📚 项目简介

MathExplorer 是一个面向初中生的数学拓展自学平台，难度介于学校课程与奥数之间。通过可视化、互动化、游戏化的方式，帮助学生深入理解数学本质，培养数学思维。

### ✨ 特性

- 🎯 **拓展型课程体系**：覆盖七、八、九年级完整内容 + 拓展专题
- 🎮 **游戏化学习**：成就系统、积分等级、学习连续天数、挑战模式
- 📊 **智能进度追踪**：知识地图、错题本、间隔重复复习
- 🔬 **交互式学习工具**：几何画板、函数图像生成器、个人笔记
- 💾 **离线优先**：PWA 支持，数据完全本地存储
- 🆓 **免费开源**：MIT 许可证，社区可贡献内容
- 🔒 **隐私友好**：无数据上传，用户完全控制自己的数据

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- npm >= 9.0.0

### 安装

```bash
# 克隆仓库
git clone https://github.com/your-username/math-explorer.git
cd math-explorer

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

访问 http://localhost:3000 查看应用。

### 构建

```bash
# 构建生产版本
npm run build

# 预览生产构建
npm run preview
```

### 内容编译

```bash
# 生成 SVG 图形
npm run generate:diagrams

# 验证图形正确性
npm run test:diagrams

# 编译题库（YAML → JSON）
npm run compile:problems

# 验证内容格式
npm run validate:content
```

## 📖 项目结构

```
math-explorer/
├── content/              # 题库源文件（YAML）
│   └── problems/
│       ├── 7-grade/
│       ├── 8-grade/
│       └── 9-grade/
├── public/              # 静态资源
│   ├── diagrams/        # 预生成的 SVG 图形
│   └── data/            # 编译后的题库 JSON
├── src/
│   ├── components/      # React 组件
│   ├── db/              # 数据库层（Dexie.js）
│   ├── lib/             # 工具库
│   ├── routes/          # 路由组件
│   └── types/           # TypeScript 类型
├── scripts/             # 构建脚本
│   ├── generate-diagrams.ts
│   └── compile-problems.ts
└── tests/               # 测试文件
    └── diagrams/        # SVG 验证测试
```

## 🛠️ 技术栈

- **前端框架**：Vite + React 18 + TypeScript
- **路由**：React Router v6
- **样式**：TailwindCSS
- **数学公式**：KaTeX
- **数据可视化**：D3.js
- **本地存储**：Dexie.js (IndexedDB)
- **状态管理**：Zustand
- **测试**：Vitest + Playwright
- **部署**：GitHub Pages

## 📝 内容贡献

我们欢迎社区贡献！详情请查看 [CONTRIBUTING.md](./CONTRIBUTING.md)。

### 贡献题库

1. 复制 `content/examples/problem-template.yaml`
2. 按照格式填写题目内容
3. 运行 `npm run validate:content` 验证格式
4. 提交 Pull Request

## 📄 许可证

本项目采用 [MIT 许可证](./LICENSE)。

## 🙏 致谢

- 教育心理学理论指导：Piaget, Vygotsky, Sweller, Deci & Ryan
- 初中数学教学大纲参考：人教版初中数学教材
- 开源社区提供的优秀工具库

## 📞 联系方式

- 问题反馈：[GitHub Issues](https://github.com/your-username/math-explorer/issues)
- 讨论交流：[GitHub Discussions](https://github.com/your-username/math-explorer/discussions)

---

**MathExplorer** - 让数学学习更深入、更有趣！🎓
