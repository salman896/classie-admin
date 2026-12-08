import apiClient from './apiClient';

export const videoAdService = {
  getVideoAds: async (params = {}) => {
    const query = new URLSearchParams();
    if (params.page) query.append('page', params.page);
    if (params.page_size) query.append('page_size', params.page_size);
    if (params.search) query.append('search', params.search);
    if (params.is_active !== undefined && params.is_active !== '') {
      query.append('is_active', params.is_active);
    }
    if (params.all !== undefined) query.append('all', String(params.all));

    const res = await apiClient.get(`/api/admin/video-ads/?${query.toString()}`);
    return res.data;
  },

  createVideoAd: async (formData) => {
    const res = await apiClient.post('/api/admin/video-ads/', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },
};
