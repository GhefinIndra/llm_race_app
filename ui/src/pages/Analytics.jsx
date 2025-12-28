import { useMemo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Award, Medal, BarChart3, Zap } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { Card } from '../components/ui';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  ZAxis,
  Cell,
  LabelList,
  ReferenceLine,
  Label
} from 'recharts';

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

// Combined Score Podium Card Component
const CombinedPodiumCard = ({ rank, result, top3, delay }) => {
  const animatedScore = useAnimatedCounter(parseFloat(result.finalScorePercent), 1500);
  const isWinner = rank === 1;

  // Performance Grade based on combined score (0-100%)
  const getPerformanceGrade = (score) => {
    if (score >= 90) return { label: 'Outstanding', color: 'text-green-600 bg-green-50' };
    if (score >= 80) return { label: 'Excellent', color: 'text-blue-600 bg-blue-50' };
    if (score >= 70) return { label: 'Very Good', color: 'text-yellow-600 bg-yellow-50' };
    if (score >= 60) return { label: 'Good', color: 'text-orange-600 bg-orange-50' };
    return { label: 'Fair', color: 'text-red-600 bg-red-50' };
  };

  const performanceGrade = getPerformanceGrade(parseFloat(result.finalScorePercent));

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
          {animatedScore.toFixed(1)}%
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-1.5 mb-2 overflow-hidden">
          <motion.div
            className={`h-full ${isWinner ? 'bg-gradient-to-r from-yellow-400 to-amber-500' : rank === 2 ? 'bg-gradient-to-r from-gray-400 to-gray-500' : 'bg-gradient-to-r from-orange-400 to-red-500'}`}
            initial={{ width: 0 }}
            animate={{ width: `${result.finalScorePercent}%` }}
            transition={{ duration: 1.5, delay: delay + 0.5 }}
          />
        </div>

        {/* Performance Grade Badge */}
        <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${performanceGrade.color}`}>
          <Zap className="w-3 h-3" />
          {performanceGrade.label}
        </div>

        <div className="text-xs text-gray-600 mt-1">
          {rank === 1 ? 'Best Overall' : `${(parseFloat(top3[0].finalScorePercent) - parseFloat(result.finalScorePercent)).toFixed(1)}% behind`}
        </div>
      </div>

      {/* 3D Podium Base */}
      <div className={`${heights[rank]} bg-gradient-to-b ${color.bg} border-2 ${color.border} border-t-0 rounded-b-lg mt-0 flex items-center justify-center`}>
        <div className={`text-lg font-black ${color.text} opacity-20`}>#{rank}</div>
      </div>
    </motion.div>
  );
};

const CHART_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export const Analytics = () => {
  const { raceResults, evaluationResults } = useAppStore();
  const speedWeight = 15; // Fixed 15% speed
  const qualityWeight = 85; // Fixed 85% quality

  // Calculate combined scores with normalization
  const analyticsData = useMemo(() => {
    if (!raceResults || !evaluationResults || !evaluationResults.summary) {
      return null;
    }

    // Filter successful results only
    const successfulResults = raceResults.filter(r => !r.error);
    if (successfulResults.length === 0) return null;

    // Get speed data
    const speeds = successfulResults.map(r => r.response_time);
    const minSpeed = Math.min(...speeds);
    const maxSpeed = Math.max(...speeds);
    const speedRange = maxSpeed - minSpeed || 1;

    // Combine race + evaluation data
    const combined = successfulResults.map((result) => {
      // Normalize speed (faster = higher score, 0-1 scale)
      const normalizedSpeed = (maxSpeed - result.response_time) / speedRange;

      // Get quality score from evaluation results
      const qualityScore = evaluationResults.summary[result.name] || 1;

      // Normalize quality (1-5 scale to 0-1 scale)
      const normalizedQuality = (qualityScore - 1) / 4;

      // Calculate weighted final score
      const finalScore = (normalizedSpeed * speedWeight / 100) + (normalizedQuality * qualityWeight / 100);

      return {
        name: result.name,
        speedRaw: result.response_time,
        speedNormalized: normalizedSpeed,
        qualityRaw: qualityScore,
        qualityNormalized: normalizedQuality,
        finalScore: finalScore,
        finalScorePercent: (finalScore * 100).toFixed(1)
      };
    });

    // Sort by final score (highest first)
    const sorted = combined.sort((a, b) => b.finalScore - a.finalScore);

    return sorted;
  }, [raceResults, evaluationResults, speedWeight, qualityWeight]);

  // No data available
  if (!raceResults || !evaluationResults) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <BarChart3 className="w-16 h-16 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Analytics Data</h3>
        <p className="text-sm text-gray-600 text-center max-w-md">
          Complete both race and evaluation to see combined analytics. Run a race in the Race Runner tab, then evaluate it in the Evaluate tab.
        </p>
      </div>
    );
  }

  if (!analyticsData || analyticsData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <BarChart3 className="w-16 h-16 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Successful Results</h3>
        <p className="text-sm text-gray-600 text-center max-w-md">
          All models encountered errors. Please run a new race with working models.
        </p>
      </div>
    );
  }

  const winner = analyticsData[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-fadeIn">
        <h2 className="text-2xl font-bold text-gradient-blue mb-2">Combined Analytics</h2>
        <p className="text-sm text-gray-600">
          Combined analysis with fixed weighting: 15% speed + 85% quality evaluation
        </p>
      </div>

      {/* Overall Winner Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="glow-on-hover"
      >
        <Card>
          <div className="text-center py-6">
            <motion.div
              initial={{ y: -20 }}
              animate={{ y: 0 }}
              transition={{ type: 'spring', stiffness: 200, damping: 10 }}
              className="w-24 h-24 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full flex items-center justify-center mx-auto mb-4 shadow-xl animate-float"
            >
              <Trophy className="w-12 h-12 text-white" />
            </motion.div>

            <h3 className="text-3xl font-black text-gray-900 mb-2">{winner.name}</h3>
            <p className="text-sm text-gray-600 uppercase tracking-wide mb-6">Overall Champion</p>

            <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
              <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                <div className="text-xs font-semibold text-blue-700 mb-2">SPEED</div>
                <div className="text-2xl font-black text-blue-900">{winner.speedRaw.toFixed(2)}s</div>
                <div className="text-xs text-blue-600 mt-1">Response Time</div>
              </div>
              <div className="p-4 rounded-lg bg-purple-50 border border-purple-200">
                <div className="text-xs font-semibold text-purple-700 mb-2">QUALITY</div>
                <div className="text-2xl font-black text-purple-900">{winner.qualityRaw.toFixed(2)}/5</div>
                <div className="text-xs text-purple-600 mt-1">Evaluation Score</div>
              </div>
              <div className="p-4 rounded-lg bg-gradient-to-br from-yellow-50 to-amber-50 border-2 border-yellow-400">
                <div className="text-xs font-semibold text-amber-700 mb-2">OVERALL</div>
                <div className="text-2xl font-black text-amber-900">{winner.finalScorePercent}%</div>
                <div className="text-xs text-amber-600 mt-1">Combined Score</div>
              </div>
            </div>
          </div>
        </Card>
      </motion.div>

      {/* Podium - Top 3 */}
      {analyticsData.length >= 3 && (
        <Card>
          <div className="mb-6">
            <h3 className="text-lg font-bold text-gray-900">Combined Champions</h3>
            <p className="text-sm text-gray-600 mt-1">Best performers by combined score (15% speed + 85% quality)</p>
          </div>

          {/* Enhanced 3D Podium - Top 3 */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end perspective-1000">
            {/* Rank 2 - Silver (Left) */}
            <CombinedPodiumCard rank={2} result={analyticsData[1]} top3={analyticsData.slice(0, 3)} delay={0.2} />

            {/* Rank 1 - Gold (Center, Tallest) */}
            <CombinedPodiumCard rank={1} result={analyticsData[0]} top3={analyticsData.slice(0, 3)} delay={0} />

            {/* Rank 3 - Bronze (Right) */}
            <CombinedPodiumCard rank={3} result={analyticsData[2]} top3={analyticsData.slice(0, 3)} delay={0.4} />
          </div>
        </Card>
      )}

      {/* Rankings Table */}
      <Card>
        <div className="mb-6">
          <h3 className="text-lg font-bold text-gray-900">Complete Rankings</h3>
          <p className="text-sm text-gray-600 mt-1">All models sorted by combined score</p>
        </div>

        <div className="space-y-3">
          {analyticsData.map((model, index) => {
            const bgColor =
              index === 0 ? 'bg-gradient-to-r from-yellow-50 via-amber-50 to-yellow-50 border-yellow-300' :
              index === 1 ? 'bg-gradient-to-r from-gray-50 via-slate-50 to-gray-50 border-gray-300' :
              index === 2 ? 'bg-gradient-to-r from-orange-50 via-red-50 to-orange-50 border-orange-300' :
              'bg-white border-gray-200';

            return (
              <motion.div
                key={model.name}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`p-4 rounded-lg border ${bgColor} transition-all hover:shadow-md`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 flex-1">
                    {/* Rank Badge */}
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${
                      index === 0 ? 'bg-yellow-400 text-yellow-900' :
                      index === 1 ? 'bg-gray-400 text-gray-900' :
                      index === 2 ? 'bg-orange-400 text-orange-900' :
                      'bg-gray-200 text-gray-700'
                    }`}>
                      #{index + 1}
                    </div>

                    {/* Model Name */}
                    <span className="font-bold text-lg text-gray-900">{model.name}</span>

                    {/* Metrics */}
                    <div className="flex items-center gap-4 ml-auto mr-4 text-sm">
                      <div className="text-center">
                        <div className="text-xs text-gray-600">Speed</div>
                        <div className="font-semibold text-blue-600">{model.speedRaw.toFixed(2)}s</div>
                      </div>
                      <div className="text-center">
                        <div className="text-xs text-gray-600">Quality</div>
                        <div className="font-semibold text-purple-600">{model.qualityRaw.toFixed(2)}</div>
                      </div>
                    </div>
                  </div>

                  {/* Final Score */}
                  <div className="text-right">
                    <div className="text-2xl font-black text-gray-900">{model.finalScorePercent}%</div>
                    <div className="text-xs text-gray-600">Overall Score</div>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-3 w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      background: index === 0
                        ? 'linear-gradient(90deg, #fbbf24 0%, #f59e0b 100%)'
                        : index === 1
                        ? 'linear-gradient(90deg, #9ca3af 0%, #6b7280 100%)'
                        : index === 2
                        ? 'linear-gradient(90deg, #fb923c 0%, #f97316 100%)'
                        : 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)'
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: `${model.finalScorePercent}%` }}
                    transition={{ duration: 1, delay: index * 0.1 }}
                  />
                </div>
              </motion.div>
            );
          })}
        </div>
      </Card>

      {/* Bar Chart - Combined Scores */}
      <Card>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900">Combined Score Comparison</h3>
          <p className="text-sm text-gray-600 mt-1">Visual breakdown of overall performance</p>
        </div>

        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={analyticsData} margin={{ top: 20, right: 20, left: 20, bottom: 50 }}>
            <defs>
              {analyticsData.map((entry, index) => (
                <linearGradient key={`gradient-${index}`} id={`barGradient-${index}`} x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={index === 0 ? '#fbbf24' : index === 1 ? '#9ca3af' : index === 2 ? '#fb923c' : CHART_COLORS[index % CHART_COLORS.length]}
                    stopOpacity={1}
                  />
                  <stop
                    offset="100%"
                    stopColor={index === 0 ? '#f59e0b' : index === 1 ? '#6b7280' : index === 2 ? '#f97316' : CHART_COLORS[index % CHART_COLORS.length]}
                    stopOpacity={0.8}
                  />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
            <XAxis
              dataKey="name"
              angle={-45}
              textAnchor="end"
              height={80}
              tick={{ fill: '#4b5563', fontSize: 11 }}
            />
            <YAxis
              label={{ value: 'Score (%)', angle: -90, position: 'insideLeft', style: { fill: '#4b5563', fontSize: 12 } }}
              tick={{ fill: '#4b5563', fontSize: 11 }}
              domain={[0, 100]}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#ffffff',
                border: '2px solid #e5e7eb',
                borderRadius: '12px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
              }}
              labelStyle={{ fontWeight: 'bold', color: '#1f2937', fontSize: 13 }}
              formatter={(value, name, props) => {
                const index = analyticsData.findIndex(d => d.name === props.payload.name);
                return [
                  <div key="value" className="space-y-0.5">
                    <div className="text-base font-black text-gray-900">{value}%</div>
                    <div className="text-xs text-gray-600">Rank #{index + 1}</div>
                    <div className="text-xs text-blue-600">Speed: {props.payload.speedRaw.toFixed(2)}s</div>
                    <div className="text-xs text-purple-600">Quality: {props.payload.qualityRaw.toFixed(2)}/5</div>
                  </div>
                ];
              }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            <Bar dataKey="finalScorePercent" name="Overall Score" radius={[8, 8, 0, 0]}>
              {analyticsData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={`url(#barGradient-${index})`} />
              ))}
              <LabelList
                dataKey="finalScorePercent"
                position="top"
                formatter={(value) => `${value}%`}
                style={{
                  fill: '#1f2937',
                  fontWeight: 'bold',
                  fontSize: 11
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      {/* Scatter Chart - Speed vs Quality Trade-off */}
      <Card>
        <div className="mb-4">
          <h3 className="text-lg font-bold text-gray-900">Speed vs Quality Trade-off</h3>
          <p className="text-sm text-gray-600 mt-1">
            Visualize the relationship between response speed and evaluation quality
          </p>
        </div>

        <ResponsiveContainer width="100%" height={420}>
          <ScatterChart margin={{ top: 20, right: 60, left: 30, bottom: 35 }}>
            <defs>
              <linearGradient id="goldGradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fbbf24" stopOpacity={1} />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.8} />
              </linearGradient>
              <linearGradient id="silverGradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#9ca3af" stopOpacity={1} />
                <stop offset="100%" stopColor="#6b7280" stopOpacity={0.8} />
              </linearGradient>
              <linearGradient id="bronzeGradient" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fb923c" stopOpacity={1} />
                <stop offset="100%" stopColor="#f97316" stopOpacity={0.8} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />

            {/* Quadrant Reference Lines */}
            <ReferenceLine
              x={analyticsData.reduce((acc, d) => acc + d.speedRaw, 0) / analyticsData.length}
              stroke="#94a3b8"
              strokeDasharray="5 5"
              strokeWidth={1.5}
            >
              <Label value="Avg Speed" position="top" fill="#64748b" fontSize={10} />
            </ReferenceLine>
            <ReferenceLine
              y={analyticsData.reduce((acc, d) => acc + d.qualityRaw, 0) / analyticsData.length}
              stroke="#94a3b8"
              strokeDasharray="5 5"
              strokeWidth={1.5}
            >
              <Label value="Avg Quality" position="right" fill="#64748b" fontSize={10} />
            </ReferenceLine>

            <XAxis
              type="number"
              dataKey="speedRaw"
              name="Response Time"
              unit="s"
              label={{ value: '← Faster | Response Time (seconds) | Slower →', position: 'insideBottom', offset: -10, style: { fill: '#4b5563', fontSize: 11 } }}
              tick={{ fill: '#4b5563', fontSize: 10 }}
            />
            <YAxis
              type="number"
              dataKey="qualityRaw"
              name="Quality Score"
              domain={[0, 5]}
              label={{ value: 'Quality (1-5)', angle: -90, position: 'insideLeft', style: { fill: '#4b5563', fontSize: 11 } }}
              tick={{ fill: '#4b5563', fontSize: 10 }}
            />
            <ZAxis type="number" dataKey="finalScore" range={[150, 800]} name="Overall Score" />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              contentStyle={{
                backgroundColor: '#ffffff',
                border: '2px solid #e5e7eb',
                borderRadius: '8px',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                padding: '8px'
              }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  const index = analyticsData.findIndex(d => d.name === data.name);
                  const rankBadge = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
                  return (
                    <div className="bg-white p-2 rounded-lg border-2 border-gray-200 shadow-lg">
                      <div className="font-bold text-gray-900 text-sm mb-1.5 flex items-center gap-1.5">
                        <span className="text-xs">{rankBadge}</span>
                        <span>{data.name}</span>
                      </div>
                      <div className="space-y-0.5 text-xs">
                        <div className="flex justify-between gap-3">
                          <span className="text-gray-600">Speed:</span>
                          <span className="font-semibold text-blue-600">{data.speedRaw.toFixed(2)}s</span>
                        </div>
                        <div className="flex justify-between gap-3">
                          <span className="text-gray-600">Quality:</span>
                          <span className="font-semibold text-purple-600">{data.qualityRaw.toFixed(2)}/5</span>
                        </div>
                        <div className="flex justify-between gap-3 pt-0.5 border-t border-gray-200">
                          <span className="text-gray-600">Overall:</span>
                          <span className="font-black text-gray-900">{data.finalScorePercent}%</span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            <Scatter name="Models" data={analyticsData}>
              {analyticsData.map((entry, index) => {
                const fill = index === 0 ? 'url(#goldGradient)' :
                             index === 1 ? 'url(#silverGradient)' :
                             index === 2 ? 'url(#bronzeGradient)' :
                             CHART_COLORS[index % CHART_COLORS.length];
                return (
                  <Cell
                    key={`cell-${index}`}
                    fill={fill}
                    stroke={index < 3 ? '#1f2937' : 'transparent'}
                    strokeWidth={index < 3 ? 2 : 0}
                  />
                );
              })}
              <LabelList
                dataKey="name"
                position="right"
                style={{
                  fill: '#1f2937',
                  fontSize: 9,
                  fontWeight: 600
                }}
                offset={8}
              />
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>

        <div className="mt-3 p-3 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-blue-600 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-800 font-semibold">
                Ideal Zone: Top-Left (Fast + High Quality) • Bubble = Score • Lines = Averages
              </p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};
