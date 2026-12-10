import api from './api';

export const sendAssistantMessage = async (payload) => {
  const response = await api.post('/assistant/chat', payload);
  return response.data;
};

export const getConversations = async () => {
  const response = await api.get('/assistant/conversations');
  return response.data;
};

export const getConversationById = async (id) => {
  const response = await api.get(`/assistant/conversations/${id}`);
  return response.data;
};

export const deleteConversation = async (id) => {
  const response = await api.delete(`/assistant/conversations/${id}`);
  return response.data;
};
