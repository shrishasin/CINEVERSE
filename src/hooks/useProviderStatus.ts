import { useCallback, useEffect, useState } from 'react';
import {
  cineverseApi,
  getProviderRuntimeStatus,
  ProviderRuntimeStatus,
  setOfflineDemoFallbackEnabled,
  subscribeProviderStatus,
} from '@/services/cineverseApi';

export function useProviderStatus() {
  const [status, setStatus] = useState<ProviderRuntimeStatus>(getProviderRuntimeStatus);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    return subscribeProviderStatus(() => {
      setStatus(getProviderRuntimeStatus());
    });
  }, []);

  const retryLiveConnection = useCallback(async () => {
    setChecking(true);
    try {
      await cineverseApi.checkHealth();
      return true;
    } catch {
      return false;
    } finally {
      setChecking(false);
    }
  }, []);

  const setFallbackEnabled = useCallback((enabled: boolean) => {
    setOfflineDemoFallbackEnabled(enabled);
  }, []);

  return {
    ...status,
    checking,
    retryLiveConnection,
    setFallbackEnabled,
  };
}
