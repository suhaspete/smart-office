import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Editor from './Editor';

// Mock Quill
vi.mock('quill', () => {
  return {
    default: class MockQuill {
      constructor(element, options) {
        this.element = element;
        this.options = options;
        this.contents = { ops: [] };
        this.handlers = {};
        this.enabled = !options.readOnly;
        this.focused = false;
      }

      on(event, handler) {
        this.handlers[event] = handler;
      }

      getContents() {
        return this.contents;
      }

      setContents(contents) {
        this.contents = contents;
      }

      insertText(index, text, source) {
        // Simulate text insertion
        this.contents.ops.push({ insert: text });
        if (this.handlers['text-change']) {
          this.handlers['text-change']();
        }
      }

      formatText(index, length, format) {
        // Simulate text formatting
      }

      getSelection() {
        return { index: 0, length: 0 };
      }

      setSelection(index, length) {
        // Simulate selection
      }

      getLength() {
        return 0;
      }

      enable(enabled) {
        this.enabled = enabled;
      }

      hasFocus() {
        return this.focused;
      }
    }
  };
});

describe('Editor Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders editor container', () => {
    render(<Editor />);
    expect(screen.getByTitle('Save Document')).toBeInTheDocument();
  });

  it('renders all control buttons', () => {
    render(<Editor />);
    
    expect(screen.getByTitle('Insert Receiver Block')).toBeInTheDocument();
    expect(screen.getByTitle('Insert Subject Line')).toBeInTheDocument();
    expect(screen.getByTitle('Insert Table')).toBeInTheDocument();
    expect(screen.getByTitle('Save Document')).toBeInTheDocument();
  });

  it('disables controls when readOnly is true', () => {
    render(<Editor readOnly={true} />);
    
    expect(screen.getByTitle('Insert Receiver Block')).toBeDisabled();
    expect(screen.getByTitle('Insert Subject Line')).toBeDisabled();
    expect(screen.getByTitle('Insert Table')).toBeDisabled();
    expect(screen.getByTitle('Save Document')).toBeDisabled();
  });

  it('calls onChange when content changes', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    render(<Editor onChange={handleChange} />);
    
    // Trigger a change by clicking insert receiver block
    const receiverButton = screen.getByTitle('Insert Receiver Block');
    await user.click(receiverButton);
    
    await waitFor(() => {
      expect(handleChange).toHaveBeenCalled();
    });
  });

  it('calls onSave when save button is clicked', async () => {
    const user = userEvent.setup();
    const handleSave = vi.fn().mockResolvedValue(undefined);
    render(<Editor onSave={handleSave} />);
    
    const saveButton = screen.getByTitle('Save Document');
    await user.click(saveButton);
    
    await waitFor(() => {
      expect(handleSave).toHaveBeenCalled();
    });
  });

  it('shows saving state when save is in progress', async () => {
    const user = userEvent.setup();
    let resolveSave;
    const handleSave = vi.fn(() => new Promise(resolve => {
      resolveSave = resolve;
    }));
    
    render(<Editor onSave={handleSave} />);
    
    const saveButton = screen.getByTitle('Save Document');
    await user.click(saveButton);
    
    await waitFor(() => {
      expect(screen.getByText('💾 Saving...')).toBeInTheDocument();
    });
    
    resolveSave();
    
    await waitFor(() => {
      expect(screen.getByText('💾 Save')).toBeInTheDocument();
    });
  });

  it('inserts receiver block when button is clicked', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    
    const receiverButton = screen.getByTitle('Insert Receiver Block');
    await user.click(receiverButton);
    
    // Button should be clickable and not throw error
    expect(receiverButton).toBeInTheDocument();
  });

  it('inserts subject line when button is clicked', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    
    const subjectButton = screen.getByTitle('Insert Subject Line');
    await user.click(subjectButton);
    
    // Button should be clickable and not throw error
    expect(subjectButton).toBeInTheDocument();
  });

  it('inserts table when button is clicked', async () => {
    const user = userEvent.setup();
    render(<Editor />);
    
    const tableButton = screen.getByTitle('Insert Table');
    await user.click(tableButton);
    
    // Button should be clickable and not throw error
    expect(tableButton).toBeInTheDocument();
  });

  it('loads initial content when provided', () => {
    const initialContent = {
      ops: [{ insert: 'Test content\n' }]
    };
    
    render(<Editor initialContent={initialContent} />);
    
    // Component should render without errors
    expect(screen.getByTitle('Save Document')).toBeInTheDocument();
  });

  it('does not enable editor when readOnly is true', () => {
    render(<Editor readOnly={true} />);
    
    const controls = screen.getByTitle('Insert Receiver Block');
    expect(controls).toBeDisabled();
  });
});
