import { StatisticalMetrics, HistogramBin } from '../types';

export const calculateMetrics = (data: number[]): StatisticalMetrics => {
  const n = data.length;
  if (n === 0) {
    return {
      mean: 0, median: 0, stdDev: 0, min: 0, max: 0, variance: 0, skewness: 0, kurtosis: 0, sampleSize: 0
    };
  }

  // Basic stats
  const sum = data.reduce((a, b) => a + b, 0);
  const mean = sum / n;
  const sorted = [...data].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[n - 1];
  
  const mid = Math.floor(n / 2);
  const median = n % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  // Variance & StdDev
  const variance = data.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / n;
  const stdDev = Math.sqrt(variance);

  // Skewness & Kurtosis (Population)
  let m3 = 0;
  let m4 = 0;
  for (const x of data) {
    m3 += Math.pow(x - mean, 3);
    m4 += Math.pow(x - mean, 4);
  }
  m3 /= n;
  m4 /= n;

  const skewness = stdDev !== 0 ? m3 / Math.pow(stdDev, 3) : 0;
  const kurtosis = stdDev !== 0 ? (m4 / Math.pow(stdDev, 4)) - 3 : 0;

  return { mean, median, stdDev, min, max, variance, skewness, kurtosis, sampleSize: n };
};

// Normal Probability Density Function
const normalPDF = (x: number, mean: number, stdDev: number): number => {
  if (stdDev === 0) return 0;
  return (1 / (stdDev * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((x - mean) / stdDev, 2));
};

export const generateHistogramData = (data: number[], metrics: StatisticalMetrics, binCount: number = 20): HistogramBin[] => {
  if (data.length === 0) return [];

  const { min, max, mean, stdDev } = metrics;
  // Add a small buffer to min/max to ensure edges capture points
  const range = max - min;
  const step = range === 0 ? 1 : range / binCount;
  
  const bins: HistogramBin[] = [];
  
  for (let i = 0; i < binCount; i++) {
    const binStart = min + i * step;
    const binEnd = min + (i + 1) * step;
    const binMid = (binStart + binEnd) / 2;
    
    // Count frequency
    const frequency = data.filter(d => d >= binStart && (i === binCount - 1 ? d <= binEnd : d < binEnd)).length;
    
    // Calculate Normal Distribution theoretical frequency for this bin
    // PDF returns probability density. To match histogram height (frequency), we multiply by total samples * bin width
    const normalProb = normalPDF(binMid, mean, stdDev);
    const normalFreq = normalProb * data.length * step;

    bins.push({
      binStart,
      binEnd,
      frequency,
      normalValue: normalFreq
    });
  }
  return bins;
};
