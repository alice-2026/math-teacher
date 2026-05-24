# MathExplorer - 高层架构设计

## 技术栈选择

### 前端框架
- **Vite + React 18+**：轻量、快速构建，适合 GitHub Pages 纯静态部署
- **TypeScript 5+**：类型安全，提高代码质量
- **React Router v6**：客户端路由，无需服务端
- **TailwindCSS + shadcn/ui**：高效 UI 开发，一致的设计系统

### 数学渲染
- **KaTeX**：数学公式渲染，比 MathJax 快 3-5 倍
- **自定义 SVG 生成器**：几何图形、函数图像预生成
- **D3.js / FunctionPlot**：数据可视化、函数绘图

### 数据存储
- **IndexedDB via Dexie.js**：浏览器本地大容量存储
- **LocalStorage**：用户偏好设置
- **导出/导入**：JSON 文件格式，用户完全控制数据

### 内容管理
- **YAML 源文件**：题库、课程配置（人类可读可编辑）
- **构建时编译**：YAML → JSON（优化运行时加载）
- **TypeScript 类型生成**：从 YAML schema 自动生成类型定义

### 图形系统
- **预生成 SVG**：开发阶段生成，零运行时开销
- **Playwright 验证**：自动化截图对比、元素检查
- **图形生成器库**：数轴、坐标系、几何图形、函数图像等

### 部署
- **GitHub Pages**：免费托管，全球 CDN
- **GitHub Actions**：自动 CI/CD（构建 → 测试 → 部署）
- **PWA**：vite-plugin-pwa，离线可用，原生体验

## 系统架构

```
┌────────────────────────────────────────────────────────────┐
│                     用户浏览器                              │
├────────────────────────────────────────────────────────────┤
│                                                            │
│  ┌──────────────────────────────────────────────────────┐ │
│  │              React 应用（SPA）                        │ │
│  ├──────────────────────────────────────────────────────┤ │
│  │                                                      │ │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐    │ │
│  │  │ 知识地图   │  │ 题目浏览器 │  │ 学习分析   │    │ │
│  │  │ 组件       │  │ 组件       │  │ 仪表盘     │    │ │
│  │  └────────────┘  └────────────┘  └────────────┘    │ │
│  │                                                      │ │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐    │ │
│  │  │ SVG 图形   │  │ KaTeX 公式 │  │ 游戏化     │    │ │
│  │  │ 渲染器     │  │ 渲染器     │  │ 引擎       │    │ │
│  │  └────────────┘  └────────────┘  └────────────┘    │ │
│  │                                                      │ │
│  └──────────────────────┬───────────────────────────────┘ │
│                         │                                 │
│                         ▼                                 │
│  ┌──────────────────────────────────────────────────────┐ │
│  │         Dexie.js (IndexedDB 封装)                    │ │
│  ├──────────────────────────────────────────────────────┤ │
│  │  • 学习进度    • 错题本      • 成就系统              │ │
│  │  • 学习会话    • 用户笔记    • 配置设置              │ │
│  └──────────────────────────────────────────────────────┘ │
│                                                            │
└────────────────────────────────────────────────────────────┘

构建流程（开发阶段）：

YAML 题库 ──┐
            ├─→ 编译脚本 ──→ JSON 题库 ──→ public/data/
SVG 配置 ──┘                     │
                                 ▼
                          Playwright 验证
                                 │
                                 ▼
                          验证报告（通过/失败）

Vite 构建 ──→ 产物优化 ──→ dist/ ──→ GitHub Pages
```

## 数据流

### 学习流程

```
学生选择知识点
    ↓
加载知识地图（JSON）
    ↓
显示概念讲解（MDX + KaTeX）
    ↓
展示示例题（预生成 SVG + 解题步骤）
    ↓
进入练习模式
    ↓
加载题库（JSON，按需加载）
    ↓
学生答题 ──→ 即时反馈
    ↓
记录答题结果 ──→ IndexedDB
    ↓
更新掌握度 ──→ 知识地图进度
    ↓
检查成就解锁 ──→ 通知学生
    ↓
推荐下一步学习
```

### 数据存储结构

```
IndexedDB: MathExplorerDB
├─ attempts（答题记录）
│  ├─ problemId
│  ├─ correct
│  ├─ timeSpent
│  ├─ hintUsed
│  └─ timestamp
│
├─ conceptProgress（知识点进度）
│  ├─ conceptId
│  ├─ status（not_started/learning/practicing/mastered）
│  ├─ accuracy
│  ├─ lastPracticed
│  └─ nextReview（间隔重复）
│
├─ achievements（成就解锁）
│  ├─ achievementId
│  ├─ unlockedAt
│  └─ progress
│
├─ studySessions（学习会话）
│  ├─ startTime
│  ├─ endTime
│  ├─ duration
│  └─ problemsSolved
│
├─ notes（用户笔记）
│  ├─ conceptId
│  ├─ content
│  └─ updatedAt
│
└─ settings（用户设置）
   ├─ theme
   ├─ fontSize
   ├─ streak
   └─ lastStudyDate
```

## 内容组织

### 按年级结构

```
content/
├─ problems/
│  ├─ 7-grade/
│  │  ├─ algebra/
│  │  │  ├─ linear-equations.yaml
│  │  │  └─ ...
│  │  ├─ geometry/
│  │  └─ statistics/
│  ├─ 8-grade/
│  └─ 9-grade/
├─ topics/（拓展专题）
│  ├─ math-thinking/
│  ├─ high-school-bridge/
│  └─ cross-disciplinary/
└─ diagrams/（SVG 配置）
   └─ ...
```

### 题目 YAML 格式

```yaml
meta:
  id: "7-algebra-eq-01"
  grade: 7
  chapter: "第三章 一元一次方程"
  topic: "方程的概念与解法"

concepts:
  - id: "concept_eq_01"
    name: "方程的定义"

problems:
  - id: "prob_eq_01_01"
    type: "multiple_choice"
    difficulty: 1  # 1-5 级
    question: "下列哪个是方程 $2x + 3 = 7$ 的解？"
    diagram:
      type: "number_line"
      params: { min: -2, max: 5, highlight: 2 }
    options: [...]
    feedback:
      correct: "..."
      incorrect: "..."
    hint: "..."
    explanation: "..."
```

## 图形生成系统

### SVG 生成器架构

```typescript
interface DiagramGenerator {
  generate(config: DiagramConfig): string;
  validate(svg: string): ValidationResult;
}

// 生成器类型
- NumberLineGenerator（数轴）
- CoordinateSystemGenerator（坐标系）
- GeometryShapesGenerator（几何图形）
- FunctionGraphGenerator（函数图像）
- BarChartGenerator（统计图表）
- GeometricProofGenerator（几何证明辅助图）
```

### Playwright 验证流程

```typescript
test('SVG 图形正确性', async ({ page }) => {
  // 1. 加载 SVG
  await page.goto('/diagrams/eq-01.svg');
  
  // 2. 截图对比
  const screenshot = await page.screenshot();
  expect(screenshot).toMatchSnapshot('baseline.png');
  
  // 3. 验证关键元素
  const svgContent = await page.content();
  const parsed = parseSVG(svgContent);
  
  // 4. 检查坐标、标注、高亮点
  expect(parsed.querySelector('[data-highlight]')).toBeTruthy();
});
```

## 游戏化引擎

### 成就系统设计

```typescript
interface Achievement {
  id: string;
  title: string;
  category: 'exploration' | 'thinking' | 'habit' | 'milestone';
  criteria: {
    type: 'problem_solved' | 'streak' | 'accuracy' | 'concept_mastered';
    target: number;
  };
}

// 成就类别
- 学习探索类：鼓励好奇心
- 思维能力类：鼓励深度思考
- 学习习惯类：鼓励持续性
- 里程碑类：记录成长
```

### 间隔重复算法（SM-2 简化版）

```typescript
function calculateNextReview(accuracy: number): Date {
  let daysUntilReview: number;
  
  if (accuracy >= 90) daysUntilReview = 7;
  else if (accuracy >= 70) daysUntilReview = 3;
  else daysUntilReview = 1;
  
  return new Date(now + daysUntilReview * 24h);
}
```

## 性能优化策略

### 代码分割

```typescript
// vite.config.ts
build: {
  rollupOptions: {
    output: {
      manualChunks: {
        'katex': ['katex'],
        'd3': ['d3'],
        'dexie': ['dexie']
      }
    }
  }
}
```

### 题库按需加载

```typescript
// 动态 import
const loadProblems = async (grade: number, topic: string) => {
  const module = await import(`../data/problems/${grade}/${topic}.json`);
  return module.default;
};
```

### PWA 缓存策略

```typescript
// vite-plugin-pwa 配置
workbox: {
  globPatterns: ['**/*.{js,css,html,svg,png,json}'],
  runtimeCaching: [
    {
      urlPattern: /\/data\/.*\.json$/,
      handler: 'CacheFirst',
      options: {
        cacheName: 'problems-cache',
        expiration: { maxEntries: 100 }
      }
    }
  ]
}
```

## 部署流程

### GitHub Actions CI/CD

```yaml
on: push to main
steps:
  1. Checkout
  2. Setup Node
  3. npm ci
  4. npm run generate:diagrams
  5. npm run test:diagrams（Playwright 验证）
  6. npm run compile:problems
  7. npm run build
  8. Deploy to GitHub Pages
```

## 安全与隐私

- ✅ 所有数据存储在用户浏览器本地
- ✅ 无用户账号系统
- ✅ 无数据上传到服务器
- ✅ 用户完全控制自己的数据（导出/导入）
- ✅ 无第三方追踪
- ✅ HTTPS（GitHub Pages 默认支持）

## 可扩展性

### Phase 2 预留接口

- 云端同步 API（可选）
- 社交功能接口
- 教师/家长仪表盘
- 移动端原生 App（React Native / Capacitor）

### 社区贡献

- 开放题库 YAML schema
- 内容贡献指南文档
- Pull Request 模板
- 自动化内容验证 CI
