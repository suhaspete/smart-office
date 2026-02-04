import { renderHook } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { useErrorHandler } from './useErrorHandler';
import { ToastProvider } from '../components/Toast';

const wrapper = ({ children }) => <ToastProvider>{children}</ToastProvider>;

describe('useErrorHandler', () => {
  it('handles network errors', () => {
    const { result } = renderHook(() => useErrorHandler(), { wrapper });

    const error = {
      errorInfo: {
        code: 'NETWORK_ERROR',
        message: 'Network error occurred',
      },
    };

    const errorInfo = result.current.handleError(error, 'test operation');

    expect(errorInfo.code).toBe('NETWORK_ERROR');
  });

  it('handles server errors (5xx)', () => {
    const { result } = renderHook(() => useErrorHandler(), { wrapper });

    const error = {
      errorInfo: {
        status: 500,
        message: 'Internal server error',
      },
    };

    const errorInfo = result.current.handleError(error, 'test operation');

    expect(errorInfo.status).toBe(500);
  });

  it('handles not found errors (404)', () => {
    const { result } = renderHook(() => useErrorHandler(), { wrapper });

    const error = {
      errorInfo: {
        status: 404,
        message: 'Resource not found',
      },
    };

    const errorInfo = result.current.handleError(error, 'test operation');

    expect(errorInfo.status).toBe(404);
  });

  it('handles bad request errors (400)', () => {
    const { result } = renderHook(() => useErrorHandler(), { wrapper });

    const error = {
      errorInfo: {
        status: 400,
        message: 'Bad request',
      },
    };

    const errorInfo = result.current.handleError(error, 'test operation');

    expect(errorInfo.status).toBe(400);
  });

  it('handles generic errors without errorInfo', () => {
    const { result } = renderHook(() => useErrorHandler(), { wrapper });

    const error = new Error('Generic error');

    const errorInfo = result.current.handleError(error, 'test operation');

    expect(errorInfo).toEqual({});
  });

  it('logs errors to console', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { result } = renderHook(() => useErrorHandler(), { wrapper });

    const error = new Error('Test error');
    result.current.handleError(error, 'test context');

    expect(consoleSpy).toHaveBeenCalledWith('Error in test context:', error);

    consoleSpy.mockRestore();
  });
});
