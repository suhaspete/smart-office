import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import TemplateSelector from './TemplateSelector';
import { templateAPI } from '../api';

// Mock the API
vi.mock('../api', () => ({
  templateAPI: {
    getAll: vi.fn(),
    getById: vi.fn(),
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

describe('TemplateSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render loading state initially', () => {
    templateAPI.getAll.mockImplementation(() => new Promise(() => {}));
    renderWithRouter(<TemplateSelector />);
    expect(screen.getByText('Loading templates...')).toBeInTheDocument();
  });

  it('should display templates after loading', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Business Letter',
        description: 'Standard business letter template',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
          category: 'letter',
        }
      },
      {
        id: 'template-2',
        name: 'Memo',
        description: 'Internal memo template',
        metadata: {
          createdAt: '2024-01-02T10:00:00Z',
          category: 'memo',
        }
      }
    ];

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Business Letter')).toBeInTheDocument();
      expect(screen.getByText('Memo')).toBeInTheDocument();
      expect(screen.getByText('Standard business letter template')).toBeInTheDocument();
      expect(screen.getByText('Internal memo template')).toBeInTheDocument();
    });
  });

  it('should display empty state when no templates exist', async () => {
    templateAPI.getAll.mockResolvedValue([]);
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText(/No templates available yet/i)).toBeInTheDocument();
    });
  });

  it('should display error message on load failure', async () => {
    templateAPI.getAll.mockRejectedValue(new Error('Network error'));
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText(/Failed to load templates/i)).toBeInTheDocument();
    });
  });

  it('should navigate to editor with template content when using template', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Business Letter',
        description: 'Standard business letter template',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
          category: 'letter',
        }
      }
    ];

    const mockTemplateDetail = {
      id: 'template-1',
      name: 'Business Letter',
      content: { ops: [{ insert: 'Template content' }] },
      metadata: {
        createdAt: '2024-01-01T10:00:00Z',
        category: 'letter',
      }
    };

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    templateAPI.getById.mockResolvedValue(mockTemplateDetail);
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Business Letter')).toBeInTheDocument();
    });

    const useTemplateButton = screen.getByText('📄 Use Template');
    fireEvent.click(useTemplateButton);

    await waitFor(() => {
      expect(templateAPI.getById).toHaveBeenCalledWith('template-1');
      expect(mockNavigate).toHaveBeenCalledWith('/editor', {
        state: {
          templateContent: mockTemplateDetail.content,
          templateId: 'template-1',
          title: 'New Business Letter'
        }
      });
    });
  });

  it('should show preview modal when clicking preview button', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Business Letter',
        description: 'Standard business letter template',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
          category: 'letter',
        }
      }
    ];

    const mockTemplateDetail = {
      id: 'template-1',
      name: 'Business Letter',
      description: 'Standard business letter template',
      content: { ops: [{ insert: 'This is the template content for preview' }] },
      metadata: {
        createdAt: '2024-01-01T10:00:00Z',
        category: 'letter',
      }
    };

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    templateAPI.getById.mockResolvedValue(mockTemplateDetail);
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Business Letter')).toBeInTheDocument();
    });

    const previewButton = screen.getByText('👁️ Preview');
    fireEvent.click(previewButton);

    await waitFor(() => {
      expect(templateAPI.getById).toHaveBeenCalledWith('template-1');
      // Check for preview modal content
      const modalTitles = screen.getAllByText('Business Letter');
      expect(modalTitles.length).toBeGreaterThan(1); // One in card, one in modal
      expect(screen.getByText('This is the template content for preview')).toBeInTheDocument();
    });
  });

  it('should close preview modal when clicking close button', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Business Letter',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
          category: 'letter',
        }
      }
    ];

    const mockTemplateDetail = {
      id: 'template-1',
      name: 'Business Letter',
      content: { ops: [{ insert: 'Template content' }] },
      metadata: {
        createdAt: '2024-01-01T10:00:00Z',
      }
    };

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    templateAPI.getById.mockResolvedValue(mockTemplateDetail);
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Business Letter')).toBeInTheDocument();
    });

    // Open preview
    const previewButton = screen.getByText('👁️ Preview');
    fireEvent.click(previewButton);

    await waitFor(() => {
      const modalTitles = screen.getAllByText('Business Letter');
      expect(modalTitles.length).toBeGreaterThan(1);
    });

    // Close preview
    const closeButton = screen.getByRole('button', { name: /Close/i });
    fireEvent.click(closeButton);

    await waitFor(() => {
      const titles = screen.queryAllByText('Business Letter');
      expect(titles.length).toBe(1); // Only the card title remains
    });
  });

  it('should use template from preview modal', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Business Letter',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
          category: 'letter',
        }
      }
    ];

    const mockTemplateDetail = {
      id: 'template-1',
      name: 'Business Letter',
      content: { ops: [{ insert: 'Template content' }] },
      metadata: {
        createdAt: '2024-01-01T10:00:00Z',
      }
    };

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    templateAPI.getById.mockResolvedValue(mockTemplateDetail);
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Business Letter')).toBeInTheDocument();
    });

    // Open preview
    const previewButton = screen.getByText('👁️ Preview');
    fireEvent.click(previewButton);

    await waitFor(() => {
      const modalTitles = screen.getAllByText('Business Letter');
      expect(modalTitles.length).toBeGreaterThan(1);
    });

    // Use template from modal
    const useTemplateButton = screen.getByText('Use This Template');
    fireEvent.click(useTemplateButton);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/editor', {
        state: {
          templateContent: mockTemplateDetail.content,
          templateId: 'template-1',
          title: 'New Business Letter'
        }
      });
    });
  });

  it('should display template category badge', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Business Letter',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
          category: 'letter',
        }
      }
    ];

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Business Letter')).toBeInTheDocument();
      expect(screen.getByText('letter')).toBeInTheDocument();
    });
  });

  it('should handle templates without description', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Simple Template',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
        }
      }
    ];

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Simple Template')).toBeInTheDocument();
    });
  });

  it('should handle error when loading template for use', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Business Letter',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
        }
      }
    ];

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    templateAPI.getById.mockRejectedValue(new Error('Network error'));
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Business Letter')).toBeInTheDocument();
    });

    const useTemplateButton = screen.getByText('📄 Use Template');
    fireEvent.click(useTemplateButton);

    await waitFor(() => {
      expect(screen.getByText(/Failed to load template/i)).toBeInTheDocument();
    });
  });

  it('should handle error when loading template preview', async () => {
    const mockTemplates = [
      {
        id: 'template-1',
        name: 'Business Letter',
        metadata: {
          createdAt: '2024-01-01T10:00:00Z',
        }
      }
    ];

    templateAPI.getAll.mockResolvedValue(mockTemplates);
    templateAPI.getById.mockRejectedValue(new Error('Network error'));
    renderWithRouter(<TemplateSelector />);

    await waitFor(() => {
      expect(screen.getByText('Business Letter')).toBeInTheDocument();
    });

    const previewButton = screen.getByText('👁️ Preview');
    fireEvent.click(previewButton);

    await waitFor(() => {
      expect(screen.getByText(/Failed to load template preview/i)).toBeInTheDocument();
    });
  });
});
