import api from './api';

export const getDashboardOverview = async (search = '') => {
  const params = search.trim() ? { search: search.trim() } : {};
  const response = await api.get('/dashboard/overview', { params });
  return response.data;
};

export const getNotifications = async (limit = 25) => {
  const response = await api.get('/notifications', { params: { limit } });
  return response.data;
};

export const markNotificationRead = async (id) => {
  const response = await api.put(`/notifications/${id}/read`);
  return response.data;
};

export const markAllNotificationsRead = async () => {
  const response = await api.put('/notifications/read-all');
  return response.data;
};
