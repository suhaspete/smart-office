import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import DocumentList from './DocumentList';
import { documentAPI } from '../api';

// Mock the API
vi.mock('../api', () => ({
  documentAPI: {
    getAll: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  }
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const renderWithRouter = (component) => {
  return render(
    <BrowserRouter>
      {component}
    </BrowserRouter>
  );
};

describe('DocumentList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render loading state initially', () => {
    documentAPI.getAll.mockImplementation(() => new Promise(() => {}));
    renderWithRouter(<DocumentList />);
    expect(screen.getByText('Loading documents...')).toBeInTheDocument();
  });

  it('should display documents after loading', async () => {
    const mockDocuments = [
      {
        id: '1',
        title: 'Test Document 1',
        createdAt: '2024-01-01T10:00:00Z',
        modifiedAt: '2024-01-02T10:00:00Z',
      },
      {
        id: '2',
        title: 'Test Document 2',
        createdAt: '2024-01-03T10:00:00Z',
        modifiedAt: '2024-01-04T10:00:00Z',
      }
    ];

    documentAPI.getAll.mockResolvedValue(mockDocuments);
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText('Test Document 1')).toBeInTheDocument();
      expect(screen.getByText('Test Document 2')).toBeInTheDocument();
    });
  });

  it('should display empty state when no documents exist', async () => {
    documentAPI.getAll.mockResolvedValue([]);
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText(/No documents yet/i)).toBeInTheDocument();
    });
  });

  it('should display error message on load failure', async () => {
    documentAPI.getAll.mockRejectedValue(new Error('Network error'));
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText(/Failed to load documents/i)).toBeInTheDocument();
    });
  });

  it('should create new document when clicking New Document button', async () => {
    documentAPI.getAll.mockResolvedValue([]);
    documentAPI.create.mockResolvedValue({ id: 'new-doc-id' });

    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText(/No documents yet/i)).toBeInTheDocument();
    });

    const createButton = screen.getByText('Create Document');
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(documentAPI.create).toHaveBeenCalledWith(
        expect.objectContaining({
          content: { ops: [] },
          metadata: expect.objectContaining({
            title: 'Untitled Document',
          })
        })
      );
      expect(mockNavigate).toHaveBeenCalledWith('/editor/new-doc-id');
    });
  });

  it('should navigate to editor when opening a document', async () => {
    const mockDocuments = [
      {
        id: 'doc-1',
        title: 'Test Document',
        createdAt: '2024-01-01T10:00:00Z',
        modifiedAt: '2024-01-02T10:00:00Z',
      }
    ];

    documentAPI.getAll.mockResolvedValue(mockDocuments);
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText('Test Document')).toBeInTheDocument();
    });

    const openButton = screen.getByText('📂 Open');
    fireEvent.click(openButton);

    expect(mockNavigate).toHaveBeenCalledWith('/editor/doc-1');
  });

  it('should show delete confirmation dialog when clicking delete', async () => {
    const mockDocuments = [
      {
        id: 'doc-1',
        title: 'Test Document',
        createdAt: '2024-01-01T10:00:00Z',
        modifiedAt: '2024-01-02T10:00:00Z',
      }
    ];

    documentAPI.getAll.mockResolvedValue(mockDocuments);
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText('Test Document')).toBeInTheDocument();
    });

    const deleteButton = screen.getByText('🗑️ Delete');
    fireEvent.click(deleteButton);

    await waitFor(() => {
      expect(screen.getByText('Confirm Delete')).toBeInTheDocument();
      expect(screen.getByText(/Are you sure you want to delete/i)).toBeInTheDocument();
    });
  });

  it('should delete document when confirming deletion', async () => {
    const mockDocuments = [
      {
        id: 'doc-1',
        title: 'Test Document',
        createdAt: '2024-01-01T10:00:00Z',
        modifiedAt: '2024-01-02T10:00:00Z',
      }
    ];

    documentAPI.getAll.mockResolvedValue(mockDocuments);
    documentAPI.delete.mockResolvedValue({});
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText('Test Document')).toBeInTheDocument();
    });

    // Click delete button
    const deleteButton = screen.getByText('🗑️ Delete');
    fireEvent.click(deleteButton);

    // Confirm deletion
    await waitFor(() => {
      expect(screen.getByText('Confirm Delete')).toBeInTheDocument();
    });

    const confirmButton = screen.getByRole('button', { name: /^Delete$/i });
    fireEvent.click(confirmButton);

    await waitFor(() => {
      expect(documentAPI.delete).toHaveBeenCalledWith('doc-1');
      expect(screen.queryByText('Test Document')).not.toBeInTheDocument();
    });
  });

  it('should cancel deletion when clicking cancel', async () => {
    const mockDocuments = [
      {
        id: 'doc-1',
        title: 'Test Document',
        createdAt: '2024-01-01T10:00:00Z',
        modifiedAt: '2024-01-02T10:00:00Z',
      }
    ];

    documentAPI.getAll.mockResolvedValue(mockDocuments);
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText('Test Document')).toBeInTheDocument();
    });

    // Click delete button
    const deleteButton = screen.getByText('🗑️ Delete');
    fireEvent.click(deleteButton);

    // Cancel deletion
    await waitFor(() => {
      expect(screen.getByText('Confirm Delete')).toBeInTheDocument();
    });

    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelButton);

    await waitFor(() => {
      expect(screen.queryByText('Confirm Delete')).not.toBeInTheDocument();
      expect(screen.getByText('Test Document')).toBeInTheDocument();
    });
  });

  it('should display document metadata correctly', async () => {
    const mockDocuments = [
      {
        id: 'doc-1',
        title: 'Test Document',
        createdAt: '2024-01-01T10:00:00Z',
        modifiedAt: '2024-01-02T15:30:00Z',
      }
    ];

    documentAPI.getAll.mockResolvedValue(mockDocuments);
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText('Test Document')).toBeInTheDocument();
      expect(screen.getByText('Modified:')).toBeInTheDocument();
      expect(screen.getByText('Created:')).toBeInTheDocument();
    });
  });

  it('should handle untitled documents', async () => {
    const mockDocuments = [
      {
        id: 'doc-1',
        title: '',
        createdAt: '2024-01-01T10:00:00Z',
        modifiedAt: '2024-01-02T10:00:00Z',
      }
    ];

    documentAPI.getAll.mockResolvedValue(mockDocuments);
    renderWithRouter(<DocumentList />);

    await waitFor(() => {
      expect(screen.getByText('Untitled Document')).toBeInTheDocument();
    });
  });
});
