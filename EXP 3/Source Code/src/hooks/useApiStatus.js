import { useCallback, useEffect, useState } from 'react';
import { noticeService } from '../services/noticeService.js';

export function useApiStatus(pollIntervalMs = 30000) {
  const [state, setState] = useState({
    loading: true,
    apiOnline: false,
    dbConnected: false,
    health: null,
  });

  const checkStatus = useCallback(async () => {
    try {
      const health = await noticeService.getHealth();
      setState({
        loading: false,
        apiOnline: true,
        dbConnected: Boolean(health?.database?.connected),
        health,
      });
    } catch {
      setState({
        loading: false,
        apiOnline: false,
        dbConnected: false,
        health: null,
      });
    }
  }, []);

  useEffect(() => {
    checkStatus();
    if (!pollIntervalMs) return undefined;
    const timer = window.setInterval(checkStatus, pollIntervalMs);
    return () => window.clearInterval(timer);
  }, [checkStatus, pollIntervalMs]);

  return { ...state, refresh: checkStatus };
}
