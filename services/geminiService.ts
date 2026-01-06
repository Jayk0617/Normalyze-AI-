import { GoogleGenAI } from "@google/genai";
import { GEMINI_MODEL_TEXT } from "../constants";
import { StatisticalMetrics } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

export const generateAnalysis = async (variableName: string, metrics: StatisticalMetrics): Promise<string> => {
  try {
    const prompt = `
      You are an expert Data Scientist. Analyze the following statistical metrics for the variable "${variableName}".
      
      Metrics:
      - Mean: ${metrics.mean.toFixed(4)}
      - Median: ${metrics.median.toFixed(4)}
      - Standard Deviation: ${metrics.stdDev.toFixed(4)}
      - Skewness: ${metrics.skewness.toFixed(4)}
      - Kurtosis: ${metrics.kurtosis.toFixed(4)}
      - Sample Size: ${metrics.sampleSize}
      - Min/Max: ${metrics.min} / ${metrics.max}

      Task:
      1. Interpret the distribution shape (Normal? Skewed? Leptokurtic?).
      2. Identify any potential outliers based on min/max vs standard deviation.
      3. Provide a brief professional conclusion about the data quality and centrality.
      
      Requirements:
      - Keep it concise, within 150 words.
      - Use professional tone.
      - **Structure the output as a numbered list (1., 2., 3.).**
      - **Use strict line breaks between each numbered point.**
      
      IMPORTANT: Please output the entire analysis in Simplified Chinese (简体中文).
    `;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL_TEXT,
      contents: prompt,
    });

    return response.text || "分析生成失败。";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "生成分析时出错。请检查您的 API 密钥或稍后重试。";
  }
};