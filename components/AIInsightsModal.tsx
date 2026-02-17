import React from 'react';
import { AIAnalysisResult } from '../types';
import { X, TrendingUp, AlertCircle, Lightbulb, Activity } from 'lucide-react';

interface AIInsightsModalProps {
  isOpen: boolean;
  onClose: () => void;
  analysis: AIAnalysisResult | null;
  isLoading: boolean;
}

export const AIInsightsModal: React.FC<AIInsightsModalProps> = ({ isOpen, onClose, analysis, isLoading }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-slide-in">
        
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-lg">
               <Activity className="text-indigo-600 dark:text-indigo-400" size={24} />
            </div>
            <div>
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">AI Team Insights</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400">Powered by Gemini 3 Flash</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="relative">
                <div className="w-16 h-16 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Activity size={24} className="text-indigo-600" />
                </div>
              </div>
              <p className="text-slate-600 dark:text-slate-300 font-medium animate-pulse">Analyzing workflow patterns...</p>
            </div>
          ) : analysis ? (
            <div className="space-y-8">
              {/* Summary Section */}
              <section>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
                  <TrendingUp size={16} /> Executive Summary
                </h3>
                <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl text-slate-700 dark:text-slate-300 leading-relaxed border border-slate-100 dark:border-slate-800">
                  {analysis.summary}
                </div>
              </section>

              {/* Metrics Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {/* Bottlenecks */}
                <div className="p-4 rounded-xl border border-red-100 dark:border-red-900/30 bg-red-50 dark:bg-red-900/10">
                  <h3 className="text-red-700 dark:text-red-400 font-bold mb-3 flex items-center gap-2">
                    <AlertCircle size={18} /> Bottlenecks
                  </h3>
                  <ul className="space-y-2">
                    {analysis.bottlenecks.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-red-900 dark:text-red-200">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-red-500 shrink-0"></span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Suggestions */}
                <div className="p-4 rounded-xl border border-emerald-100 dark:border-emerald-900/30 bg-emerald-50 dark:bg-emerald-900/10">
                  <h3 className="text-emerald-700 dark:text-emerald-400 font-bold mb-3 flex items-center gap-2">
                    <Lightbulb size={18} /> Action Items
                  </h3>
                  <ul className="space-y-2">
                    {analysis.suggestions.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-emerald-900 dark:text-emerald-200">
                         <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                         {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Score */}
              <div className="flex items-center justify-between p-4 bg-indigo-600 rounded-xl text-white shadow-lg shadow-indigo-500/30">
                <div>
                  <h4 className="font-bold text-lg">Productivity Score</h4>
                  <p className="text-indigo-200 text-sm">Based on velocity and throughput</p>
                </div>
                <div className="text-4xl font-display font-bold">
                  {analysis.productivityScore}
                  <span className="text-xl text-indigo-300">/100</span>
                </div>
              </div>

            </div>
          ) : (
            <div className="text-center py-12 text-slate-500">
              No analysis data available.
            </div>
          )}
        </div>

        <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button onClick={onClose} className="px-6 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium">
            Close
          </button>
        </div>
      </div>
    </div>
  );
};