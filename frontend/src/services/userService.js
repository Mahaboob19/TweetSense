import api from './api';

export const updateProfile = async (payload) => {
  const response = await api.put('/users/profile', payload);
  return response.data;
};

export const updatePassword = async (payload) => {
  const response = await api.put('/users/password', payload);
  return response.data;
};

export const getPreferences = async () => {
  const response = await api.get('/users/preferences');
  return response.data;
};

export const savePreferences = async (payload) => {
  const response = await api.put('/users/preferences', payload);
  return response.data;
};
