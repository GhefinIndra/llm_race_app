import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Clock, CheckCircle2, XCircle, Trophy, Medal, Award, Zap } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { Card, Badge } from './ui';

// Animated Counter Hook
const useAnimatedCounter = (targetValue, duration = 1000) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let startTime = null;
    const animate = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const progress = Math.min((timestamp - startTime) / duration, 1);

      setCount(targetValue * progress);

      if (progress < 1) {
        requestAnimationFrame(animate);
      }
    };

    requestAnimationFrame(animate);
  }, [targetValue, duration]);

  return count;
};

// Sparkle Component
const Sparkle = ({ delay = 0 }) => {
  return (
    <motion.div
      className="absolute w-1 h-1 bg-yellow-400 rounded-full"
      initial={{ opacity: 0, scale: 0 }}
      animate={{
        opacity: [0, 1, 0],
        scale: [0, 1, 0],
        x: [0, Math.random() * 40 - 20],
        y: [0, Math.random() * 40 - 20],
      }}
      transition={{
        duration: 1.5,
        delay,
        repeat: Infinity,
        repeatDelay: Math.random() * 2,
      }}
    />
  );
};

// Speed Gauge Component
const SpeedGauge = ({ speed, maxSpeed }) => {
  const percentage = Math.min((speed / maxSpeed) * 100, 100);
  const rotation = (percentage / 100) * 180 - 90; // -90 to 90 degrees

  return (
    <div className="relative w-16 h-8 overflow-hidden">
      <div className="absolute bottom-0 left-0 right-0 h-16 border-4 border-gray-200 rounded-t-full" />
      <motion.div
        className="absolute bottom-0 left-1/2 w-0.5 h-6 bg-blue-600 origin-bottom"
        initial={{ rotate: -90 }}
        animate={{ rotate: rotation }}
        transition={{ duration: 1, ease: "easeOut" }}
      />
      <div className="absolute bottom-0 left-1/2 w-2 h-2 bg-blue-600 rounded-full -translate-x-1/2" />
    </div>
  );
};

export const RaceResults = ({ results }) => {
  const [expanded, setExpanded] = useState({});

  // Sort: Success models by speed (fastest first), then error models at bottom
  const sortedResults = [...results].sort((a, b) => {
    // Error models always go to bottom
    if (a.error && !b.error) return 1;
    if (!a.error && b.error) return -1;

    // Both error or both success -> sort by response_time (fastest first)
    return a.response_time - b.response_time;
  });

  // Find fastest time for comparison
  const fastestTime = sortedResults.length > 0 && !sortedResults[0].error ? sortedResults[0].response_time : 1;

  const toggleExpanded = (name) => {
    setExpanded((prev) => ({
      ...prev,
      [name]: !prev[name],
    }));
  };

  const getRankIcon = (index, hasError) => {
    if (hasError) return null;

    if (index === 0) return <Trophy className="w-6 h-6 text-yellow-600" />;
    if (index === 1) return <Medal className="w-6 h-6 text-gray-600" />;
    if (index === 2) return <Award className="w-6 h-6 text-orange-800" />;
    return null;
  };

  const getRankBadgeClass = (index, hasError) => {
    if (hasError) return 'bg-red-100 text-red-600';

    if (index === 0) return 'bg-gradient-to-br from-yellow-400 to-yellow-500 text-white';
    if (index === 1) return 'bg-gradient-to-br from-gray-300 to-gray-400 text-white';
    if (index === 2) return 'bg-gradient-to-br from-orange-400 to-orange-500 text-white';
    return 'bg-gray-100 text-gray-600';
  };

  const getRankStyle = (index, hasError) => {
    if (hasError) return 'border-l-4 border-l-red-400 bg-gradient-to-r from-red-50 via-white to-white';

    if (index === 0) return 'border-l-4 border-l-yellow-400 bg-gradient-to-r from-yellow-50 via-white to-white shadow-md';
    if (index === 1) return 'border-l-4 border-l-gray-300 bg-gradient-to-r from-gray-50 via-white to-white';
    if (index === 2) return 'border-l-4 border-l-orange-400 bg-gradient-to-r from-orange-50 via-white to-white';
    return 'border-l-4 border-l-gray-200 bg-white';
  };

  const getSpeedGrade = (time, fastestTime) => {
    const ratio = time / fastestTime;
    if (ratio <= 1.1) return { label: 'Lightning Fast', color: 'text-green-600 bg-green-50' };
    if (ratio <= 1.3) return { label: 'Fast', color: 'text-blue-600 bg-blue-50' };
    if (ratio <= 1.6) return { label: 'Good', color: 'text-yellow-600 bg-yellow-50' };
    return { label: 'Moderate', color: 'text-orange-600 bg-orange-50' };
  };

  // Get top 3 successful results for podium
  const successfulResults = sortedResults.filter(r => !r.error);
  const top3 = successfulResults.slice(0, 3);

  // Podium Component
  const PodiumCard = ({ rank, result, delay }) => {
    const animatedTime = useAnimatedCounter(result.response_time, 1500);
    const isWinner = rank === 1;
    const speedGrade = getSpeedGrade(result.response_time, top3[0].response_time);

    const heights = { 1: 'h-16', 2: 'h-12', 3: 'h-10' };
    const scales = { 1: 'md:scale-105', 2: 'md:scale-100', 3: 'md:scale-95' };
    const zIndexes = { 1: 'z-30', 2: 'z-20', 3: 'z-10' };

    const colors = {
      1: { border: 'border-yellow-400', bg: 'from-yellow-50 to-amber-50', text: 'text-yellow-700', icon: 'text-yellow-600' },
      2: { border: 'border-gray-300', bg: 'from-gray-50 to-slate-50', text: 'text-gray-700', icon: 'text-gray-600' },
      3: { border: 'border-orange-400', bg: 'from-orange-50 to-red-50', text: 'text-orange-700', icon: 'text-orange-700' }
    };

    const color = colors[rank];
    const IconComponent = rank === 1 ? Trophy : rank === 2 ? Medal : Award;

    return (
      <motion.div
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, type: 'spring', bounce: 0.3 }}
        className={`relative ${scales[rank]} ${zIndexes[rank]}`}
      >
        <div className={`p-4 rounded-lg border-2 ${color.border} bg-gradient-to-br ${color.bg} ${isWinner ? 'shadow-xl' : 'shadow-md'} transition-all hover:scale-105`}>
          {/* Medal Glow Effect */}
          <motion.div
            className="relative"
            animate={isWinner ? {
              filter: ['drop-shadow(0 0 6px rgba(250, 204, 21, 0.3))', 'drop-shadow(0 0 10px rgba(250, 204, 21, 0.5))', 'drop-shadow(0 0 6px rgba(250, 204, 21, 0.3))']
            } : {}}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <IconComponent className={`w-10 h-10 mx-auto mb-2 ${color.icon}`} />
          </motion.div>

          <div className={`text-${rank === 1 ? 'xl' : 'lg'} font-black mb-1 ${color.text}`}>
            RANK #{rank}
          </div>

          <div className="font-semibold text-base mb-2 text-gray-900 truncate px-1">
            {result.name}
          </div>

          {/* Animated Counter */}
          <div className="text-3xl font-black text-gray-900 mb-2">
            {animatedTime.toFixed(2)}s
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-1.5 mb-2 overflow-hidden">
            <motion.div
              className={`h-full ${isWinner ? 'bg-gradient-to-r from-yellow-400 to-amber-500' : rank === 2 ? 'bg-gradient-to-r from-gray-400 to-gray-500' : 'bg-gradient-to-r from-orange-400 to-red-500'}`}
              initial={{ width: 0 }}
              animate={{ width: `${(top3[0].response_time / result.response_time) * 100}%` }}
              transition={{ duration: 1.5, delay: delay + 0.5 }}
            />
          </div>

          {/* Speed Grade Badge */}
          <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${speedGrade.color}`}>
            <Zap className="w-3 h-3" />
            {speedGrade.label}
          </div>

          <div className="text-xs text-gray-600 mt-1">
            {rank === 1 ? 'Fastest Response' : `+${((result.response_time / top3[0].response_time - 1) * 100).toFixed(0)}% slower`}
          </div>
        </div>

        {/* 3D Podium Base - More compact */}
        <div className={`${heights[rank]} bg-gradient-to-b ${color.bg} border-2 ${color.border} border-t-0 rounded-b-lg mt-0 flex items-center justify-center`}>
          <div className={`text-lg font-black ${color.text} opacity-20`}>#{rank}</div>
        </div>
      </motion.div>
    );
  };

  return (
    <Card title="Race Results" subtitle="Responses sorted by speed">
      <div className="space-y-6">
        {/* 3D Podium Layout */}
        {top3.length >= 3 && (
          <div className="relative">
            <h3 className="text-lg font-bold text-gray-900 mb-6">Speed Champions</h3>

            {/* Olympic-style podium arrangement */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end perspective-1000">
              {/* Rank 2 - Silver (Left) */}
              <PodiumCard rank={2} result={top3[1]} delay={0.2} />

              {/* Rank 1 - Gold (Center, Tallest) */}
              <PodiumCard rank={1} result={top3[0]} delay={0} />

              {/* Rank 3 - Bronze (Right) */}
              <PodiumCard rank={3} result={top3[2]} delay={0.4} />
            </div>
          </div>
        )}

        {/* Complete Rankings */}
        <div>
          {top3.length >= 3 && <h3 className="text-lg font-bold text-gray-900 mb-4">Complete Rankings</h3>}
          <div className="space-y-4">
            {sortedResults.map((result, index) => (
          <motion.div
            key={result.name}
            className={`rounded-lg p-6 border border-gray-200 transition-all hover:shadow-md ${getRankStyle(index, result.error)}`}
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: index * 0.15, duration: 0.5, ease: 'easeOut' }}
            whileHover={{ scale: 1.02, boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3 flex-1">
                {/* Rank Badge */}
                <div className={`flex items-center justify-center w-12 h-12 rounded-xl font-bold shadow-sm ${getRankBadgeClass(index, result.error)}`}>
                  {result.error ? (
                    <XCircle className="w-6 h-6" />
                  ) : (
                    index < 3 ? getRankIcon(index, result.error) : <span className="text-lg">{index + 1}</span>
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h4 className="font-bold text-lg text-gray-900 truncate">{result.name}</h4>
                    {index === 0 && !result.error && (
                      <span className="text-xs font-semibold px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full">
                        FASTEST
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    {result.error ? (
                      <Badge variant="error">
                        <XCircle className="w-3 h-3 mr-1 inline" />
                        Error
                      </Badge>
                    ) : (
                      <>
                        <Badge variant="success">
                          <CheckCircle2 className="w-3 h-3 mr-1 inline" />
                          Success
                        </Badge>
                        {/* Speed Grade Badge */}
                        {(() => {
                          const grade = getSpeedGrade(result.response_time, fastestTime);
                          return (
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${grade.color}`}>
                              <Zap className="w-3 h-3" />
                              {grade.label}
                            </span>
                          );
                        })()}
                      </>
                    )}
                    <div className="flex items-center text-sm font-semibold text-gray-600">
                      <Clock className="w-4 h-4 mr-1 text-blue-600" />
                      {result.response_time.toFixed(2)}s
                      {!result.error && fastestTime && result.response_time > fastestTime && (
                        <span className="ml-2 text-xs text-gray-500">
                          (+{((result.response_time / fastestTime - 1) * 100).toFixed(0)}% slower)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar in Complete Rankings */}
                  {!result.error && (
                    <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2 overflow-hidden">
                      <motion.div
                        className={index === 0 ? 'h-full bg-gradient-to-r from-yellow-400 to-amber-500' : 'h-full bg-gradient-to-r from-blue-400 to-blue-600'}
                        initial={{ width: 0 }}
                        animate={{ width: `${(fastestTime / result.response_time) * 100}%` }}
                        transition={{ duration: 1, delay: index * 0.1 }}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Response Content */}
            <div className="mt-4">
              {result.error ? (
                <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-sm text-red-700 font-medium">{result.error}</p>
                </div>
              ) : (
                <div className="prose prose-sm max-w-none">
                  <div
                    className={`markdown-content text-sm text-gray-700 leading-relaxed ${
                      expanded[result.name] ? '' : 'line-clamp-4'
                    }`}
                  >
                    <ReactMarkdown>{result.response}</ReactMarkdown>
                  </div>
                  {result.response.length > 200 && (
                    <button
                      className="mt-3 text-sm font-medium text-blue-600 hover:text-blue-700 transition-colors"
                      onClick={() => toggleExpanded(result.name)}
                    >
                      {expanded[result.name] ? '← Show less' : 'Show full response →'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
};
