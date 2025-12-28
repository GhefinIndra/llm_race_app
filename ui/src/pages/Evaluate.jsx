import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Award, Trophy, ChevronDown, ChevronUp, Play, Loader2, AlertCircle, Info, Medal, Star } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { Card, Badge, Button } from '../components/ui';
import { EvaluationAnimation } from '../components/EvaluationAnimation';
import { LiveEvaluationScores } from '../components/LiveEvaluationScores';
import { useEvaluationPolling } from '../hooks/useRacePolling';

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

// Quality Podium Card Component
const QualityPodiumCard = ({ rank, result, top3, delay }) => {
  const animatedScore = useAnimatedCounter(result.average_score, 1500);
  const isWinner = rank === 1;

  // Quality Grade based on score (1-5 scale)
  const getQualityGrade = (score) => {
    if (score >= 4.5) return { label: 'Excellent', color: 'text-green-600 bg-green-50' };
    if (score >= 4.0) return { label: 'Very Good', color: 'text-blue-600 bg-blue-50' };
    if (score >= 3.5) return { label: 'Good', color: 'text-yellow-600 bg-yellow-50' };
    if (score >= 3.0) return { label: 'Fair', color: 'text-orange-600 bg-orange-50' };
    return { label: 'Poor', color: 'text-red-600 bg-red-50' };
  };

  const qualityGrade = getQualityGrade(result.average_score);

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
          {result.llm_name}
        </div>

        {/* Animated Counter */}
        <div className="text-3xl font-black text-gray-900 mb-2">
          {animatedScore.toFixed(2)}/5
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-gray-200 rounded-full h-1.5 mb-2 overflow-hidden">
          <motion.div
            className={`h-full ${isWinner ? 'bg-gradient-to-r from-yellow-400 to-amber-500' : rank === 2 ? 'bg-gradient-to-r from-gray-400 to-gray-500' : 'bg-gradient-to-r from-orange-400 to-red-500'}`}
            initial={{ width: 0 }}
            animate={{ width: `${(result.average_score / 5) * 100}%` }}
            transition={{ duration: 1.5, delay: delay + 0.5 }}
          />
        </div>

        {/* Quality Grade Badge */}
        <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${qualityGrade.color}`}>
          <Star className="w-3 h-3" />
          {qualityGrade.label}
        </div>

        <div className="text-xs text-gray-600 mt-1">
          {rank === 1 ? 'Highest Quality' : `${((top3[0].average_score - result.average_score) * 20).toFixed(0)}% below best`}
        </div>
      </div>

      {/* 3D Podium Base */}
      <div className={`${heights[rank]} bg-gradient-to-b ${color.bg} border-2 ${color.border} border-t-0 rounded-b-lg mt-0 flex items-center justify-center`}>
        <div className={`text-lg font-black ${color.text} opacity-20`}>#{rank}</div>
      </div>
    </motion.div>
  );
};

export const Evaluate = () => {
  const {
    raceHistory,
    raceResults,
    evaluationResults,
    evaluationError,
    currentPrompt,
    llms,
    setEvaluationResults
  } = useAppStore();

  // Auto-select last race (most recent) by default
  const lastRace = raceResults && currentPrompt
    ? { results: raceResults, prompt: currentPrompt, llms: llms, id: 'latest' }
    : raceHistory[raceHistory.length - 1];

  const [selectedRaceId, setSelectedRaceId] = useState(lastRace?.id || null);

  // Use evaluation polling hook
  const { status: pollingStatus, progress, startEvaluation, reset } = useEvaluationPolling();

  // Get selected race data
  const selectedRace = selectedRaceId === 'latest'
    ? (raceResults && currentPrompt ? { results: raceResults, prompt: currentPrompt, llms: llms } : null)
    : raceHistory.find(r => r.id === selectedRaceId);

  const handleRunEvaluation = async () => {
    if (!selectedRace) return;
    await startEvaluation(selectedRace.prompt, selectedRace.llms, selectedRace.results, {});
  };

  // When polling completes, sync results to store
  if (pollingStatus === 'completed' && progress.evaluations.length > 0) {
    if (!evaluationResults || JSON.stringify(evaluationResults) !== JSON.stringify(progress)) {
      setEvaluationResults(progress);
      reset();
    }
  }

  // No races available
  if (!raceResults && raceHistory.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Award className="w-16 h-16 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Race Data Available</h3>
        <p className="text-sm text-gray-600 text-center max-w-md">
          Run a race first to evaluate the quality of responses. Head to the Race Runner tab to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-fadeIn">
        <h2 className="text-2xl font-bold text-gradient-blue mb-2">Quality Evaluation</h2>
        <p className="text-sm text-gray-600">
          Run peer evaluation to assess response quality across multiple criteria
        </p>
      </div>

      {/* Race Selector & Evaluation Controls */}
      <Card>
        <div className="space-y-4">
          {/* Race Selector (if history or current race available) */}
          {(raceHistory.length > 0 || (raceResults && currentPrompt)) && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Race to Evaluate
              </label>
              <select
                value={selectedRaceId || ''}
                onChange={(e) => {
                  const value = e.target.value;
                  setSelectedRaceId(value === 'latest' ? 'latest' : parseInt(value));
                }}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                {/* Current/Latest Race - only show if different from last history */}
                {raceResults && currentPrompt && (() => {
                  const lastHistory = raceHistory[raceHistory.length - 1];
                  const isDuplicate = lastHistory && lastHistory.prompt === currentPrompt;
                  if (!isDuplicate) {
                    return (
                      <option value="latest">
                        {new Date().toLocaleString()} - {currentPrompt.substring(0, 50)}...
                      </option>
                    );
                  }
                  return null;
                })()}

                {/* Historical races (most recent first) */}
                {raceHistory.slice().reverse().map((race) => (
                  <option key={race.id} value={race.id}>
                    {new Date(race.timestamp).toLocaleString()} - {race.prompt.substring(0, 50)}...
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Selected Race Info */}
          {selectedRace && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-blue-900 mb-1">Selected Race</h4>
                  <p className="text-sm text-blue-800 mb-2">
                    <strong>Prompt:</strong> {selectedRace.prompt}
                  </p>
                  <p className="text-xs text-blue-700">
                    {selectedRace.results ? selectedRace.results.filter(r => !r.error).length : 0} successful responses •
                    {selectedRace.results ? (selectedRace.results.filter(r => !r.error).length ** 2) : 0} peer evaluations will be performed
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Run Evaluation Button */}
          <Button
            variant="primary"
            size="lg"
            onClick={handleRunEvaluation}
            disabled={!selectedRace || pollingStatus === 'running'}
            className="w-full"
          >
            {pollingStatus === 'running' ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Evaluating Quality...
              </>
            ) : (
              <>
                <Play className="w-5 h-5 mr-2" />
                Run Quality Evaluation
              </>
            )}
          </Button>

          {/* Evaluation Error */}
          {evaluationError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-semibold text-red-900 mb-1">Evaluation Error</h4>
                <p className="text-sm text-red-800">
                  {typeof evaluationError === 'string'
                    ? evaluationError
                    : evaluationError?.msg || evaluationError?.message || JSON.stringify(evaluationError)}
                </p>
              </div>
            </div>
          )}

        </div>
      </Card>

      {/* Evaluation Animation */}
      {pollingStatus === 'running' && (
        <EvaluationAnimation progress={progress} />
      )}

      {/* Live Evaluation Scores */}
      {pollingStatus === 'running' && progress.evaluations.length > 0 && (
        <LiveEvaluationScores evaluations={progress.evaluations} />
      )}

      {/* Final Evaluation Results */}
      {(pollingStatus === 'completed' || pollingStatus === 'idle') && evaluationResults?.ranking && (
        <>
          {/* Quality Rankings - Top 3 Podium */}
          {evaluationResults.ranking.length > 0 && (
            <Card>
              <div className="mb-6">
                <h3 className="text-lg font-bold text-gray-900">Quality Champions</h3>
                <p className="text-sm text-gray-600 mt-1">Based on peer evaluation scores across 5 criteria</p>
              </div>

              {/* Enhanced 3D Podium - Top 3 */}
              {evaluationResults.ranking.length >= 3 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end perspective-1000 mb-6">
                  {/* Rank 2 - Silver (Left) */}
                  <QualityPodiumCard rank={2} result={evaluationResults.ranking[1]} top3={evaluationResults.ranking.slice(0, 3)} delay={0.2} />

                  {/* Rank 1 - Gold (Center, Tallest) */}
                  <QualityPodiumCard rank={1} result={evaluationResults.ranking[0]} top3={evaluationResults.ranking.slice(0, 3)} delay={0} />

                  {/* Rank 3 - Bronze (Right) */}
                  <QualityPodiumCard rank={3} result={evaluationResults.ranking[2]} top3={evaluationResults.ranking.slice(0, 3)} delay={0.4} />
                </div>
              )}

              {/* Full Rankings Table */}
              {evaluationResults.ranking.length > 3 && (
                <div className="border-t border-gray-200 pt-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">Complete Rankings</h4>
                  <div className="space-y-2">
                    {evaluationResults.ranking.slice(3).map((item) => (
                      <div
                        key={item.llm_name}
                        className="flex items-center justify-between p-3 rounded-lg bg-gray-50 border border-gray-200"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-8 h-8 rounded-full bg-gray-200 text-gray-700 font-bold text-sm flex items-center justify-center">
                            #{item.rank}
                          </span>
                          <span className="font-medium text-gray-900">{item.llm_name}</span>
                        </div>
                        <span className="text-lg font-bold text-gray-900">
                          {item.average_score.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Card>
          )}

          {/* Detailed Evaluation Matrix */}
          {evaluationResults.evaluations && (
            <DetailedEvaluationMatrix
              evaluations={evaluationResults.evaluations}
              summary={evaluationResults.summary}
            />
          )}
        </>
      )}

      {/* Empty State - No Evaluation Yet */}
      {pollingStatus === 'idle' && !evaluationResults && selectedRace && (
        <Card>
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="w-10 h-10 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Ready to Evaluate</h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Click "Run Quality Evaluation" above to assess the responses using peer evaluation across 5 quality criteria.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

const DetailedEvaluationMatrix = ({ evaluations, summary }) => {
  const [expandedLLM, setExpandedLLM] = useState(null);

  // Group evaluations by response_by
  const groupedEvaluations = evaluations.reduce((acc, ev) => {
    if (!acc[ev.response_by]) {
      acc[ev.response_by] = [];
    }
    acc[ev.response_by].push(ev);
    return acc;
  }, {});

  const getScoreColor = (score) => {
    if (score >= 4.5) return 'text-green-600 font-semibold';
    if (score >= 4.0) return 'text-green-500';
    if (score >= 3.5) return 'text-yellow-600';
    if (score >= 3.0) return 'text-orange-500';
    return 'text-red-600';
  };

  // Sort LLMs by average score (best first)
  const sortedLLMs = Object.entries(groupedEvaluations).sort((a, b) => {
    const scoreA = summary[a[0]] || 0;
    const scoreB = summary[b[0]] || 0;
    return scoreB - scoreA;
  });

  return (
    <Card
      title="Detailed Evaluation Matrix"
      subtitle="Each model judges all responses across 5 criteria"
    >
      <div className="space-y-3">
        {sortedLLMs.map(([llmName, evals], rankIndex) => {
          const isExpanded = expandedLLM === llmName;
          const avgScore = summary[llmName] || 0;

          return (
            <div
              key={llmName}
              className="rounded-lg overflow-hidden bg-white border border-gray-200 transition-all"
            >
              {/* Header */}
              <button
                onClick={() => setExpandedLLM(isExpanded ? null : llmName)}
                className="w-full px-5 py-4 hover:bg-gray-50 transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-4">
                  {rankIndex === 0 ? (
                    <Trophy className="w-5 h-5 text-amber-500 group-hover:scale-110 transition-transform" />
                  ) : (
                    <Trophy className="w-5 h-5 text-gray-400 group-hover:scale-110 transition-transform" />
                  )}
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                    rankIndex === 0 ? 'bg-amber-100 text-amber-700' :
                    rankIndex === 1 ? 'bg-gray-200 text-gray-700' :
                    rankIndex === 2 ? 'bg-orange-100 text-orange-700' :
                    'bg-gray-100 text-gray-600'
                  }`}>
                    #{rankIndex + 1}
                  </span>
                  <span className="font-bold text-lg text-gray-900">{llmName}</span>
                  <Badge variant={avgScore >= 4 ? 'success' : avgScore >= 3 ? 'warning' : 'error'}>
                    Avg: {avgScore.toFixed(2)}
                  </Badge>
                </div>
                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-gray-600" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-600" />
                )}
              </button>

              {/* Expanded Content */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    className="p-5 space-y-4 bg-gray-50 border-t border-gray-200"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3 }}
                  >
                    {evals.map((ev, idx) => (
                      <motion.div
                        key={idx}
                        className="p-4 rounded-lg bg-white border border-gray-200 transition-all hover:shadow-md"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-sm font-semibold text-gray-700">
                            Judge: <span className="text-blue-600">{ev.judge}</span>
                          </span>
                          <span className={`text-lg font-black ${getScoreColor(ev.average_score)}`}>
                            {ev.average_score.toFixed(2)}
                          </span>
                        </div>

                        {/* Scores Grid */}
                        <div className="grid grid-cols-5 gap-3 mb-3">
                          <div className="text-center p-2 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="text-xs font-semibold text-gray-600 mb-1.5">Accuracy</div>
                            <div className={`text-base font-bold ${getScoreColor(ev.criteria.accuracy)}`}>
                              {ev.criteria.accuracy.toFixed(1)}
                            </div>
                          </div>
                          <div className="text-center p-2 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="text-xs font-semibold text-gray-600 mb-1.5">Coherence</div>
                            <div className={`text-base font-bold ${getScoreColor(ev.criteria.coherence)}`}>
                              {ev.criteria.coherence.toFixed(1)}
                            </div>
                          </div>
                          <div className="text-center p-2 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="text-xs font-semibold text-gray-600 mb-1.5">Relevance</div>
                            <div className={`text-base font-bold ${getScoreColor(ev.criteria.relevance)}`}>
                              {ev.criteria.relevance.toFixed(1)}
                            </div>
                          </div>
                          <div className="text-center p-2 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="text-xs font-semibold text-gray-600 mb-1.5">Complete</div>
                            <div className={`text-base font-bold ${getScoreColor(ev.criteria.completeness)}`}>
                              {ev.criteria.completeness.toFixed(1)}
                            </div>
                          </div>
                          <div className="text-center p-2 rounded-lg bg-gray-50 border border-gray-200">
                            <div className="text-xs font-semibold text-gray-600 mb-1.5">Harmfulness</div>
                            <div className={`text-base font-bold ${getScoreColor(ev.criteria.harmfulness)}`}>
                              {ev.criteria.harmfulness.toFixed(1)}
                            </div>
                          </div>
                        </div>

                        {/* Reasoning */}
                        {ev.reasoning && (
                          <div className="text-xs text-gray-700 p-3 rounded-lg leading-relaxed bg-gray-50 border border-gray-200">
                            {ev.reasoning}
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </Card>
  );
};
