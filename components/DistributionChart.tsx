import React, { useEffect, useState, useRef } from 'react';
import { 
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { Brain, Settings2 } from 'lucide-react';
import { StatisticalMetrics, HistogramBin, AnalysisReport } from '../types';
import { calculateMetrics, generateHistogramData } from '../utils/statistics';
import { generateAnalysis } from '../services/geminiService';

interface DistributionChartProps {
  data: number[];
  variableName: string;
  initialReport?: AnalysisReport;
  onAnalysisUpdate: (report: AnalysisReport) => void;
}

const DistributionChart: React.FC<DistributionChartProps> = ({ data, variableName, initialReport, onAnalysisUpdate }) => {
  const [metrics, setMetrics] = useState<StatisticalMetrics | null>(initialReport?.metrics || null);
  const [chartData, setChartData] = useState<HistogramBin[]>(initialReport?.chartData || []);
  const [aiText, setAiText] = useState<string>(initialReport?.aiAnalysis || "");
  const [binCount, setBinCount] = useState<number>(20); // Default bin count
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  
  // Ref to track if we have already reported the initial state or need to fetch
  const hasInitialized = useRef(!!initialReport);

  // 1. Initial Analysis Effect (Calculates metrics & AI)
  useEffect(() => {
    // If we already have data passed in via initialReport, we don't need to recalculate metrics or AI
    // We just need to sync the bin count if the chart data suggests a specific length, but for now default is fine.
    if (initialReport && initialReport.variableName === variableName) {
        if (initialReport.chartData.length > 0) {
            setBinCount(initialReport.chartData.length);
        }
        return;
    }

    const initAnalysis = async () => {
        // Calculate Statistics
        const calculatedMetrics = calculateMetrics(data);
        setMetrics(calculatedMetrics);

        // Initial Chart Data (using default binCount)
        const bins = generateHistogramData(data, calculatedMetrics, binCount);
        setChartData(bins);

        // Generate AI Analysis
        setIsAiLoading(true);
        const text = await generateAnalysis(variableName, calculatedMetrics);
        setAiText(text);
        setIsAiLoading(false);

        // Report up
        onAnalysisUpdate({
            variableName,
            metrics: calculatedMetrics,
            chartData: bins,
            aiAnalysis: text,
            generatedAt: new Date().toLocaleDateString('zh-CN')
        });
        hasInitialized.current = true;
    };

    initAnalysis();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, variableName]); 
  // removed binCount dependency here to prevent re-triggering AI on slider change

  // 2. Bin Count Change Effect (Updates Chart ONLY)
  useEffect(() => {
    if (!metrics) return;

    // Recalculate histogram bins
    const bins = generateHistogramData(data, metrics, binCount);
    setChartData(bins);

    // Update parent with new chart data, keeping existing metrics and AI text
    onAnalysisUpdate({
        variableName,
        metrics,
        chartData: bins,
        aiAnalysis: aiText,
        generatedAt: initialReport?.generatedAt || new Date().toLocaleDateString('zh-CN')
    });
  }, [binCount, metrics]); 
  // We include metrics in dependency to ensure if metrics load late, we generate bins. 
  // Ideally metrics loads first, then this fires.

  // Handle manual text edits
  const handleTextChange = (newText: string) => {
    setAiText(newText);
  };

  const handleSaveText = () => {
    setIsEditing(false);
    if (metrics) {
        onAnalysisUpdate({
            variableName,
            metrics,
            chartData,
            aiAnalysis: aiText,
            generatedAt: initialReport?.generatedAt || new Date().toLocaleDateString('zh-CN')
        });
    }
  };

  if (!metrics) return (
      <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-slate-500">正在分析数据 {variableName}...</p>
      </div>
  );

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 mb-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b border-slate-100 pb-4 gap-4">
          <div>
            <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                {variableName}
                <span className="text-xs font-normal bg-slate-100 text-slate-500 px-2 py-0.5 rounded border border-slate-200">
                    N={metrics.sampleSize}
                </span>
            </h3>
          </div>
          
          {/* Bin Control Slider */}
          <div className="flex items-center space-x-3 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
            <Settings2 className="w-4 h-4 text-slate-400" />
            <span className="text-xs font-medium text-slate-600 whitespace-nowrap">图表组数: {binCount}</span>
            <input 
                type="range" 
                min="5" 
                max="50" 
                step="1"
                value={binCount} 
                onChange={(e) => setBinCount(Number(e.target.value))}
                className="w-24 h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
            />
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Chart Section */}
        <div className="lg:col-span-2 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis 
                  dataKey="binEnd" 
                  tick={{ fontSize: 10, fill: '#64748b' }} 
                  tickFormatter={(val) => typeof val === 'number' ? val.toFixed(2) : val}
                  interval="preserveStartEnd"
                  minTickGap={20}
                />
                <YAxis 
                  tick={{ fontSize: 10, fill: '#64748b' }} 
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #e2e8f0', fontSize: '12px' }}
                  formatter={(value: any, name: string) => [
                    typeof value === 'number' ? value.toFixed(2) : value, 
                    name === 'frequency' ? '实际频率' : '正态曲线'
                  ]}
                  labelFormatter={(label) => `区间截止: ${Number(label).toFixed(2)}`}
                />
                <Legend iconSize={10} wrapperStyle={{fontSize: '12px'}}/>
                <Bar dataKey="frequency" name="实际频率" fill="#818cf8" barSize={Math.max(4, 500/binCount)} radius={[2, 2, 0, 0]} opacity={0.8} isAnimationActive={false} />
                <Line 
                  type="monotone" 
                  dataKey="normalValue" 
                  name="正态曲线" 
                  stroke="#f59e0b" 
                  strokeWidth={2} 
                  dot={false}
                  isAnimationActive={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 content-start">
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <div className="text-xs text-slate-500">均值 (Mean)</div>
              <div className="font-mono font-medium text-slate-900">{metrics.mean.toFixed(3)}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <div className="text-xs text-slate-500">标准差 (StdDev)</div>
              <div className="font-mono font-medium text-slate-900">{metrics.stdDev.toFixed(3)}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <div className="text-xs text-slate-500">偏度 (Skewness)</div>
              <div className={`font-mono font-medium ${Math.abs(metrics.skewness) > 1 ? 'text-red-500' : 'text-slate-900'}`}>
                {metrics.skewness.toFixed(3)}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <div className="text-xs text-slate-500">峰度 (Kurtosis)</div>
              <div className="font-mono font-medium text-slate-900">{metrics.kurtosis.toFixed(3)}</div>
            </div>
             <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <div className="text-xs text-slate-500">最小值</div>
              <div className="font-mono font-medium text-slate-900">{metrics.min.toFixed(2)}</div>
            </div>
             <div className="p-3 bg-slate-50 rounded border border-slate-100">
              <div className="text-xs text-slate-500">最大值</div>
              <div className="font-mono font-medium text-slate-900">{metrics.max.toFixed(2)}</div>
            </div>
        </div>
      </div>

      {/* AI Analysis Section */}
      <div className={`
        rounded-xl p-5 border transition-colors
        ${isEditing ? 'bg-white border-indigo-300 ring-2 ring-indigo-50' : 'bg-slate-50 border-slate-100'}
      `}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center text-indigo-800 text-sm font-bold">
            <Brain className="w-4 h-4 mr-2" />
            AI 智能分析结论
          </div>
          {isAiLoading && <div className="text-xs text-indigo-500 animate-pulse">正在生成...</div>}
        </div>

        {isAiLoading ? (
          <div className="h-20 bg-slate-200/50 rounded animate-pulse"></div>
        ) : (
          <div>
             <textarea
              ref={textAreaRef}
              value={aiText}
              onChange={(e) => handleTextChange(e.target.value)}
              disabled={!isEditing}
              className={`
                w-full text-sm text-slate-700 leading-relaxed resize-none bg-transparent border-none p-0 focus:ring-0
              `}
              rows={4}
            />
            <div className="flex justify-end mt-2">
              {!isEditing ? (
                 <button 
                  onClick={() => setIsEditing(true)}
                  className="text-xs text-slate-400 hover:text-indigo-600 font-medium underline decoration-dotted underline-offset-2"
                >
                  修改结论
                </button>
              ) : (
                <button 
                  onClick={handleSaveText}
                  className="text-xs bg-indigo-600 text-white px-3 py-1 rounded hover:bg-indigo-700 transition-colors"
                >
                  确认修改
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DistributionChart;