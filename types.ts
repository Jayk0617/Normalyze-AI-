export interface DataRow {
  [key: string]: any;
}

export interface StatisticalMetrics {
  mean: number;
  median: number;
  stdDev: number;
  min: number;
  max: number;
  variance: number;
  skewness: number;
  kurtosis: number;
  sampleSize: number;
}

export interface HistogramBin {
  binStart: number;
  binEnd: number;
  frequency: number;
  normalValue: number; // Theoretical normal distribution value for this bin
}

export interface AnalysisReport {
  variableName: string;
  metrics: StatisticalMetrics;
  chartData: HistogramBin[];
  aiAnalysis: string;
  generatedAt: string;
}

export enum AppStep {
  UPLOAD = 'UPLOAD',
  SELECT_VAR = 'SELECT_VAR',
  ANALYZE = 'ANALYZE',
  REPORT = 'REPORT'
}
