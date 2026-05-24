# MathExplorer 技术设计文档

**Change:** math-explorer-platform  
**Date:** 2026-05-24  
**Status:** Draft  
**Author:** AI Assistant

---

## 1. 概述

本文档详细描述 MathExplorer（初中数学拓展自学平台）的技术实现方案，包括数据库设计、SVG 图形生成系统、核心组件架构、游戏化引擎等关键技术细节。

### 1.1 设计目标

- ✅ 纯前端静态网站，零服务器成本
- ✅ 离线优先，数据完全本地存储
- ✅ 高性能，Lighthouse 评分 90+
- ✅ 可扩展，支持社区贡献内容
- ✅ 类型安全，TypeScript 全覆盖
- ✅ 自动化测试，Playwright 验证 SVG 图形

### 1.2 技术约束

- 部署平台：GitHub Pages
- 无后端 API
- 无运行时 AI 调用
- 无 SEO 需求
- 浏览器兼容性：现代浏览器（Chrome 90+, Firefox 88+, Safari 14+）

---

## 2. 数据库设计

### 2.1 Dexie.js Schema

```typescript
import Dexie, { Table } from 'dexie';

export interface ProblemAttempt {
  id?: number;
  problemId: string;
  conceptId: string;
  correct: boolean;
  timeSpent: number;        // 秒
  attempts: number;         // 尝试次数
  hintUsed: boolean;
  timestamp: Date;
}

export interface ConceptProgress {
  conceptId: string;
  status: 'not_started' | 'learning' | 'practicing' | 'mastered';
  problemsAttempted: number;
  problemsCorrect: number;
  accuracy: number;         // 0-100
  lastPracticed: Date;
  nextReview: Date;         // 间隔重复
  masteryScore: number;     // 0-100
}

export interface UserAchievement {
  achievementId: string;
  unlockedAt: Date;
  progress: number;         // 0-100
}

export interface StudySession {
  id?: number;
  startTime: Date;
  endTime: Date;
  duration: number;         // 分钟
  problemsSolved: number;
  conceptsExplored: string[];
}

export interface UserNote {
  id?: number;
  conceptId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSettings {
  key: string;              // 'main'
  theme: 'light' | 'dark';
  fontSize: 'small' | 'medium' | 'large';
  soundEnabled: boolean;
  streak: number;
  lastStudyDate: string;    // YYYY-MM-DD
  totalStudyTime: number;   // 分钟
}

class MathExplorerDB extends Dexie {
  attempts!: Table<ProblemAttempt>;
  conceptProgress!: Table<ConceptProgress>;
  achievements!: Table<UserAchievement>;
  studySessions!: Table<StudySession>;
  notes!: Table<UserNote>;
  settings!: Table<UserSettings>;

  constructor() {
    super('MathExplorerDB');
    
    this.version(1).stores({
      attempts: '++id, problemId, conceptId, timestamp',
      conceptProgress: 'conceptId, status, lastPracticed, nextReview, accuracy',
      achievements: 'achievementId, unlockedAt',
      studySessions: '++id, startTime, endTime',
      notes: '++id, conceptId, updatedAt',
      settings: 'key'
    });
  }
}

export const db = new MathExplorerDB();
```

### 2.2 索引策略

- `attempts`: 按 problemId 和 timestamp 索引，支持快速查询历史记录
- `conceptProgress`: 按 conceptId 主键，accuracy 和 nextReview 索引支持薄弱点查询和复习提醒
- `studySessions`: 按 startTime 索引，支持时间范围查询

### 2.3 数据迁移策略

```typescript
// 未来版本升级
this.version(2).stores({
  // 新增表或字段
}).upgrade(async (tx) => {
  // 数据迁移逻辑
});
```

---

## 3. SVG 图形生成系统

### 3.1 架构设计

```
YAML 配置 ──→ DiagramGenerator ──→ SVG 字符串 ──→ 文件输出
                    ↓
            ValidationResult
```

### 3.2 生成器接口

```typescript
export interface DiagramConfig {
  type: string;
  params: Record<string, any>;
  style?: {
    width?: number;
    height?: number;
    colors?: Record<string, string>;
    strokeWidth?: number;
  };
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export interface DiagramGenerator {
  generate(config: DiagramConfig): string;
  validate(svg: string, config: DiagramConfig): ValidationResult;
}
```

### 3.3 数轴生成器实现

```typescript
export class NumberLineGenerator implements DiagramGenerator {
  generate(config: DiagramConfig): string {
    const { min, max, highlight, ticks, labels } = config.params;
    const { width = 800, height = 100 } = config.style || {};
    
    const range = max - min;
    const padding = 50;
    const lineWidth = width - 2 * padding;
    const yCenter = height / 2;
    
    const xScale = (value: number) => padding + ((value - min) / range) * lineWidth;
    
    let svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
  <!-- 轴线 -->
  <line x1="${padding}" y1="${yCenter}" x2="${width - padding}" y2="${yCenter}" 
        stroke="black" stroke-width="2"/>
  
  <!-- 右箭头 -->
  <polygon points="${width - padding},${yCenter} ${width - padding - 10},${yCenter - 5} ${width - padding - 10},${yCenter + 5}" 
           fill="black"/>
`;
    
    // 生成刻度
    if (ticks) {
      for (let i = min; i <= max; i++) {
        const x = xScale(i);
        svg += `
  <!-- 刻度 ${i} -->
  <line x1="${x}" y1="${yCenter - 8}" x2="${x}" y2="${yCenter + 8}" 
        stroke="black" stroke-width="1.5"/>
  <text x="${x}" y="${yCenter + 25}" text-anchor="middle" font-size="14">${i}</text>`;
      }
    }
    
    // 高亮点
    if (highlight !== undefined) {
      const x = xScale(highlight);
      svg += `
  <!-- 高亮点 -->
  <circle cx="${x}" cy="${yCenter}" r="6" fill="red" data-highlight="true" data-value="${highlight}"/>`;
    }
    
    svg += `\n</svg>`;
    return svg;
  }
  
  validate(svg: string, config: DiagramConfig): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];
    
    // 检查必需元素
    if (!svg.includes('<line')) {
      errors.push('Missing axis line');
    }
    
    if (!svg.includes('data-highlight') && config.params.highlight !== undefined) {
      errors.push('Missing highlight element');
    }
    
    // 检查数值正确性
    const highlightMatch = svg.match(/data-value="(-?\d+)"/);
    if (highlightMatch) {
      const value = parseInt(highlightMatch[1]);
      if (value < config.params.min || value > config.params.max) {
        errors.push(`Highlight value ${value} out of range [${config.params.min}, ${config.params.max}]`);
      }
    }
    
    return {
      valid: errors.length === 0,
      errors,
      warnings
    };
  }
}
```

### 3.4 其他生成器

- **CoordinateSystemGenerator**: 坐标系（支持函数图像）
- **GeometryShapesGenerator**: 几何图形（三角形、圆、多边形）
- **FunctionGraphGenerator**: 函数图像（一次、二次、反比例）
- **BarChartGenerator**: 统计图表（柱状图、饼图）
- **GeometricProofGenerator**: 几何证明辅助图（辅助线、角度标注）

### 3.5 生成脚本

```typescript
// scripts/generate-diagrams.ts

import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import { NumberLineGenerator, /* ... */ } from '../src/lib/svg-generators';

const generators = {
  number_line: new NumberLineGenerator(),
  coordinate_system: new CoordinateSystemGenerator(),
  // ...
};

async function generateDiagrams() {
  const contentDir = path.join(__dirname, '../content/problems');
  const outputDir = path.join(__dirname, '../public/diagrams');
  
  // 递归查找所有 YAML 文件
  const yamlFiles = findAllYamlFiles(contentDir);
  
  for (const file of yamlFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const data = yaml.load(content) as any;
    
    // 处理所有 diagram 配置
    for (const problem of data.problems || []) {
      if (problem.diagram) {
        const generator = generators[problem.diagram.type];
        if (!generator) {
          console.error(`Unknown diagram type: ${problem.diagram.type}`);
          continue;
        }
        
        const svg = generator.generate(problem.diagram);
        const outputPath = path.join(outputDir, `${problem.id}.svg`);
        
        fs.writeFileSync(outputPath, svg);
        console.log(`Generated: ${outputPath}`);
      }
    }
  }
}

generateDiagrams();
```

---

## 4. Playwright 验证系统

### 4.1 验证测试结构

```typescript
// tests/diagrams/verify-diagrams.spec.ts

import { test, expect } from '@playwright/test';
import { parseSVG, ValidationResult } from '../../scripts/svg-utils';

test.describe('SVG 图形验证', () => {
  test.beforeEach(async ({ page }) => {
    // 可选：设置通用配置
  });
  
  test('数轴图形正确性 - eq-01', async ({ page }) => {
    await verifyDiagram(page, 'eq-01-numberline.svg', {
      type: 'number_line',
      expectedElements: {
        axis: 1,
        ticks: 11,
        highlights: 1
      },
      highlightValue: 2
    });
  });
  
  test('几何图形角度标注 - triangle-angles', async ({ page }) => {
    await verifyDiagram(page, 'triangle-angles.svg', {
      type: 'geometry',
      expectedElements: {
        triangle: 1,
        angleLabels: 3
      },
      angleSum: 180
    });
  });
});

async function verifyDiagram(page: Page, filename: string, config: VerificationConfig) {
  // 1. 加载 SVG
  await page.goto(`/diagrams/${filename}`);
  
  // 2. 截图对比（可选，首次运行生成基准）
  const screenshot = await page.screenshot();
  await expect(screenshot).toMatchSnapshot(filename.replace('.svg', '.png'), {
    threshold: 0.1
  });
  
  // 3. 解析 SVG 内容
  const svgContent = await page.content();
  const parsed = parseSVG(svgContent);
  
  // 4. 验证元素数量
  for (const [element, count] of Object.entries(config.expectedElements)) {
    const elements = parsed.querySelectorAll(`.${element}`);
    expect(elements.length).toBe(count);
  }
  
  // 5. 验证特定属性
  if (config.highlightValue !== undefined) {
    const highlight = parsed.querySelector('[data-highlight="true"]');
    expect(highlight).toBeTruthy();
    expect(highlight.getAttribute('data-value')).toBe(String(config.highlightValue));
  }
}
```

### 4.2 验证工具函数

```typescript
// scripts/svg-utils.ts

import { DOMParser } from '@xmldom/xmldom';

export function parseSVG(svgString: string): Document {
  const parser = new DOMParser();
  return parser.parseFromString(svgString, 'image/svg+xml');
}

export function extractElements(svgString: string, selector: string): Element[] {
  const doc = parseSVG(svgString);
  return Array.from(doc.querySelectorAll(selector));
}

export function checkAttribute(svgString: string, selector: string, attribute: string, expectedValue: string): boolean {
  const doc = parseSVG(svgString);
  const element = doc.querySelector(selector);
  return element?.getAttribute(attribute) === expectedValue;
}
```

### 4.3 CI 集成

```yaml
# .github/workflows/deploy.yml

- name: Generate diagrams
  run: npm run generate:diagrams

- name: Verify diagrams
  run: npm run test:diagrams
  
- name: Upload diagram test results
  if: failure()
  uses: actions/upload-artifact@v4
  with:
    name: diagram-test-results
    path: test-results/
```

---

## 5. 核心组件设计

### 5.1 知识地图组件

```typescript
// src/components/knowledge-map/KnowledgeMap.tsx

interface KnowledgeMapProps {
  grade: number;
  onSelectConcept: (conceptId: string) => void;
  progress: Record<string, ConceptProgress>;
}

export const KnowledgeMap: React.FC<KnowledgeMapProps> = ({
  grade,
  onSelectConcept,
  progress
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  
  return (
    <div className="knowledge-map-container">
      <MapControls onZoom={setZoom} onPan={setPan} />
      <svg className="knowledge-map-svg">
        {/* 知识点节点 */}
        {concepts.map(concept => (
          <ConceptNode
            key={concept.id}
            concept={concept}
            progress={progress[concept.id]}
            onClick={() => onSelectConcept(concept.id)}
          />
        ))}
        
        {/* 依赖关系连线 */}
        {dependencies.map(dep => (
          <DependencyLine
            key={`${dep.from}-${dep.to}`}
            from={dep.from}
            to={dep.to}
          />
        ))}
      </svg>
    </div>
  );
};
```

### 5.2 题目组件

```typescript
// src/components/problems/ProblemViewer.tsx

interface ProblemViewerProps {
  problem: Problem;
  onSubmit: (answer: any) => void;
  onHint: () => void;
  showExplanation: boolean;
}

export const ProblemViewer: React.FC<ProblemViewerProps> = ({
  problem,
  onSubmit,
  onHint,
  showExplanation
}) => {
  const [answer, setAnswer] = useState<any>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  
  const handleSubmit = () => {
    const isCorrect = checkAnswer(answer, problem);
    const feedback = isCorrect ? problem.feedback.correct : problem.feedback.incorrect;
    setFeedback({ correct: isCorrect, message: feedback });
    onSubmit({ answer, correct: isCorrect });
  };
  
  return (
    <div className="problem-viewer">
      <ProblemHeader problem={problem} />
      
      {/* 题目内容 */}
      <ProblemContent problem={problem} />
      
      {/* 图形 */}
      {problem.diagram && (
        <DiagramViewer diagram={problem.diagram} />
      )}
      
      {/* 答题区域 */}
      <AnswerInput
        type={problem.type}
        value={answer}
        onChange={setAnswer}
        options={problem.options}
      />
      
      {/* 提示按钮 */}
      <HintButton onClick={onHint} hintsUsed={feedback?.hintsUsed || 0} />
      
      {/* 提交按钮 */}
      <SubmitButton onClick={handleSubmit} disabled={!answer} />
      
      {/* 反馈 */}
      {feedback && (
        <FeedbackDisplay feedback={feedback} />
      )}
      
      {/* 解答 */}
      {showExplanation && (
        <Explanation explanation={problem.explanation} />
      )}
    </div>
  );
};
```

### 5.3 游戏化组件

```typescript
// src/components/achievements/AchievementBadge.tsx

interface AchievementBadgeProps {
  achievement: Achievement;
  unlocked: boolean;
  progress: number;
  onUnlock?: () => void;
}

export const AchievementBadge: React.FC<AchievementBadgeProps> = ({
  achievement,
  unlocked,
  progress,
  onUnlock
}) => {
  const [showAnimation, setShowAnimation] = useState(false);
  
  useEffect(() => {
    if (unlocked && !showAnimation) {
      setShowAnimation(true);
      onUnlock?.();
    }
  }, [unlocked]);
  
  return (
    <div className={`achievement-badge ${unlocked ? 'unlocked' : 'locked'}`}>
      <div className="badge-icon">
        <img src={achievement.icon} alt={achievement.title} />
        {showAnimation && <UnlockAnimation />}
      </div>
      
      <div className="badge-info">
        <h3>{achievement.title}</h3>
        <p>{achievement.description}</p>
        
        {!unlocked && (
          <ProgressBar value={progress} max={100} />
        )}
      </div>
    </div>
  );
};
```

---

## 6. 游戏化引擎

### 6.1 成就检查器

```typescript
// src/lib/game-engine/achievement-checker.ts

export class AchievementChecker {
  private db: MathExplorerDB;
  
  constructor(db: MathExplorerDB) {
    this.db = db;
  }
  
  async checkAllAchievements(): Promise<string[]> {
    const achievements = await this.loadAchievements();
    const unlocked: string[] = [];
    
    for (const achievement of achievements) {
      const isUnlocked = await this.checkAchievement(achievement);
      if (isUnlocked) {
        unlocked.push(achievement.id);
      }
    }
    
    return unlocked;
  }
  
  async checkAchievement(achievement: Achievement): Promise<boolean> {
    switch (achievement.criteria.type) {
      case 'problem_solved':
        return this.checkProblemSolved(achievement);
      case 'streak':
        return this.checkStreak(achievement);
      case 'accuracy':
        return this.checkAccuracy(achievement);
      case 'concept_mastered':
        return this.checkConceptMastered(achievement);
      default:
        return false;
    }
  }
  
  private async checkProblemSolved(achievement: Achievement): Promise<boolean> {
    const count = await this.db.attempts.count();
    return count >= achievement.criteria.target;
  }
  
  private async checkStreak(achievement: Achievement): Promise<boolean> {
    const settings = await this.db.settings.get('main');
    return (settings?.streak || 0) >= achievement.criteria.target;
  }
  
  private async checkAccuracy(achievement: Achievement): Promise<boolean> {
    const total = await this.db.attempts.count();
    const correct = await this.db.attempts.where('correct').equals(true).count();
    
    if (total === 0) return false;
    
    const accuracy = (correct / total) * 100;
    return accuracy >= achievement.criteria.target;
  }
  
  private async checkConceptMastered(achievement: Achievement): Promise<boolean> {
    const mastered = await this.db.conceptProgress
      .where('status')
      .equals('mastered')
      .count();
    
    return mastered >= achievement.criteria.target;
  }
}
```

### 6.2 间隔重复算法

```typescript
// src/lib/game-engine/spaced-repetition.ts

export function calculateNextReview(
  accuracy: number,
  currentInterval: number = 0
): number {
  // SM-2 简化版
  let interval: number;
  
  if (accuracy >= 90) {
    interval = currentInterval === 0 ? 1 : currentInterval * 2;
    interval = Math.min(interval, 30); // 最大 30 天
  } else if (accuracy >= 70) {
    interval = Math.max(1, currentInterval / 2);
  } else {
    interval = 1; // 明天复习
  }
  
  return interval;
}

export function getDueConcepts(concepts: ConceptProgress[]): string[] {
  const now = new Date();
  
  return concepts
    .filter(c => new Date(c.nextReview) <= now)
    .map(c => c.conceptId);
}
```

---

## 7. 内容编译系统

### 7.1 YAML Schema 定义

```typescript
// scripts/schema.ts

import { z } from 'zod';

export const ProblemSchema = z.object({
  id: z.string(),
  type: z.enum(['multiple_choice', 'fill_blank', 'interactive']),
  difficulty: z.number().min(1).max(5),
  question: z.string(),
  diagram: z.object({
    type: z.string(),
    params: z.record(z.any()),
    output: z.string().optional()
  }).optional(),
  options: z.array(z.object({
    text: z.string(),
    correct: z.boolean()
  })).optional(),
  feedback: z.object({
    correct: z.string(),
    incorrect: z.string(),
    incorrect_common: z.array(z.object({
      pattern: z.string(),
      hint: z.string()
    })).optional()
  }),
  hint: z.string(),
  explanation: z.string(),
  learning_objective: z.string().optional(),
  common_mistakes: z.array(z.string()).optional(),
  related_problems: z.array(z.string()).optional()
});

export const ContentMetaSchema = z.object({
  id: z.string(),
  grade: z.number(),
  semester: z.enum(['上', '下']),
  chapter: z.string(),
  topic: z.string(),
  tags: z.array(z.string())
});

export const ContentFileSchema = z.object({
  meta: ContentMetaSchema,
  concepts: z.array(z.object({
    id: z.string(),
    name: z.string(),
    description: z.string()
  })),
  problems: z.array(ProblemSchema)
});
```

### 7.2 编译脚本

```typescript
// scripts/compile-problems.ts

import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import { ContentFileSchema } from './schema';

async function compileProblems() {
  const contentDir = path.join(__dirname, '../content/problems');
  const outputDir = path.join(__dirname, '../public/data');
  
  const allProblems = [];
  const conceptMap = {};
  
  // 递归编译所有 YAML 文件
  const files = findAllYamlFiles(contentDir);
  
  for (const file of files) {
    const content = fs.readFileSync(file, 'utf8');
    const data = yaml.load(content);
    
    // 验证 schema
    const validated = ContentFileSchema.parse(data);
    
    // 提取概念
    for (const concept of validated.concepts) {
      conceptMap[concept.id] = {
        ...concept,
        grade: validated.meta.grade,
        chapter: validated.meta.chapter
      };
    }
    
    // 收集题目
    for (const problem of validated.problems) {
      allProblems.push({
        ...problem,
        meta: validated.meta
      });
    }
  }
  
  // 输出 JSON
  fs.writeFileSync(
    path.join(outputDir, 'problems.json'),
    JSON.stringify(allProblems, null, 2)
  );
  
  fs.writeFileSync(
    path.join(outputDir, 'concepts.json'),
    JSON.stringify(conceptMap, null, 2)
  );
  
  // 生成 TypeScript 类型
  generateTypes(allProblems);
  
  console.log(`Compiled ${allProblems.length} problems`);
}

compileProblems();
```

---

## 8. 性能优化策略

### 8.1 代码分割

```typescript
// vite.config.ts

export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'katex': ['katex'],
          'd3': ['d3'],
          'dexie': ['dexie'],
          'react-vendor': ['react', 'react-dom', 'react-router-dom']
        }
      }
    }
  }
});
```

### 8.2 懒加载路由

```typescript
// src/routes/index.tsx

import { lazy, Suspense } from 'react';

const KnowledgeMap = lazy(() => import('../components/knowledge-map/KnowledgeMap'));
const ProblemViewer = lazy(() => import('../components/problems/ProblemViewer'));
const ProgressDashboard = lazy(() => import('../components/progress/ProgressDashboard'));

export const routes = [
  {
    path: '/grade/:grade',
    element: (
      <Suspense fallback={<LoadingSpinner />}>
        <KnowledgeMap />
      </Suspense>
    )
  },
  {
    path: '/problem/:problemId',
    element: (
      <Suspense fallback={<LoadingSpinner />}>
        <ProblemViewer />
      </Suspense>
    )
  }
];
```

### 8.3 题库按需加载

```typescript
// src/lib/problem-loader.ts

const problemCache = new Map<string, Problem[]>();

export async function loadProblems(grade: number, topic: string): Promise<Problem[]> {
  const cacheKey = `${grade}-${topic}`;
  
  if (problemCache.has(cacheKey)) {
    return problemCache.get(cacheKey)!;
  }
  
  const response = await fetch(`/data/problems/${grade}/${topic}.json`);
  const problems = await response.json();
  
  problemCache.set(cacheKey, problems);
  return problems;
}
```

---

## 9. 测试策略

### 9.1 测试金字塔

```
        /\
       /  \  E2E (Playwright)
      /----\
     /      \  Integration
    /--------\
   /          \  Unit (Vitest)
  /------------\
```

### 9.2 单元测试示例

```typescript
// tests/unit/spaced-repetition.test.ts

import { describe, it, expect } from 'vitest';
import { calculateNextReview } from '../../src/lib/game-engine/spaced-repetition';

describe('间隔重复算法', () => {
  it('高正确率应该延长复习间隔', () => {
    const interval = calculateNextReview(95, 1);
    expect(interval).toBeGreaterThan(1);
  });
  
  it('低正确率应该缩短复习间隔', () => {
    const interval = calculateNextReview(50, 7);
    expect(interval).toBeLessThanOrEqual(1);
  });
  
  it('最大间隔不超过 30 天', () => {
    const interval = calculateNextReview(100, 20);
    expect(interval).toBeLessThanOrEqual(30);
  });
});
```

### 9.3 集成测试示例

```typescript
// tests/integration/learning-flow.test.ts

import { test, expect } from '@playwright/test';

test('完整学习流程', async ({ page }) => {
  // 1. 访问知识地图
  await page.goto('/grade/7');
  await expect(page.locator('text=有理数')).toBeVisible();
  
  // 2. 选择知识点
  await page.click('text=有理数');
  await expect(page).toHaveURL(/\/concept\/.*/);
  
  // 3. 查看概念讲解
  await expect(page.locator('.concept-content')).toBeVisible();
  
  // 4. 进入练习
  await page.click('text=开始练习');
  await expect(page).toHaveURL(/\/problem\/.*/);
  
  // 5. 答题
  await page.click('.option:nth-child(2)');
  await page.click('text=提交');
  
  // 6. 查看反馈
  await expect(page.locator('.feedback')).toBeVisible();
  
  // 7. 检查数据是否保存
  const storedData = await page.evaluate(() => {
    return localStorage.getItem('MathExplorerDB');
  });
  expect(storedData).toBeTruthy();
});
```

---

## 10. 部署与 CI/CD

### 10.1 GitHub Actions 工作流

```yaml
# .github/workflows/deploy.yml

name: Deploy to GitHub Pages

on:
  push:
    branches: ['main']
  pull_request:
    branches: ['main']

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      
      - run: npm ci
      - run: npm run lint
      - run: npm run generate:diagrams
      - run: npm run test:diagrams
      - run: npm run compile:problems
      - run: npm run test:unit
      - run: npm run test:integration
      
  build-and-deploy:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      
      - run: npm ci
      - run: npm run build
      
      - uses: actions/upload-pages-artifact@v3
        with:
          path: ./dist
          
      - uses: actions/deploy-pages@v4
```

---

## 11. 安全与隐私

### 11.1 数据本地化

- 所有学习数据存储在 IndexedDB（用户浏览器本地）
- 无数据上传到服务器
- 无第三方追踪脚本
- 用户完全控制数据（导出/导入/删除）

### 11.2 Content Security Policy

```html
<!-- index.html -->
<meta http-equiv="Content-Security-Policy" 
      content="default-src 'self'; 
               script-src 'self' 'unsafe-inline'; 
               style-src 'self' 'unsafe-inline'; 
               img-src 'self' data: blob:; 
               font-src 'self' data:;">
```

---

## 12. 可扩展性设计

### 12.1 插件系统（Phase 2 预留）

```typescript
// src/lib/plugin-system.ts

export interface Plugin {
  name: string;
  version: string;
  install: (context: PluginContext) => void;
  uninstall: (context: PluginContext) => void;
}

export interface PluginContext {
  db: MathExplorerDB;
  router: Router;
  eventBus: EventBus;
}

class PluginManager {
  private plugins: Map<string, Plugin> = new Map();
  
  register(plugin: Plugin) {
    this.plugins.set(plugin.name, plugin);
    plugin.install(this.getContext());
  }
  
  unregister(name: string) {
    const plugin = this.plugins.get(name);
    if (plugin) {
      plugin.uninstall(this.getContext());
      this.plugins.delete(name);
    }
  }
}
```

### 12.2 云端同步接口（Phase 2 预留）

```typescript
// src/lib/sync-api.ts（预留）

export interface SyncProvider {
  login: () => Promise<string>;
  upload: (data: ExportData) => Promise<void>;
  download: () => Promise<ExportData>;
  resolveConflicts: (local: ExportData, remote: ExportData) => Promise<ExportData>;
}
```

---

## 13. 风险与缓解

### 13.1 技术风险

| 风险 | 影响 | 缓解措施 |
|-----|------|---------|
| IndexedDB 存储空间限制 | 数据丢失 | 定期导出提醒，压缩数据 |
| 浏览器兼容性 | 部分用户无法使用 | 渐进增强，优雅降级 |
| SVG 生成错误 | 图形显示错误 | Playwright 自动化验证 |
| 构建时间过长 | 开发效率低 | 增量构建，缓存优化 |

### 13.2 内容风险

| 风险 | 影响 | 缓解措施 |
|-----|------|---------|
| 题库错误 | 学习效果差 | 多重审核，社区反馈 |
| SVG 图形不准确 | 误导学生 | 数学教师审核，自动化验证 |
| 难度不当 | 挫败或无聊 | 教育心理学专家评审 |

---

## 14. 里程碑与时间线

### Phase 1-3（MVP）：3 个月
- 项目基础架构
- 内容管理系统
- 七年级上册内容
- 核心学习功能

### Phase 4-6：2 个月
- 学习数据与进度追踪
- 游戏化系统
- 学习工具

### Phase 7-9：2 个月
- 完整七年级内容
- 测试与优化
- 文档与发布

### Phase 10：3-4 个月
- 八、九年级内容
- 拓展专题
- 社区贡献

**总计**：10-12 个月（完整版本）

---

## 15. 结论

本技术设计文档详细描述了 MathExplorer 的实现方案，通过纯前端架构、预生成 SVG 图形、本地数据存储等技术手段，实现了零成本部署、离线优先、隐私友好的数学学习平台。设计充分考虑了可扩展性，为未来功能预留了接口。

关键技术亮点：
1. ✅ SVG 预生成 + Playwright 验证系统
2. ✅ IndexedDB 本地数据存储 + 导出/导入
3. ✅ 游戏化引擎（成就、间隔重复）
4. ✅ YAML 题库编译系统
5. ✅ 完整的测试策略（单元、集成、E2E）

下一步：进入 Build 阶段，按照 tasks.md 逐步实施。
