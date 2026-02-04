import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import Editor from './Editor';
import { documentAPI } from '../api';

// Mock the API
vi.mock('../api', () => ({
  documentAPI: {
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  }
}));

// Mock the Editor component
vi.mock('../components/Editor', () => ({
  default: ({ onChange, onSave, initialContent }) => {
    return (
      <div data-testid="editor-component">
        <button 
          onClick={() => {
            const mockContent = { ops: [{ insert: 'test content' }] };
            onChange(mockContent);
          }}
          data-testid="trigger-change"
        >
          Trigger Change
        </button>
        <button 
          onClick={() => onSave(initialContent || { ops: [] })}
          data-testid="trigger-save"
        >
          Save
        </button>
      </div>
    );
  }
}));

// Mock react-router-dom navigate
const mockNavigate = vi.fn();
let mockParams = { id: null };

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useParams: () => mockParams,
  };
});

describe('Editor Page - Auto-save Functionality', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockParams = { id: null };
    vi.useRealTimers();
  });

  const renderEditor = () => {
    return render(
      <BrowserRouter>
        <Editor />
      </BrowserRouter>
    );
  };

  it('displays unsaved changes indicator when content changes', async () => {
    renderEditor();

    const changeButton = await screen.findByTestId('trigger-change');
    await userEvent.click(changeButton);

    // Should show unsaved changes
    expect(await screen.findByText(/Unsaved changes/i)).toBeInTheDocument();
  });

  it('triggers auto-save after debounce delay', async () => {
    documentAPI.create.mockResolvedValue({ id: 'new-doc-id' });
    
    renderEditor();

    const changeButton = await screen.findByTestId('trigger-change');
    await userEvent.click(changeButton);

    // Should show unsaved changes immediately
    expect(await screen.findByText(/Unsaved changes/i)).toBeInTheDocument();

    // Wait for auto-save to trigger (2 seconds + buffer)
    await waitFor(() => {
      expect(documentAPI.create).toHaveBeenCalled();
    }, { timeout: 3000 });
  });

  it('debounces multiple rapid changes', async () => {
    documentAPI.create.mockResolvedValue({ id: 'new-doc-id' });
    
    renderEditor();

    const changeButton = await screen.findByTestId('trigger-change');
    
    // Make multiple rapid changes
    await userEvent.click(changeButton);
    await new Promise(resolve => setTimeout(resolve, 500));
    await userEvent.click(changeButton);
    await new Promise(resolve => setTimeout(resolve, 500));
    await userEvent.click(changeButton);

    // Should not have saved yet (within 2 second debounce)
    expect(documentAPI.create).not.toHaveBeenCalled();

    // Wait for debounce to complete
    await waitFor(() => {
      expect(documentAPI.create).toHaveBeenCalled();
    }, { timeout: 3000 });

    // Should only save once despite multiple changes
    expect(documentAPI.create).toHaveBeenCalledTimes(1);
  });

  it('displays saving status during auto-save', async () => {
    let resolveSave;
    documentAPI.create.mockImplementation(() => new Promise(resolve => {
      resolveSave = resolve;
    }));
    
    renderEditor();

    const changeButton = await screen.findByTestId('trigger-change');
    await userEvent.click(changeButton);

    // Wait for auto-save to start
    await waitFor(() => {
      expect(screen.getByText(/Saving\.\.\./i)).toBeInTheDocument();
    }, { timeout: 3000 });

    // Resolve the save
    resolveSave({ id: 'new-doc-id' });

    await waitFor(() => {
      expect(screen.getByText(/Saved/i)).toBeInTheDocument();
    });
  });

  it('displays saved status after successful auto-save', async () => {
    documentAPI.create.mockResolvedValue({ id: 'new-doc-id' });
    
    renderEditor();

    const changeButton = await screen.findByTestId('trigger-change');
    await userEvent.click(changeButton);

    // Wait for auto-save to complete
    await waitFor(() => {
      expect(screen.getByText(/Saved/i)).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('displays error status when auto-save fails', async () => {
    documentAPI.create.mockRejectedValue(new Error('Network error'));
    
    renderEditor();

    const changeButton = await screen.findByTestId('trigger-change');
    await userEvent.click(changeButton);

    // Wait for auto-save to fail
    await waitFor(() => {
      expect(screen.getByText(/Save failed/i)).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('shows error notification when auto-save fails', async () => {
    documentAPI.create.mockRejectedValue(new Error('Network error'));
    
    renderEditor();

    const changeButton = await screen.findByTestId('trigger-change');
    await userEvent.click(changeButton);

    // Wait for error notification
    await waitFor(() => {
      expect(screen.getByText(/Failed to save document/i)).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('manual save cancels pending auto-save', async () => {
    documentAPI.create.mockResolvedValue({ id: 'new-doc-id' });
    
    renderEditor();

    const changeButton = await screen.findByTestId('trigger-change');
    await userEvent.click(changeButton);

    // Trigger manual save before auto-save fires
    await new Promise(resolve => setTimeout(resolve, 500));
    const saveButton = screen.getByTestId('trigger-save');
    await userEvent.click(saveButton);

    await waitFor(() => {
      expect(documentAPI.create).toHaveBeenCalledTimes(1);
    });

    // Wait to ensure auto-save doesn't fire
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Should still only have been called once (manual save, not auto-save)
    expect(documentAPI.create).toHaveBeenCalledTimes(1);
  });

  it('triggers auto-save when title changes', async () => {
    documentAPI.create.mockResolvedValue({ id: 'new-doc-id' });
    
    renderEditor();

    const titleInput = await screen.findByPlaceholderText('Document Title');
    await userEvent.clear(titleInput);
    await userEvent.type(titleInput, 'New Title');

    // Should show unsaved changes
    expect(await screen.findByText(/Unsaved changes/i)).toBeInTheDocument();

    // Wait for auto-save to trigger
    await waitFor(() => {
      expect(documentAPI.create).toHaveBeenCalled();
    }, { timeout: 3000 });
  });

  it('tracks dirty state correctly', async () => {
    renderEditor();

    // Initially no unsaved changes indicator
    expect(screen.queryByText(/Unsaved changes/i)).not.toBeInTheDocument();

    const changeButton = await screen.findByTestId('trigger-change');
    await userEvent.click(changeButton);

    // After change, should show unsaved changes
    expect(await screen.findByText(/Unsaved changes/i)).toBeInTheDocument();
  });
});
