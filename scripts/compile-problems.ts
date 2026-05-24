import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ProblemMeta {
  id: string;
  grade: number;
  semester: string;
  chapter: string;
  topic: string;
  tags: string[];
}

interface Concept {
  id: string;
  name: string;
  description: string;
}

interface Problem {
  id: string;
  type: string;
  concept: string;
  difficulty: number;
  question: string;
  options?: Array<{ text: string; correct: boolean }>;
  answer?: string;
  feedback?: {
    correct?: string;
    incorrect?: string;
  };
  explanation?: string;
  diagram?: string;
}

interface CompiledProblemSet {
  meta: ProblemMeta;
  concepts: Concept[];
  problems: Problem[];
  compiledAt: string;
}

interface CompiledIndex {
  version: string;
  compiledAt: string;
  totalProblems: number;
  byGrade: Record<number, number>;
  byType: Record<string, number>;
  files: string[];
}

function compileYamlFile(filePath: string): CompiledProblemSet {
  const content = fs.readFileSync(filePath, 'utf-8');
  const data = yaml.load(content) as any;

  return {
    meta: data.meta,
    concepts: data.concepts || [],
    problems: data.problems || [],
    compiledAt: new Date().toISOString(),
  };
}

function validateProblemSet(data: CompiledProblemSet): string[] {
  const errors: string[] = [];

  // 验证 meta
  if (!data.meta?.id) {
    errors.push('Missing meta.id');
  }
  if (!data.meta?.grade || data.meta.grade < 7 || data.meta.grade > 9) {
    errors.push('meta.grade must be 7, 8, or 9');
  }

  // 验证 concepts
  if (!data.concepts || data.concepts.length === 0) {
    errors.push('At least one concept is required');
  }

  // 验证 problems
  if (!data.problems || data.problems.length === 0) {
    errors.push('At least one problem is required');
  }

  data.problems.forEach((problem, index) => {
    if (!problem.id) {
      errors.push(`Problem ${index}: Missing id`);
    }
    if (!problem.type) {
      errors.push(`Problem ${problem.id || index}: Missing type`);
    }
    if (!problem.question) {
      errors.push(`Problem ${problem.id || index}: Missing question`);
    }
    if (!problem.concept) {
      errors.push(`Problem ${problem.id || index}: Missing concept`);
    }
    if (!problem.difficulty || problem.difficulty < 1 || problem.difficulty > 5) {
      errors.push(`Problem ${problem.id || index}: difficulty must be 1-5`);
    }

    // 验证多选题
    if (problem.type === 'multiple_choice') {
      if (!problem.options || problem.options.length < 2) {
        errors.push(`Problem ${problem.id || index}: multiple_choice requires at least 2 options`);
      }
      const hasCorrect = problem.options?.some((opt: any) => opt.correct);
      if (!hasCorrect) {
        errors.push(`Problem ${problem.id || index}: multiple_choice must have at least one correct option`);
      }
    }
  });

  return errors;
}

function main() {
  console.log('🔨 Compiling problem sets from YAML to JSON...\n');

  const contentDir = path.resolve(__dirname, '../content/problems');
  const outputDir = path.resolve(__dirname, '../src/data/problems');

  // 创建输出目录
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const allFiles: string[] = [];
  const byGrade: Record<number, number> = {};
  const byType: Record<string, number> = {};
  let totalProblems = 0;

  // 递归查找所有 YAML 文件
  function findYamlFiles(dir: string): string[] {
    const files: string[] = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...findYamlFiles(fullPath));
      } else if (entry.isFile() && (entry.name.endsWith('.yaml') || entry.name.endsWith('.yml'))) {
        files.push(fullPath);
      }
    }

    return files;
  }

  const yamlFiles = findYamlFiles(contentDir);
  console.log(`Found ${yamlFiles.length} YAML files to compile\n`);

  let successCount = 0;
  let errorCount = 0;

  for (const yamlFile of yamlFiles) {
    const relativePath = path.relative(contentDir, yamlFile);
    console.log(`📄 Processing: ${relativePath}`);

    try {
      // 编译 YAML
      const compiled = compileYamlFile(yamlFile);

      // 验证
      const errors = validateProblemSet(compiled);
      if (errors.length > 0) {
        console.error(`   ❌ Validation errors:`);
        errors.forEach(err => console.error(`      - ${err}`));
        errorCount++;
        continue;
      }

      // 生成输出路径
      const outputFileName = relativePath.replace(/\.ya?ml$/, '.json');
      const outputFile = path.join(outputDir, outputFileName);

      // 创建输出子目录
      const outputSubDir = path.dirname(outputFile);
      if (!fs.existsSync(outputSubDir)) {
        fs.mkdirSync(outputSubDir, { recursive: true });
      }

      // 写入 JSON
      fs.writeFileSync(outputFile, JSON.stringify(compiled, null, 2), 'utf-8');

      // 统计
      const grade = compiled.meta.grade;
      byGrade[grade] = (byGrade[grade] || 0) + compiled.problems.length;
      totalProblems += compiled.problems.length;

      compiled.problems.forEach((p: any) => {
        byType[p.type] = (byType[p.type] || 0) + 1;
      });

      allFiles.push(outputFileName);
      successCount++;

      console.log(`   ✅ Compiled: ${compiled.problems.length} problems → ${outputFileName}`);
    } catch (error) {
      console.error(`   ❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      errorCount++;
    }
  }

  // 生成索引文件
  const index: CompiledIndex = {
    version: '1.0.0',
    compiledAt: new Date().toISOString(),
    totalProblems,
    byGrade,
    byType,
    files: allFiles,
  };

  const indexPath = path.join(outputDir, 'index.json');
  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2), 'utf-8');

  // 输出统计
  console.log('\n📊 Compilation Summary:');
  console.log(`   Total files: ${yamlFiles.length}`);
  console.log(`   Successful: ${successCount}`);
  console.log(`   Failed: ${errorCount}`);
  console.log(`   Total problems: ${totalProblems}`);
  console.log(`\n   By grade:`);
  Object.entries(byGrade).forEach(([grade, count]) => {
    console.log(`      Grade ${grade}: ${count} problems`);
  });
  console.log(`\n   By type:`);
  Object.entries(byType).forEach(([type, count]) => {
    console.log(`      ${type}: ${count} problems`);
  });

  console.log(`\n✅ Index file generated: ${indexPath}`);
  console.log('\n🎉 Compilation complete!\n');

  if (errorCount > 0) {
    process.exit(1);
  }
}

main();
