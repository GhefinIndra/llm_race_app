import { motion } from 'framer-motion';
import { Star, Loader2, Trophy, Scale } from 'lucide-react';

export const EvaluationAnimation = ({ progress }) => {
  const { total, completed, summary } = progress;

  // Criteria being evaluated
  const criteria = [
    'Relevance',
    'Accuracy',
    'Clarity',
    'Completeness',
    'Usefulness'
  ];

  return (
    <div className="space-y-4">
      {/* Progress Header */}
      <div className="p-6 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              <Scale className="w-8 h-8 text-purple-600" />
              <motion.div
                className="absolute inset-0"
                animate={{
                  rotate: [0, -5, 5, -5, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut'
                }}
              >
                <Scale className="w-8 h-8 text-purple-600 opacity-30" />
              </motion.div>
            </div>
            <div>
              <div className="font-bold text-gray-900 text-lg">
                Quality Evaluation in Progress
              </div>
              <div className="text-sm text-gray-600 mt-0.5">
                Peer review across {criteria.length} quality criteria
              </div>
            </div>
          </div>

          <div className="text-right">
            <div className="text-3xl font-black text-purple-600">
              {completed}/{total}
            </div>
            <div className="text-xs text-gray-600 font-medium">
              Evaluations
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="relative w-full bg-purple-200/50 rounded-full h-4 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-purple-500 via-indigo-500 to-purple-500 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${(completed / total) * 100}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xs font-bold text-white drop-shadow-md">
              {Math.round((completed / total) * 100)}%
            </span>
          </div>
        </div>

        {/* Stats Row */}
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-purple-200">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <Star className="w-4 h-4 text-yellow-600 fill-yellow-600" />
              <span className="font-semibold text-gray-700">{criteria.length} Criteria</span>
            </div>
            {summary && Object.keys(summary).length > 0 && (
              <div className="flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-purple-600" />
                <span className="font-semibold text-gray-700">
                  Best: {Math.max(...Object.values(summary)).toFixed(2)}/5
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Loader2 className="w-4 h-4 text-purple-600 animate-spin" />
            <span className="text-xs text-purple-700 font-medium">
              Analyzing responses...
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
