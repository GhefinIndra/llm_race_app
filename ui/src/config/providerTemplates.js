// Provider templates for Simple Mode
export const providerTemplates = {
  openai: {
    name: 'OpenAI',
    api_type: 'openai',
    url: 'https://api.openai.com/v1/chat/completions',
    models: [
      { value: 'gpt-5.2', label: 'GPT-5.2 (Paid - Latest, Best for Coding & Agentic)' },
      { value: 'gpt-5.1', label: 'GPT-5.1 (Paid - Reasoning, Configurable Effort)' },
      { value: 'gpt-5-mini', label: 'GPT-5 mini (Paid - Cost-Efficient)' },
      { value: 'gpt-5-nano', label: 'GPT-5 nano (Paid - Fastest, Cheapest)' },
      { value: 'gpt-4.1', label: 'GPT-4.1 (Paid - Smartest Non-Reasoning)' },
      { value: 'chatgpt-4o-latest', label: 'ChatGPT-4o (Paid - Compatibility)' },
    ],
    defaultModel: 'gpt-5-mini',
    apiKeyLabel: 'OpenAI API Key',
    apiKeyPlaceholder: 'sk-...',
    headerFormat: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }),
    note: 'All OpenAI models are paid. New accounts get $5 free credit (expires in 3 months).',
  },

  openrouter: {
    name: 'OpenRouter',
    api_type: 'openai',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    models: [
      // FREE Models
      { value: 'mistralai/devstral-2512:free', label: 'Mistral Devstral 2 123B (Free - Coding)' },
      { value: 'nex-agi/deepseek-v3.1-nex-n1:free', label: 'DeepSeek V3.1 Nex (Free - Agent)' },
      { value: 'amazon/nova-2-lite-v1:free', label: 'Amazon Nova 2 Lite (Free - Multimodal)' },
      { value: 'arcee-ai/trinity-mini:free', label: 'Arcee Trinity Mini 26B (Free - Efficient)' },
      // SUPER CHEAP Models (< $0.001/1K tokens)
      { value: 'mistralai/ministral-3b-2512', label: 'Mistral Ministral 3B (Paid - $0.0000001/token)' },
      { value: 'mistralai/ministral-8b-2512', label: 'Mistral Ministral 8B (Paid - $0.00000015/token)' },
      { value: 'deepseek/deepseek-v3.2', label: 'DeepSeek V3.2 GPT-5 Class (Paid - $0.00000025/token)' },
      { value: 'mistralai/mistral-large-2512', label: 'Mistral Large 3 41B (Paid - $0.0000005/token)' },
      { value: 'qwen/qwen3-vl-8b-thinking', label: 'Qwen3 VL 8B Thinking (Paid - Reasoning)' },
    ],
    defaultModel: 'mistralai/devstral-2512:free',
    apiKeyLabel: 'OpenRouter API Key',
    apiKeyPlaceholder: 'sk-or-v1-...',
    headerFormat: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'HTTP-Referer': 'https://llm-race-app.com',
      'X-Title': 'LLM Race App'
    }),
    note: 'Free models have rate limits. Paid models are extremely cheap (< $0.001 per 1000 tokens).',
  },

  apilogy: {
    name: 'Telkom LLM (Apilogy)',
    api_type: 'apilogy',
    url: 'https://telkom-ai-dag.api.apilogy.id/Telkom-LLM/0.0.4/llm/chat/completions',
    models: [
      { value: 'telkom-ai-instruct', label: 'Telkom AI Instruct' },
    ],
    defaultModel: 'telkom-ai-instruct',
    apiKeyLabel: 'Telkom LLM API Key',
    apiKeyPlaceholder: 'Your Telkom LLM API Key',
    headerFormat: (apiKey) => ({
      'x-api-key': apiKey,
      'Content-Type': 'application/json'
    }),
  },

  claude: {
    name: 'Claude (Anthropic)',
    api_type: 'claude',
    url: 'https://api.anthropic.com/v1/messages',
    models: [
      { value: 'claude-sonnet-4-5-20250929', label: 'Claude Sonnet 4.5 (Paid - Best Balance, Smart)' },
      { value: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5 (Paid - Fastest, Cheapest)' },
      { value: 'claude-opus-4-5-20251101', label: 'Claude Opus 4.5 (Paid - Premium, Most Intelligent)' },
      { value: 'claude-3-7-sonnet-20250219', label: 'Claude Sonnet 3.7 (Paid - Legacy)' },
      { value: 'claude-3-5-haiku-20241022', label: 'Claude Haiku 3.5 (Paid - Budget Option)' },
    ],
    defaultModel: 'claude-sonnet-4-5-20250929',
    apiKeyLabel: 'Anthropic API Key',
    apiKeyPlaceholder: 'sk-ant-...',
    headerFormat: (apiKey) => ({
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json'
    }),
    note: 'All Claude models are paid. Pricing ranges from $1-$25 per million tokens depending on model.',
  },

  gemini: {
    name: 'Google Gemini',
    api_type: 'gemini',
    url: '', // URL will be generated with API key
    urlTemplate: (apiKey) => `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key=${apiKey}`,
    models: [
      { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Fast)' },
      { value: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite' },
      { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Premium Only)' },
      { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (Premium Only)' },
      { value: 'gemini-3-pro-preview', label: 'Gemini 3 Pro Preview (Premium Only)' },
    ],
    defaultModel: 'gemini-2.5-flash',
    apiKeyLabel: 'Google API Key',
    apiKeyPlaceholder: 'AIza...',
    headerFormat: (apiKey) => ({
      'Content-Type': 'application/json'
    }),
    note: 'API key will be included in the URL. Free tier models: Flash & Flash Lite only.',
  },

  groq: {
    name: 'Groq',
    api_type: 'openai',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    models: [
      { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile' },
      { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant (Fast)' },
      { value: 'openai/gpt-oss-120b', label: 'GPT OSS 120B' },
      { value: 'openai/gpt-oss-20b', label: 'GPT OSS 20B' },
    ],
    defaultModel: 'llama-3.3-70b-versatile',
    apiKeyLabel: 'Groq API Key',
    apiKeyPlaceholder: 'gsk_...',
    headerFormat: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }),
  },

  bedrock: {
    name: 'AWS Bedrock (Claude)',
    api_type: 'bedrock',
    url: '', // Bedrock uses boto3, no URL needed
    models: [
      { value: 'anthropic.claude-3-haiku-20240307-v1:0', label: 'Claude 3 Haiku (Fastest)' },
      { value: 'anthropic.claude-3-5-sonnet-20240620-v1:0', label: 'Claude 3.5 Sonnet v1' },
      { value: 'anthropic.claude-3-sonnet-20240229-v1:0', label: 'Claude 3 Sonnet' },
      { value: 'anthropic.claude-3-5-sonnet-20241022-v2:0', label: 'Claude 3.5 Sonnet v2 (New - May Not Be Available)' },
      { value: 'anthropic.claude-3-opus-20240229-v1:0', label: 'Claude 3 Opus (Requires Access Approval)' },
    ],
    defaultModel: 'anthropic.claude-3-haiku-20240307-v1:0',
    apiKeyLabel: 'AWS Credentials',
    note: 'Some models require approval in AWS Console (Bedrock → Model Access). Recommended: Haiku, Sonnet v1, or Sonnet classic for best availability.',
    // Special: AWS Bedrock requires 3 separate fields
    fields: [
      { name: 'accessKeyId', label: 'AWS Access Key ID', placeholder: 'AKIAIOSFODNN7EXAMPLE' },
      { name: 'secretAccessKey', label: 'AWS Secret Access Key', placeholder: 'Your secret key', type: 'password' },
      { name: 'region', label: 'AWS Region', placeholder: 'us-east-1', defaultValue: 'us-east-1' },
    ],
    regions: [
      { value: 'us-east-1', label: 'US East (N. Virginia)' },
      { value: 'us-west-2', label: 'US West (Oregon)' },
      { value: 'ap-southeast-1', label: 'Asia Pacific (Singapore)' },
      { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
      { value: 'eu-central-1', label: 'Europe (Frankfurt)' },
    ],
    headerFormat: (credentials) => ({
      'AWS_ACCESS_KEY_ID': credentials.accessKeyId,
      'AWS_SECRET_ACCESS_KEY': credentials.secretAccessKey,
      'AWS_REGION': credentials.region || 'us-east-1'
    }),
  },

  bedrock_nova: {
    name: 'AWS Bedrock (Nova)',
    api_type: 'bedrock',
    url: '', // Bedrock uses boto3, no URL needed
    models: [
      { value: 'amazon.nova-micro-v1:0', label: 'Nova Micro (Fastest, Cheapest)' },
      { value: 'amazon.nova-lite-v1:0', label: 'Nova Lite (Fast)' },
      { value: 'amazon.nova-2-lite-v1:0', label: 'Nova 2 Lite (Balanced)' },
      { value: 'amazon.nova-2-sonic-v1:0', label: 'Nova 2 Sonic (Performance)' },
      { value: 'amazon.nova-pro-v1:0', label: 'Nova Pro (Premium)' },
      { value: 'amazon.nova-premier-v1:0', label: 'Nova Premier (Best - May Require Approval)' },
    ],
    defaultModel: 'amazon.nova-lite-v1:0',
    apiKeyLabel: 'AWS Credentials',
    note: 'Amazon Nova models - AWS own multimodal models. Generally available without approval.',
    // Special: AWS Bedrock requires 3 separate fields
    fields: [
      { name: 'accessKeyId', label: 'AWS Access Key ID', placeholder: 'AKIAIOSFODNN7EXAMPLE' },
      { name: 'secretAccessKey', label: 'AWS Secret Access Key', placeholder: 'Your secret key', type: 'password' },
      { name: 'region', label: 'AWS Region', placeholder: 'us-east-1', defaultValue: 'us-east-1' },
    ],
    regions: [
      { value: 'us-east-1', label: 'US East (N. Virginia)' },
      { value: 'us-west-2', label: 'US West (Oregon)' },
      { value: 'ap-southeast-1', label: 'Asia Pacific (Singapore)' },
      { value: 'ap-northeast-1', label: 'Asia Pacific (Tokyo)' },
      { value: 'eu-central-1', label: 'Europe (Frankfurt)' },
    ],
    headerFormat: (credentials) => ({
      'AWS_ACCESS_KEY_ID': credentials.accessKeyId,
      'AWS_SECRET_ACCESS_KEY': credentials.secretAccessKey,
      'AWS_REGION': credentials.region || 'us-east-1'
    }),
  },

  cohere: {
    name: 'Cohere',
    api_type: 'cohere',
    url: 'https://api.cohere.com/v2/chat',
    models: [
      // Command-A Series (Latest Generation - March 2025)
      { value: 'command-a-03-2025', label: 'Command A 03-2025 (Latest, Most Advanced)' },
      { value: 'command-a-reasoning-08-2025', label: 'Command A Reasoning (Specialized)' },
      { value: 'command-a-translate-08-2025', label: 'Command A Translate (Specialized)' },

      // Command-R Series (August 2024)
      { value: 'command-r-plus-08-2024', label: 'Command R+ 08-2024 (Most Capable)' },
      { value: 'command-r-08-2024', label: 'Command R 08-2024 (Balanced)' },

      // Command-R7B Series (Smaller, Faster)
      { value: 'command-r7b-12-2024', label: 'Command R7B 12-2024 (7B, Fast)' },

      // Aya-Expanse Series (Multilingual)
      { value: 'c4ai-aya-expanse-32b', label: 'Aya Expanse 32B (Multilingual)' },
      { value: 'c4ai-aya-expanse-8b', label: 'Aya Expanse 8B (Multilingual, Fast)' },
    ],
    defaultModel: 'command-r-08-2024',
    apiKeyLabel: 'Cohere API Key',
    apiKeyPlaceholder: 'Your Cohere API Key',
    headerFormat: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }),
    note: 'Cohere models for chat, reasoning, translation, and multilingual tasks. Command-A (2025) is the latest generation. Vision models excluded (text-only supported).',
  },

  perplexity: {
    name: 'Perplexity',
    api_type: 'openai',
    url: 'https://api.perplexity.ai/chat/completions',
    models: [
      { value: 'llama-3.1-sonar-small-128k-online', label: 'Sonar Small (Fast, Online)' },
      { value: 'llama-3.1-sonar-large-128k-online', label: 'Sonar Large (Balanced, Online)' },
      { value: 'llama-3.1-sonar-huge-128k-online', label: 'Sonar Huge (Best, Online)' },
      { value: 'llama-3.1-sonar-small-128k-chat', label: 'Sonar Small Chat (Fast, Offline)' },
      { value: 'llama-3.1-sonar-large-128k-chat', label: 'Sonar Large Chat (Balanced, Offline)' },
    ],
    defaultModel: 'llama-3.1-sonar-large-128k-online',
    apiKeyLabel: 'Perplexity API Key',
    apiKeyPlaceholder: 'pplx-...',
    headerFormat: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }),
    note: 'Perplexity Sonar models have internet access (online models) for up-to-date information.',
  },

  xai: {
    name: 'xAI (Grok)',
    api_type: 'openai',
    url: 'https://api.x.ai/v1/chat/completions',
    models: [
      { value: 'grok-2-1212', label: 'Grok 2 1212 (Latest Stable)' },
      { value: 'grok-beta', label: 'Grok Beta (Experimental)' },
      { value: 'grok-vision-beta', label: 'Grok Vision Beta (Multimodal)' },
    ],
    defaultModel: 'grok-2-1212',
    apiKeyLabel: 'xAI API Key',
    apiKeyPlaceholder: 'xai-...',
    headerFormat: (apiKey) => ({
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    }),
    note: 'Grok by xAI (Elon Musk). Real-time access to X/Twitter data. OpenAI-compatible API.',
  },
};

// Default parameters for all providers
export const defaultParameters = {
  temperature: 0.7,
  max_tokens: 1024,
  top_p: 1.0,
};

// Parameter configurations for sliders
export const parameterConfig = {
  temperature: {
    label: 'Temperature',
    min: 0,
    max: 2,
    step: 0.1,
    default: 0.7,
    description: 'Controls randomness. Lower = more focused, Higher = more creative',
  },
  max_tokens: {
    label: 'Max Tokens',
    min: 100,
    max: 4096,
    step: 100,
    default: 1024,
    description: 'Maximum length of the response',
  },
  top_p: {
    label: 'Top P',
    min: 0,
    max: 1,
    step: 0.05,
    default: 1.0,
    description: 'Nucleus sampling. Lower = more focused on likely tokens',
  },
};
