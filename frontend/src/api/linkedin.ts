import { apiClient } from './client';
import { withConnector } from './connector';
import type { LinkedInLoadResponse, LinkedInAnalyzeResponse } from './types';

export const loadLinkedInProfile = async (url: string, html?: string, refresh = false): Promise<LinkedInLoadResponse> => {
  const load = () => apiClient.post<LinkedInLoadResponse>('/api/load-linkedin', { url, refresh, ...(html ? { html } : {}) }, { timeout: 160000 });
  const response = await (html ? load() : withConnector(load));
  return response.data;
};

export const analyzeLinkedInProfile = async (url: string, captureId?: number): Promise<LinkedInAnalyzeResponse> => {
  const response = await apiClient.post<LinkedInAnalyzeResponse>('/api/analyze-linkedin', { url, capture_id: captureId });
  return response.data;
};
