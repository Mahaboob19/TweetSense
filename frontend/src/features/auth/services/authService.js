import api from '../../../services/api';

export const registerUser = async (formData) => {
  const response = await api.post('/auth/register', formData);
  return response.data;
};

export const loginUser = async (formData, rememberMe = true) => {
  const response = await api.post('/auth/login', formData);

  const { access_token, user } = response.data;
  const storage = rememberMe ? localStorage : sessionStorage;
  const otherStorage = rememberMe ? sessionStorage : localStorage;

  otherStorage.removeItem('access_token');
  otherStorage.removeItem('user');

  storage.setItem('access_token', access_token);
  storage.setItem('user', JSON.stringify(user));

  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const forgotPassword = async (payload) => {
  const response = await api.post('/auth/forgot-password', payload);
  return response.data;
};

export const resetPassword = async (payload) => {
  const response = await api.post('/auth/reset-password', payload);
  return response.data;
};

export const logoutUser = () => {
  sessionStorage.removeItem('access_token');
  sessionStorage.removeItem('user');
  localStorage.removeItem('access_token');
  localStorage.removeItem('user');
};
