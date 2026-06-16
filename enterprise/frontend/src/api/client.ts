import axios from 'axios';

export const API_URL = process.env.REACT_APP_API_URL || '/api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiration
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Documents API
export const documentsApi = {
  list: () => api.get('/documents'),
  upload: (file: File, tableModel?: string, device?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (tableModel) {
      formData.append('table_model', tableModel);
    }
    if (device) {
      formData.append('device', device);
    }
    return api.post('/documents/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  delete: (id: number) => api.delete(`/documents/${id}`),
  deleteAll: () => api.delete('/documents'),
  getStatus: (id: number) => api.get(`/documents/${id}/status`),
  stop: (id: number) => api.post(`/documents/${id}/stop`),
  stopAll: () => api.post('/documents/stop-all'),
  getExtractedText: (id: number) => api.get(`/documents/${id}/extracted-text`),
  getPageCount: (id: number) => api.get(`/documents/${id}/page-count`),
  getOcr: (id: number) => api.get(`/documents/${id}/extracted-text`),
};

// Conversations API
export const conversationsApi = {
  list: () => api.get('/conversations'),
  get: (id: number) => api.get(`/conversations/${id}`),
  create: (title: string, documentIds?: number[]) =>
    api.post('/conversations', { title, document_ids: documentIds }),
  addMessage: (conversationId: number, content: string) =>
    api.post(`/conversations/${conversationId}/messages`, { content }),
};

export const chatApi = {
  send: async (
    message: string,
    conversationId?: number,
    documentIds?: number[],
    onChunk?: (chunk: string) => void,
    model?: string,
    thinkingMode: 'on' | 'off' | 'auto' = 'auto'
  ) => {
    const response = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
      },
      body: JSON.stringify({
        message,
        conversation_id: conversationId,
        document_ids: documentIds,
        model,
        thinking_mode: thinkingMode,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to send message');
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    let fullResponse = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = new TextDecoder().decode(value);
      fullResponse += chunk;
      if (onChunk) onChunk(chunk);
    }

    return fullResponse;
  },
};

// Landing page API
export const landingApi = {
  get: () => api.get('/landing'),
  save: (content: any) => api.post('/landing', content),
};

// OCR API
export const ocrApi = {
  ablate: (documentId: number, pageNumber: number, device: string = 'cpu') =>
    api.post('/ocr/ablate', { document_id: documentId, page_number: pageNumber, device }),
  getDevices: () => api.get('/ocr/devices'),
  installModel: (modelName: string, device: string = 'cpu') =>
    api.post('/ocr/install-model', { model_name: modelName, device }),
};
