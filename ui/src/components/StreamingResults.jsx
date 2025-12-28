import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, XCircle, Trophy, Medal, Award, Loader2, TrendingUp, TrendingDown, Zap } from 'lucide-react';
import { Card } from './ui';
import { useState, useEffect } from 'react';

export const StreamingResults = ({ results }) => {
  const [prevPositions, setPrevPositions] = useState({});

  const sortedResults = [...results].sort((a, b) => {
    if (a.error && !b.error) return 1;
    if (!a.error && b.error) return -1;
    if (!a.error && !b.error) {
      return a.response_time - b.response_time;
    }
    return 0;
  });

  // Track position changes
  useEffect(() => {
    const newPositions = {};
    sortedResults.forEach((result, index) => {
      newPositions[result.name] = index;
    });
    setPrevPositions(newPositions);
  }, [sortedResults.map(r => `${r.name}-${r.response_time}`).join(',')]);

  const getPositionChange = (resultName, currentIndex) => {
    const prevIndex = prevPositions[resultName];
    if (prevIndex === undefined) return null;
    if (prevIndex > currentIndex) return 'up';    // Moved up (faster)
    if (prevIndex < currentIndex) return 'down';  // Moved down (slower)
    return null;
  };

  const getRankIcon = (index, hasError) => {
    if (hasError) return null;
    if (index === 0) return <Trophy className="w-5 h-5 text-yellow-600" />;
    if (index === 1) return <Medal className="w-5 h-5 text-gray-600" />;
    if (index === 2) return <Award className="w-5 h-5 text-orange-700" />;
    return null;
  };

  return (
    <Card title="Live Speed Leaderboard" subtitle="Real-time rankings as responses complete">
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {sortedResults.map((result, index) => {
            const positionChange = getPositionChange(result.name, index);
            const rankIcon = getRankIcon(index, result.error);

            return (
              <motion.div
                key={result.name}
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
                  result.error
                    ? 'border-red-300 bg-red-50'
                    : index === 0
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
                      {result.error ? (
                        <XCircle className="w-6 h-6 text-red-600" />
                      ) : (
                        rankIcon || (
                          <div className="text-lg font-black text-gray-600">
                            #{index + 1}
                          </div>
                        )
                      )}
                    </motion.div>

                    {/* LLM Name */}
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-gray-900 truncate text-base">
                        {result.name}
                      </div>
                      {!result.error && index < 3 && (
                        <div className="text-xs text-gray-600 mt-0.5">
                          {index === 0 ? 'Fastest' : index === 1 ? 'Runner Up' : '3rd Place'}
                        </div>
                      )}
                      {result.error && (
                        <div className="text-xs text-red-600 mt-0.5 truncate">
                          {result.error}
                        </div>
                      )}
                    </div>

                    {/* Response Time */}
                    {!result.error && (
                      <div className="flex items-center gap-3 flex-shrink-0">
                        {/* Time Badge */}
                        <motion.div
                          className={`flex items-center gap-1.5 px-4 py-2 rounded-full border-2 ${
                            index === 0
                              ? 'text-yellow-700 bg-yellow-100 border-yellow-300'
                              : 'text-blue-600 bg-blue-50 border-blue-200'
                          }`}
                          initial={{ scale: 0.8 }}
                          animate={{ scale: 1 }}
                          whileHover={{ scale: 1.05 }}
                        >
                          <Zap className={`w-4 h-4 ${index === 0 ? 'fill-yellow-600' : ''}`} />
                          <span className="font-black text-lg">
                            {result.response_time.toFixed(2)}s
                          </span>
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
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {results.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <Loader2 className="w-12 h-12 mx-auto mb-3 animate-spin text-blue-500" />
            <p className="text-sm font-medium">Waiting for first result...</p>
          </div>
        )}
      </div>
    </Card>
  );
};
