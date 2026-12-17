"use client";

import * as React from "react";

interface UseDashboardDataResult<T> {
  data: T | null;
  isLoading: boolean;
  isRefreshing: boolean;
  error: Error | null;
  refresh: () => Promise<void>;
}

export function useDashboardData<T>(
  fetcher: () => Promise<T>,
  scopeKey?: string
): UseDashboardDataResult<T> {
  const [data, setData] = React.useState<T | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    let isSubscribed = true;

    const runFetch = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const result = await fetcher();
        if (isSubscribed) {
          setData(result);
          setError(null);
        }
      } catch (err: unknown) {
        if (isSubscribed) {
          setError(err instanceof Error ? err : new Error("Failed to load dashboard data."));
        }
      } finally {
        if (isSubscribed) {
          setIsLoading(false);
        }
      }
    };

    runFetch();

    return () => {
      isSubscribed = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeKey]);

  const refresh = React.useCallback(async () => {
    setIsRefreshing(true);
    try {
      const result = await fetcher();
      setData(result);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err : new Error("Failed to refresh dashboard data."));
    } finally {
      setIsRefreshing(false);
    }
  }, [fetcher]);

  return {
    data,
    isLoading,
    isRefreshing,
    error,
    refresh,
  };
}
