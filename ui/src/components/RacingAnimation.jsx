import { motion, AnimatePresence } from 'framer-motion';
import { Clock, Zap, CheckCircle2, Loader2, XCircle, Car, Flag } from 'lucide-react';

export const RacingAnimation = ({ progress, llms = [] }) => {
  const { total, completed, results, fastest_time, average_time } = progress;

  // Car colors for different positions
  const carColors = [
    'text-red-600',
    'text-blue-600',
    'text-yellow-600',
    'text-green-600',
    'text-purple-600',
    'text-pink-600',
    'text-orange-600',
    'text-cyan-600'
  ];

  // Create array of lanes with their data
  const lanes = llms.map((llm, index) => {
    const result = results.find(r => r.name === llm.name);
    return {
      llm,
      result,
      originalIndex: index,
      carColor: carColors[index % carColors.length]
    };
  });

  // Sort lanes: completed first (by response_time), then running, then errors
  const sortedLanes = [...lanes].sort((a, b) => {
    const aCompleted = a.result && !a.result.error;
    const bCompleted = b.result && !b.result.error;
    const aError = a.result && a.result.error;
    const bError = b.result && b.result.error;

    // Completed models sorted by response_time (fastest first)
    if (aCompleted && bCompleted) {
      return a.result.response_time - b.result.response_time;
    }
    // Completed before running
    if (aCompleted && !bCompleted) return -1;
    if (!aCompleted && bCompleted) return 1;
    // Errors at the end
    if (aError && !bError) return 1;
    if (!aError && bError) return -1;
    // Keep original order for same status
    return a.originalIndex - b.originalIndex;
  });

  return (
    <div className="space-y-4">
      {/* Progress Header */}
      <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
        <div className="flex items-center gap-2">
          <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
          <div>
            <div className="font-bold text-gray-900">
              Racing in Progress
            </div>
            <div className="text-sm text-gray-600">
              {completed} of {total} completed
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-sm">
          {fastest_time && (
            <div className="flex items-center gap-1">
              <Zap className="w-4 h-4 text-yellow-600" />
              <span className="font-semibold">Fastest: {fastest_time.toFixed(2)}s</span>
            </div>
          )}
          {average_time && (
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4 text-blue-600" />
              <span className="font-semibold">Avg: {average_time.toFixed(2)}s</span>
            </div>
          )}
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-blue-500 to-purple-500"
          initial={{ width: 0 }}
          animate={{ width: `${(completed / total) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Racing Lanes - Sorted with Smooth Reordering */}
      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {sortedLanes.map((lane) => {
            const { llm, result, carColor } = lane;
            const isCompleted = result && !result.error;
            const hasError = result && result.error;
            const isRunning = !result;

            let animatedProgress = 0;
            if (isCompleted) {
              animatedProgress = 100;
            } else if (isRunning) {
              animatedProgress = Math.min(((Date.now() % 3000) / 3000) * 90, 90);
            }

            return (
              <motion.div
                key={llm.name}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{
                  layout: {
                    type: 'spring',
                    bounce: 0.3,
                    duration: 0.8
                  }
                }}
              className={`relative p-4 rounded-xl border-2 transition-all shadow-md ${
                isCompleted
                  ? 'border-green-400 bg-gradient-to-r from-green-50 to-emerald-50'
                  : hasError
                  ? 'border-red-400 bg-gradient-to-r from-red-50 to-rose-50'
                  : 'border-blue-300 bg-gradient-to-r from-blue-50 to-cyan-50'
              }`}
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className={`font-bold text-lg ${carColor}`}>
                    {llm.name}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {isCompleted && (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                      <span className="text-sm font-bold text-green-700">
                        {result.response_time.toFixed(2)}s
                      </span>
                    </>
                  )}
                  {isRunning && (
                    <span className="text-xs text-gray-500 font-medium">Racing...</span>
                  )}
                  {hasError && (
                    <>
                      <XCircle className="w-4 h-4 text-red-600" />
                      <span className="text-xs text-red-600 font-medium">Failed</span>
                    </>
                  )}
                </div>
              </div>

              {/* Race Track with Moving Car */}
              <div className="relative">
                {/* Track Base */}
                <div className="relative h-8 bg-gray-200 rounded-lg overflow-visible border-2 border-gray-300">
                  {/* Track Progress Fill */}
                  <motion.div
                    className={`absolute inset-y-0 left-0 rounded-lg ${
                      isCompleted
                        ? 'bg-gradient-to-r from-green-300/40 to-green-400/40'
                        : hasError
                        ? 'bg-gradient-to-r from-red-300/40 to-red-400/40'
                        : 'bg-gradient-to-r from-blue-300/40 to-blue-400/40'
                    }`}
                    initial={{ width: 0 }}
                    animate={{ width: `${animatedProgress}%` }}
                    transition={{ duration: 0.3, ease: 'easeOut' }}
                  />

                  {/* Finish Line Flag */}
                  <div className="absolute right-2 top-1/2 -translate-y-1/2">
                    <Flag className="w-5 h-5 text-gray-400" />
                  </div>

                  {/* Moving Car Icon */}
                  <motion.div
                    className="absolute top-1/2 -translate-y-1/2"
                    initial={{ left: '0%' }}
                    animate={{ left: `${Math.min(animatedProgress, 95)}%` }}
                    transition={{
                      duration: 0.3,
                      ease: 'easeOut'
                    }}
                    style={{ marginLeft: '-12px' }}
                  >
                    <motion.div
                      animate={isRunning ? {
                        y: [0, -2, 0, -1, 0],
                        rotate: [0, 1, 0, -1, 0]
                      } : {}}
                      transition={{
                        duration: 0.6,
                        repeat: isRunning ? Infinity : 0,
                        ease: 'easeInOut'
                      }}
                    >
                      <Car
                        className={`w-6 h-6 ${
                          isCompleted
                            ? 'text-green-600'
                            : hasError
                            ? 'text-red-600'
                            : carColor
                        } drop-shadow-lg`}
                        style={{
                          filter: isRunning ? 'drop-shadow(0 0 4px rgba(59, 130, 246, 0.5))' : 'none'
                        }}
                      />
                    </motion.div>
                  </motion.div>
                </div>

                {/* Progress Percentage */}
                <div className="flex justify-between items-center mt-1.5">
                  <span className="text-xs text-gray-500 font-medium">
                    Start
                  </span>
                  <span className={`text-xs font-bold ${
                    isCompleted ? 'text-green-600' : 'text-blue-600'
                  }`}>
                    {animatedProgress.toFixed(0)}%
                  </span>
                  <span className="text-xs text-gray-500 font-medium">
                    Finish
                  </span>
                </div>
              </div>
            </motion.div>
          );
        })}
        </AnimatePresence>
      </div>
    </div>
  );
};
