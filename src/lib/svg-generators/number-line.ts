import { DiagramConfig, DiagramGenerator, ValidationResult } from './types';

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
