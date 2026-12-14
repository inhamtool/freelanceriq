import { apiClient } from './client';
import { withConnector } from './connector';
import type { FiverrLoadResponse, FiverrAnalyzeResponse } from './types';

export const loadGig = async (url: string, html?: string): Promise<FiverrLoadResponse> => {
  const load = () => apiClient.post<FiverrLoadResponse>('/api/load-gig', { url, html });
  const response = await (html !== undefined ? load() : withConnector(load));
  return response.data;
};

export const analyzeGig = async (url: string, html?: string, captureId?: string): Promise<FiverrAnalyzeResponse> => {
  const analyze = () => apiClient.post<FiverrAnalyzeResponse>('/api/analyze', { url, capture_id: captureId, ...(html !== undefined ? { html } : {}) });
  const response = await (captureId || html ? analyze() : withConnector(analyze));
  return response.data;
};
