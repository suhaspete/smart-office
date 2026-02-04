import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { documentAPI } from '../api';
import { useToast } from './Toast';
import { useErrorHandler } from '../hooks/useErrorHandler';
import LoadingSpinner from './LoadingSpinner';
import './DocumentList.css';

const DocumentList = () => {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [totalPages, setTotalPages] = useState(1);
  const [creatingDocument, setCreatingDocument] = useState(false);
  const ITEMS_PER_PAGE = 20; // Show 20 documents per page
  const navigate = useNavigate();
  const { showSuccess } = useToast();
  const { handleError } = useErrorHandler();

  useEffect(() => {
    loadDocuments();
  }, [page]);

  const loadDocuments = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Only use pagination if there are potentially many documents
      // For simplicity, we'll fetch all and paginate client-side for now
      const data = await documentAPI.getAll();
      
      // Client-side pagination
      const startIndex = (page - 1) * ITEMS_PER_PAGE;
      const endIndex = startIndex + ITEMS_PER_PAGE;
      const paginatedDocs = data.slice(startIndex, endIndex);
      
      setDocuments(paginatedDocs);
      setTotalPages(Math.ceil(data.length / ITEMS_PER_PAGE));
      setHasMore(endIndex < data.length);
    } catch (err) {
      handleError(err, 'loading documents');
      setError('Failed to load documents');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = async () => {
    try {
      setCreatingDocument(true);
      const newDoc = {
        content: { ops: [] },
        metadata: {
          title: 'Untitled Document',
          createdAt: new Date().toISOString(),
          modifiedAt: new Date().toISOString(),
        }
      };
      const created = await documentAPI.create(newDoc);
      navigate(`/editor/${created.id}`);
    } catch (err) {
      handleError(err, 'creating document');
    } finally {
      setCreatingDocument(false);
    }
  };

  const handleOpenDocument = (id) => {
    navigate(`/editor/${id}`);
  };

  const handleDeleteClick = (doc) => {
    setDeleteConfirm(doc);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteConfirm) return;

    try {
      await documentAPI.delete(deleteConfirm.id);
      setDeleteConfirm(null);
      showSuccess('Document deleted successfully');
      // Reload documents to update pagination
      loadDocuments();
    } catch (err) {
      handleError(err, 'deleting document');
      setDeleteConfirm(null);
    }
  };

  const handleDeleteCancel = () => {
    setDeleteConfirm(null);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  if (loading) {
    return (
      <div className="document-list-container">
        <LoadingSpinner size="large" message="Loading documents..." />
      </div>
    );
  }

  return (
    <div className="document-list-container">
      <div className="document-list-header">
        <h1>My Documents</h1>
        <button 
          className={`btn-primary ${creatingDocument ? 'btn-loading' : ''}`}
          onClick={handleCreateNew}
          disabled={creatingDocument}
        >
          {creatingDocument ? 'Creating...' : '📄 New Document'}
        </button>
      </div>

      {error && (
        <div className="error-message">
          {error}
          <button onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {documents.length === 0 ? (
        <div className="empty-state">
          <p>No documents yet. Create your first document to get started!</p>
          <button 
            className="btn-primary"
            onClick={handleCreateNew}
          >
            Create Document
          </button>
        </div>
      ) : (
        <>
          <div className="document-grid">
            {documents.map((doc) => (
              <div key={doc.id} className="document-card">
                <div 
                  className="document-card-content"
                  onClick={() => handleOpenDocument(doc.id)}
                >
                  <h3 className="document-title">{doc.title || 'Untitled Document'}</h3>
                  <div className="document-metadata">
                    <span className="metadata-label">Modified:</span>
                    <span className="metadata-value">
                      {formatDate(doc.modifiedAt || doc.createdAt)}
                    </span>
                  </div>
                  {doc.createdAt && (
                    <div className="document-metadata">
                      <span className="metadata-label">Created:</span>
                      <span className="metadata-value">
                        {formatDate(doc.createdAt)}
                      </span>
                    </div>
                  )}
                </div>
                <div className="document-card-actions">
                  <button
                    className="btn-secondary"
                    onClick={() => handleOpenDocument(doc.id)}
                    title="Open document"
                  >
                    📂 Open
                  </button>
                  <button
                    className="btn-danger"
                    onClick={() => handleDeleteClick(doc)}
                    title="Delete document"
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
          
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="btn-secondary"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
              >
                ← Previous
              </button>
              <span className="pagination-info">
                Page {page} of {totalPages}
              </span>
              <button
                className="btn-secondary"
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>Confirm Delete</h2>
            <p>
              Are you sure you want to delete "{deleteConfirm.title || 'Untitled Document'}"?
              This action cannot be undone.
            </p>
            <div className="modal-actions">
              <button
                className="btn-secondary"
                onClick={handleDeleteCancel}
              >
                Cancel
              </button>
              <button
                className="btn-danger"
                onClick={handleDeleteConfirm}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DocumentList;
