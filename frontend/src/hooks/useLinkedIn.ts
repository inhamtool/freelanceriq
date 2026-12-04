import { useMutation } from '@tanstack/react-query';
import { loadLinkedInProfile, analyzeLinkedInProfile } from '../api/linkedin';
import type { LinkedInLoadResponse, LinkedInAnalyzeResponse } from '../api/types';

export const useLoadLinkedIn = () => {
  return useMutation<LinkedInLoadResponse, Error, { url: string; html?: string }>({
    mutationFn: ({ url, html }) => loadLinkedInProfile(url, html),
  });
};

export const useAnalyzeLinkedIn = () => {
  return useMutation<LinkedInAnalyzeResponse, Error, { url: string; captureId?: number }>({
    mutationFn: ({ url, captureId }) => analyzeLinkedInProfile(url, captureId),
  });
};
