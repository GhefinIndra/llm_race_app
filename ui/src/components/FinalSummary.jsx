import { Crown, Sparkles, AlertCircle, Info } from 'lucide-react';
import { Card } from './ui';
import ReactMarkdown from 'react-markdown';

export const FinalSummary = ({ summary, generatedBy, fallback, originalWinner }) => {
  return (
    <Card>
      {/* Header with Crown Icon */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 shadow-lg shadow-yellow-500/30">
          <Crown className="w-7 h-7 text-white" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h3 className="text-xl font-bold text-gray-900">Final Comprehensive Answer</h3>
            <Sparkles className="w-5 h-5 text-yellow-500" />
          </div>
          <p className="text-sm text-gray-600 mt-1">
            Synthesized by <span className="font-semibold text-blue-600">{generatedBy}</span> (Winner)
          </p>
        </div>
      </div>

      {/* Fallback Notice */}
      {fallback && originalWinner && (
        <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-2">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-800">
            <strong>Note:</strong> Original winner <span className="font-semibold">{originalWinner}</span> failed to generate summary.
            Using runner-up <span className="font-semibold">{generatedBy}</span> instead.
          </div>
        </div>
      )}

      {/* Info Box */}
      <div className="mb-4 p-4 bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg">
        <div className="flex items-start gap-2">
          <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-900">
            <strong>What is this?</strong> The winning LLM has analyzed and combined the best insights from all responses to create this comprehensive answer.
          </div>
        </div>
      </div>

      {/* Summary Content */}
      <div className="prose prose-sm max-w-none">
        <div className="p-6 bg-white border-2 border-yellow-200 rounded-xl shadow-sm">
          <div className="markdown-content text-sm text-gray-700 leading-relaxed">
            <ReactMarkdown>
              {summary}
            </ReactMarkdown>
          </div>
        </div>
      </div>

      {/* Footer Badge */}
      <div className="mt-4 flex items-center justify-center gap-2 text-xs text-gray-500">
        <Crown className="w-4 h-4 text-yellow-500" />
        <span>Best Answer • Powered by {generatedBy}</span>
      </div>
    </Card>
  );
};
