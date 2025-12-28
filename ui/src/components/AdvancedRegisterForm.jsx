import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button, Input } from './ui';

export const AdvancedRegisterForm = ({ onSubmit, errors, setErrors }) => {
  const [formData, setFormData] = useState({
    name: '',
    url: '',
    api_type: 'openai',
    headers: '{}',
    default_params: '{}',
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrors({});

    // Validate
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.url.trim() && formData.api_type !== 'bedrock') {
      newErrors.url = 'URL is required';
    }

    // Validate JSON
    try {
      JSON.parse(formData.headers);
    } catch (e) {
      newErrors.headers = 'Invalid JSON format';
    }

    try {
      JSON.parse(formData.default_params);
    } catch (e) {
      newErrors.default_params = 'Invalid JSON format';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    // Build LLM data
    const llmData = {
      name: formData.name,
      url: formData.url,
      api_type: formData.api_type,
      headers: JSON.parse(formData.headers),
      default_params: JSON.parse(formData.default_params),
    };

    // Call parent submit handler
    onSubmit(llmData);

    // Reset form on success (parent will handle this via callback)
    setFormData({
      name: '',
      url: '',
      api_type: 'openai',
      headers: '{}',
      default_params: '{}',
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="LLM Name *"
        placeholder="e.g., GPT-4, Claude-3, Gemini Pro"
        value={formData.name}
        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
        error={errors.name}
      />

      <Input
        label="API Endpoint URL *"
        placeholder="https://api.openai.com/v1/chat/completions"
        value={formData.url}
        onChange={(e) => setFormData({ ...formData, url: e.target.value })}
        error={errors.url}
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          API Type *
        </label>
        <select
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
          value={formData.api_type}
          onChange={(e) => setFormData({ ...formData, api_type: e.target.value })}
        >
          <option value="openai">OpenAI</option>
          <option value="openrouter">OpenRouter</option>
          <option value="apilogy">Apilogy</option>
          <option value="claude">Claude</option>
          <option value="gemini">Gemini</option>
          <option value="bedrock">AWS Bedrock</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Headers (JSON)
        </label>
        <textarea
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono text-sm"
          rows={4}
          placeholder='{"Authorization": "Bearer YOUR_API_KEY"}'
          value={formData.headers}
          onChange={(e) => setFormData({ ...formData, headers: e.target.value })}
        />
        {errors.headers && (
          <p className="mt-1 text-sm text-red-600">{errors.headers}</p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Default Parameters (JSON)
        </label>
        <textarea
          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono text-sm"
          rows={4}
          placeholder='{"model": "gpt-4", "temperature": 0.7, "max_tokens": 1024}'
          value={formData.default_params}
          onChange={(e) => setFormData({ ...formData, default_params: e.target.value })}
        />
        {errors.default_params && (
          <p className="mt-1 text-sm text-red-600">{errors.default_params}</p>
        )}
      </div>

      {errors.submit && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
          {errors.submit}
        </div>
      )}

      <Button type="submit" variant="primary" className="w-full">
        <Plus className="w-4 h-4 mr-2" />
        Register LLM
      </Button>
    </form>
  );
};
