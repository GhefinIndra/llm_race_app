import { X, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export const FAQ = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  const providers = [
    {
      name: 'OpenAI',
      link: 'https://platform.openai.com/api-keys',
      free: false,
      note: 'New accounts get $5 credit (expires in 3 months)'
    },
    {
      name: 'OpenRouter',
      link: 'https://openrouter.ai/keys',
      free: true,
      note: 'Has free models with rate limits'
    },
    {
      name: 'Claude (Anthropic)',
      link: 'https://console.anthropic.com/settings/keys',
      free: false,
      note: 'Paid API, various pricing tiers'
    },
    {
      name: 'Google Gemini',
      link: 'https://aistudio.google.com/app/apikey',
      free: true,
      note: 'Free tier available for Flash models'
    },
    {
      name: 'Groq',
      link: 'https://console.groq.com/keys',
      free: true,
      note: 'Free tier with generous rate limits'
    },
    {
      name: 'Cohere',
      link: 'https://dashboard.cohere.com/api-keys',
      free: false,
      note: 'Free trial $50 credit, then pay-as-you-go'
    },
    {
      name: 'Perplexity',
      link: 'https://www.perplexity.ai/settings/api',
      free: false,
      note: 'Minimum $5 credit purchase required'
    },
    {
      name: 'xAI (Grok)',
      link: 'https://console.x.ai',
      free: false,
      note: 'Paid subscription required'
    },
    {
      name: 'AWS Bedrock',
      link: 'https://console.aws.amazon.com/iam/home#/security_credentials',
      free: false,
      note: 'Need AWS account and IAM credentials. Enable model access in Bedrock console first'
    }
  ];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-gradient-to-r from-blue-600 to-cyan-600 text-white p-6 rounded-t-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Frequently Asked Questions</h2>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 space-y-8">
            {/* Getting Started */}
            <section>
              <h3 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">
                Getting Started
              </h3>
              <div className="space-y-4 text-gray-700">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">How does this work?</h4>
                  <p className="leading-relaxed">
                    This tool lets you compare different AI models side by side. You register multiple LLM API endpoints,
                    give them a prompt, and the system runs all of them at the same time to see which one responds fastest
                    and with the best quality. After the race, you can have the models evaluate each other's responses.
                  </p>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Basic workflow:</h4>
                  <ol className="list-decimal list-inside space-y-2 ml-2">
                    <li>Go to "Manage LLMs" tab and register at least 2 API endpoints</li>
                    <li>Go to "Race Runner" tab and enter your prompt</li>
                    <li>Select which LLMs you want to race</li>
                    <li>Click "Start Race" and wait for results</li>
                    <li>Go to "Evaluate" tab to have models judge each other's responses</li>
                    <li>Check "Analytics" for historical performance data</li>
                  </ol>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">What happens during evaluation?</h4>
                  <p className="leading-relaxed">
                    Each LLM that successfully completed the race will judge all responses (including its own).
                    They rate responses on accuracy, coherence, relevance, completeness, and harmfulness.
                    The final ranking is based on average scores from all judges. If an LLM fails as a judge
                    (rate limit, API error, corrupt JSON), it won't be ranked even if it completed the race successfully.
                  </p>
                </div>
              </div>
            </section>

            {/* API Keys */}
            <section>
              <h3 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">
                Where to Get API Keys
              </h3>
              <div className="space-y-3">
                {providers.map((provider) => (
                  <div
                    key={provider.name}
                    className="flex items-start justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="font-semibold text-gray-900">{provider.name}</h4>
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          provider.free
                            ? 'bg-green-100 text-green-700'
                            : 'bg-orange-100 text-orange-700'
                        }`}>
                          {provider.free ? 'Free Tier' : 'Paid'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{provider.note}</p>
                    </div>
                    <a
                      href={provider.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-4 flex items-center gap-1 px-3 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors whitespace-nowrap"
                    >
                      Get Key
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                ))}
              </div>
            </section>

            {/* Tips */}
            <section>
              <h3 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">
                Tips and Best Practices
              </h3>
              <div className="space-y-4 text-gray-700">
                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">For accurate comparisons:</h4>
                  <ul className="list-disc list-inside space-y-2 ml-2">
                    <li>Use the same prompt for all models in a race</li>
                    <li>Keep temperature and other parameters consistent</li>
                    <li>Run evaluation immediately after race for best results</li>
                    <li>Need at least 2 successful race completions to run evaluation</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">If you get errors:</h4>
                  <ul className="list-disc list-inside space-y-2 ml-2">
                    <li>Check your API key is valid and has credits</li>
                    <li>Rate limits: Wait a few minutes and try again</li>
                    <li>AWS Bedrock: Make sure you enabled model access in AWS console first</li>
                    <li>Gemini: Only Flash and Flash Lite models are free</li>
                  </ul>
                </div>

                <div>
                  <h4 className="font-semibold text-gray-900 mb-2">Cost management:</h4>
                  <ul className="list-disc list-inside space-y-2 ml-2">
                    <li>OpenRouter has several free models with rate limits</li>
                    <li>Use "Saved Configs" to quickly switch between free and paid models</li>
                    <li>Keep max_tokens low for testing to minimize costs</li>
                    <li>Most providers show usage in their dashboards</li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Privacy */}
            <section>
              <h3 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">
                Privacy and Storage
              </h3>
              <div className="space-y-2 text-gray-700">
                <p className="leading-relaxed">
                  All data (API keys, race history, configurations) is stored locally in your browser's localStorage.
                  Nothing is sent to any server except the actual API calls to the LLM providers you configured.
                  Your API keys never leave your browser except when making authenticated requests to the respective
                  LLM services.
                </p>
              </div>
            </section>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
