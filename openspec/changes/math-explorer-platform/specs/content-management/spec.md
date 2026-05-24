# Content Management Capability Spec

## Overview

题库和课程内容的管理系统，支持 YAML 源文件编写、自动化编译、SVG 图形生成和验证。

## Requirements

### Requirement: YAML 题库编辑

系统 SHALL 提供结构化的 YAML 格式用于编写题库内容。

#### Scenario: 编写题目
- **WHEN** 内容作者创建新题目
- **THEN** 使用 YAML 格式编写题目元数据、问题、选项、反馈
- **AND** 支持 KaTeX 数学公式语法
- **AND** 可以引用预定义的 SVG 图形配置
- **AND** 包含 learning_objective 和 common_mistakes 字段

#### Scenario: 定义图形配置
- **WHEN** 题目需要图形
- **THEN** 在 YAML 中定义 diagram 配置
- **AND** 指定图形类型（number_line, coordinate_system, geometry 等）
- **AND** 提供图形参数（坐标、高亮点、标注等）
- **AND** 指定输出文件名

### Requirement: 内容编译

系统 SHALL 在构建时将 YAML 编译为优化的 JSON 格式。

#### Scenario: 编译题库
- **WHEN** 运行 `npm run compile:problems`
- **THEN** 递归扫描 content/problems 目录下所有 YAML 文件
- **AND** 验证每个文件符合 schema
- **AND** 提取所有题目到 public/data/problems.json
- **AND** 提取所有概念到 public/data/concepts.json
- **AND** 生成 TypeScript 类型定义文件

#### Scenario: Schema 验证
- **WHEN** YAML 文件格式错误
- **THEN** 编译脚本输出错误信息
- **AND** 指出错误位置和原因
- **AND** 停止编译流程
- **AND** 返回非零退出码

#### Scenario: 增量编译
- **WHEN** 只有部分 YAML 文件更新
- **THEN** 编译脚本检测文件变化
- **AND** 只重新编译变化的文件
- **AND** 更新对应的 JSON 输出
- **AND** 保持未变化文件不变

### Requirement: SVG 图形生成

系统 SHALL 根据 YAML 配置自动生成 SVG 图形。

#### Scenario: 生成数轴图形
- **WHEN** 运行 `npm run generate:diagrams`
- **THEN** 读取所有 YAML 文件中的 diagram 配置
- **AND** 调用 NumberLineGenerator 生成 SVG
- **AND** 输出到 public/diagrams/ 目录
- **AND** 文件名与 problem ID 对应
- **AND** SVG 包含 data-* 属性用于验证

#### Scenario: 生成几何图形
- **WHEN** diagram.type 为 'geometry'
- **THEN** 调用 GeometryShapesGenerator
- **AND** 根据参数生成三角形、圆、多边形等
- **AND** 支持角度标注、辅助线
- **AND** 输出标准 SVG 格式

#### Scenario: 图形样式定制
- **WHEN** YAML 中定义 style 配置
- **THEN** 生成器应用自定义颜色、线宽、尺寸
- **AND** 保持整体视觉一致性
- **AND** 支持暗色模式配色

### Requirement: Playwright 图形验证

系统 SHALL 自动验证生成的 SVG 图形正确性。

#### Scenario: 运行图形验证
- **WHEN** 运行 `npm run test:diagrams`
- **THEN** Playwright 启动无头浏览器
- **AND** 逐个加载所有 SVG 文件
- **AND** 截图对比基准图
- **AND** 检查关键元素存在性
- **AND** 验证数值正确性（坐标、角度等）

#### Scenario: 截图对比
- **WHEN** 首次运行验证
- **THEN** 生成基准截图并保存
- **WHEN** 后续运行验证
- **THEN** 对比当前截图与基准图
- **AND** 容忍度 threshold = 0.1
- **AND** 差异超过阈值时标记失败

#### Scenario: 元素验证
- **WHEN** 验证数轴图形
- **THEN** 检查轴线存在
- **AND** 检查刻度数量正确
- **AND** 检查高亮点位置准确
- **AND** 检查 data-value 属性正确

#### Scenario: 验证失败处理
- **WHEN** 图形验证失败
- **THEN** 生成详细的失败报告
- **AND** 保存差异截图
- **AND** 指出失败原因
- **AND** 退出码非零
- **AND** CI 流程中断

### Requirement: 内容组织

系统 SHALL 按年级和主题组织内容文件。

#### Scenario: 目录结构
- **WHEN** 查看 content/problems 目录
- **THEN** 按年级分组（7-grade, 8-grade, 9-grade）
- **AND** 按主题分组（algebra, geometry, statistics）
- **AND** 每个 YAML 文件对应一个知识点
- **AND** 文件名与知识点 ID 对应

#### Scenario: 拓展专题
- **WHEN** 查看 content/topics 目录
- **THEN** 包含 math-thinking（数学思想方法）
- **AND** 包含 high-school-bridge（初高中衔接）
- **AND** 包含 cross-disciplinary（跨学科应用）
- **AND** 独立于年级结构

### Requirement: 内容贡献指南

系统 SHALL 提供清晰的文档指导社区贡献内容。

#### Scenario: 阅读贡献指南
- **WHEN** 开发者访问 CONTRIBUTING.md
- **THEN** 显示 YAML 格式规范
- **AND** 提供完整示例
- **AND** 说明图形配置方法
- **AND** 列出常见错误和解决方案
- **AND** 提供 Pull Request 模板

#### Scenario: 使用模板
- **WHEN** 贡献者创建新题库文件
- **THEN** 使用提供的 YAML 模板
- **AND** 填写所有必需字段
- **AND** 运行本地验证脚本
- **AND** 确保通过所有检查后提交 PR

## Technical Constraints

- YAML schema 使用 Zod 定义和验证
- SVG 生成器必须实现 DiagramGenerator 接口
- Playwright 验证使用截图对比 + 元素检查双重验证
- 编译产物必须包含在 Git 仓库中（GitHub Pages 需要）
- 所有图形必须通过验证才能合并到 main 分支

## Success Metrics

- 题库编译成功率 > 99%
- SVG 图形验证通过率 > 98%
- 新贡献者能够按照指南成功提交内容
- 内容审核时间 < 3 天
