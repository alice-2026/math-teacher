import fs from 'fs';
import path from 'path';
import { DOMParser } from '@xmldom/xmldom';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ValidationResult {
  file: string;
  valid: boolean;
  errors: string[];
  warnings: string[];
}

function validateSVG(svgContent: string, fileName: string): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 解析 SVG
  let doc;
  try {
    doc = new DOMParser().parseFromString(svgContent, 'text/xml');
  } catch (error) {
    return {
      file: fileName,
      valid: false,
      errors: [`Failed to parse SVG: ${error instanceof Error ? error.message : 'Unknown error'}`],
      warnings: [],
    };
  }

  // 检查根元素
  const root = doc.documentElement;
  if (!root || root.tagName !== 'svg') {
    errors.push('Root element must be <svg>');
    return { file: fileName, valid: false, errors, warnings };
  }

  // 检查必需属性
  const requiredAttrs = ['width', 'height', 'viewBox'];
  requiredAttrs.forEach(attr => {
    if (!root.getAttribute(attr)) {
      warnings.push(`Missing recommended attribute: ${attr}`);
    }
  });

  // 检查命名空间
  if (!root.getAttribute('xmlns')) {
    warnings.push('Missing xmlns attribute');
  }

  // 检查空 SVG
  const elements = root.getElementsByTagName('*');
  if (elements.length === 0) {
    errors.push('SVG contains no elements');
  }

  // 检查常见错误
  const lines = root.getElementsByTagName('line');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.getAttribute('x1') || !line.getAttribute('y1') ||
        !line.getAttribute('x2') || !line.getAttribute('y2')) {
      errors.push(`Line element ${i + 1} is missing coordinates`);
    }
  }

  const circles = root.getElementsByTagName('circle');
  for (let i = 0; i < circles.length; i++) {
    const circle = circles[i];
    if (!circle.getAttribute('cx') || !circle.getAttribute('cy') || !circle.getAttribute('r')) {
      errors.push(`Circle element ${i + 1} is missing required attributes`);
    }
  }

  const texts = root.getElementsByTagName('text');
  for (let i = 0; i < texts.length; i++) {
    const text = texts[i];
    if (!text.getAttribute('x') || !text.getAttribute('y')) {
      warnings.push(`Text element ${i + 1} is missing position attributes`);
    }
  }

  return {
    file: fileName,
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

function main() {
  console.log('🔍 Validating SVG diagrams...\n');

  const diagramsDir = path.resolve(__dirname, '../src/data/diagrams');
  
  if (!fs.existsSync(diagramsDir)) {
    console.log('⚠️  No diagrams directory found. Run generate:diagrams first.');
    process.exit(0);
  }

  // 递归查找所有 SVG 文件
  function findSvgFiles(dir: string): string[] {
    const files: string[] = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        files.push(...findSvgFiles(fullPath));
      } else if (entry.isFile() && entry.name.endsWith('.svg')) {
        files.push(fullPath);
      }
    }

    return files;
  }

  const svgFiles = findSvgFiles(diagramsDir);
  console.log(`Found ${svgFiles.length} SVG files to validate\n`);

  const results: ValidationResult[] = [];
  let validCount = 0;
  let invalidCount = 0;
  let warningCount = 0;

  for (const svgFile of svgFiles) {
    const relativePath = path.relative(diagramsDir, svgFile);
    console.log(`📄 Validating: ${relativePath}`);

    const svgContent = fs.readFileSync(svgFile, 'utf-8');
    const result = validateSVG(svgContent, relativePath);
    results.push(result);

    if (result.valid) {
      console.log(`   ✅ Valid`);
      validCount++;
    } else {
      console.log(`   ❌ Invalid:`);
      result.errors.forEach(err => console.log(`      - ${err}`));
      invalidCount++;
    }

    if (result.warnings.length > 0) {
      result.warnings.forEach(warn => console.log(`   ⚠️  ${warn}`));
      warningCount += result.warnings.length;
    }
  }

  // 输出统计
  console.log('\n📊 Validation Summary:');
  console.log(`   Total files: ${svgFiles.length}`);
  console.log(`   Valid: ${validCount}`);
  console.log(`   Invalid: ${invalidCount}`);
  console.log(`   Warnings: ${warningCount}`);

  if (invalidCount > 0) {
    console.log('\n❌ Validation failed! Please fix the errors above.');
    process.exit(1);
  } else {
    console.log('\n✅ All SVG files are valid!\n');
  }
}

main();
