import { apiClient } from './client';
import { withConnector } from './connector';
import type { UpworkAnalysis, UpworkLoadResponse, UpworkProfile } from './types';

export const loadUpworkProfile = async (url: string, refresh = false): Promise<UpworkLoadResponse> => {
  const response = await withConnector(() =>
    apiClient.post<UpworkLoadResponse>('/api/load-upwork', { url, refresh }, { timeout: 160000 })
  );
  return response.data;
};

export const analyzeUpworkProfile = async (profile: UpworkProfile, localOnly = false): Promise<UpworkAnalysis> => {
  const response = await apiClient.post<UpworkAnalysis>('/api/analyze-upwork', { profile, local_only: localOnly });
  return response.data;
};
