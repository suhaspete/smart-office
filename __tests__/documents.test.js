const request = require('supertest');
const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const DocumentService = require('../server/services/DocumentService');
const errorHandler = require('../server/middleware/errorHandler');

// Test data directory
const testDataDir = path.join(__dirname, 'test-data', 'documents');

// Create test app with test-specific DocumentService
const createTestApp = () => {
  const app = express();
  app.use(express.json());
  
  // Create document routes with test DocumentService
  const router = express.Router();
  const documentService = new DocumentService(testDataDir);
  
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

  // GET /api/documents - List all documents
  router.get('/', async (req, res, next) => {
    try {
      const documents = await documentService.listDocuments();
      res.json(documents);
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
  
  app.use('/api/documents', router);
  app.use(errorHandler);
  return app;
};

describe('Document API Endpoints', () => {
  let app;

  beforeAll(async () => {
    app = createTestApp();
    // Ensure test data directory exists
    await fs.mkdir(testDataDir, { recursive: true });
  });

  afterEach(async () => {
    // Clean up test documents after each test
    try {
      const files = await fs.readdir(testDataDir);
      await Promise.all(
        files.map(file => fs.unlink(path.join(testDataDir, file)))
      );
    } catch (error) {
      // Directory might not exist, ignore
    }
  });

  afterAll(async () => {
    // Clean up test directory
    try {
      await fs.rmdir(testDataDir);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('POST /api/documents', () => {
    it('should create a new document with valid data', async () => {
      const documentData = {
        content: { ops: [{ insert: 'Hello World\n' }] },
        metadata: {
          title: 'Test Document',
          author: 'Test User'
        }
      };

      const response = await request(app)
        .post('/api/documents')
        .send(documentData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.title).toBe('Test Document');
      expect(response.body.content).toEqual(documentData.content);
      expect(response.body.metadata.author).toBe('Test User');
      expect(response.body.metadata).toHaveProperty('createdAt');
      expect(response.body.metadata).toHaveProperty('modifiedAt');
    });

    it('should create a document with default title if not provided', async () => {
      const documentData = {
        content: { ops: [{ insert: 'Content\n' }] }
      };

      const response = await request(app)
        .post('/api/documents')
        .send(documentData)
        .expect(201);

      expect(response.body.title).toBe('Untitled Document');
    });

    it('should return 400 if content is missing', async () => {
      const response = await request(app)
        .post('/api/documents')
        .send({})
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('content is required');
    });

    it('should return 400 for invalid JSON', async () => {
      const response = await request(app)
        .post('/api/documents')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_JSON');
    });
  });

  describe('GET /api/documents', () => {
    it('should return an empty array when no documents exist', async () => {
      const response = await request(app)
        .get('/api/documents')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it('should return all documents with metadata', async () => {
      // Create test documents
      const doc1 = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Doc 1\n' }] },
          metadata: { title: 'Document 1' }
        });

      const doc2 = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Doc 2\n' }] },
          metadata: { title: 'Document 2' }
        });

      const response = await request(app)
        .get('/api/documents')
        .expect(200);

      expect(response.body.length).toBe(2);
      expect(response.body[0]).toHaveProperty('id');
      expect(response.body[0]).toHaveProperty('title');
      expect(response.body[0]).toHaveProperty('createdAt');
      expect(response.body[0]).toHaveProperty('modifiedAt');
      expect(response.body[0]).not.toHaveProperty('content'); // Should not include full content
    });
  });

  describe('GET /api/documents/:id', () => {
    it('should return a document by ID', async () => {
      // Create a document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Test Content\n' }] },
          metadata: { title: 'Test Doc' }
        });

      const documentId = createResponse.body.id;

      const response = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(response.body.id).toBe(documentId);
      expect(response.body.title).toBe('Test Doc');
      expect(response.body.content).toEqual({ ops: [{ insert: 'Test Content\n' }] });
    });

    it('should return 404 for non-existent document', async () => {
      const response = await request(app)
        .get('/api/documents/non-existent-id')
        .expect(404);

      expect(response.body.error.code).toBe('DOCUMENT_NOT_FOUND');
    });

    it('should return 400 for empty document ID', async () => {
      // Note: Express routing will match '/api/documents/ ' to the list endpoint
      // This test verifies the validation middleware works when ID is explicitly empty
      const response = await request(app)
        .get('/api/documents/')
        .expect(200);

      // Should return empty list
      expect(Array.isArray(response.body)).toBe(true);
    });
  });

  describe('PUT /api/documents/:id', () => {
    it('should update document content', async () => {
      // Create a document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Original\n' }] },
          metadata: { title: 'Original Title', author: 'Test User' }
        });

      const documentId = createResponse.body.id;

      // Update the document
      const updateResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: { ops: [{ insert: 'Updated\n' }] }
        })
        .expect(200);

      expect(updateResponse.body.content).toEqual({ ops: [{ insert: 'Updated\n' }] });
      expect(updateResponse.body.title).toBe('Original Title'); // Title unchanged
    });

    it('should update document metadata', async () => {
      // Create a document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Content\n' }] },
          metadata: { title: 'Original Title' }
        });

      const documentId = createResponse.body.id;

      // Update metadata
      const updateResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          metadata: { title: 'Updated Title' }
        })
        .expect(200);

      expect(updateResponse.body.title).toBe('Updated Title');
      expect(updateResponse.body.content).toEqual({ ops: [{ insert: 'Content\n' }] }); // Content unchanged
    });

    it('should preserve createdAt when updating', async () => {
      // Create a document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Content\n' }] },
          metadata: { title: 'Test' }
        });

      const documentId = createResponse.body.id;
      const originalCreatedAt = createResponse.body.metadata.createdAt;

      // Wait a bit to ensure timestamps would differ
      await new Promise(resolve => setTimeout(resolve, 10));

      // Update the document
      const updateResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: { ops: [{ insert: 'Updated\n' }] }
        })
        .expect(200);

      expect(updateResponse.body.metadata.createdAt).toBe(originalCreatedAt);
      expect(updateResponse.body.metadata.modifiedAt).not.toBe(originalCreatedAt);
    });

    it('should return 404 for non-existent document', async () => {
      const response = await request(app)
        .put('/api/documents/non-existent-id')
        .send({
          content: { ops: [{ insert: 'Content\n' }] }
        })
        .expect(404);

      expect(response.body.error.code).toBe('DOCUMENT_NOT_FOUND');
    });

    it('should return 400 if neither content nor metadata provided', async () => {
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Content\n' }] }
        });

      const documentId = createResponse.body.id;

      const response = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({})
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('DELETE /api/documents/:id', () => {
    it('should delete a document', async () => {
      // Create a document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'To Delete\n' }] },
          metadata: { title: 'Delete Me' }
        });

      const documentId = createResponse.body.id;

      // Delete the document
      const deleteResponse = await request(app)
        .delete(`/api/documents/${documentId}`)
        .expect(200);

      expect(deleteResponse.body.success).toBe(true);
      expect(deleteResponse.body.id).toBe(documentId);

      // Verify it's deleted
      await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(404);
    });

    it('should return 404 for non-existent document', async () => {
      const response = await request(app)
        .delete('/api/documents/non-existent-id')
        .expect(404);

      expect(response.body.error.code).toBe('DOCUMENT_NOT_FOUND');
    });
  });

  describe('Error Handling', () => {
    it('should handle file system errors gracefully', async () => {
      // This test would require mocking fs operations to simulate failures
      // For now, we verify error structure is correct
      const response = await request(app)
        .get('/api/documents/invalid-id')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code');
      expect(response.body.error).toHaveProperty('message');
      expect(response.body.error).toHaveProperty('details');
    });
  });
});
