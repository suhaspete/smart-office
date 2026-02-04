import apiClient from './client';

export const templateAPI = {
  // Get all templates
  getAll: async () => {
    const response = await apiClient.get('/templates');
    return response.data;
  },

  // Get single template by ID
  getById: async (id) => {
    const response = await apiClient.get(`/templates/${id}`);
    return response.data;
  },

  // Create new template
  create: async (templateData) => {
    const response = await apiClient.post('/templates', templateData);
    return response.data;
  },

  // Update existing template
  update: async (id, templateData) => {
    const response = await apiClient.put(`/templates/${id}`, templateData);
    return response.data;
  },
};
