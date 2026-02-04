import { useState, useEffect, useRef } from 'react';
import './VoiceInput.css';

const VoiceInput = ({ onTranscript, disabled = false }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const [error, setError] = useState(null);
  const recognitionRef = useRef(null);

  useEffect(() => {
    // Check browser compatibility for SpeechRecognition
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      setIsSupported(false);
      return;
    }

    // Initialize SpeechRecognition
    const recognition = new SpeechRecognition();
    recognition.continuous = true; // Keep listening until stopped
    recognition.interimResults = true; // Get partial results
    recognition.lang = 'en-US'; // Set language

    // Handle speech recognition results
    recognition.onresult = (event) => {
      let finalTranscript = '';
      let interimTranscript = '';

      // Process all results
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        
        if (event.results[i].isFinal) {
          finalTranscript += transcript + ' ';
        } else {
          interimTranscript += transcript;
        }
      }

      // Send final transcript to parent component
      if (finalTranscript && onTranscript) {
        onTranscript(finalTranscript.trim());
      }
    };

    // Handle recognition errors
    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      
      let errorMessage = 'Voice recognition error occurred.';
      
      switch (event.error) {
        case 'no-speech':
          errorMessage = 'No speech detected. Please try again.';
          break;
        case 'audio-capture':
          errorMessage = 'Microphone not accessible. Please check permissions.';
          break;
        case 'not-allowed':
          errorMessage = 'Microphone permission denied. Please allow access.';
          break;
        case 'network':
          errorMessage = 'Network error occurred during voice recognition.';
          break;
        case 'aborted':
          // User stopped recording, not an error
          errorMessage = null;
          break;
        default:
          errorMessage = `Voice recognition error: ${event.error}`;
      }
      
      if (errorMessage) {
        setError(errorMessage);
      }
      
      setIsRecording(false);
    };

    // Handle recognition end
    recognition.onend = () => {
      setIsRecording(false);
    };

    recognitionRef.current = recognition;

    // Cleanup
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // Ignore errors during cleanup
        }
      }
    };
  }, [onTranscript]);

  const startRecording = () => {
    if (!recognitionRef.current || disabled) return;

    try {
      setError(null);
      recognitionRef.current.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Error starting recognition:', err);
      setError('Failed to start voice recognition. Please try again.');
    }
  };

  const stopRecording = () => {
    if (!recognitionRef.current) return;

    try {
      recognitionRef.current.stop();
      setIsRecording(false);
    } catch (err) {
      console.error('Error stopping recognition:', err);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  const dismissError = () => {
    setError(null);
  };

  // If browser doesn't support speech recognition
  if (!isSupported) {
    return (
      <div className="voice-input-container">
        <div className="voice-input-unsupported">
          <span className="unsupported-icon">🎤</span>
          <span className="unsupported-text">
            Voice input not supported in this browser. 
            Try Chrome or Edge for voice dictation.
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="voice-input-container">
      <button
        className={`voice-input-btn ${isRecording ? 'recording' : ''}`}
        onClick={toggleRecording}
        disabled={disabled}
        title={isRecording ? 'Stop Dictation' : 'Start Dictation'}
      >
        <span className="voice-icon">🎤</span>
        <span className="voice-label">
          {isRecording ? 'Stop Dictation' : 'Start Dictation'}
        </span>
        {isRecording && <span className="recording-indicator">●</span>}
      </button>

      {error && (
        <div className="voice-error">
          <span className="error-message">{error}</span>
          <button className="error-dismiss" onClick={dismissError}>✕</button>
        </div>
      )}

      {isRecording && (
        <div className="recording-status">
          <span className="pulse-dot"></span>
          <span>Listening...</span>
        </div>
      )}
    </div>
  );
};

export default VoiceInput;
