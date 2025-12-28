import { useState } from 'react';
import { Play, Loader2, AlertCircle, Settings, Rocket, Car } from 'lucide-react';
import { useAppStore } from '../store/appStore';
import { Button, Card, Textarea } from '../components/ui';
import { RaceResults } from '../components/RaceResults';
import { RacingAnimation } from '../components/RacingAnimation';
import { StreamingResults } from '../components/StreamingResults';
import { useRacePolling } from '../hooks/useRacePolling';
import { defaultParameters, parameterConfig } from '../config/providerTemplates';

export const RaceRunner = ({ setActiveTab }) => {
  const {
    llms,
    raceResults,
    raceError,
    setRaceResults
  } = useAppStore();
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState('');
  const [useCustomParams, setUseCustomParams] = useState(false);
  const [parameters, setParameters] = useState(defaultParameters);

  const { status: pollingStatus, progress, startRace, reset } = useRacePolling();

  const handleRunRace = async () => {
    if (!prompt.trim()) {
      setError('Please enter a prompt');
      return;
    }

    if (llms.length === 0) {
      setError('Please register at least one LLM first');
      return;
    }

    setError('');
    const modelParams = useCustomParams ? parameters : defaultParameters;
    await startRace(prompt, llms, modelParams);
  };

  // When polling completes, sync results to store
  if (pollingStatus === 'completed' && progress.results.length > 0) {
    if (!raceResults || JSON.stringify(raceResults) !== JSON.stringify(progress.results)) {
      setRaceResults(progress.results, prompt);
      reset();
    }
  }

  return (
    <div className="space-y-6">
      {/* Configuration Section */}
      <Card title="Race Configuration" subtitle="Enter your prompt and run the race" className="animate-fadeIn">
        <div className="space-y-4">
          <Textarea
            label="Your Prompt"
            placeholder="Enter your prompt here... (e.g., 'Explain quantum computing in simple terms')"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={6}
            error={error}
          />

          {/* Model Parameters Section */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="useCustomParams"
                checked={useCustomParams}
                onChange={(e) => setUseCustomParams(e.target.checked)}
                className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 focus:ring-2 cursor-pointer"
              />
              <label htmlFor="useCustomParams" className="font-medium text-gray-900 cursor-pointer">
                Customize Model Parameters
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

          <div className="flex items-center gap-4 flex-wrap">
            <Button
              variant="primary"
              size="lg"
              onClick={handleRunRace}
              disabled={pollingStatus === 'running' || llms.length === 0}
            >
              {pollingStatus === 'running' ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Racing...
                </>
              ) : (
                <>
                  <Car className="w-5 h-5 mr-2" />
                  Run Race
                </>
              )}
            </Button>

            <div className="text-sm text-gray-600">
              {llms.length === 0 ? (
                <span className="text-red-600">No LLMs registered</span>
              ) : (
                <span>
                  {llms.length} LLM{llms.length > 1 ? 's' : ''} registered and ready to race
                </span>
              )}
            </div>
          </div>

          {/* Race Error Display */}
          {raceError && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <h4 className="font-semibold text-red-900 mb-1">Race Error</h4>
                <p className="text-sm text-red-800">{raceError}</p>
              </div>
            </div>
          )}

        </div>
      </Card>

      {/* Racing Animation */}
      {pollingStatus === 'running' && (
        <RacingAnimation progress={progress} llms={llms} />
      )}

      {/* Streaming Results */}
      {pollingStatus === 'running' && progress.results.length > 0 && (
        <StreamingResults results={progress.results} />
      )}

      {/* Final Results */}
      {pollingStatus === 'completed' && raceResults && raceResults.length > 0 && (
        <RaceResults results={raceResults} />
      )}

      {pollingStatus === 'idle' && raceResults && raceResults.length > 0 && (
        <RaceResults results={raceResults} />
      )}

      {/* Empty State - No LLMs */}
      {pollingStatus === 'idle' && !raceResults && llms.length === 0 && (
        <Card>
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
              <Settings className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-3">No LLMs Registered Yet</h3>
            <p className="text-gray-600 mb-6 max-w-lg mx-auto">
              Before you can run a race, you need to register at least one LLM. Head over to the "Manage LLMs" tab to get started!
            </p>
            <Button
              variant="primary"
              size="lg"
              onClick={() => setActiveTab('manage')}
            >
              <Settings className="w-5 h-5 mr-2" />
              Go to Manage LLMs Tab
            </Button>
            <p className="text-xs text-gray-500 mt-3">Click the "Manage LLMs" tab above to register your first LLM</p>
          </div>
        </Card>
      )}

      {/* Empty State - Ready to Race */}
      {pollingStatus === 'idle' && !raceResults && llms.length > 0 && (
        <Card>
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-gradient-to-br from-sky-100 to-cyan-100 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-sky-200/50">
              <Rocket className="w-10 h-10 text-sky-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Ready to Race!</h3>
            <p className="text-gray-600 mb-4 max-w-md mx-auto">
              Enter a prompt above and click "Run Race" to see which of your {llms.length} registered LLM{llms.length > 1 ? 's' : ''} responds the fastest.
            </p>
            <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-50 text-sky-700 rounded-full font-medium">
                <Car className="w-3.5 h-3.5" />
                Speed comparison
              </span>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
