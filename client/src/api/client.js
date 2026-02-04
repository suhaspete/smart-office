import axios from 'axios';

// Create axios instance with base configuration
const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 seconds
});

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Helper function to determine if error is retryable
const isRetryableError = (error) => {
  // Retry on network errors or 5xx server errors
  if (!error.response) {
    return true; // Network error
  }
  const status = error.response.status;
  return status >= 500 && status < 600;
};

// Helper function to wait for specified delay
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Request interceptor to add retry count
apiClient.interceptors.request.use(
  (config) => {
    config.retryCount = config.retryCount || 0;
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for error handling and retry logic
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error.config;

    // Enhanced error information
    const errorInfo = {
      message: 'An error occurred',
      code: 'UNKNOWN_ERROR',
      retryable: false,
      originalError: error,
    };

    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      errorInfo.status = status;
      errorInfo.message = data?.error?.message || data?.message || `Server error (${status})`;
      errorInfo.code = data?.error?.code || `HTTP_${status}`;
      errorInfo.retryable = isRetryableError(error);
      
      console.error('API Error:', {
        status,
        message: errorInfo.message,
        code: errorInfo.code,
        url: config.url,
      });
    } else if (error.request) {
      // Request made but no response received (network error)
      errorInfo.message = 'Unable to connect to server. Please check your connection.';
      errorInfo.code = 'NETWORK_ERROR';
      errorInfo.retryable = true;
      
      console.error('Network Error:', {
        message: error.message,
        url: config.url,
      });
    } else {
      // Something else happened
      errorInfo.message = error.message || 'An unexpected error occurred';
      errorInfo.code = 'REQUEST_ERROR';
      
      console.error('Request Error:', error.message);
    }

    // Retry logic
    if (errorInfo.retryable && config.retryCount < MAX_RETRIES) {
      config.retryCount += 1;
      console.log(`Retrying request (${config.retryCount}/${MAX_RETRIES})...`);
      
      // Exponential backoff
      const retryDelay = RETRY_DELAY * Math.pow(2, config.retryCount - 1);
      await delay(retryDelay);
      
      return apiClient(config);
    }

    // Attach enhanced error info to the error object
    error.errorInfo = errorInfo;
    return Promise.reject(error);
  }
);

// Helper function to check server availability
export const checkServerHealth = async () => {
  try {
    await apiClient.get('/health', { timeout: 3000 });
    return { available: true };
  } catch (error) {
    return { 
      available: false, 
      error: error.errorInfo?.message || 'Server unavailable' 
    };
  }
};

export default apiClient;
