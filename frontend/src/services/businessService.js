import api from './api';

export const getBusinessOverview = async ({ brand, period = '7d', search = '' } = {}) => {
  const params = { period };
  if (brand) params.brand = brand;
  if (search && search.trim()) params.search = search.trim();
  const response = await api.get('/business/overview', { params });
  return response.data;
};

export const getBrandAnalysis = async ({
  brand,
  period = '7d',
  sentiment = 'all',
  search = '',
} = {}) => {
  const params = { period, sentiment };
  if (brand) params.brand = brand;
  if (search && search.trim()) params.search = search.trim();
  const response = await api.get('/business/brand-analysis', { params });
  return response.data;
};

export const getOpinionXRay = async ({ brand, recordId } = {}) => {
  const params = {};
  if (brand) params.brand = brand;
  if (recordId) params.record_id = recordId;
  const response = await api.get('/business/opinion-xray', { params });
  return response.data;
};

export const analyzeOpinionXRayText = async (payload) => {
  const response = await api.post('/business/opinion-xray/analyze', payload);
  return response.data;
};

export const getCompetitorComparison = async ({
  yourBrand,
  compA,
  compB,
  period = '7d',
} = {}) => {
  const params = { period };
  if (yourBrand) params.your_brand = yourBrand;
  if (compA) params.comp_a = compA;
  if (compB) params.comp_b = compB;
  const response = await api.get('/business/competitors', { params });
  return response.data;
};

export const importCompetitorDataset = async (payload) => {
  const response = await api.post('/business/competitors/import', payload);
  return response.data;
};

export const getTrendsInsights = async ({
  brand,
  period = '7d',
  sentiment = 'all',
  topic = '',
} = {}) => {
  const params = { period, sentiment };
  if (brand) params.brand = brand;
  if (topic) params.topic = topic;
  const response = await api.get('/business/trends', { params });
  return response.data;
};

export const getDataSources = async () => {
  const response = await api.get('/business/data-sources');
  return response.data;
};

export const importBrandRecords = async (payload) => {
  const response = await api.post('/business/data-sources/import', payload);
  return response.data;
};

export const uploadBrandCsv = async ({ file, brand, recordType = 'comment' }) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('brand', brand);
  formData.append('record_type', recordType);
  const response = await api.post('/business/data-sources/upload-csv', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};

export const loadDemoDataset = async () => {
  const response = await api.post('/business/data-sources/load-demo');
  return response.data;
};

export const getReportsAndInsights = async ({ brand, period = '7d' } = {}) => {
  const params = { period };
  if (brand) params.brand = brand;
  const response = await api.get('/business/reports', { params });
  return response.data;
};

export const refreshBusinessInsights = async ({ brand, period = '7d' }) => {
  const response = await api.post('/business/reports/refresh-insights', { brand, period });
  return response.data;
};

export const generateBusinessReport = async ({ brand, period = '7d' }) => {
  const response = await api.post('/business/reports/generate', { brand, period });
  return response.data;
};

export const downloadBusinessReport = async (reportId, format = 'csv') => {
  const response = await api.get(`/business/reports/${reportId}/download`, {
    params: { format },
    responseType: 'blob',
  });
  const ext = format === 'xls' ? 'xls' : 'csv';
  const mime = format === 'xls' ? 'application/vnd.ms-excel' : 'text/csv';
  const blobUrl = window.URL.createObjectURL(new Blob([response.data], { type: mime }));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', `tweetsense-report-${reportId}.${ext}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};
