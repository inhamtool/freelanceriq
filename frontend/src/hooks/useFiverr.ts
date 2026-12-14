import { useMutation } from '@tanstack/react-query';
import { loadGig, analyzeGig } from '../api/fiverr';
import type { FiverrLoadResponse, FiverrAnalyzeResponse } from '../api/types';

export const useLoadGig = () => {
  return useMutation<FiverrLoadResponse, Error, { url: string; html?: string }>({
    mutationFn: ({ url, html }) => loadGig(url, html),
  });
};

export const useAnalyzeGig = () => {
  return useMutation<FiverrAnalyzeResponse, Error, { url: string; html?: string; captureId?: string }>({
    mutationFn: ({ url, html, captureId }) => analyzeGig(url, html, captureId),
  });
};
