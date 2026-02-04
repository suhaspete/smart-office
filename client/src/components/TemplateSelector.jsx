import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { templateAPI } from '../api';
import { useToast } from './Toast';
import { useErrorHandler } from '../hooks/useErrorHandler';
import LoadingSpinner from './LoadingSpinner';
import './TemplateSelector.css';

const TemplateSelector = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [previewTemplate, setPreviewTemplate] = useState(null);
  const navigate = useNavigate();
  const { handleError } = useErrorHandler();

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await templateAPI.getAll();
      setTemplates(data);
    } catch (err) {
      handleError(err, 'loading templates');
      setError('Failed to load templates');
    } finally {
      setLoading(false);
    }
  };

  const handleNewFromTemplate = async (templateId) => {
    try {
      // Load the template content
      const template = await templateAPI.getById(templateId);
      
      // Navigate to editor with template data in state
      navigate('/editor', { 
        state: { 
          templateContent: template.content,
          templateId: template.id,
          title: `New ${template.name}`
        } 
      });
    } catch (err) {
      handleError(err, 'loading template');
    }
  };

  const handlePreview = async (templateId) => {
    try {
      const template = await templateAPI.getById(templateId);
      setPreviewTemplate(template);
    } catch (err) {
      handleError(err, 'loading template preview');
    }
  };

  const handleClosePreview = () => {
    setPreviewTemplate(null);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const getTemplatePreviewText = (content) => {
    if (!content || !content.ops) return 'No content';
    
    // Extract plain text from Quill Delta format
    const text = content.ops
      .filter(op => typeof op.insert === 'string')
      .map(op => op.insert)
      .join('')
      .trim();
    
    // Return first 150 characters
    return text.length > 150 ? text.substring(0, 150) + '...' : text;
  };

  if (loading) {
    return (
      <div className="template-selector-container">
        <LoadingSpinner size="large" message="Loading templates..." />
      </div>
    );
  }

  return (
    <div className="template-selector-container">
      <div className="template-selector-header">
        <h1>Document Templates</h1>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {templates.length === 0 ? (
        <div className="empty-state">
          <p>No templates available yet. Create a document and save it as a template to get started!</p>
        </div>
      ) : (
        <div className="template-grid">
          {templates.map((template) => (
            <div key={template.id} className="template-card">
              <div className="template-card-content">
                <h3 className="template-title">{template.name || 'Untitled Template'}</h3>
                {template.description && (
                  <p className="template-description">{template.description}</p>
                )}
                {template.metadata?.category && (
                  <div className="template-category">
                    <span className="category-badge">{template.metadata.category}</span>
                  </div>
                )}
                <div className="template-metadata">
                  <span className="metadata-label">Created:</span>
                  <span className="metadata-value">
                    {formatDate(template.metadata?.createdAt || template.createdAt)}
                  </span>
                </div>
              </div>
              <div className="template-card-actions">
                <button
                  className="btn-primary"
                  onClick={() => handleNewFromTemplate(template.id)}
                  title="Create new document from this template"
                >
                  📄 Use Template
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => handlePreview(template.id)}
                  title="Preview template"
                >
                  👁️ Preview
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewTemplate && (
        <div className="modal-overlay" onClick={handleClosePreview}>
          <div className="modal-content preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="preview-header">
              <h2>{previewTemplate.name || 'Untitled Template'}</h2>
              <button className="close-button" onClick={handleClosePreview}>✕</button>
            </div>
            {previewTemplate.description && (
              <p className="preview-description">{previewTemplate.description}</p>
            )}
            <div className="preview-content">
              <div className="preview-text">
                {getTemplatePreviewText(previewTemplate.content)}
              </div>
            </div>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={handleClosePreview}
              >
                Close
              </button>
              <button
                className="btn-primary"
                onClick={() => {
                  handleClosePreview();
                  handleNewFromTemplate(previewTemplate.id);
                }}
              >
                Use This Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TemplateSelector;
