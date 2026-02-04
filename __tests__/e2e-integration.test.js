const request = require('supertest');
const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const DocumentService = require('../server/services/DocumentService');
const TemplateService = require('../server/services/TemplateService');
const errorHandler = require('../server/middleware/errorHandler');

// Test data directories
const testDocumentsDir = path.join(__dirname, 'test-data', 'e2e-documents');
const testTemplatesDir = path.join(__dirname, 'test-data', 'e2e-templates');

// Create full test app with all routes
const createFullTestApp = () => {
  const app = express();
  app.use(express.json());
  
  const documentService = new DocumentService(testDocumentsDir);
  const templateService = new TemplateService(testTemplatesDir);
  
  // Document routes
  const documentRouter = express.Router();
  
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

  documentRouter.post('/', validateDocumentCreate, async (req, res, next) => {
    try {
      const { content, metadata } = req.body;
      const document = await documentService.saveDocument(null, content, metadata);
      res.status(201).json(document);
    } catch (error) {
      next(error);
    }
  });

  documentRouter.get('/', async (req, res, next) => {
    try {
      const documents = await documentService.listDocuments();
      res.json(documents);
    } catch (error) {
      next(error);
    }
  });

  documentRouter.get('/:id', validateDocumentId, async (req, res, next) => {
    try {
      const { id } = req.params;
      const document = await documentService.loadDocument(id);
      res.json(document);
    } catch (error) {
      next(error);
    }
  });

  documentRouter.put('/:id', validateDocumentId, validateDocumentUpdate, async (req, res, next) => {
    try {
      const { id } = req.params;
      const { content, metadata } = req.body;
      
      const existingDocument = await documentService.loadDocument(id);
      
      const updatedContent = content !== undefined ? content : existingDocument.content;
      const updatedMetadata = {
        title: existingDocument.title,
        ...existingDocument.metadata,
        ...metadata,
        createdAt: existingDocument.metadata.createdAt
      };
      
      const document = await documentService.saveDocument(id, updatedContent, updatedMetadata);
      res.json(document);
    } catch (error) {
      next(error);
    }
  });

  documentRouter.delete('/:id', validateDocumentId, async (req, res, next) => {
    try {
      const { id } = req.params;
      const result = await documentService.deleteDocument(id);
      res.json(result);
    } catch (error) {
      next(error);
    }
  });
  
  // Template routes
  const templateRouter = express.Router();
  
  const validateTemplateCreate = (req, res, next) => {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Template content is required',
          details: { field: 'content' }
        }
      });
    }
    next();
  };

  const validateTemplateUpdate = (req, res, next) => {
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

  const validateTemplateId = (req, res, next) => {
    const { id } = req.params;
    if (!id || id.trim() === '') {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Template ID is required',
          details: { field: 'id' }
        }
      });
    }
    next();
  };

  templateRouter.get('/', async (req, res, next) => {
    try {
      const templates = await templateService.listTemplates();
      res.json(templates);
    } catch (error) {
      next(error);
    }
  });

  templateRouter.get('/:id', validateTemplateId, async (req, res, next) => {
    try {
      const { id } = req.params;
      const template = await templateService.loadTemplate(id);
      res.json(template);
    } catch (error) {
      next(error);
    }
  });

  templateRouter.post('/', validateTemplateCreate, async (req, res, next) => {
    try {
      const { content, metadata } = req.body;
      const template = await templateService.saveTemplate(null, content, metadata);
      res.status(201).json(template);
    } catch (error) {
      next(error);
    }
  });

  templateRouter.put('/:id', validateTemplateId, validateTemplateUpdate, async (req, res, next) => {
    try {
      const { id } = req.params;
      const { content, metadata } = req.body;
      
      const existingTemplate = await templateService.loadTemplate(id);
      
      const updatedContent = content !== undefined ? content : existingTemplate.content;
      const updatedMetadata = {
        name: existingTemplate.name,
        ...existingTemplate.metadata,
        ...metadata,
        createdAt: existingTemplate.metadata.createdAt
      };
      
      const template = await templateService.saveTemplate(id, updatedContent, updatedMetadata);
      res.json(template);
    } catch (error) {
      next(error);
    }
  });
  
  app.use('/api/documents', documentRouter);
  app.use('/api/templates', templateRouter);
  app.use(errorHandler);
  
  return app;
};

describe('End-to-End Integration Tests', () => {
  let app;

  beforeAll(async () => {
    app = createFullTestApp();
    // Ensure test data directories exist
    await fs.mkdir(testDocumentsDir, { recursive: true });
    await fs.mkdir(testTemplatesDir, { recursive: true });
  });

  afterEach(async () => {
    // Clean up test data after each test
    try {
      const docFiles = await fs.readdir(testDocumentsDir);
      await Promise.all(
        docFiles.map(file => fs.unlink(path.join(testDocumentsDir, file)))
      );
    } catch (error) {
      // Ignore
    }
    
    try {
      const templateFiles = await fs.readdir(testTemplatesDir);
      await Promise.all(
        templateFiles.map(file => fs.unlink(path.join(testTemplatesDir, file)))
      );
    } catch (error) {
      // Ignore
    }
  });

  afterAll(async () => {
    // Clean up test directories
    try {
      await fs.rmdir(testDocumentsDir);
      await fs.rmdir(testTemplatesDir);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('Complete Document Creation Workflow', () => {
    it('should complete full document lifecycle: create, edit, save, load, delete', async () => {
      // Step 1: Create a new blank document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: '\n' }] },
          metadata: { title: 'My First Document', author: 'Test User' }
        })
        .expect(201);

      expect(createResponse.body).toHaveProperty('id');
      expect(createResponse.body.title).toBe('My First Document');
      const documentId = createResponse.body.id;

      // Step 2: Verify document appears in list
      const listResponse = await request(app)
        .get('/api/documents')
        .expect(200);

      expect(listResponse.body.length).toBe(1);
      expect(listResponse.body[0].id).toBe(documentId);
      expect(listResponse.body[0].title).toBe('My First Document');

      // Step 3: Load the document for editing
      const loadResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(loadResponse.body.id).toBe(documentId);
      expect(loadResponse.body.content).toEqual({ ops: [{ insert: '\n' }] });

      // Step 4: Edit the document (add content)
      const editResponse1 = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: 'Dear Sir/Madam,\n\n' },
              { insert: 'This is my first document.\n' }
            ]
          }
        })
        .expect(200);

      expect(editResponse1.body.content.ops.length).toBe(2);

      // Step 5: Continue editing (add formatting)
      const editResponse2 = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: 'Dear Sir/Madam,\n\n' },
              { insert: 'This is my first document.', attributes: { bold: true } },
              { insert: '\n\nBest regards,\nTest User\n' }
            ]
          }
        })
        .expect(200);

      expect(editResponse2.body.content.ops[1].attributes).toEqual({ bold: true });

      // Step 6: Update document metadata
      const metadataResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          metadata: { title: 'Updated Document Title' }
        })
        .expect(200);

      expect(metadataResponse.body.title).toBe('Updated Document Title');

      // Step 7: Reload document to verify all changes persisted
      const reloadResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(reloadResponse.body.title).toBe('Updated Document Title');
      expect(reloadResponse.body.content.ops[1].attributes).toEqual({ bold: true });

      // Step 8: Delete the document
      const deleteResponse = await request(app)
        .delete(`/api/documents/${documentId}`)
        .expect(200);

      expect(deleteResponse.body.success).toBe(true);

      // Step 9: Verify document is deleted
      await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(404);

      // Step 10: Verify document list is empty
      const finalListResponse = await request(app)
        .get('/api/documents')
        .expect(200);

      expect(finalListResponse.body.length).toBe(0);
    });

    it('should handle multiple documents simultaneously', async () => {
      // Create multiple documents
      const doc1 = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Document 1\n' }] },
          metadata: { title: 'First Document' }
        })
        .expect(201);

      const doc2 = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Document 2\n' }] },
          metadata: { title: 'Second Document' }
        })
        .expect(201);

      const doc3 = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Document 3\n' }] },
          metadata: { title: 'Third Document' }
        })
        .expect(201);

      // Verify all documents exist
      const listResponse = await request(app)
        .get('/api/documents')
        .expect(200);

      expect(listResponse.body.length).toBe(3);

      // Edit different documents
      await request(app)
        .put(`/api/documents/${doc1.body.id}`)
        .send({
          content: { ops: [{ insert: 'Updated Document 1\n' }] }
        })
        .expect(200);

      await request(app)
        .put(`/api/documents/${doc3.body.id}`)
        .send({
          content: { ops: [{ insert: 'Updated Document 3\n' }] }
        })
        .expect(200);

      // Verify changes
      const doc1Updated = await request(app)
        .get(`/api/documents/${doc1.body.id}`)
        .expect(200);

      const doc2Unchanged = await request(app)
        .get(`/api/documents/${doc2.body.id}`)
        .expect(200);

      expect(doc1Updated.body.content.ops[0].insert).toBe('Updated Document 1\n');
      expect(doc2Unchanged.body.content.ops[0].insert).toBe('Document 2\n');
    });

    it('should support auto-save workflow with multiple rapid updates', async () => {
      // Create document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: '\n' }] },
          metadata: { title: 'Auto-save Test' }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Simulate rapid auto-save updates (typing)
      const updates = [
        { ops: [{ insert: 'H\n' }] },
        { ops: [{ insert: 'He\n' }] },
        { ops: [{ insert: 'Hel\n' }] },
        { ops: [{ insert: 'Hell\n' }] },
        { ops: [{ insert: 'Hello\n' }] },
        { ops: [{ insert: 'Hello W\n' }] },
        { ops: [{ insert: 'Hello Wo\n' }] },
        { ops: [{ insert: 'Hello Wor\n' }] },
        { ops: [{ insert: 'Hello Worl\n' }] },
        { ops: [{ insert: 'Hello World\n' }] }
      ];

      // Send updates sequentially
      for (const content of updates) {
        await request(app)
          .put(`/api/documents/${documentId}`)
          .send({ content })
          .expect(200);
      }

      // Verify final state
      const finalResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(finalResponse.body.content).toEqual({ ops: [{ insert: 'Hello World\n' }] });
    });
  });

  describe('Template Application and Modification Workflow', () => {
    it('should complete full template workflow: create template, apply to document, modify, save', async () => {
      // Step 1: Create a business letter template
      const templateResponse = await request(app)
        .post('/api/templates')
        .send({
          content: {
            ops: [
              { insert: '[Your Name]\n[Your Address]\n[City, State ZIP]\n\n' },
              { insert: '[Date]\n\n' },
              { insert: '[Recipient Name]\n[Recipient Address]\n[City, State ZIP]\n\n' },
              { insert: 'Dear [Recipient],\n\n' },
              { insert: '[Letter body]\n\n' },
              { insert: 'Sincerely,\n[Your Name]\n' }
            ]
          },
          metadata: {
            name: 'Business Letter',
            description: 'Standard business letter format',
            category: 'letter'
          }
        })
        .expect(201);

      expect(templateResponse.body).toHaveProperty('id');
      expect(templateResponse.body.name).toBe('Business Letter');
      const templateId = templateResponse.body.id;

      // Step 2: Verify template appears in list
      const templateListResponse = await request(app)
        .get('/api/templates')
        .expect(200);

      expect(templateListResponse.body.length).toBe(1);
      expect(templateListResponse.body[0].id).toBe(templateId);

      // Step 3: Load template to apply to new document
      const loadTemplateResponse = await request(app)
        .get(`/api/templates/${templateId}`)
        .expect(200);

      expect(loadTemplateResponse.body.content.ops.length).toBe(6);

      // Step 4: Create new document from template
      const documentResponse = await request(app)
        .post('/api/documents')
        .send({
          content: loadTemplateResponse.body.content,
          metadata: {
            title: 'Letter to Client',
            author: 'Test User',
            templateId: templateId
          }
        })
        .expect(201);

      const documentId = documentResponse.body.id;
      expect(documentResponse.body.metadata.templateId).toBe(templateId);

      // Step 5: Modify the document (fill in template placeholders)
      const modifiedContent = {
        ops: [
          { insert: 'John Doe\n123 Main St\nSpringfield, IL 62701\n\n' },
          { insert: 'February 5, 2026\n\n' },
          { insert: 'Jane Smith\n456 Oak Ave\nChicago, IL 60601\n\n' },
          { insert: 'Dear Ms. Smith,\n\n' },
          { insert: 'I am writing to confirm our meeting scheduled for next week. Please let me know if you have any questions.\n\n' },
          { insert: 'Sincerely,\nJohn Doe\n' }
        ]
      };

      const updateResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({ content: modifiedContent })
        .expect(200);

      expect(updateResponse.body.content.ops[0].insert).toContain('John Doe');

      // Step 6: Save document and verify persistence
      const reloadResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(reloadResponse.body.content.ops[4].insert).toContain('meeting scheduled');

      // Step 7: Verify template is unchanged
      const templateCheckResponse = await request(app)
        .get(`/api/templates/${templateId}`)
        .expect(200);

      expect(templateCheckResponse.body.content.ops[0].insert).toContain('[Your Name]');
    });

    it('should support creating template from existing document', async () => {
      // Step 1: Create a document with custom content
      const documentResponse = await request(app)
        .post('/api/documents')
        .send({
          content: {
            ops: [
              { insert: 'MEMORANDUM\n\n', attributes: { bold: true, header: 1 } },
              { insert: 'TO: [Recipient]\n' },
              { insert: 'FROM: [Sender]\n' },
              { insert: 'DATE: [Date]\n' },
              { insert: 'RE: [Subject]\n\n' },
              { insert: '[Memo body]\n' }
            ]
          },
          metadata: { title: 'Sample Memo' }
        })
        .expect(201);

      const documentId = documentResponse.body.id;

      // Step 2: Load the document
      const loadResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      // Step 3: Save document content as a template
      const templateResponse = await request(app)
        .post('/api/templates')
        .send({
          content: loadResponse.body.content,
          metadata: {
            name: 'Memo Template',
            description: 'Created from sample memo',
            category: 'memo'
          }
        })
        .expect(201);

      expect(templateResponse.body.name).toBe('Memo Template');
      expect(templateResponse.body.content.ops[0].insert).toBe('MEMORANDUM\n\n');

      // Step 4: Verify template can be used for new documents
      const newDocResponse = await request(app)
        .post('/api/documents')
        .send({
          content: templateResponse.body.content,
          metadata: { title: 'New Memo from Template' }
        })
        .expect(201);

      expect(newDocResponse.body.content.ops[0].insert).toBe('MEMORANDUM\n\n');
    });

    it('should handle template updates and verify existing documents are unaffected', async () => {
      // Create template
      const templateResponse = await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Original Template Content\n' }] },
          metadata: { name: 'Test Template' }
        })
        .expect(201);

      const templateId = templateResponse.body.id;

      // Create document from template
      const docResponse = await request(app)
        .post('/api/documents')
        .send({
          content: templateResponse.body.content,
          metadata: { title: 'Doc from Template', templateId }
        })
        .expect(201);

      const documentId = docResponse.body.id;

      // Update the template
      await request(app)
        .put(`/api/templates/${templateId}`)
        .send({
          content: { ops: [{ insert: 'Updated Template Content\n' }] }
        })
        .expect(200);

      // Verify document still has original content
      const docCheckResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(docCheckResponse.body.content.ops[0].insert).toBe('Original Template Content\n');

      // Verify template has new content
      const templateCheckResponse = await request(app)
        .get(`/api/templates/${templateId}`)
        .expect(200);

      expect(templateCheckResponse.body.content.ops[0].insert).toBe('Updated Template Content\n');
    });
  });

  describe('Voice Input and Document Saving Workflow', () => {
    it('should simulate voice input workflow: create document, add voice transcription, save', async () => {
      // Step 1: Create a new document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: '\n' }] },
          metadata: { title: 'Voice Dictation Test' }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Step 2: Simulate first voice input transcription
      // In real app, this would come from Web Speech API
      const voiceInput1 = 'Dear team, I wanted to share some important updates.';
      
      const update1Response = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [{ insert: voiceInput1 + '\n' }]
          }
        })
        .expect(200);

      expect(update1Response.body.content.ops[0].insert).toContain('Dear team');

      // Step 3: Simulate second voice input (continuing dictation)
      const voiceInput2 = 'First, we have completed the project ahead of schedule.';
      
      const update2Response = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: voiceInput1 + '\n\n' },
              { insert: voiceInput2 + '\n' }
            ]
          }
        })
        .expect(200);

      expect(update2Response.body.content.ops.length).toBe(2);

      // Step 4: Simulate third voice input
      const voiceInput3 = 'Second, please review the attached documents by Friday.';
      
      const update3Response = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: voiceInput1 + '\n\n' },
              { insert: voiceInput2 + '\n\n' },
              { insert: voiceInput3 + '\n' }
            ]
          }
        })
        .expect(200);

      expect(update3Response.body.content.ops.length).toBe(3);

      // Step 5: Add manual edits after voice input
      const manualEditResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: voiceInput1 + '\n\n' },
              { insert: voiceInput2 + '\n\n' },
              { insert: voiceInput3 + '\n\n' },
              { insert: 'Best regards,\nTest User\n' }
            ]
          }
        })
        .expect(200);

      expect(manualEditResponse.body.content.ops.length).toBe(4);

      // Step 6: Verify all content persisted correctly
      const finalResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(finalResponse.body.content.ops[0].insert).toContain('Dear team');
      expect(finalResponse.body.content.ops[1].insert).toContain('completed the project');
      expect(finalResponse.body.content.ops[2].insert).toContain('review the attached');
      expect(finalResponse.body.content.ops[3].insert).toContain('Best regards');
    });

    it('should handle voice input with formatting applied afterwards', async () => {
      // Create document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: '\n' }] },
          metadata: { title: 'Formatted Voice Input' }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Add voice input (plain text)
      const voiceText = 'This is an important announcement.';
      
      await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [{ insert: voiceText + '\n' }]
          }
        })
        .expect(200);

      // Apply formatting to voice-transcribed text
      const formattedResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: 'This is an ' },
              { insert: 'important', attributes: { bold: true, underline: true } },
              { insert: ' announcement.\n' }
            ]
          }
        })
        .expect(200);

      expect(formattedResponse.body.content.ops[1].attributes).toEqual({ bold: true, underline: true });

      // Verify persistence
      const loadResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(loadResponse.body.content.ops[1].insert).toBe('important');
      expect(loadResponse.body.content.ops[1].attributes).toEqual({ bold: true, underline: true });
    });

    it('should support voice input inserted at different cursor positions', async () => {
      // Create document with existing content
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: {
            ops: [
              { insert: 'Introduction paragraph.\n\n' },
              { insert: 'Conclusion paragraph.\n' }
            ]
          },
          metadata: { title: 'Insert Voice Input' }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Simulate voice input inserted in the middle
      const voiceInput = 'This is the middle section added by voice.';
      
      const updateResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: 'Introduction paragraph.\n\n' },
              { insert: voiceInput + '\n\n' },
              { insert: 'Conclusion paragraph.\n' }
            ]
          }
        })
        .expect(200);

      expect(updateResponse.body.content.ops.length).toBe(3);
      expect(updateResponse.body.content.ops[1].insert).toContain('middle section');

      // Verify order is preserved
      const loadResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(loadResponse.body.content.ops[0].insert).toContain('Introduction');
      expect(loadResponse.body.content.ops[1].insert).toContain('middle section');
      expect(loadResponse.body.content.ops[2].insert).toContain('Conclusion');
    });
  });

  describe('Error Recovery Scenarios', () => {
    it('should recover from save failure and retry', async () => {
      // Create a document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Initial content\n' }] },
          metadata: { title: 'Error Recovery Test' }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Attempt to update with invalid data (should fail validation)
      const failedUpdateResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({})
        .expect(400);

      expect(failedUpdateResponse.body.error.code).toBe('VALIDATION_ERROR');

      // Verify document still has original content
      const checkResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(checkResponse.body.content.ops[0].insert).toBe('Initial content\n');

      // Retry with valid data
      const successResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: { ops: [{ insert: 'Updated content\n' }] }
        })
        .expect(200);

      expect(successResponse.body.content.ops[0].insert).toBe('Updated content\n');
    });

    it('should handle document not found errors gracefully', async () => {
      // Attempt to load non-existent document
      const loadResponse = await request(app)
        .get('/api/documents/non-existent-id')
        .expect(404);

      expect(loadResponse.body.error.code).toBe('DOCUMENT_NOT_FOUND');
      expect(loadResponse.body.error.message).toBeTruthy();

      // Attempt to update non-existent document
      const updateResponse = await request(app)
        .put('/api/documents/non-existent-id')
        .send({
          content: { ops: [{ insert: 'Content\n' }] }
        })
        .expect(404);

      expect(updateResponse.body.error.code).toBe('DOCUMENT_NOT_FOUND');

      // Attempt to delete non-existent document
      const deleteResponse = await request(app)
        .delete('/api/documents/non-existent-id')
        .expect(404);

      expect(deleteResponse.body.error.code).toBe('DOCUMENT_NOT_FOUND');
    });

    it('should handle template not found errors gracefully', async () => {
      // Attempt to load non-existent template
      const loadResponse = await request(app)
        .get('/api/templates/non-existent-id')
        .expect(404);

      expect(loadResponse.body.error.code).toBe('TEMPLATE_NOT_FOUND');

      // Attempt to update non-existent template
      const updateResponse = await request(app)
        .put('/api/templates/non-existent-id')
        .send({
          content: { ops: [{ insert: 'Content\n' }] }
        })
        .expect(404);

      expect(updateResponse.body.error.code).toBe('TEMPLATE_NOT_FOUND');
    });

    it('should handle invalid JSON gracefully', async () => {
      // Attempt to create document with invalid JSON
      const response = await request(app)
        .post('/api/documents')
        .set('Content-Type', 'application/json')
        .send('{ invalid json }')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_JSON');
      expect(response.body.error.message).toBeTruthy();
    });

    it('should handle validation errors with clear messages', async () => {
      // Missing content
      const noContentResponse = await request(app)
        .post('/api/documents')
        .send({})
        .expect(400);

      expect(noContentResponse.body.error.code).toBe('VALIDATION_ERROR');
      expect(noContentResponse.body.error.message).toContain('content is required');
      expect(noContentResponse.body.error.details.field).toBe('content');

      // Create a document for update tests
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Test\n' }] }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Update with neither content nor metadata
      const noUpdateResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({})
        .expect(400);

      expect(noUpdateResponse.body.error.code).toBe('VALIDATION_ERROR');
      expect(noUpdateResponse.body.error.message).toContain('Either content or metadata');
    });

    it('should recover from concurrent update conflicts', async () => {
      // Create a document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Original\n' }] },
          metadata: { title: 'Concurrent Test' }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Simulate concurrent updates (last write wins)
      const update1Promise = request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: { ops: [{ insert: 'Update 1\n' }] }
        });

      const update2Promise = request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: { ops: [{ insert: 'Update 2\n' }] }
        });

      const [response1, response2] = await Promise.all([update1Promise, update2Promise]);

      expect(response1.status).toBe(200);
      expect(response2.status).toBe(200);

      // Verify final state (one of the updates should be persisted)
      const finalResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(finalResponse.body.content.ops[0].insert).toMatch(/Update [12]\n/);
    });

    it('should handle network retry scenario', async () => {
      // Create document
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Content\n' }] },
          metadata: { title: 'Retry Test' }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Simulate failed update (validation error)
      await request(app)
        .put(`/api/documents/${documentId}`)
        .send({})
        .expect(400);

      // Retry with correct data
      const retryResponse = await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: { ops: [{ insert: 'Updated after retry\n' }] }
        })
        .expect(200);

      expect(retryResponse.body.content.ops[0].insert).toBe('Updated after retry\n');
    });

    it('should preserve data integrity during error conditions', async () => {
      // Create multiple documents
      const doc1 = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Doc 1\n' }] },
          metadata: { title: 'Document 1' }
        })
        .expect(201);

      const doc2 = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: 'Doc 2\n' }] },
          metadata: { title: 'Document 2' }
        })
        .expect(201);

      // Attempt invalid operation on doc1
      await request(app)
        .put(`/api/documents/${doc1.body.id}`)
        .send({})
        .expect(400);

      // Verify doc1 is unchanged
      const doc1Check = await request(app)
        .get(`/api/documents/${doc1.body.id}`)
        .expect(200);

      expect(doc1Check.body.content.ops[0].insert).toBe('Doc 1\n');

      // Verify doc2 is unaffected
      const doc2Check = await request(app)
        .get(`/api/documents/${doc2.body.id}`)
        .expect(200);

      expect(doc2Check.body.content.ops[0].insert).toBe('Doc 2\n');

      // Verify both documents still in list
      const listResponse = await request(app)
        .get('/api/documents')
        .expect(200);

      expect(listResponse.body.length).toBe(2);
    });
  });

  describe('Complex Integration Scenarios', () => {
    it('should handle complete workflow: template → document → edit → save → template', async () => {
      // Create initial template
      const template1Response = await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Template Version 1\n' }] },
          metadata: { name: 'Evolving Template' }
        })
        .expect(201);

      const templateId = template1Response.body.id;

      // Create document from template
      const docResponse = await request(app)
        .post('/api/documents')
        .send({
          content: template1Response.body.content,
          metadata: { title: 'Doc from Template', templateId }
        })
        .expect(201);

      const documentId = docResponse.body.id;

      // Edit document
      await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: { ops: [{ insert: 'Modified Document Content\n' }] }
        })
        .expect(200);

      // Create new template from modified document
      const docLoad = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      const template2Response = await request(app)
        .post('/api/templates')
        .send({
          content: docLoad.body.content,
          metadata: { name: 'Template Version 2' }
        })
        .expect(201);

      // Verify both templates exist
      const templateList = await request(app)
        .get('/api/templates')
        .expect(200);

      expect(templateList.body.length).toBe(2);

      // Verify original template unchanged
      const template1Check = await request(app)
        .get(`/api/templates/${templateId}`)
        .expect(200);

      expect(template1Check.body.content.ops[0].insert).toBe('Template Version 1\n');

      // Verify new template has modified content
      expect(template2Response.body.content.ops[0].insert).toBe('Modified Document Content\n');
    });

    it('should handle offline workflow simulation: create, edit, save multiple times', async () => {
      // Simulate user working offline with periodic saves
      const createResponse = await request(app)
        .post('/api/documents')
        .send({
          content: { ops: [{ insert: '\n' }] },
          metadata: { title: 'Offline Work' }
        })
        .expect(201);

      const documentId = createResponse.body.id;

      // Simulate work session 1
      await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: { ops: [{ insert: 'Session 1 content\n' }] }
        })
        .expect(200);

      // Simulate work session 2
      await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: 'Session 1 content\n\n' },
              { insert: 'Session 2 content\n' }
            ]
          }
        })
        .expect(200);

      // Simulate work session 3
      await request(app)
        .put(`/api/documents/${documentId}`)
        .send({
          content: {
            ops: [
              { insert: 'Session 1 content\n\n' },
              { insert: 'Session 2 content\n\n' },
              { insert: 'Session 3 content\n' }
            ]
          }
        })
        .expect(200);

      // Verify all content persisted
      const finalResponse = await request(app)
        .get(`/api/documents/${documentId}`)
        .expect(200);

      expect(finalResponse.body.content.ops.length).toBe(3);
      expect(finalResponse.body.content.ops[0].insert).toContain('Session 1');
      expect(finalResponse.body.content.ops[1].insert).toContain('Session 2');
      expect(finalResponse.body.content.ops[2].insert).toContain('Session 3');
    });
  });
});
