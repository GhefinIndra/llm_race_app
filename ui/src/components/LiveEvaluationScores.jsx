import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, XCircle, Trophy, Medal, Award, Star, TrendingUp, TrendingDown } from 'lucide-react';
import { Card } from './ui';
import { useState, useEffect } from 'react';

export const LiveEvaluationScores = ({ evaluations }) => {
  const [prevPositions, setPrevPositions] = useState({});

  // Sort evaluations by average score
  const sortedEvaluations = [...evaluations].sort((a, b) => {
    if (a.error && !b.error) return 1;
    if (!a.error && b.error) return -1;
    if (!a.error && !b.error) {
      return b.average_score - a.average_score;
    }
    return 0;
  });

  // Track position changes
  useEffect(() => {
    const newPositions = {};
    sortedEvaluations.forEach((evaluation, index) => {
      newPositions[evaluation.llm_name] = index;
    });
    setPrevPositions(newPositions);
  }, [sortedEvaluations.map(e => `${e.llm_name}-${e.average_score}`).join(',')]);

  const getPositionChange = (llmName, currentIndex) => {
    const prevIndex = prevPositions[llmName];
    if (prevIndex === undefined) return null;
    if (prevIndex > currentIndex) return 'up';
    if (prevIndex < currentIndex) return 'down';
    return null;
  };

  const getMedalIcon = (index) => {
    if (index === 0) return <Trophy className="w-6 h-6 text-yellow-600" />;
    if (index === 1) return <Medal className="w-6 h-6 text-gray-500" />;
    if (index === 2) return <Award className="w-6 h-6 text-orange-600" />;
    return null;
  };

  const getScoreColor = (score) => {
    if (score >= 4.5) return 'text-green-600 bg-green-50 border-green-200';
    if (score >= 4.0) return 'text-blue-600 bg-blue-50 border-blue-200';
    if (score >= 3.5) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (score >= 3.0) return 'text-orange-600 bg-orange-50 border-orange-200';
    return 'text-red-600 bg-red-50 border-red-200';
  };

  return (
    <Card>
      <div className="mb-4">
        <h3 className="text-lg font-bold text-gray-900">Live Quality Leaderboard</h3>
        <p className="text-sm text-gray-600 mt-1">
          Real-time rankings as evaluations complete
        </p>
      </div>

      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {sortedEvaluations.map((evaluation, index) => {
            const positionChange = getPositionChange(evaluation.llm_name, index);
            const medal = getMedalIcon(index);

            return (
              <motion.div
                key={evaluation.llm_name}
                layout
                initial={{ opacity: 0, x: -30, scale: 0.95 }}
                animate={{
                  opacity: 1,
                  x: 0,
                  scale: 1,
                  transition: {
                    type: 'spring',
                    bounce: 0.3,
                    duration: 0.6
                  }
                }}
                exit={{ opacity: 0, x: 30, scale: 0.95 }}
                transition={{
                  layout: {
                    type: 'spring',
                    bounce: 0.25,
                    duration: 0.8
                  }
                }}
                className={`relative p-4 rounded-xl border-2 shadow-md hover:shadow-lg transition-shadow ${
                  index === 0
                    ? 'border-yellow-400 bg-gradient-to-r from-yellow-50 via-amber-50 to-yellow-50'
                    : index === 1
                    ? 'border-gray-300 bg-gradient-to-r from-gray-50 via-slate-50 to-gray-50'
                    : index === 2
                    ? 'border-orange-400 bg-gradient-to-r from-orange-50 via-red-50 to-orange-50'
                    : 'border-gray-200 bg-white'
                }`}
              >
                {/* Position Change Indicator */}
                {positionChange && (
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="absolute -top-2 -right-2 z-10"
                  >
                    {positionChange === 'up' ? (
                      <div className="bg-green-500 text-white rounded-full p-1 shadow-lg">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                    ) : (
                      <div className="bg-red-500 text-white rounded-full p-1 shadow-lg">
                        <TrendingDown className="w-4 h-4" />
                      </div>
                    )}
                  </motion.div>
                )}

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    {/* Rank/Medal with animation */}
                    <motion.div
                      className="flex items-center justify-center w-10 h-10 flex-shrink-0"
                      whileHover={{ scale: 1.1, rotate: 5 }}
                    >
                      {medal || (
                        <div className="text-lg font-black text-gray-600">
                          #{index + 1}
                        </div>
                      )}
                    </motion.div>

                    {/* LLM Name */}
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-gray-900 truncate text-base">
                        {evaluation.llm_name}
                      </div>
                      {index < 3 && (
                        <div className="text-xs text-gray-600 mt-0.5">
                          {index === 0 ? 'Best Quality' : index === 1 ? 'Runner Up' : '3rd Place'}
                        </div>
                      )}
                    </div>

                    {/* Average Score */}
                    {!evaluation.error && (
                      <div className="flex items-center gap-3 flex-shrink-0">
                        {/* Score Badge with pulse */}
                        <motion.div
                          className={`flex items-center gap-1.5 px-4 py-2 rounded-full border-2 ${getScoreColor(evaluation.average_score)}`}
                          initial={{ scale: 0.8 }}
                          animate={{ scale: 1 }}
                          whileHover={{ scale: 1.05 }}
                        >
                          <Star className="w-4 h-4 fill-current" />
                          <span className="font-black text-lg">
                            {evaluation.average_score.toFixed(2)}
                          </span>
                          <span className="text-xs font-semibold">/5</span>
                        </motion.div>

                        {/* Status Icon */}
                        <motion.div
                          initial={{ scale: 0, rotate: -90 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ delay: 0.2 }}
                        >
                          <CheckCircle2 className="w-5 h-5 text-green-600" />
                        </motion.div>
                      </div>
                    )}

                    {/* Error State */}
                    {evaluation.error && (
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-sm text-red-600 font-semibold">Failed</span>
                        <XCircle className="w-5 h-5 text-red-600" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Individual Criteria Scores */}
                {!evaluation.error && evaluation.scores && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    transition={{ delay: 0.2, duration: 0.4 }}
                    className="mt-3 pt-3 border-t-2 border-gray-200"
                  >
                    <div className="grid grid-cols-5 gap-2">
                      {Object.entries(evaluation.scores).map(([criterion, score]) => (
                        <motion.div
                          key={criterion}
                          className="text-center"
                          whileHover={{ scale: 1.05 }}
                        >
                          <div className="text-xs text-gray-600 capitalize mb-1 truncate font-medium">
                            {criterion}
                          </div>
                          <div className="flex items-center justify-center gap-0.5">
                            <Star className={`w-3.5 h-3.5 ${score >= 4 ? 'text-yellow-500 fill-yellow-500' : 'text-gray-400'}`} />
                            <span className="text-xs font-bold text-gray-900">{score}</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {sortedEvaluations.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <Star className="w-12 h-12 mx-auto mb-3 text-gray-300" />
          <p className="text-sm font-medium">Waiting for evaluations...</p>
        </div>
      )}
    </Card>
  );
};
