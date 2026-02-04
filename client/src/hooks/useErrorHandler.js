import { useCallback } from 'react';
import { useToast } from '../components/Toast';

/**
 * Custom hook for consistent error handling across the application
 */
export const useErrorHandler = () => {
  const { showError, showWarning } = useToast();

  const handleError = useCallback((error, context = '') => {
    console.error(`Error in ${context}:`, error);

    // Extract error information
    const errorInfo = error.errorInfo || {};
    const message = errorInfo.message || error.message || 'An unexpected error occurred';
    
    // Show appropriate notification
    if (errorInfo.code === 'NETWORK_ERROR') {
      showError(
        'Unable to connect to server. Please check your connection and try again.',
        7000
      );
    } else if (errorInfo.status >= 500) {
      showError(
        'Server error occurred. Please try again later.',
        7000
      );
    } else if (errorInfo.status === 404) {
      showWarning(
        'The requested resource was not found.',
        5000
      );
    } else if (errorInfo.status === 400) {
      showError(
        message || 'Invalid request. Please check your input.',
        5000
      );
    } else {
      showError(message, 5000);
    }

    return errorInfo;
  }, [showError, showWarning]);

  return { handleError };
};
