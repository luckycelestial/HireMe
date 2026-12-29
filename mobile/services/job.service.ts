import { api } from '../lib/api';
import type { CategoryItem, DistrictItem, Job, PaginationMeta } from '../types';

export interface JobQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  district?: string;
  city?: string;
  category?: string;
  qualification?: string;
  fresher?: string;
  urgent?: string;
  walkIn?: string;
  gender?: string;
  type?: string;
  featured?: string;
  sort?: string;
  originDistrict?: string;
  originCity?: string;
}

export const jobService = {
  getJobs: async (params: JobQueryParams) => {
    const res = await api.get('/jobs', { params });
    return {
      jobs: (res.data.data || []) as Job[],
      pagination: res.data.pagination as PaginationMeta,
    };
  },

  getJobBySlug: async (slugOrId: string) => {
    const res = await api.get(`/jobs/${slugOrId}`);
    return res.data.data.job as Job;
  },

  getLocations: async () => {
    const res = await api.get('/meta/locations');
    return res.data.data.districts as DistrictItem[];
  },

  getCategories: async () => {
    const res = await api.get('/meta/categories');
    return res.data.data as {
      categories: CategoryItem[];
      qualifications: CategoryItem[];
    };
  },

  toggleSaveJob: async (jobId: string) => {
    const res = await api.post(`/saved-jobs/${jobId}`);
    return res.data.data as { saved: boolean };
  },

  getSavedJobs: async () => {
    const res = await api.get('/saved-jobs');
    return (res.data.data?.savedJobs || res.data.data || []) as Array<{ _id: string; job: Job }>;
  },

  checkSavedStatus: async (jobIds: string[]) => {
    if (jobIds.length === 0) return {} as Record<string, boolean>;
    const res = await api.get('/saved-jobs/check', {
      params: { jobIds: jobIds.join(',') },
    });
    return (res.data.data || {}) as Record<string, boolean>;
  },

  reportJob: async (
    jobId: string,
    payload: {
      reason: 'fake-job' | 'scam-fee' | 'wrong-salary' | 'expired' | 'inappropriate' | 'other';
      description?: string;
    }
  ) => {
    const res = await api.post(`/jobs/${jobId}/report`, payload);
    return res.data;
  },
};
