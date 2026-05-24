import { ProblemSet, ProblemIndex, Problem } from '../types/problem';

class ProblemLoader {
  private index: ProblemIndex | null = null;
  private cache: Map<string, ProblemSet> = new Map();
  private baseUrl: string;

  constructor(baseUrl: string = '/src/data/problems') {
    this.baseUrl = baseUrl;
  }

  /**
   * 加载题库索引
   */
  async loadIndex(): Promise<ProblemIndex> {
    if (this.index) {
      return this.index;
    }

    try {
      const response = await fetch(`${this.baseUrl}/index.json`);
      if (!response.ok) {
        throw new Error(`Failed to load index: ${response.statusText}`);
      }

      this.index = await response.json();
      return this.index!;
    } catch (error) {
      console.error('Error loading problem index:', error);
      throw error;
    }
  }

  /**
   * 按需加载单个题库文件
   */
  async loadProblemSet(fileName: string): Promise<ProblemSet> {
    // 检查缓存
    if (this.cache.has(fileName)) {
      return this.cache.get(fileName)!;
    }

    try {
      const response = await fetch(`${this.baseUrl}/${fileName}`);
      if (!response.ok) {
        throw new Error(`Failed to load problem set: ${response.statusText}`);
      }

      const problemSet: ProblemSet = await response.json();
      this.cache.set(fileName, problemSet);
      
      return problemSet;
    } catch (error) {
      console.error(`Error loading problem set ${fileName}:`, error);
      throw error;
    }
  }

  /**
   * 按年级加载所有题库
   */
  async loadByGrade(grade: number): Promise<ProblemSet[]> {
    const index = await this.loadIndex();
    const problemSets: ProblemSet[] = [];

    // 查找该年级的所有文件
    const gradeFiles = index.files.filter(file => {
      // 假设文件名包含年级信息，如 "7-grade/algebra/linear-equations.json"
      return file.includes(`${grade}-grade`) || file.includes(`${grade}_grade`);
    });

    // 并发加载所有文件
    const loadPromises = gradeFiles.map(file => this.loadProblemSet(file));
    const results = await Promise.allSettled(loadPromises);

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        problemSets.push(result.value);
      } else {
        console.error(`Failed to load ${gradeFiles[index]}:`, result.reason);
      }
    });

    return problemSets;
  }

  /**
   * 按知识点ID查找题目
   */
  async findByConcept(conceptId: string): Promise<Problem[]> {
    const index = await this.loadIndex();
    const problems: Problem[] = [];

    // 加载所有题库并查找匹配的题目
    const loadPromises = index.files.map(file => this.loadProblemSet(file));
    const results = await Promise.allSettled(loadPromises);

    results.forEach(result => {
      if (result.status === 'fulfilled') {
        const matchingProblems = result.value.problems.filter(
          p => p.concept === conceptId
        );
        problems.push(...matchingProblems);
      }
    });

    return problems;
  }

  /**
   * 按难度查找题目
   */
  async findByDifficulty(grade: number, difficulty: number): Promise<Problem[]> {
    const problemSets = await this.loadByGrade(grade);
    const problems: Problem[] = [];

    problemSets.forEach(problemSet => {
      const matchingProblems = problemSet.problems.filter(
        p => p.difficulty === difficulty
      );
      problems.push(...matchingProblems);
    });

    return problems;
  }

  /**
   * 按标签查找题目
   */
  async findByTag(tag: string): Promise<Problem[]> {
    const index = await this.loadIndex();
    const problems: Problem[] = [];

    const loadPromises = index.files.map(file => this.loadProblemSet(file));
    const results = await Promise.allSettled(loadPromises);

    results.forEach(result => {
      if (result.status === 'fulfilled') {
        const problemSet = result.value;
        if (problemSet.meta.tags.includes(tag)) {
          problems.push(...problemSet.problems);
        }
      }
    });

    return problems;
  }

  /**
   * 获取统计信息
   */
  async getStats() {
    const index = await this.loadIndex();
    
    return {
      totalProblems: index.totalProblems,
      byGrade: index.byGrade,
      byType: index.byType,
      totalFiles: index.files.length,
      compiledAt: index.compiledAt,
    };
  }

  /**
   * 清空缓存
   */
  clearCache() {
    this.cache.clear();
    this.index = null;
  }
}

// 导出单例
export const problemLoader = new ProblemLoader();
