import { apiClient } from './client';
import type { UpworkAnalysis, UpworkLoadResponse, UpworkProfile } from './types';

export const loadUpworkProfile = async (url: string): Promise<UpworkLoadResponse> => {
  const response = await apiClient.post<UpworkLoadResponse>('/api/load-upwork', { url });
  return response.data;
};

export const analyzeUpworkProfile = async (profile: UpworkProfile): Promise<UpworkAnalysis> => {
  const response = await apiClient.post<UpworkAnalysis>('/api/analyze-upwork', { profile });
  return response.data;
};
