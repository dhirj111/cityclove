import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';
import useAuthStore from '../store/authStore';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach Access Token
apiClient.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Token Refresh & 401s
apiClient.interceptors.response.use(
  (response) => response.data, // Strip axios envelope, return our API response structure
  async (error) => {
    const originalRequest = error.config;
    const authEndpoints = [
      '/auth/request-otp',
      '/auth/verify-otp',
      '/auth/request-email-otp',
      '/auth/verify-email-otp',
      '/auth/google',
      '/auth/refresh-token',
    ];
    const isAuthEndpoint = authEndpoints.some((endpoint) => originalRequest?.url?.includes(endpoint));

    // Do not refresh/redirect for auth operations. OTP failures are invalid credentials,
    // not an expired access token for an already authenticated session.
    if (
      error.response?.status === 401 &&
      !isAuthEndpoint &&
      !originalRequest._retry
    ) {
      originalRequest._retry = true;

      try {
        const { data } = await axios.post(`${API_BASE_URL}/auth/refresh-token`, {}, { withCredentials: true });
        if (data?.accessToken) {
          useAuthStore.getState().setToken(data.accessToken);
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
          // Retry the original request
          const retryResponse = await axios(originalRequest);
          return retryResponse.data;
        }
      } catch (refreshError) {
        // Refresh token failed -> force logout
        useAuthStore.getState().logout();
        if (window.location.pathname !== '/') {
          window.location.href = '/';
        }
        return Promise.reject(refreshError);
      }
    }

    // Return our custom error structure if available
    if (error.response?.data) {
      return Promise.reject(error.response.data);
    }
    return Promise.reject(error);
  }
);

export default apiClient;
