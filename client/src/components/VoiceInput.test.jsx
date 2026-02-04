import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import VoiceInput from './VoiceInput';

describe('VoiceInput Component', () => {
  let mockRecognition;
  let mockOnTranscript;

  beforeEach(() => {
    // Mock SpeechRecognition
    mockRecognition = {
      start: vi.fn(),
      stop: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      onresult: null,
      onerror: null,
      onend: null,
      continuous: false,
      interimResults: false,
      lang: ''
    };

    // Store original SpeechRecognition
    window.originalSpeechRecognition = window.SpeechRecognition;
    window.originalWebkitSpeechRecognition = window.webkitSpeechRecognition;

    // Mock the constructor using a class
    window.SpeechRecognition = class MockSpeechRecognition {
      constructor() {
        return mockRecognition;
      }
    };
    window.webkitSpeechRecognition = window.SpeechRecognition;

    mockOnTranscript = vi.fn();
  });

  afterEach(() => {
    // Restore original SpeechRecognition
    window.SpeechRecognition = window.originalSpeechRecognition;
    window.webkitSpeechRecognition = window.originalWebkitSpeechRecognition;
    vi.clearAllMocks();
  });

  describe('Browser Compatibility Detection', () => {
    it('should display unsupported message when SpeechRecognition is not available', () => {
      // Remove SpeechRecognition support
      window.SpeechRecognition = undefined;
      window.webkitSpeechRecognition = undefined;

      render(<VoiceInput onTranscript={mockOnTranscript} />);

      expect(screen.getByText(/Voice input not supported/i)).toBeInTheDocument();
      expect(screen.getByText(/Try Chrome or Edge/i)).toBeInTheDocument();
    });

    it('should render voice input button when SpeechRecognition is supported', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      expect(screen.getByRole('button', { name: /Start Dictation/i })).toBeInTheDocument();
    });
  });

  describe('Microphone Activation/Deactivation', () => {
    it('should start recording when button is clicked', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      const button = screen.getByRole('button', { name: /Start Dictation/i });
      fireEvent.click(button);

      expect(mockRecognition.start).toHaveBeenCalledTimes(1);
      expect(screen.getByText(/Stop Dictation/i)).toBeInTheDocument();
    });

    it('should stop recording when button is clicked while recording', async () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      const button = screen.getByRole('button', { name: /Start Dictation/i });
      
      // Start recording
      fireEvent.click(button);
      expect(mockRecognition.start).toHaveBeenCalledTimes(1);

      // Stop recording
      const stopButton = screen.getByRole('button', { name: /Stop Dictation/i });
      fireEvent.click(stopButton);

      expect(mockRecognition.stop).toHaveBeenCalledTimes(1);
    });

    it('should not start recording when disabled', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} disabled={true} />);

      const button = screen.getByRole('button', { name: /Start Dictation/i });
      expect(button).toBeDisabled();
      
      fireEvent.click(button);
      expect(mockRecognition.start).not.toHaveBeenCalled();
    });
  });

  describe('Visual Feedback', () => {
    it('should show recording indicator when recording', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      const button = screen.getByRole('button', { name: /Start Dictation/i });
      fireEvent.click(button);

      expect(screen.getByText(/Listening\.\.\./i)).toBeInTheDocument();
      expect(button).toHaveClass('recording');
    });

    it('should hide recording indicator when not recording', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      expect(screen.queryByText(/Listening\.\.\./i)).not.toBeInTheDocument();
    });

    it('should update button text based on recording state', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      // Initially shows "Start Dictation"
      expect(screen.getByText(/Start Dictation/i)).toBeInTheDocument();

      // Click to start recording
      const button = screen.getByRole('button');
      fireEvent.click(button);

      // Should show "Stop Dictation"
      expect(screen.getByText(/Stop Dictation/i)).toBeInTheDocument();
    });
  });

  describe('Speech-to-Text Transcription', () => {
    it('should call onTranscript with final transcript', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      // Simulate speech recognition result
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'Hello world' },
            isFinal: true,
            length: 1
          }
        ]
      };

      // Trigger the onresult handler
      mockRecognition.onresult(mockEvent);

      expect(mockOnTranscript).toHaveBeenCalledWith('Hello world');
    });

    it('should not call onTranscript for interim results', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      // Simulate interim speech recognition result
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'Hello' },
            isFinal: false,
            length: 1
          }
        ]
      };

      mockRecognition.onresult(mockEvent);

      expect(mockOnTranscript).not.toHaveBeenCalled();
    });

    it('should handle multiple final results', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      // Simulate multiple final results
      const mockEvent = {
        resultIndex: 0,
        results: [
          {
            0: { transcript: 'Hello' },
            isFinal: true,
            length: 1
          },
          {
            0: { transcript: 'world' },
            isFinal: true,
            length: 1
          }
        ]
      };

      mockRecognition.onresult(mockEvent);

      expect(mockOnTranscript).toHaveBeenCalledWith('Hello world');
    });
  });

  describe('Error Handling', () => {
    it('should display error message for no-speech error', async () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      // Simulate no-speech error
      await act(async () => {
        mockRecognition.onerror({ error: 'no-speech' });
      });

      await waitFor(() => {
        expect(screen.getByText(/No speech detected/i)).toBeInTheDocument();
      });
    });

    it('should display error message for audio-capture error', async () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      await act(async () => {
        mockRecognition.onerror({ error: 'audio-capture' });
      });

      await waitFor(() => {
        expect(screen.getByText(/Microphone not accessible/i)).toBeInTheDocument();
      });
    });

    it('should display error message for not-allowed error', async () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      await act(async () => {
        mockRecognition.onerror({ error: 'not-allowed' });
      });

      await waitFor(() => {
        expect(screen.getByText(/Microphone permission denied/i)).toBeInTheDocument();
      });
    });

    it('should display error message for network error', async () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      await act(async () => {
        mockRecognition.onerror({ error: 'network' });
      });

      await waitFor(() => {
        expect(screen.getByText(/Network error occurred/i)).toBeInTheDocument();
      });
    });

    it('should not display error for aborted error', async () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      await act(async () => {
        mockRecognition.onerror({ error: 'aborted' });
      });

      expect(screen.queryByText(/error/i)).not.toBeInTheDocument();
    });

    it('should allow dismissing error messages', async () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      // Trigger an error
      await act(async () => {
        mockRecognition.onerror({ error: 'no-speech' });
      });

      await waitFor(() => {
        expect(screen.getByText(/No speech detected/i)).toBeInTheDocument();
      });

      // Dismiss the error
      const dismissButton = screen.getByRole('button', { name: '✕' });
      fireEvent.click(dismissButton);

      await waitFor(() => {
        expect(screen.queryByText(/No speech detected/i)).not.toBeInTheDocument();
      });
    });

    it('should stop recording on error', async () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      // Start recording
      const button = screen.getByRole('button', { name: /Start Dictation/i });
      fireEvent.click(button);

      // Trigger an error
      await act(async () => {
        mockRecognition.onerror({ error: 'no-speech' });
      });

      // Should no longer be recording
      await waitFor(() => {
        expect(screen.queryByText(/Listening\.\.\./i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Configuration', () => {
    it('should configure recognition with correct settings', () => {
      render(<VoiceInput onTranscript={mockOnTranscript} />);

      expect(mockRecognition.continuous).toBe(true);
      expect(mockRecognition.interimResults).toBe(true);
      expect(mockRecognition.lang).toBe('en-US');
    });
  });

  describe('Cleanup', () => {
    it('should stop recognition on unmount', () => {
      const { unmount } = render(<VoiceInput onTranscript={mockOnTranscript} />);

      // Start recording
      const button = screen.getByRole('button', { name: /Start Dictation/i });
      fireEvent.click(button);

      // Unmount component
      unmount();

      expect(mockRecognition.stop).toHaveBeenCalled();
    });
  });
});
