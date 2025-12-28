import { useState } from 'react';
import { Plus, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { Button, Input } from './ui';
import { providerTemplates, defaultParameters, parameterConfig } from '../config/providerTemplates';

export const SimpleRegisterForm = ({ onSubmit, errors, setErrors }) => {
  const firstProvider = Object.keys(providerTemplates)[0];
  const [provider, setProvider] = useState(firstProvider);
  const [apiKey, setApiKey] = useState('');
  const [awsCredentials, setAwsCredentials] = useState({
    accessKeyId: '',
    secretAccessKey: '',
    region: 'us-east-1',
  });
  const [selectedModel, setSelectedModel] = useState(providerTemplates[firstProvider].defaultModel);
  const [customName, setCustomName] = useState('');
  const [useCustomParams, setUseCustomParams] = useState(false);
  const [parameters, setParameters] = useState(defaultParameters);
  const [showAllProviders, setShowAllProviders] = useState(false);

  const currentTemplate = providerTemplates[provider];
  const allProviders = Object.entries(providerTemplates);
  const displayedProviders = showAllProviders ? allProviders : allProviders.slice(0, 6);
  const hasMoreProviders = allProviders.length > 6;

  const handleProviderChange = (newProvider) => {
    setProvider(newProvider);
    setSelectedModel(providerTemplates[newProvider].defaultModel);
    setApiKey('');
    setAwsCredentials({ accessKeyId: '', secretAccessKey: '', region: 'us-east-1' });
    setCustomName('');
    setErrors({});
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrors({});

    // Validation
    const newErrors = {};

    if (!customName.trim()) {
      newErrors.name = 'Custom name is required';
    }

    // Provider-specific validation
    if (currentTemplate.fields) {
      // Providers with multiple fields (like AWS Bedrock)
      if (!awsCredentials.accessKeyId.trim()) {
        newErrors.apiKey = 'AWS Access Key ID is required';
      }
      if (!awsCredentials.secretAccessKey.trim()) {
        newErrors.secretKey = 'AWS Secret Access Key is required';
      }
      if (!awsCredentials.region.trim()) {
        newErrors.region = 'AWS Region is required';
      }
    } else {
      if (!apiKey.trim()) {
        newErrors.apiKey = 'API Key is required';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Build LLM data based on provider
    let llmData = {
      name: customName,
      api_type: currentTemplate.api_type,
    };

    // Set URL based on provider
    if (provider === 'gemini' && currentTemplate.urlTemplate) {
      // For Gemini, generate URL with API key
      llmData.url = currentTemplate.urlTemplate(apiKey).replace('{model}', selectedModel);
      llmData.headers = currentTemplate.headerFormat(apiKey);
    } else if (currentTemplate.fields) {
      // For providers with multiple fields (like AWS Bedrock)
      llmData.url = '';
      llmData.headers = currentTemplate.headerFormat(awsCredentials);
    } else {
      // For other providers
      llmData.url = currentTemplate.url;
      llmData.headers = currentTemplate.headerFormat(apiKey);
    }

    // Set default parameters including the selected model
    llmData.default_params = {
      model: selectedModel,
      temperature: useCustomParams ? parameters.temperature : defaultParameters.temperature,
      max_tokens: useCustomParams ? parameters.max_tokens : defaultParameters.max_tokens,
      top_p: useCustomParams ? parameters.top_p : defaultParameters.top_p,
    };

    // Call parent submit handler
    onSubmit(llmData);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Provider Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Choose Provider *
        </label>
        <div className="grid grid-cols-2 gap-3">
          {displayedProviders.map(([key, template]) => (
            <button
              key={key}
              type="button"
              onClick={() => handleProviderChange(key)}
              className={`p-4 rounded-lg border-2 transition-all text-left ${
                provider === key
                  ? 'border-blue-500 bg-blue-50 shadow-md'
                  : 'border-gray-200 bg-white hover:border-blue-300'
              }`}
            >
              <div className="font-semibold text-gray-900">{template.name}</div>
              <div className="text-xs text-gray-500 mt-1">{template.models.length} models</div>
            </button>
          ))}
        </div>
        {hasMoreProviders && (
          <button
            type="button"
            onClick={() => setShowAllProviders(!showAllProviders)}
            className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
          >
            {showAllProviders ? (
              <>
                <ChevronUp className="w-4 h-4" />
                Show Less
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                Show More ({allProviders.length - 6} more)
              </>
            )}
          </button>
        )}
      </div>

      {/* Model Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Choose Model *
        </label>
        <select
          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
          value={selectedModel}
          onChange={(e) => setSelectedModel(e.target.value)}
        >
          {currentTemplate.models.map((model) => (
            <option key={model.value} value={model.value}>
              {model.label}
            </option>
          ))}
        </select>
      </div>

      {/* API Key Input (or AWS Credentials for Bedrock) */}
      {currentTemplate.fields ? (
        <div className="space-y-4">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 flex gap-2">
            <Info className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-yellow-800">
              {currentTemplate.note || 'This provider requires multiple credentials. These will be stored in your browser only.'}
            </p>
          </div>
          {currentTemplate.fields.map((field) => (
            field.name === 'region' ? (
              // Region dropdown (special case)
              <div key={field.name}>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label} *
                </label>
                <select
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all bg-white"
                  value={awsCredentials.region}
                  onChange={(e) =>
                    setAwsCredentials({ ...awsCredentials, region: e.target.value })
                  }
                >
                  {currentTemplate.regions.map((region) => (
                    <option key={region.value} value={region.value}>
                      {region.label}
                    </option>
                  ))}
                </select>
                {errors.region && (
                  <p className="mt-1 text-sm text-red-600">{errors.region}</p>
                )}
              </div>
            ) : (
              // Text input for accessKeyId and secretAccessKey
              <Input
                key={field.name}
                label={`${field.label} *`}
                type={field.type || 'text'}
                placeholder={field.placeholder}
                value={awsCredentials[field.name] || ''}
                onChange={(e) =>
                  setAwsCredentials({ ...awsCredentials, [field.name]: e.target.value })
                }
                error={errors[field.name]}
              />
            )
          ))}
        </div>
      ) : (
        <div>
          <Input
            label={`${currentTemplate.apiKeyLabel} *`}
            type="password"
            placeholder={currentTemplate.apiKeyPlaceholder}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            error={errors.apiKey}
          />
          {currentTemplate.note && (
            <div className="mt-2 bg-blue-50 border border-blue-200 rounded-lg p-3 flex gap-2">
              <Info className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-blue-800">{currentTemplate.note}</p>
            </div>
          )}
        </div>
      )}

      {/* Custom Name */}
      <Input
        label="Custom Name *"
        placeholder={`e.g., My ${currentTemplate.name}`}
        value={customName}
        onChange={(e) => setCustomName(e.target.value)}
        error={errors.name}
      />

      {/* Parameters with Sliders */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-3">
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
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
            Using default parameters: Temperature={defaultParameters.temperature}, Max Tokens={defaultParameters.max_tokens}, Top P={defaultParameters.top_p}
          </div>
        )}
      </div>

      {/* Submit Button */}
      <Button type="submit" variant="primary" className="w-full">
        <Plus className="w-4 h-4 mr-2" />
        Register {currentTemplate.name}
      </Button>
    </form>
  );
};
