import { apiClient } from './client';
import type { LinkedInLoadResponse, LinkedInAnalyzeResponse } from './types';

export const loadLinkedInProfile = async (url: string, html?: string): Promise<LinkedInLoadResponse> => {
  const wakeConnector = () => window.dispatchEvent(new Event('profile-vault-poll'));
  const wakeTimer = html ? undefined : window.setInterval(wakeConnector, 750);
  try {
    const response = await apiClient.post<LinkedInLoadResponse>('/api/load-linkedin', { url, ...(html ? { html } : {}) });
    return response.data;
  } finally {
    window.clearInterval(wakeTimer);
  }
};

export const analyzeLinkedInProfile = async (url: string, captureId?: number): Promise<LinkedInAnalyzeResponse> => {
  const response = await apiClient.post<LinkedInAnalyzeResponse>('/api/analyze-linkedin', { url, capture_id: captureId });
  return response.data;
};
