import { useState, useEffect, useCallback } from 'react';
import { raceService } from '../services/api';

export const useRacePolling = () => {
  const [raceId, setRaceId] = useState(null);
  const [status, setStatus] = useState('idle');
  const [progress, setProgress] = useState({
    total: 0,
    completed: 0,
    results: [],
    fastest_time: null,
    average_time: null
  });

  useEffect(() => {
    if (!raceId || status !== 'running') return;

    const pollInterval = setInterval(async () => {
      try {
        const response = await raceService.getRaceStatus(raceId);

        if (response.status === 'not_found') {
          setStatus('error');
          clearInterval(pollInterval);
          return;
        }

        setProgress({
          total: response.total,
          completed: response.completed,
          results: response.results,
          fastest_time: response.fastest_time,
          average_time: response.average_time
        });

        if (response.status === 'completed') {
          setStatus('completed');
          clearInterval(pollInterval);
        } else if (response.status === 'error') {
          setStatus('error');
          clearInterval(pollInterval);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 500);

    return () => clearInterval(pollInterval);
  }, [raceId, status]);

  const startRace = useCallback(async (prompt, llms, modelParams = {}) => {
    setStatus('running');
    try {
      const response = await raceService.startRace({ prompt, llms, modelParams });
      setRaceId(response.race_id);
      setProgress({
        total: response.total_models,
        completed: 0,
        results: [],
        fastest_time: null,
        average_time: null
      });
    } catch (error) {
      setStatus('error');
      console.error('Failed to start race:', error);
    }
  }, []);

  const reset = useCallback(() => {
    setRaceId(null);
    setStatus('idle');
    setProgress({
      total: 0,
      completed: 0,
      results: [],
      fastest_time: null,
      average_time: null
    });
  }, []);

  return {
    status,
    progress,
    startRace,
    reset
  };
};

export const useEvaluationPolling = () => {
  const [evalId, setEvalId] = useState(null);
  const [status, setStatus] = useState('idle');
  const [progress, setProgress] = useState({
    total: 0,
    completed: 0,
    evaluations: [],
    summary: {},
    ranking: []
  });

  useEffect(() => {
    if (!evalId || status !== 'running') return;

    const pollInterval = setInterval(async () => {
      try {
        const response = await raceService.getEvaluationStatus(evalId);

        if (response.status === 'not_found') {
          setStatus('error');
          clearInterval(pollInterval);
          return;
        }

        setProgress({
          total: response.total,
          completed: response.completed,
          evaluations: response.evaluations || [],
          summary: response.summary || {},
          ranking: response.ranking || []
        });

        if (response.status === 'completed') {
          setStatus('completed');
          clearInterval(pollInterval);
        } else if (response.status === 'error') {
          setStatus('error');
          clearInterval(pollInterval);
        }
      } catch (error) {
        console.error('Polling error:', error);
      }
    }, 500);

    return () => clearInterval(pollInterval);
  }, [evalId, status]);

  const startEvaluation = useCallback(async (prompt, llms, raceResults, modelParams = {}) => {
    setStatus('running');
    try {
      const response = await raceService.startEvaluation({ prompt, llms, race_results: raceResults, modelParams });
      setEvalId(response.eval_id);
      setProgress({
        total: response.total_evaluations,
        completed: 0,
        evaluations: [],
        summary: {},
        ranking: []
      });
    } catch (error) {
      setStatus('error');
      console.error('Failed to start evaluation:', error);
    }
  }, []);

  const reset = useCallback(() => {
    setEvalId(null);
    setStatus('idle');
    setProgress({
      total: 0,
      completed: 0,
      evaluations: [],
      summary: {},
      ranking: []
    });
  }, []);

  return {
    status,
    progress,
    startEvaluation,
    reset
  };
};
