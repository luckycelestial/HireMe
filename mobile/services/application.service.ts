import { api } from '../lib/api';
import type { Application, PaginationMeta } from '../types';

export interface ApplyPayload {
  cvUrl?: string;
  coverLetter?: string;
}

export const applicationService = {
  applyToJob: async (jobId: string, payload: ApplyPayload) => {
    const res = await api.post(`/jobs/${jobId}/apply`, payload);
    return res.data.data.application as Application;
  },

  getMyApplications: async (params: { page?: number; limit?: number; status?: string }) => {
    const res = await api.get('/applications/mine', { params });
    return {
      applications: (res.data.data || []) as Application[],
      pagination: res.data.pagination as PaginationMeta,
    };
  },

  getMyStats: async () => {
    const res = await api.get('/applications/mine/stats');
    return (res.data.data?.stats || {}) as Record<string, number>;
  },

  withdrawApplication: async (id: string) => {
    const res = await api.delete(`/applications/${id}`);
    return res.data;
  },
};
