import React, { useState } from 'react';
import { Activity, ChevronRight, FileText } from 'lucide-react';
import FileUpload from './components/FileUpload';
import VariableSelect from './components/VariableSelect';
import DistributionChart from './components/DistributionChart';
import ReportView from './components/ReportView';
import { DataRow, AppStep, AnalysisReport } from './types';

const App: React.FC = () => {
  const [step, setStep] = useState<AppStep>(AppStep.UPLOAD);
  const [rawData, setRawData] = useState<DataRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [selectedVariables, setSelectedVariables] = useState<string[]>([]);
  const [reports, setReports] = useState<Record<string, AnalysisReport>>({});
  const [fileName, setFileName] = useState<string>("");

  const handleDataLoaded = (data: DataRow[], cols: string[], name: string) => {
    // Filter columns that are numeric
    const numericCols = cols.filter(col => {
      // Check first 10 rows to see if column is numeric
      const sample = data.slice(0, 10).map(row => row[col]);
      return sample.every(val => !isNaN(Number(val)) && val !== '' && val !== null);
    });

    setRawData(data);
    setColumns(numericCols);
    setFileName(name);
    setStep(AppStep.SELECT_VAR);
  };

  const handleToggleVariable = (variable: string) => {
    setSelectedVariables(prev => 
      prev.includes(variable) 
        ? prev.filter(v => v !== variable)
        : [...prev, variable]
    );
  };

  const handleSelectAllVariables = () => {
    if (selectedVariables.length === columns.length) {
      setSelectedVariables([]);
    } else {
      setSelectedVariables(columns);
    }
  };

  const handleConfirmVariables = () => {
    if (selectedVariables.length > 0) {
      setStep(AppStep.ANALYZE);
    }
  };

  const handleAnalysisUpdate = (report: AnalysisReport) => {
    setReports(prev => ({
      ...prev,
      [report.variableName]: report
    }));
  };

  const handleGenerateFullReport = () => {
    setStep(AppStep.REPORT);
  };

  const resetApp = () => {
    setStep(AppStep.UPLOAD);
    setRawData([]);
    setColumns([]);
    setSelectedVariables([]);
    setReports({});
  };

  // Helper to extract numeric array for a specific variable
  const getVariableData = (varName: string): number[] => {
    return rawData
      .map(row => Number(row[varName]))
      .filter(val => !isNaN(val));
  };

  // Get list of sorted reports for the report view
  const getSortedReports = (): AnalysisReport[] => {
    return selectedVariables
      .map(v => reports[v])
      .filter(r => r !== undefined);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-10">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-slate-200 no-print sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center cursor-pointer" onClick={resetApp}>
            <div className="bg-indigo-600 p-2 rounded-lg mr-3">
              <Activity className="text-white w-6 h-6" />
            </div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-700 to-indigo-500">
              NormaLyze
            </h1>
          </div>
          
          <div className="flex items-center space-x-2 text-sm text-slate-500 hidden sm:flex">
             <span className={step === AppStep.UPLOAD ? "font-bold text-indigo-600" : ""}>数据</span>
             <ChevronRight className="w-4 h-4" />
             <span className={step === AppStep.SELECT_VAR ? "font-bold text-indigo-600" : ""}>变量</span>
             <ChevronRight className="w-4 h-4" />
             <span className={step === AppStep.ANALYZE ? "font-bold text-indigo-600" : ""}>分析</span>
             <ChevronRight className="w-4 h-4" />
             <span className={step === AppStep.REPORT ? "font-bold text-indigo-600" : ""}>报告</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {step === AppStep.UPLOAD && (
          <div className="fade-in">
            <div className="text-center mb-10">
              <h2 className="text-3xl font-bold text-slate-900 mb-2">数据分析化繁为简</h2>
              <p className="text-slate-500 max-w-2xl mx-auto">
                上传您的数据集，生成专业的正态分布分析，检测异常值，并即时获取 AI 驱动的见解。
              </p>
            </div>
            <FileUpload onDataLoaded={handleDataLoaded} />
          </div>
        )}

        {step === AppStep.SELECT_VAR && (
          <div className="fade-in">
            <VariableSelect 
              columns={columns} 
              selectedVariables={selectedVariables} 
              onToggle={handleToggleVariable}
              onSelectAll={handleSelectAllVariables}
              onConfirm={handleConfirmVariables}
            />
            <div className="mt-8 text-center text-sm text-slate-400">
              正在分析文件：{fileName}
            </div>
          </div>
        )}

        {step === AppStep.ANALYZE && selectedVariables.length > 0 && (
          <div className="fade-in">
             <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800">
                    分析面板 
                    <span className="ml-2 text-sm font-normal text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
                      {Object.keys(reports).length} / {selectedVariables.length} 完成
                    </span>
                  </h2>
                </div>
                
                <div className="flex space-x-4">
                   <button onClick={() => setStep(AppStep.SELECT_VAR)} className="text-slate-500 hover:text-slate-800 text-sm underline">
                    修改变量选择
                  </button>
                  <button
                    onClick={handleGenerateFullReport}
                    disabled={Object.keys(reports).length === 0}
                    className={`
                      flex items-center px-6 py-2 rounded-lg font-semibold shadow-md transition-all
                      ${Object.keys(reports).length > 0
                        ? 'bg-green-600 text-white hover:bg-green-700 hover:-translate-y-0.5' 
                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'}
                    `}
                  >
                    <FileText className="w-5 h-5 mr-2" />
                    生成综合报告
                  </button>
                </div>
             </div>
            
            <div className="space-y-8">
              {selectedVariables.map(variable => (
                <DistributionChart 
                  key={variable}
                  variableName={variable}
                  data={getVariableData(variable)}
                  initialReport={reports[variable]}
                  onAnalysisUpdate={handleAnalysisUpdate}
                />
              ))}
            </div>

            <div className="flex justify-center pt-8 pb-12">
               <button
                  onClick={handleGenerateFullReport}
                  disabled={Object.keys(reports).length === 0}
                  className={`
                    flex items-center px-10 py-4 rounded-xl font-bold shadow-lg transition-transform text-lg
                    ${Object.keys(reports).length > 0
                      ? 'bg-green-600 text-white hover:bg-green-700 hover:scale-105' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'}
                  `}
                >
                  <FileText className="w-6 h-6 mr-2" />
                  生成包含 {Object.keys(reports).length} 个变量的综合报告
                </button>
            </div>
          </div>
        )}

        {step === AppStep.REPORT && (
          <div className="fade-in">
            <ReportView 
              reports={getSortedReports()} 
              fileName={fileName}
              onBack={() => setStep(AppStep.ANALYZE)} 
            />
          </div>
        )}

      </main>
    </div>
  );
};

export default App;