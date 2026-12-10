import api from './api';

export const analyzeSinglePost = async (payload) => {
  const response = await api.post('/analyses/single', payload);
  return response.data;
};

export const analyzeLongPost = async (payload) => {
  const response = await api.post('/analyses/long', payload);
  return response.data;
};

export const analyzeMultipleComments = async (payload) => {
  const response = await api.post('/analyses/multiple', payload);
  return response.data;
};

export const uploadMultipleCsv = async (
  file,
  title,
  { includeInBrandAnalytics = false, brandName } = {}
) => {
  const formData = new FormData();
  formData.append('file', file);
  if (title) {
    formData.append('title', title);
  }
  if (includeInBrandAnalytics) {
    formData.append('include_in_brand_analytics', 'true');
  }
  if (brandName) {
    formData.append('brand_name', brandName);
  }
  const response = await api.post('/analyses/multiple/upload-csv', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const getAnalyses = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined)
  );
  const response = await api.get('/analyses', { params: cleanParams });
  return response.data;
};

export const getAnalysisById = async (id) => {
  const response = await api.get(`/analyses/${id}`);
  return response.data;
};

export const deleteAnalysis = async (id) => {
  const response = await api.delete(`/analyses/${id}`);
  return response.data;
};

export const exportAnalysisCsv = async (id) => {
  const response = await api.get(`/analyses/${id}/export`, {
    params: { format: 'csv' },
    responseType: 'blob',
  });
  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', `tweetsense-${id}.csv`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};
