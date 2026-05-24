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
