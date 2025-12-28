import axios from 'axios';

// Auto-detect API URL based on environment
// In production (Hugging Face Spaces), use same origin as frontend
// In development, use localhost:8000
const API_BASE_URL = import.meta.env.VITE_API_URL ||
  (window.location.hostname === 'localhost' ? 'http://localhost:8000' : window.location.origin);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 600000, // 10 minutes for race + evaluation with multiple models
});

// LLM Management
export const llmAPI = {
  register: (data) => api.post('/register_llm', data),
  getAll: () => api.get('/registered_llms'),
  remove: (name) => api.delete(`/deregister_llm/${name}`),
};

// Race & Evaluation
export const raceAPI = {
  run: (prompt, llms, modelParams = {}) =>
    api.post('/race', { prompt, llms, model_params: modelParams }),

  startRace: (prompt, llms, modelParams = {}) =>
    api.post('/race?use_streaming=true', { prompt, llms, model_params: modelParams }),

  getRaceStatus: (raceId) =>
    api.get(`/race/status/${raceId}`),

  evaluate: (prompt, llms, raceResults = null, modelParams = {}) =>
    api.post('/evaluate', {
      prompt,
      llms,
      race_results: raceResults,
      model_params: modelParams
    }),

  startEvaluation: (prompt, llms, raceResults = null, modelParams = {}) =>
    api.post('/evaluate?use_streaming=true', {
      prompt,
      llms,
      race_results: raceResults,
      model_params: modelParams
    }),

  getEvaluationStatus: (evalId) =>
    api.get(`/evaluate/status/${evalId}`),

  generateSummary: (originalPrompt, raceResults, ranking, llms, modelParams = {}) =>
    api.post('/generate_summary', {
      original_prompt: originalPrompt,
      race_results: raceResults,
      ranking: ranking,
      llms: llms,
      model_params: modelParams,
    }),
};

// Convenience wrapper for hooks
export const raceService = {
  startRace: async ({ prompt, llms, modelParams = {} }) => {
    const response = await raceAPI.startRace(prompt, llms, modelParams);
    return response.data;
  },

  getRaceStatus: async (raceId) => {
    const response = await raceAPI.getRaceStatus(raceId);
    return response.data;
  },

  startEvaluation: async ({ prompt, llms, race_results, modelParams = {} }) => {
    const response = await raceAPI.startEvaluation(prompt, llms, race_results, modelParams);
    return response.data;
  },

  getEvaluationStatus: async (evalId) => {
    const response = await raceAPI.getEvaluationStatus(evalId);
    return response.data;
  }
};

// Configuration Management
export const configAPI = {
  save: (config) => api.post('/save_configuration', config),
  load: (filename) => api.get(`/load_configuration/${filename}`),
  list: () => api.get('/list_configurations'),
};

export default api;
