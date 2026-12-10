import api from '../../../services/api';

export const registerUser = async (formData) => {
  const response = await api.post('/auth/register', formData);
  return response.data;
};

export const loginUser = async (formData) => {
  const response = await api.post('/auth/login', formData);

  const { access_token, user } = response.data;

  sessionStorage.setItem('access_token', access_token);
  sessionStorage.setItem('user', JSON.stringify(user));

  return response.data;
};

export const getCurrentUser = async () => {
  const response = await api.get('/auth/me');
  return response.data;
};

export const logoutUser = () => {
  sessionStorage.removeItem('access_token');
  sessionStorage.removeItem('user');
};