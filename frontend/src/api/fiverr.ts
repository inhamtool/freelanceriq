import { apiClient } from './client';
import type { FiverrLoadResponse, FiverrAnalyzeResponse } from './types';

async function withFiverrConnector<T>(request: () => Promise<T>): Promise<T> {
  const timer = window.setInterval(() => window.dispatchEvent(new Event('profile-vault-poll')), 750);
  try {
    return await request();
  } finally {
    window.clearInterval(timer);
  }
}

export const loadGig = async (url: string, html?: string): Promise<FiverrLoadResponse> => {
  const response = await withFiverrConnector(() => apiClient.post<FiverrLoadResponse>('/api/load-gig', { url, ...(html !== undefined ? { html } : {}) }));
  return response.data;
};

export const analyzeGig = async (url: string, html?: string): Promise<FiverrAnalyzeResponse> => {
  const response = await withFiverrConnector(() => apiClient.post<FiverrAnalyzeResponse>('/api/analyze', { url, ...(html !== undefined ? { html } : {}) }));
  return response.data;
};
