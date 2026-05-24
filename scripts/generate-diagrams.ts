import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import { fileURLToPath } from 'url';
import { NumberLineGenerator } from '../src/lib/svg-generators/number-line';
import { DiagramConfig } from '../src/lib/svg-generators/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const generators = {
  number_line: new NumberLineGenerator(),
  // 后续添加更多生成器
  // coordinate_system: new CoordinateSystemGenerator(),
  // geometry_shapes: new GeometryShapesGenerator(),
  // function_graph: new FunctionGraphGenerator(),
  // bar_chart: new BarChartGenerator(),
};

function generateSVG(config: DiagramConfig): string {
  const generator = generators[config.type as keyof typeof generators];
  
  if (!generator) {
    throw new Error(`Unknown diagram type: ${config.type}`);
  }

  const svg = generator.generate(config);
  
  // 验证生成的 SVG
  const validation = generator.validate(svg, config);
  if (!validation.valid) {
    console.error('SVG validation failed:', validation.errors);
    throw new Error(`SVG validation failed: ${validation.errors.join(', ')}`);
  }

  return svg;
}

function processYamlFile(yamlPath: string): Array<{ id: string; svg: string }> {
  const content = fs.readFileSync(yamlPath, 'utf-8');
  const data = yaml.load(content) as any;

  const results: Array<{ id: string; svg: string }> = [];

  if (data.problems) {
    data.problems.forEach((problem: any) => {
      if (problem.diagram) {
        try {
          const config = typeof problem.diagram === 'string' 
            ? yaml.load(problem.diagram) 
            : problem.diagram;
          
          const svg = generateSVG(config);
          results.push({
            id: problem.id,
            svg,
          });
        } catch (error) {
          console.error(`Failed to generate diagram for problem ${problem.id}:`, error);
        }
      }
    });
  }

  return results;
}

function main() {
  console.log('🎨 Generating SVG diagrams from YAML...\n');

  const contentDir = path.resolve(__dirname, '../content/problems');
  const outputDir = path.resolve(__dirname, '../src/data/diagrams');

  // 创建输出目录
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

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
  console.log(`Found ${yamlFiles.length} YAML files to process\n`);

  let totalDiagrams = 0;
  let successCount = 0;
  let errorCount = 0;

  for (const yamlFile of yamlFiles) {
    const relativePath = path.relative(contentDir, yamlFile);
    console.log(`📄 Processing: ${relativePath}`);

    try {
      const diagrams = processYamlFile(yamlFile);
      
      diagrams.forEach(({ id, svg }) => {
        // 生成输出文件名
        const outputFile = path.join(outputDir, `${id}.svg`);
        fs.writeFileSync(outputFile, svg, 'utf-8');
        console.log(`   ✅ Generated: ${id}.svg`);
        totalDiagrams++;
        successCount++;
      });

      if (diagrams.length === 0) {
        console.log(`   ℹ️  No diagrams to generate`);
      }
    } catch (error) {
      console.error(`   ❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      errorCount++;
    }
  }

  // 输出统计
  console.log('\n📊 Generation Summary:');
  console.log(`   Total files processed: ${yamlFiles.length}`);
  console.log(`   Total diagrams generated: ${totalDiagrams}`);
  console.log(`   Successful: ${successCount}`);
  console.log(`   Failed: ${errorCount}`);
  console.log(`\n🎉 Diagram generation complete!\n`);

  if (errorCount > 0) {
    process.exit(1);
  }
}

main();
