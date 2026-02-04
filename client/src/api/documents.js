import apiClient from './client';

export const documentAPI = {
  // Get all documents
  getAll: async () => {
    const response = await apiClient.get('/documents');
    return response.data;
  },

  // Get single document by ID
  getById: async (id) => {
    const response = await apiClient.get(`/documents/${id}`);
    return response.data;
  },

  // Create new document
  create: async (documentData) => {
    const response = await apiClient.post('/documents', documentData);
    return response.data;
  },

  // Update existing document
  update: async (id, documentData) => {
    const response = await apiClient.put(`/documents/${id}`, documentData);
    return response.data;
  },

  // Delete document
  delete: async (id) => {
    const response = await apiClient.delete(`/documents/${id}`);
    return response.data;
  },
};
