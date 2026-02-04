import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import EditorComponent from '../components/Editor';
import LoadingSpinner from '../components/LoadingSpinner';
import { documentAPI, templateAPI } from '../api';
import { useToast } from '../components/Toast';
import { useErrorHandler } from '../hooks/useErrorHandler';
import './Editor.css';

function Editor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { showSuccess } = useToast();
  const { handleError } = useErrorHandler();
  const [document, setDocument] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saveStatus, setSaveStatus] = useState(''); // '', 'saving', 'saved', 'error'
  const [title, setTitle] = useState('Untitled Document');
  const [isDirty, setIsDirty] = useState(false);
  const [showSaveTemplateModal, setShowSaveTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateDescription, setTemplateDescription] = useState('');
  const [templateCategory, setTemplateCategory] = useState('');
  const autoSaveTimerRef = useRef(null);
  const currentDocumentIdRef = useRef(id);
  const AUTO_SAVE_DELAY = 2000; // 2 seconds debounce delay

  useEffect(() => {
    // Check if we're creating a new document from a template
    if (location.state?.templateContent) {
      const { templateContent, templateId, title: templateTitle } = location.state;
      setDocument({
        title: templateTitle || 'Untitled Document',
        content: templateContent,
        metadata: {
          createdAt: new Date().toISOString(),
          modifiedAt: new Date().toISOString(),
          templateId: templateId,
        }
      });
      setTitle(templateTitle || 'Untitled Document');
      setLoading(false);
      // Clear the location state to prevent reloading template on refresh
      navigate(location.pathname, { replace: true, state: {} });
    } else if (id) {
      loadDocument(id);
    } else {
      // New document
      setDocument({
        title: 'Untitled Document',
        content: { ops: [] },
        metadata: {
          createdAt: new Date().toISOString(),
          modifiedAt: new Date().toISOString(),
        }
      });
      setLoading(false);
    }
    currentDocumentIdRef.current = id;
  }, [id]);

  // Cleanup auto-save timer on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const loadDocument = async (docId) => {
    try {
      setLoading(true);
      setError(null);
      const data = await documentAPI.getById(docId);
      setDocument(data);
      setTitle(data.title || 'Untitled Document');
      setIsDirty(false); // Reset dirty state when loading
    } catch (err) {
      handleError(err, 'loading document');
      setError('Failed to load document');
    } finally {
      setLoading(false);
    }
  };

  const performSave = useCallback(async (content, documentTitle) => {
    try {
      setSaveStatus('saving');
      
      const documentData = {
        content: content,
        metadata: {
          title: documentTitle,
          ...document?.metadata,
          modifiedAt: new Date().toISOString(),
        }
      };

      if (currentDocumentIdRef.current) {
        // Update existing document
        await documentAPI.update(currentDocumentIdRef.current, documentData);
      } else {
        // Create new document
        const created = await documentAPI.create(documentData);
        // Update the current document ID reference
        currentDocumentIdRef.current = created.id;
        // Navigate to the new document URL
        navigate(`/editor/${created.id}`, { replace: true });
      }
      
      setSaveStatus('saved');
      setIsDirty(false);
      setTimeout(() => {
        setSaveStatus('');
      }, 2000);
    } catch (err) {
      setSaveStatus('error');
      handleError(err, 'saving document');
      throw err; // Re-throw to allow caller to handle
    }
  }, [document?.metadata, navigate, handleError]);

  const triggerAutoSave = useCallback((content, documentTitle) => {
    // Clear existing timer
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    // Set new timer for debounced auto-save
    autoSaveTimerRef.current = setTimeout(() => {
      performSave(content, documentTitle).catch(err => {
        console.error('Auto-save failed:', err);
      });
    }, AUTO_SAVE_DELAY);
  }, [performSave]);

  const handleContentChange = (content) => {
    // Update document content in state
    setDocument(prev => ({
      ...prev,
      content: content
    }));
    
    // Mark document as dirty (has unsaved changes)
    setIsDirty(true);
    
    // Trigger auto-save with debouncing
    triggerAutoSave(content, title);
  };

  const handleTitleChange = (e) => {
    const newTitle = e.target.value;
    setTitle(newTitle);
    
    // Mark document as dirty
    setIsDirty(true);
    
    // Trigger auto-save when title changes
    if (document?.content) {
      triggerAutoSave(document.content, newTitle);
    }
  };

  const handleManualSave = async (content) => {
    // Clear any pending auto-save
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    
    // Perform immediate save
    try {
      await performSave(content, title);
    } catch (err) {
      // Error already handled in performSave
    }
  };

  const handleBack = () => {
    navigate('/documents');
  };

  const handleSaveAsTemplate = () => {
    setShowSaveTemplateModal(true);
    setTemplateName(title || 'Untitled Template');
    setTemplateDescription('');
    setTemplateCategory('');
  };

  const handleSaveTemplateConfirm = async () => {
    if (!templateName.trim()) {
      setError('Template name is required');
      return;
    }

    try {
      const templateData = {
        name: templateName,
        description: templateDescription,
        content: document.content,
        metadata: {
          createdAt: new Date().toISOString(),
          modifiedAt: new Date().toISOString(),
          category: templateCategory || 'general',
        }
      };

      await templateAPI.create(templateData);
      setShowSaveTemplateModal(false);
      setTemplateName('');
      setTemplateDescription('');
      setTemplateCategory('');
      
      // Show success message
      showSuccess('Template saved successfully');
    } catch (err) {
      handleError(err, 'saving template');
    }
  };

  const handleSaveTemplateCancel = () => {
    setShowSaveTemplateModal(false);
    setTemplateName('');
    setTemplateDescription('');
    setTemplateCategory('');
  };

  if (loading) {
    return (
      <div className="editor-page">
        <LoadingSpinner size="large" message="Loading document..." />
      </div>
    );
  }

  if (error && !document) {
    return (
      <div className="editor-page">
        <div className="error-container">
          <h2>Error</h2>
          <p>{error}</p>
          <button className="btn-primary" onClick={handleBack}>
            Back to Documents
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-page">
      <div className="editor-header">
        <button className="btn-back" onClick={handleBack} title="Back to documents">
          ← Back
        </button>
        <input
          type="text"
          className="document-title-input"
          value={title}
          onChange={handleTitleChange}
          placeholder="Document Title"
        />
        <div className="editor-actions">
          <button 
            className="btn-template" 
            onClick={handleSaveAsTemplate}
            title="Save current document as a template"
          >
            💾 Save as Template
          </button>
          <div className="save-status">
            {isDirty && saveStatus !== 'saving' && saveStatus !== 'saved' && <span className="status-unsaved">● Unsaved changes</span>}
            {saveStatus === 'saving' && <span className="status-saving">💾 Saving...</span>}
            {saveStatus === 'saved' && <span className="status-saved">✓ Saved</span>}
            {saveStatus === 'error' && <span className="status-error">⚠ Save failed</span>}
          </div>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      <EditorComponent
        initialContent={document?.content}
        onChange={handleContentChange}
        onSave={handleManualSave}
      />

      {showSaveTemplateModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Save as Template</h2>
            <div className="form-group">
              <label htmlFor="template-name">Template Name *</label>
              <input
                id="template-name"
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="e.g., Business Letter"
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label htmlFor="template-description">Description</label>
              <textarea
                id="template-description"
                value={templateDescription}
                onChange={(e) => setTemplateDescription(e.target.value)}
                placeholder="Brief description of this template"
                className="form-textarea"
                rows="3"
              />
            </div>
            <div className="form-group">
              <label htmlFor="template-category">Category</label>
              <input
                id="template-category"
                type="text"
                value={templateCategory}
                onChange={(e) => setTemplateCategory(e.target.value)}
                placeholder="e.g., letter, memo, report"
                className="form-input"
              />
            </div>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={handleSaveTemplateCancel}
              >
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={handleSaveTemplateConfirm}
              >
                Save Template
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Editor;
