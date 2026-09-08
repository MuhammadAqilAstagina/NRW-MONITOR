import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
});

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error);
    else resolve(token);
  });
  failedQueue = [];
}

api.interceptors.response.use((response) => {
  if (response.data && typeof response.data === 'object' && 'success' in response.data) {
    response.data = response.data.data;
  }
  return response;
}, async (error) => {
  const originalRequest = error.config;

  if (error.response?.status === 429 && !originalRequest._retry) {
    originalRequest._retry = true;
    const retryAfter = error.response.headers['retry-after'] || 1;
    const delay = Math.min(Number(retryAfter) * 1000, 5000);
    await new Promise((r) => setTimeout(r, delay));
    return api(originalRequest);
  }

  if (error.response?.status === 401 && !originalRequest._retry) {
    if (originalRequest.url === '/auth/refresh') {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers['Authorization'] = `Bearer ${token}`;
        return api(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const res = await api.post('/auth/refresh');
      const { accessToken } = res.data;
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
      sessionStorage.setItem('accessToken', accessToken);
      processQueue(null, accessToken);
      originalRequest.headers['Authorization'] = `Bearer ${accessToken}`;
      return api(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      sessionStorage.removeItem('accessToken');
      delete api.defaults.headers.common['Authorization'];
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }

  return Promise.reject(error);
});

export default api;
