import { useState, useMemo } from 'react';
import { FileText, Sparkles, Loader2, AlertCircle, Info, Trophy } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { Card, Button } from '../components/ui';
import ReactMarkdown from 'react-markdown';
import { defaultParameters, parameterConfig } from '../config/providerTemplates';

export const Summary = () => {
  const {
    raceResults,
    evaluationResults,
    finalSummary,
    isGeneratingSummary,
    summaryError,
    generateSummary
  } = useAppStore();

  const [useCustomParams, setUseCustomParams] = useState(false);
  const [parameters, setParameters] = useState(defaultParameters);

  const handleGenerateSummary = async () => {
    const params = useCustomParams ? {
      temperature: parameters.temperature,
      max_tokens: parameters.max_tokens,
      top_p: parameters.top_p,
    } : {};

    await generateSummary(params);
  };

  // Calculate combined winner (speed 15% + quality 85%)
  const winner = useMemo(() => {
    if (!raceResults || !evaluationResults || !evaluationResults.summary) {
      return null;
    }

    const successfulResults = raceResults.filter(r => !r.error);
    if (successfulResults.length === 0) return null;

    // Get speed data
    const speeds = successfulResults.map(r => r.response_time);
    const minSpeed = Math.min(...speeds);
    const maxSpeed = Math.max(...speeds);
    const speedRange = maxSpeed - minSpeed || 1;

    // Calculate combined scores
    const combined = successfulResults.map((result) => {
      // Normalize speed (faster = higher score)
      const normalizedSpeed = (maxSpeed - result.response_time) / speedRange;

      // Get quality score
      const qualityScore = evaluationResults.summary[result.name] || 1;
      const normalizedQuality = (qualityScore - 1) / 4;

      // Weighted final score (15% speed, 85% quality)
      const finalScore = (normalizedSpeed * 0.15) + (normalizedQuality * 0.85);

      return {
        name: result.name,
        speedRaw: result.response_time,
        qualityRaw: qualityScore,
        finalScore: finalScore,
        finalScorePercent: (finalScore * 100).toFixed(1)
      };
    });

    // Sort by final score and return winner
    combined.sort((a, b) => b.finalScore - a.finalScore);
    return combined[0];
  }, [raceResults, evaluationResults]);

  // No data available
  if (!raceResults || !evaluationResults) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <FileText className="w-16 h-16 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Analytics Data Available</h3>
        <p className="text-sm text-gray-600 text-center max-w-md">
          Complete both race and evaluation first. The overall winner (based on combined speed + quality) will generate the summary.
        </p>
      </div>
    );
  }

  if (!winner) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <FileText className="w-16 h-16 text-gray-400 mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Successful Results</h3>
        <p className="text-sm text-gray-600 text-center max-w-md">
          All models encountered errors. Please run a new race with working models.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="animate-fadeIn">
        <h2 className="text-2xl font-bold text-gradient-blue mb-2">Summary Generation</h2>
        <p className="text-sm text-gray-600">
          Generate a comprehensive summary narrative from the winning model
        </p>
      </div>

      {/* Winner Highlight Card */}
      <Card className="glow-on-hover">
        <div className="p-6 bg-gradient-to-r from-yellow-50 to-amber-50 rounded-lg border-2 border-yellow-400 gradient-card-hover">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-16 h-16 bg-yellow-400 rounded-full flex items-center justify-center animate-float shadow-lg">
              <Trophy className="w-8 h-8 text-yellow-900" />
            </div>
            <div className="flex-1">
              <div className="text-xs font-semibold text-amber-700 uppercase tracking-wide mb-1">Overall Champion</div>
              <div className="font-black text-2xl text-gray-900">{winner.name}</div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
              <div className="text-xs font-semibold text-blue-700 mb-1">SPEED</div>
              <div className="text-xl font-black text-blue-900">{winner.speedRaw.toFixed(2)}s</div>
            </div>
            <div className="p-3 rounded-lg bg-purple-50 border border-purple-200">
              <div className="text-xs font-semibold text-purple-700 mb-1">QUALITY</div>
              <div className="text-xl font-black text-purple-900">{winner.qualityRaw.toFixed(2)}/5</div>
            </div>
            <div className="p-3 rounded-lg bg-yellow-100 border-2 border-yellow-500">
              <div className="text-xs font-semibold text-amber-700 mb-1">COMBINED</div>
              <div className="text-xl font-black text-amber-900">{winner.finalScorePercent}%</div>
            </div>
          </div>
        </div>
      </Card>

      {/* Generate Summary Section */}
      {!finalSummary && (
        <Card>
          <div className="space-y-4">
            <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-semibold text-blue-900 mb-1">About Summary Generation</h4>
                <p className="text-sm text-blue-800">
                  The winner model will analyze all responses and generate a comprehensive, synthesized answer that combines the best insights from all participants.
                </p>
              </div>
            </div>

            {/* Model Parameters Checkbox */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="useCustomParamsSummary"
                  checked={useCustomParams}
                  onChange={(e) => setUseCustomParams(e.target.checked)}
                  className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
                />
                <label htmlFor="useCustomParamsSummary" className="font-medium text-gray-900 cursor-pointer">
                  Customize Summary Parameters
                </label>
              </div>

              {useCustomParams && (
                <div className="space-y-4 pl-6 border-l-2 border-blue-200">
                  {Object.entries(parameterConfig).map(([key, config]) => (
                    <div key={key}>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-sm font-medium text-gray-700">{config.label}</label>
                        <span className="text-sm font-mono text-gray-900 bg-gray-100 px-2 py-1 rounded">
                          {parameters[key]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={config.min}
                        max={config.max}
                        step={config.step}
                        value={parameters[key]}
                        onChange={(e) =>
                          setParameters({ ...parameters, [key]: parseFloat(e.target.value) })
                        }
                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                      />
                      <p className="text-xs text-gray-500 mt-1">{config.description}</p>
                    </div>
                  ))}
                </div>
              )}

              {!useCustomParams && (
                <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg border border-gray-200">
                  Using default parameters: Temperature={defaultParameters.temperature}, Max Tokens={defaultParameters.max_tokens}, Top P={defaultParameters.top_p}
                </div>
              )}
            </div>

            {/* Generate Button */}
            <Button
              variant="primary"
              size="lg"
              onClick={handleGenerateSummary}
              disabled={isGeneratingSummary}
              className="w-full"
            >
              {isGeneratingSummary ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Generating Summary...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Generate Summary
                </>
              )}
            </Button>

            {/* Error Display */}
            {summaryError && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-semibold text-red-900 mb-1">Summary Generation Error</h4>
                  <p className="text-sm text-red-800">{summaryError}</p>
                </div>
              </div>
            )}

            {/* Loading State */}
            {isGeneratingSummary && (
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 rounded-xl p-5">
                <div className="flex items-center gap-3 mb-3">
                  <Loader2 className="w-5 h-5 text-purple-600 animate-spin" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-purple-900">Generating Comprehensive Summary...</h4>
                    <p className="text-xs text-purple-700 mt-0.5">
                      {winner.name} is synthesizing insights from all responses
                    </p>
                  </div>
                </div>
                <div className="relative w-full bg-purple-200/50 rounded-full h-2.5 overflow-hidden">
                  <div className="absolute inset-0 bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 bg-[length:200%_100%] animate-[shimmer_2s_infinite] h-full rounded-full"></div>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Summary Display */}
      {finalSummary && !isGeneratingSummary && (
        <Card>
          <div className="space-y-6">
            {/* Summary Header */}
            <div className="flex items-start justify-between gap-4 pb-6 border-b border-gray-200">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <h3 className="text-lg font-bold text-gray-900">Generated Summary</h3>
                </div>
                <p className="text-sm text-gray-600">
                  Comprehensive analysis synthesized by {finalSummary.generated_by || winner.name}
                </p>
              </div>

              {/* Regenerate Button */}
              <Button
                variant="secondary"
                onClick={handleGenerateSummary}
                disabled={isGeneratingSummary}
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Regenerate
              </Button>
            </div>

            {/* Winner Info */}
            <div className="space-y-3">
              {/* Fallback Warning (if applicable) */}
              {finalSummary.fallback && finalSummary.original_winner && (
                <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-yellow-50 to-amber-50 rounded-lg border-2 border-yellow-300">
                  <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="font-semibold text-yellow-900 mb-1">Winner Error - Fallback Used</h4>
                    <p className="text-sm text-yellow-800 mb-2">
                      <strong>Original winner ({finalSummary.original_winner})</strong> encountered an error and could not generate summary.
                    </p>
                    {finalSummary.winner_error && (
                      <p className="text-xs text-yellow-700 bg-yellow-100 rounded px-2 py-1 font-mono">
                        Error: {finalSummary.winner_error}
                      </p>
                    )}
                    <p className="text-xs text-yellow-700 mt-2">
                      ➜ Using runner-up model instead: <strong>{finalSummary.generated_by}</strong>
                    </p>
                  </div>
                </div>
              )}

              {/* Generator Info */}
              <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
                <Trophy className="w-8 h-8 text-green-600 flex-shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-green-700 uppercase tracking-wide mb-1">
                    {finalSummary.fallback ? 'Summary Generated By (Fallback)' : 'Generated By'}
                  </div>
                  <div className="font-bold text-gray-900">
                    {finalSummary.generated_by || winner.name}
                  </div>
                  {!finalSummary.fallback && (
                    <p className="text-xs text-green-700 mt-1">
                      Analytics Champion (15% speed + 85% quality)
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Summary Content */}
            <div className="prose prose-lg max-w-none">
              <div className="p-8 rounded-xl bg-white border-2 border-gray-200 shadow-sm">
                <ReactMarkdown
                  components={{
                    // Headings
                    h1: ({ node, ...props }) => (
                      <h1 className="text-3xl font-black text-gray-900 mb-6 mt-8 pb-3 border-b-2 border-blue-500" {...props} />
                    ),
                    h2: ({ node, ...props }) => (
                      <h2 className="text-2xl font-bold text-gray-900 mb-4 mt-8 pb-2 border-b border-gray-300" {...props} />
                    ),
                    h3: ({ node, ...props }) => (
                      <h3 className="text-xl font-bold text-gray-800 mb-3 mt-6" {...props} />
                    ),
                    h4: ({ node, ...props }) => (
                      <h4 className="text-lg font-semibold text-gray-800 mb-2 mt-4" {...props} />
                    ),
                    // Paragraphs
                    p: ({ node, ...props }) => (
                      <p className="text-base text-gray-700 leading-relaxed mb-4" {...props} />
                    ),
                    // Lists
                    ul: ({ node, ...props }) => (
                      <ul className="list-disc list-outside ml-6 mb-4 space-y-2" {...props} />
                    ),
                    ol: ({ node, ...props }) => (
                      <ol className="list-decimal list-outside ml-6 mb-4 space-y-2" {...props} />
                    ),
                    li: ({ node, ...props }) => (
                      <li className="text-gray-700 leading-relaxed pl-2" {...props} />
                    ),
                    // Blockquotes
                    blockquote: ({ node, ...props }) => (
                      <blockquote className="border-l-4 border-blue-500 bg-blue-50 pl-6 pr-4 py-4 mb-4 italic text-gray-700" {...props} />
                    ),
                    // Code blocks
                    code: ({ node, inline, ...props }) =>
                      inline ? (
                        <code className="bg-gray-100 text-pink-600 px-2 py-1 rounded text-sm font-mono" {...props} />
                      ) : (
                        <code className="block bg-gray-900 text-gray-100 p-4 rounded-lg mb-4 overflow-x-auto text-sm font-mono" {...props} />
                      ),
                    pre: ({ node, ...props }) => (
                      <pre className="bg-gray-900 rounded-lg mb-4 overflow-hidden" {...props} />
                    ),
                    // Links
                    a: ({ node, ...props }) => (
                      <a className="text-blue-600 hover:text-blue-800 underline font-medium" {...props} />
                    ),
                    // Strong
                    strong: ({ node, ...props }) => (
                      <strong className="font-bold text-gray-900" {...props} />
                    ),
                    // Emphasis
                    em: ({ node, ...props }) => (
                      <em className="italic text-gray-700" {...props} />
                    ),
                    // Horizontal Rule
                    hr: ({ node, ...props }) => (
                      <hr className="my-8 border-t-2 border-gray-200" {...props} />
                    ),
                  }}
                >
                  {finalSummary.summary}
                </ReactMarkdown>
              </div>
            </div>

            {/* Footer Note */}
            <div className="text-xs text-gray-500 p-3 bg-gray-50 rounded-lg border border-gray-200">
              <strong>Note:</strong> This summary was automatically generated by the winning model based on analysis of all participant responses. It represents a synthesized perspective combining multiple viewpoints.
            </div>
          </div>
        </Card>
      )}

      {/* Empty State - Ready to Generate */}
      {!finalSummary && !isGeneratingSummary && !summaryError && (
        <Card>
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gradient-to-br from-purple-100 to-pink-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Sparkles className="w-10 h-10 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Ready to Generate Summary</h3>
            <p className="text-gray-600 max-w-md mx-auto">
              Click "Generate Summary" above to create a comprehensive narrative from the winning model.
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};
