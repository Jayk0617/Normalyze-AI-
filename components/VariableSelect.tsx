import React, { useCallback } from 'react';
import { BarChart2, ArrowRight, CheckSquare, Square } from 'lucide-react';

interface VariableSelectProps {
  columns: string[];
  selectedVariables: string[];
  onToggle: (variable: string) => void;
  onConfirm: () => void;
  onSelectAll: () => void;
}

const VariableSelect: React.FC<VariableSelectProps> = ({ columns, selectedVariables, onToggle, onConfirm, onSelectAll }) => {
  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800 flex items-center">
          <BarChart2 className="w-6 h-6 mr-2 text-indigo-600" />
          选择分析变量 (可多选)
        </h2>
        <button 
          onClick={onSelectAll}
          className="text-sm text-indigo-600 hover:text-indigo-800 font-medium"
        >
          {selectedVariables.length === columns.length ? "取消全选" : "全选"}
        </button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {columns.map((col) => {
          const isSelected = selectedVariables.includes(col);
          return (
            <button
              key={col}
              onClick={() => onToggle(col)}
              className={`
                p-4 rounded-lg text-left transition-all duration-200 border relative overflow-hidden
                ${isSelected 
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-md transform scale-105' 
                  : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:shadow-sm'}
              `}
            >
              <div className="flex justify-between items-start">
                <span className="font-medium truncate block pr-6">{col}</span>
                {isSelected ? (
                   <CheckSquare className="w-5 h-5 text-indigo-200 absolute top-4 right-4" />
                ) : (
                   <Square className="w-5 h-5 text-slate-300 absolute top-4 right-4" />
                )}
              </div>
              <span className={`text-xs mt-1 block ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
                数值分析
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex justify-between items-center border-t border-slate-200 pt-6">
        <div className="text-slate-500 text-sm">
          已选择 {selectedVariables.length} 个变量
        </div>
        <button
          onClick={onConfirm}
          disabled={selectedVariables.length === 0}
          className={`
            flex items-center px-6 py-3 rounded-lg font-semibold transition-all
            ${selectedVariables.length > 0
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg' 
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'}
          `}
        >
          开始分析
          <ArrowRight className="w-5 h-5 ml-2" />
        </button>
      </div>
    </div>
  );
};

export default VariableSelect;