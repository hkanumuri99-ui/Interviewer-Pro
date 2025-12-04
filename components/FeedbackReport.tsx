import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Award, RefreshCcw, Home } from 'lucide-react';
import remarkGfm from 'remark-gfm';

interface FeedbackReportProps {
  analysis: string;
  onRestart: () => void;
}

const FeedbackReport: React.FC<FeedbackReportProps> = ({ analysis, onRestart }) => {
  return (
    <div className="max-w-4xl mx-auto h-full flex flex-col">
       <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <Award className="w-8 h-8 text-primary" />
              Interview Performance Analysis
            </h1>
            <p className="text-slate-500 mt-1">Here is a detailed breakdown of your interview session.</p>
          </div>
          <button
            onClick={onRestart}
            className="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors shadow-md"
          >
            <RefreshCcw className="w-4 h-4" />
            Start New Interview
          </button>
       </div>

       <div className="flex-1 bg-white rounded-xl shadow-lg border border-slate-200 overflow-y-auto p-8 custom-markdown">
          <article className="prose prose-slate max-w-none prose-headings:text-slate-800 prose-p:text-slate-600 prose-strong:text-slate-900 prose-li:text-slate-600 prose-table:border-slate-200 prose-th:bg-slate-50 prose-th:text-slate-700">
             <ReactMarkdown remarkPlugins={[remarkGfm]}>
               {analysis}
             </ReactMarkdown>
          </article>
       </div>
    </div>
  );
};

export default FeedbackReport;