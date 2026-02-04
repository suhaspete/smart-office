const express = require('express');
const router = express.Router();
const DocumentService = require('../services/DocumentService');

const documentService = new DocumentService('./data/documents');

// Request validation middleware
const validateDocumentCreate = (req, res, next) => {
  const { content } = req.body;
  
  if (!content) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Document content is required',
        details: { field: 'content' }
      }
    });
  }
  
  next();
};

const validateDocumentUpdate = (req, res, next) => {
  const { content, metadata } = req.body;
  
  if (!content && !metadata) {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Either content or metadata must be provided',
        details: { fields: ['content', 'metadata'] }
      }
    });
  }
  
  next();
};

const validateDocumentId = (req, res, next) => {
  const { id } = req.params;
  
  if (!id || id.trim() === '') {
    return res.status(400).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Document ID is required',
        details: { field: 'id' }
      }
    });
  }
  
  next();
};

// POST /api/documents - Create new document
router.post('/', validateDocumentCreate, async (req, res, next) => {
  try {
    const { content, metadata } = req.body;
    const document = await documentService.saveDocument(null, content, metadata);
    res.status(201).json(document);
  } catch (error) {
    next(error);
  }
});

// GET /api/documents - List all documents with optional pagination
router.get('/', async (req, res, next) => {
  try {
    const { page, limit, sortBy = 'modifiedAt', order = 'desc' } = req.query;
    
    let documents = await documentService.listDocuments();
    
    // Sort documents
    documents.sort((a, b) => {
      const aValue = a[sortBy] || a.metadata?.[sortBy] || 0;
      const bValue = b[sortBy] || b.metadata?.[sortBy] || 0;
      
      if (order === 'asc') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
    
    // Apply pagination if requested
    if (page && limit) {
      const pageNum = parseInt(page, 10);
      const limitNum = parseInt(limit, 10);
      const startIndex = (pageNum - 1) * limitNum;
      const endIndex = startIndex + limitNum;
      
      const paginatedDocs = documents.slice(startIndex, endIndex);
      
      res.json({
        documents: paginatedDocs,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: documents.length,
          totalPages: Math.ceil(documents.length / limitNum),
          hasMore: endIndex < documents.length
        }
      });
    } else {
      // Return all documents without pagination
      res.json(documents);
    }
  } catch (error) {
    next(error);
  }
});

// GET /api/documents/:id - Get document by ID
router.get('/:id', validateDocumentId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const document = await documentService.loadDocument(id);
    res.json(document);
  } catch (error) {
    next(error);
  }
});

// PUT /api/documents/:id - Update document
router.put('/:id', validateDocumentId, validateDocumentUpdate, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content, metadata } = req.body;
    
    // Load existing document to preserve data
    const existingDocument = await documentService.loadDocument(id);
    
    // Merge updates
    const updatedContent = content !== undefined ? content : existingDocument.content;
    const updatedMetadata = {
      title: existingDocument.title, // Preserve existing title
      ...existingDocument.metadata,
      ...metadata,
      createdAt: existingDocument.metadata.createdAt // Preserve creation date
    };
    
    const document = await documentService.saveDocument(id, updatedContent, updatedMetadata);
    res.json(document);
  } catch (error) {
    next(error);
  }
});

// DELETE /api/documents/:id - Delete document
router.delete('/:id', validateDocumentId, async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await documentService.deleteDocument(id);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
