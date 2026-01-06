import React, { useState } from 'react';
import { ChevronLeft, Printer, Download, Loader2, FileText } from 'lucide-react';
import { 
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Legend, ResponsiveContainer 
} from 'recharts';
import { AnalysisReport } from '../types';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, BorderStyle, WidthType, ImageRun, AlignmentType } from 'docx';
import html2canvas from 'html2canvas';

interface ReportViewProps {
  reports: AnalysisReport[];
  onBack: () => void;
  fileName?: string;
}

const ReportView: React.FC<ReportViewProps> = ({ reports, onBack, fileName }) => {
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isGeneratingWord, setIsGeneratingWord] = useState(false);

  const handlePrint = () => {
    window.print();
  };

  const generatedDate = reports.length > 0 ? reports[0].generatedAt : new Date().toLocaleDateString('zh-CN');

  // Format the title
  const cleanFileName = fileName ? fileName.replace(/\.[^/.]+$/, "") : "数据分析";
  const reportTitle = `${cleanFileName} 分析报告`;

  // Helper to convert data URL to Uint8Array for docx
  const dataUrlToUint8Array = (dataUrl: string) => {
    const arr = dataUrl.split(',');
    const match = arr[0].match(/:(.*?);/);
    if (!match) return new Uint8Array();
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) {
        u8arr[n] = bstr.charCodeAt(n);
    }
    return u8arr;
  };

  // Native save helper to avoid file-saver import issues
  const saveBlob = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadWord = async () => {
    setIsGeneratingWord(true);
    try {
      const docChildren: any[] = [];

      // 1. Title
      docChildren.push(
        new Paragraph({
          text: reportTitle,
          heading: HeadingLevel.TITLE,
          alignment: AlignmentType.CENTER,
          spacing: { after: 300 },
        })
      );

      docChildren.push(
        new Paragraph({
          children: [
            new TextRun({ text: `生成时间: ${generatedDate}`, italics: true, color: "666666" })
          ],
          alignment: AlignmentType.RIGHT,
          spacing: { after: 500 },
        })
      );

      // Loop through reports
      for (let i = 0; i < reports.length; i++) {
        const report = reports[i];
        
        // Variable Title
        docChildren.push(
          new Paragraph({
            text: `${i + 1}. ${report.variableName}`,
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 400, after: 200 },
          })
        );

        // Analysis Section
        docChildren.push(
          new Paragraph({
            text: "智能分析结论",
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
            border: { bottom: { color: "4f46e5", space: 1, style: BorderStyle.SINGLE, size: 6 } }
          })
        );

        // Split analysis by newlines to create separate paragraphs in Word
        const analysisParagraphs = report.aiAnalysis.split('\n');
        analysisParagraphs.forEach((para) => {
          if (para.trim()) {
            docChildren.push(
              new Paragraph({
                text: para.trim(),
                spacing: { after: 150 }, // Spacing between numbered points
              })
            );
          }
        });
        
        // Add a bit more space after the analysis section
        docChildren.push(new Paragraph({ text: "", spacing: { after: 200 } }));

        // Statistics Table
        docChildren.push(
          new Paragraph({
            text: "统计指标",
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
          })
        );

        const table = new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: ["均值", "中位数", "标准差", "偏度", "最小值", "最大值"].map(header => 
                new TableCell({
                  children: [new Paragraph({ text: header, alignment: AlignmentType.CENTER, style: "Strong" })],
                  shading: { fill: "f1f5f9" },
                  verticalAlign: "center",
                })
              )
            }),
            new TableRow({
              children: [
                report.metrics.mean.toFixed(3),
                report.metrics.median.toFixed(3),
                report.metrics.stdDev.toFixed(3),
                report.metrics.skewness.toFixed(3),
                Number(report.metrics.min).toFixed(3),
                Number(report.metrics.max).toFixed(3)
              ].map(val => 
                new TableCell({
                  children: [new Paragraph({ text: val, alignment: AlignmentType.CENTER })],
                  verticalAlign: "center",
                })
              )
            })
          ],
        });
        docChildren.push(table);
        docChildren.push(new Paragraph({ text: "", spacing: { after: 300 } })); // Spacer

        // Chart Image
        docChildren.push(
          new Paragraph({
            text: "分布图表",
            heading: HeadingLevel.HEADING_2,
            spacing: { after: 100 },
          })
        );

        const chartElement = document.getElementById(`chart-container-${i}`);
        if (chartElement) {
          // Capture chart
          const canvas = await html2canvas(chartElement, { scale: 2 });
          const imgData = canvas.toDataURL("image/png");
          const imgBuffer = dataUrlToUint8Array(imgData);

          docChildren.push(
            new Paragraph({
              children: [
                new ImageRun({
                  data: imgBuffer,
                  transformation: { width: 500, height: 300 }, // Scaled for Word
                  type: "png",
                }),
              ],
              alignment: AlignmentType.CENTER,
              spacing: { after: 500 }, // Page break buffer
            })
          );
        }
      }

      // Create Document
      const doc = new Document({
        sections: [{ children: docChildren }],
      });

      // Generate and Save
      const blob = await Packer.toBlob(doc);
      saveBlob(blob, `${cleanFileName}_分析报告.docx`);

    } catch (error) {
      console.error("Word generation error:", error);
      alert("Word 文档生成失败。");
    } finally {
      setIsGeneratingWord(false);
    }
  };

  const handleDownloadPDF = async () => {
    const element = document.getElementById('print-area');
    if (!element) return;
    
    // @ts-ignore
    const html2pdf = window.html2pdf;

    if (!html2pdf) {
      alert("PDF 生成库未加载，请刷新页面重试。");
      return;
    }

    setIsGeneratingPdf(true);

    const opt = {
      margin:       10,
      filename:     `${cleanFileName}_分析报告.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true, logging: false },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak:    { mode: ['avoid-all', 'css', 'legacy'] }
    };

    try {
      await html2pdf().set(opt).from(element).save();
    } catch (error) {
      console.error("PDF generation failed", error);
      alert("PDF 生成失败，请尝试使用打印功能另存为 PDF。");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      {/* Toolbar - Hidden when printing */}
      <div className="no-print flex flex-col sm:flex-row justify-between items-center mb-8 bg-white p-4 rounded-xl shadow-sm border border-slate-200 gap-4 sm:gap-0">
        <button
          onClick={onBack}
          className="flex items-center text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 mr-1" />
          返回分析
        </button>
        <div className="flex flex-wrap justify-end gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <Printer className="w-4 h-4 mr-2" />
            打印
          </button>
          
           <button
            onClick={handleDownloadWord}
            disabled={isGeneratingWord || isGeneratingPdf}
            className={`
              flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg transition-colors
              ${isGeneratingWord ? 'opacity-70 cursor-wait' : 'hover:bg-blue-700'}
            `}
          >
            {isGeneratingWord ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                生成 Word...
              </>
            ) : (
              <>
                <FileText className="w-4 h-4 mr-2" />
                下载 Word
              </>
            )}
          </button>

          <button
            onClick={handleDownloadPDF}
            disabled={isGeneratingPdf || isGeneratingWord}
            className={`
              flex items-center px-4 py-2 bg-slate-800 text-white rounded-lg transition-colors
              ${isGeneratingPdf ? 'opacity-70 cursor-wait' : 'hover:bg-slate-900'}
            `}
          >
            {isGeneratingPdf ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                生成 PDF...
              </>
            ) : (
              <>
                <Download className="w-4 h-4 mr-2" />
                下载 PDF
              </>
            )}
          </button>
        </div>
      </div>

      {/* Printable Report Area */}
      <div id="print-area" className="bg-white p-10 shadow-lg rounded-none md:rounded-xl print:shadow-none print:p-0">
        
        {/* Cover Page Header */}
        <div className="border-b-4 border-indigo-600 pb-6 mb-12">
            <h1 className="text-3xl md:text-4xl font-extrabold text-slate-900 mb-4 leading-normal break-words">
              {reportTitle}
            </h1>
            <div className="flex justify-between items-end text-slate-500">
                <p>包含 {reports.length} 个变量的详细分布分析</p>
                <div className="text-right">
                    <p className="text-xs uppercase tracking-wider">生成时间</p>
                    <p className="font-medium text-slate-800">{generatedDate}</p>
                </div>
            </div>
        </div>

        {reports.map((report, index) => (
            <div key={report.variableName} className="mb-16 break-inside-avoid">
                {/* Variable Header */}
                <div className="flex items-center mb-6">
                    <div className="bg-indigo-600 text-white font-bold rounded-full w-8 h-8 flex items-center justify-center mr-3 text-sm">
                        {index + 1}
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 border-b border-slate-200 flex-grow pb-2">
                        {report.variableName}
                    </h2>
                </div>

                {/* Executive Summary */}
                <div className="mb-8">
                    <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">智能分析结论</h3>
                    <div className="bg-slate-50 p-4 rounded border-l-4 border-indigo-400 text-slate-800 text-sm leading-relaxed whitespace-pre-line">
                        {report.aiAnalysis}
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                     {/* Visuals - Added ID for html2canvas capture */}
                    <div>
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">分布图表</h3>
                        <div id={`chart-container-${index}`} className="h-[250px] w-full border border-slate-100 rounded p-2 bg-white">
                            <ResponsiveContainer width="100%" height="100%">
                            <ComposedChart data={report.chartData} margin={{ top: 5, right: 5, bottom: 5, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                                <XAxis 
                                  dataKey="binEnd" 
                                  tick={{ fontSize: 9 }} 
                                  tickFormatter={(val) => Number(val).toFixed(2)}
                                  interval="preserveStartEnd"
                                />
                                <YAxis tick={{ fontSize: 9 }} />
                                <Legend wrapperStyle={{fontSize: '10px', paddingTop: '10px'}}/>
                                <Bar dataKey="frequency" name="频率" fill="#818cf8" barSize={30} isAnimationActive={false} />
                                <Line type="monotone" dataKey="normalValue" name="正态分布" stroke="#f59e0b" strokeWidth={2} dot={false} isAnimationActive={false} />
                            </ComposedChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Stats */}
                    <div>
                        <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-2">统计指标</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-3 bg-slate-50 rounded">
                                <div className="text-xs text-slate-500">均值</div>
                                <div className="text-lg font-bold text-slate-900 truncate" title={String(report.metrics.mean)}>
                                  {report.metrics.mean.toFixed(3)}
                                </div>
                            </div>
                            <div className="p-3 bg-slate-50 rounded">
                                <div className="text-xs text-slate-500">中位数</div>
                                <div className="text-lg font-bold text-slate-900 truncate" title={String(report.metrics.median)}>
                                  {report.metrics.median.toFixed(3)}
                                </div>
                            </div>
                            <div className="p-3 bg-slate-50 rounded">
                                <div className="text-xs text-slate-500">标准差</div>
                                <div className="text-lg font-bold text-slate-900 truncate" title={String(report.metrics.stdDev)}>
                                  {report.metrics.stdDev.toFixed(3)}
                                </div>
                            </div>
                            <div className="p-3 bg-slate-50 rounded">
                                <div className="text-xs text-slate-500">偏度</div>
                                <div className="text-lg font-bold text-slate-900 truncate" title={String(report.metrics.skewness)}>
                                  {report.metrics.skewness.toFixed(3)}
                                </div>
                            </div>
                             <div className="p-3 bg-slate-50 rounded">
                                <div className="text-xs text-slate-500">最小值</div>
                                <div className="text-lg font-bold text-slate-900 truncate" title={String(report.metrics.min)}>
                                  {Number(report.metrics.min).toFixed(3)}
                                </div>
                            </div>
                             <div className="p-3 bg-slate-50 rounded">
                                <div className="text-xs text-slate-500">最大值</div>
                                <div className="text-lg font-bold text-slate-900 truncate" title={String(report.metrics.max)}>
                                  {Number(report.metrics.max).toFixed(3)}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        ))}
        
        <div className="mt-12 pt-8 border-t border-slate-200 text-center text-slate-400 text-xs">
          报告由 NormaLyze 智能生成
        </div>
      </div>
    </div>
  );
};

export default ReportView;