import { create } from 'zustand';
import { raceAPI } from '../services/api';

// LocalStorage keys
const LLMS_STORAGE_KEY = 'llm_race_registered_llms';
const RACE_HISTORY_KEY = 'llm_race_history';
const MAX_RACE_HISTORY = 10;

// Helper functions for localStorage
const loadLLMsFromStorage = () => {
  try {
    const stored = localStorage.getItem(LLMS_STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load LLMs from localStorage:', error);
    return [];
  }
};

const saveLLMsToStorage = (llms) => {
  try {
    localStorage.setItem(LLMS_STORAGE_KEY, JSON.stringify(llms));
  } catch (error) {
    console.error('Failed to save LLMs to localStorage:', error);
  }
};

const loadRaceHistoryFromStorage = () => {
  try {
    const stored = localStorage.getItem(RACE_HISTORY_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to load race history from localStorage:', error);
    return [];
  }
};

const saveRaceHistoryToStorage = (history) => {
  try {
    // Keep only last MAX_RACE_HISTORY races
    const trimmed = history.slice(-MAX_RACE_HISTORY);
    localStorage.setItem(RACE_HISTORY_KEY, JSON.stringify(trimmed));
  } catch (error) {
    console.error('Failed to save race history to localStorage:', error);
  }
};

export const useAppStore = create((set, get) => ({
  // Registered LLMs - loaded from localStorage
  llms: loadLLMsFromStorage(),
  isLoadingLLMs: false,

  // Race State (current/latest race)
  raceResults: null,
  isRacing: false,
  raceError: null,
  currentPrompt: null,

  // Race History (last 10 races)
  raceHistory: loadRaceHistoryFromStorage(),

  // Evaluation State
  evaluationResults: null,
  isEvaluating: false,
  evaluationError: null,

  // Summary State
  finalSummary: null,
  isGeneratingSummary: false,
  summaryError: null,

  // UI State
  currentTab: 'race',

  // Actions
  fetchLLMs: () => {
    // No need to fetch from backend - load from localStorage
    const llms = loadLLMsFromStorage();
    set({ llms });
  },

  registerLLM: (llmData) => {
    try {
      const currentLLMs = get().llms;

      // Check if LLM with same name already exists
      if (currentLLMs.some(llm => llm.name === llmData.name)) {
        return {
          success: false,
          error: `LLM with name '${llmData.name}' already exists`
        };
      }

      // Add new LLM
      const updatedLLMs = [...currentLLMs, llmData];
      saveLLMsToStorage(updatedLLMs);
      set({ llms: updatedLLMs });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to register LLM'
      };
    }
  },

  removeLLM: (name) => {
    try {
      const currentLLMs = get().llms;
      const updatedLLMs = currentLLMs.filter(llm => llm.name !== name);
      saveLLMsToStorage(updatedLLMs);
      set({ llms: updatedLLMs });
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to remove LLM'
      };
    }
  },
  
  // Run race only (no evaluation)
  runRaceOnly: async (prompt, modelParams = {}) => {
    set({
      isRacing: true,
      raceError: null,
      raceResults: null,
      currentPrompt: prompt
    });
    try {
      const llms = get().llms;

      if (!llms || llms.length === 0) {
        throw new Error('No LLMs registered. Please register at least one LLM first.');
      }

      // Call backend race endpoint
      const response = await raceAPI.run(prompt, llms, modelParams);

      const raceData = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        prompt,
        results: response.data.results,
        llms,
        modelParams
      };

      // Save to history
      const currentHistory = get().raceHistory;
      const newHistory = [...currentHistory, raceData];
      saveRaceHistoryToStorage(newHistory);

      set({
        raceResults: response.data.results,
        raceHistory: newHistory,
        isRacing: false
      });
      return { success: true, data: raceData };
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.message || 'Failed to run race';
      set({
        raceError: errorMsg,
        isRacing: false
      });
      return { success: false, error: errorMsg };
    }
  },

  // Run evaluation on race results
  runEvaluation: async (raceData, modelParams = {}) => {
    set({
      isEvaluating: true,
      evaluationError: null,
      evaluationResults: null,
      finalSummary: null
    });
    try {
      if (!raceData?.results) {
        throw new Error('No race results available. Please run a race first.');
      }

      // Pass existing race results to avoid re-running the race
      const response = await raceAPI.evaluate(
        raceData.prompt,
        raceData.llms,
        raceData.results,  // Pass existing results
        modelParams
      );

      set({
        evaluationResults: response.data,
        currentPrompt: raceData.prompt,
        raceResults: raceData.results,
        isEvaluating: false
      });
      return { success: true, data: response.data };
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.message || 'Failed to evaluate';
      set({
        evaluationError: errorMsg,
        isEvaluating: false
      });
      return { success: false, error: errorMsg };
    }
  },

  generateSummary: async (modelParams = {}) => {
    set({ isGeneratingSummary: true, summaryError: null });
    try {
      const { currentPrompt, raceResults, evaluationResults, llms } = get();

      if (!currentPrompt || !raceResults || !evaluationResults) {
        throw new Error('No race results available. Please run a race first.');
      }

      if (!evaluationResults.summary || Object.keys(evaluationResults.summary).length === 0) {
        throw new Error('No evaluation summary available. Please run evaluation first.');
      }

      // Calculate combined ranking (15% speed + 85% quality) - same as Analytics
      const successfulResults = raceResults.filter(r => !r.error);

      if (successfulResults.length === 0) {
        throw new Error('No successful results to generate summary from.');
      }

      // Get speed data
      const speeds = successfulResults.map(r => r.response_time);
      const minSpeed = Math.min(...speeds);
      const maxSpeed = Math.max(...speeds);
      const speedRange = maxSpeed - minSpeed || 1;

      // Calculate combined scores for each successful result
      const combinedScores = successfulResults.map((result) => {
        // Normalize speed (faster = higher score)
        const normalizedSpeed = (maxSpeed - result.response_time) / speedRange;

        // Get quality score from evaluation
        const qualityScore = evaluationResults.summary[result.name] || 1;
        const normalizedQuality = (qualityScore - 1) / 4;

        // Weighted final score (15% speed, 85% quality)
        const finalScore = (normalizedSpeed * 0.15) + (normalizedQuality * 0.85);

        return {
          llm_name: result.name,
          average_score: qualityScore,
          combined_score: finalScore,
          speed: result.response_time,
          quality: qualityScore
        };
      });

      // Sort by combined score (descending)
      combinedScores.sort((a, b) => b.combined_score - a.combined_score);

      // Create ranking with rank numbers
      const combinedRanking = combinedScores.map((item, index) => ({
        rank: index + 1,
        llm_name: item.llm_name,
        average_score: item.average_score,
        combined_score: item.combined_score,
        has_error: false
      }));

      // Add error models at the end
      const errorModels = raceResults.filter(r => r.error);
      errorModels.forEach((result, index) => {
        combinedRanking.push({
          rank: combinedScores.length + index + 1,
          llm_name: result.name,
          average_score: 0,
          combined_score: 0,
          has_error: true
        });
      });

      const response = await raceAPI.generateSummary(
        currentPrompt,
        raceResults,
        combinedRanking,  // Pass combined ranking (15% speed + 85% quality)
        llms,
        modelParams
      );

      set({
        finalSummary: response.data,
        isGeneratingSummary: false
      });

      return { success: true, data: response.data };
    } catch (error) {
      const errorMsg = error.response?.data?.detail || error.message || 'Failed to generate summary';
      set({
        summaryError: errorMsg,
        isGeneratingSummary: false
      });
      return { success: false, error: errorMsg };
    }
  },

  setCurrentTab: (tab) => set({ currentTab: tab }),

  // Set race results (for polling-based races)
  setRaceResults: (results, prompt) => {
    const raceData = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      prompt,
      results,
      llms: get().llms
    };

    // Save to history
    const currentHistory = get().raceHistory;
    const newHistory = [...currentHistory, raceData];
    saveRaceHistoryToStorage(newHistory);

    set({
      raceResults: results,
      currentPrompt: prompt,
      raceHistory: newHistory,
      isRacing: false
    });
  },

  // Set evaluation results (for polling-based evaluations)
  setEvaluationResults: (results) => {
    set({
      evaluationResults: results,
      isEvaluating: false
    });
  },

  clearRaceResults: () => set({
    raceResults: null,
    evaluationResults: null,
    raceError: null,
    evaluationError: null,
    finalSummary: null,
    summaryError: null,
    currentPrompt: null
  }),

  clearRaceHistory: () => {
    saveRaceHistoryToStorage([]);
    set({ raceHistory: [] });
  },
}));
