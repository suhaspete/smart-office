const request = require('supertest');
const express = require('express');
const path = require('path');
const fs = require('fs').promises;
const TemplateService = require('../server/services/TemplateService');
const errorHandler = require('../server/middleware/errorHandler');

// Test data directory
const testDataDir = path.join(__dirname, 'test-data', 'templates');

// Create test app with test-specific TemplateService
const createTestApp = () => {
  const app = express();
  app.use(express.json());
  
  // Create template routes with test TemplateService
  const router = express.Router();
  const templateService = new TemplateService(testDataDir);
  
  // Request validation middleware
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

  // GET /api/templates - List all templates
  router.get('/', async (req, res, next) => {
    try {
      const templates = await templateService.listTemplates();
      res.json(templates);
    } catch (error) {
      next(error);
    }
  });

  // GET /api/templates/:id - Get template by ID
  router.get('/:id', validateTemplateId, async (req, res, next) => {
    try {
      const { id } = req.params;
      const template = await templateService.loadTemplate(id);
      res.json(template);
    } catch (error) {
      next(error);
    }
  });

  // POST /api/templates - Create new template
  router.post('/', validateTemplateCreate, async (req, res, next) => {
    try {
      const { content, metadata } = req.body;
      const template = await templateService.saveTemplate(null, content, metadata);
      res.status(201).json(template);
    } catch (error) {
      next(error);
    }
  });

  // PUT /api/templates/:id - Update template
  router.put('/:id', validateTemplateId, validateTemplateUpdate, async (req, res, next) => {
    try {
      const { id } = req.params;
      const { content, metadata } = req.body;
      
      // Load existing template to preserve data
      const existingTemplate = await templateService.loadTemplate(id);
      
      // Merge updates
      const updatedContent = content !== undefined ? content : existingTemplate.content;
      const updatedMetadata = {
        name: existingTemplate.name, // Preserve existing name
        ...existingTemplate.metadata,
        ...metadata,
        createdAt: existingTemplate.metadata.createdAt // Preserve creation date
      };
      
      const template = await templateService.saveTemplate(id, updatedContent, updatedMetadata);
      res.json(template);
    } catch (error) {
      next(error);
    }
  });
  
  app.use('/api/templates', router);
  app.use(errorHandler);
  return app;
};

describe('Template API Endpoints', () => {
  let app;

  beforeAll(async () => {
    app = createTestApp();
    // Ensure test data directory exists
    await fs.mkdir(testDataDir, { recursive: true });
  });

  afterEach(async () => {
    // Clean up test templates after each test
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

  describe('GET /api/templates', () => {
    it('should return an empty array when no templates exist', async () => {
      const response = await request(app)
        .get('/api/templates')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(0);
    });

    it('should return all templates with metadata', async () => {
      // Create test templates
      await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Template 1\n' }] },
          metadata: { name: 'Business Letter', category: 'letter' }
        });

      await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Template 2\n' }] },
          metadata: { name: 'Memo', category: 'memo' }
        });

      const response = await request(app)
        .get('/api/templates')
        .expect(200);

      expect(response.body.length).toBe(2);
      expect(response.body[0]).toHaveProperty('id');
      expect(response.body[0]).toHaveProperty('name');
      expect(response.body[0]).toHaveProperty('category');
      expect(response.body[0]).toHaveProperty('createdAt');
      expect(response.body[0]).toHaveProperty('modifiedAt');
      expect(response.body[0]).not.toHaveProperty('content'); // Should not include full content
    });
  });

  describe('GET /api/templates/:id', () => {
    it('should return a template by ID', async () => {
      // Create a template
      const createResponse = await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Test Template\n' }] },
          metadata: { name: 'Test Template', description: 'A test template' }
        });

      const templateId = createResponse.body.id;

      const response = await request(app)
        .get(`/api/templates/${templateId}`)
        .expect(200);

      expect(response.body.id).toBe(templateId);
      expect(response.body.name).toBe('Test Template');
      expect(response.body.description).toBe('A test template');
      expect(response.body.content).toEqual({ ops: [{ insert: 'Test Template\n' }] });
    });

    it('should return 404 for non-existent template', async () => {
      const response = await request(app)
        .get('/api/templates/non-existent-id')
        .expect(404);

      expect(response.body.error.code).toBe('TEMPLATE_NOT_FOUND');
    });
  });

  describe('POST /api/templates', () => {
    it('should create a new template with valid data', async () => {
      const templateData = {
        content: { ops: [{ insert: 'Business Letter Template\n' }] },
        metadata: {
          name: 'Business Letter',
          description: 'Standard business letter format',
          category: 'letter'
        }
      };

      const response = await request(app)
        .post('/api/templates')
        .send(templateData)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('Business Letter');
      expect(response.body.description).toBe('Standard business letter format');
      expect(response.body.content).toEqual(templateData.content);
      expect(response.body.metadata.category).toBe('letter');
      expect(response.body.metadata).toHaveProperty('createdAt');
      expect(response.body.metadata).toHaveProperty('modifiedAt');
    });

    it('should create a template with default name if not provided', async () => {
      const templateData = {
        content: { ops: [{ insert: 'Content\n' }] }
      };

      const response = await request(app)
        .post('/api/templates')
        .send(templateData)
        .expect(201);

      expect(response.body.name).toBe('Untitled Template');
    });

    it('should create a template with default category if not provided', async () => {
      const templateData = {
        content: { ops: [{ insert: 'Content\n' }] },
        metadata: { name: 'Test Template' }
      };

      const response = await request(app)
        .post('/api/templates')
        .send(templateData)
        .expect(201);

      expect(response.body.metadata.category).toBe('general');
    });

    it('should return 400 if content is missing', async () => {
      const response = await request(app)
        .post('/api/templates')
        .send({})
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain('content is required');
    });

    it('should return 400 for invalid JSON', async () => {
      const response = await request(app)
        .post('/api/templates')
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      expect(response.body.error.code).toBe('INVALID_JSON');
    });
  });

  describe('PUT /api/templates/:id', () => {
    it('should update template content', async () => {
      // Create a template
      const createResponse = await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Original\n' }] },
          metadata: { name: 'Original Name', category: 'letter' }
        });

      const templateId = createResponse.body.id;

      // Update the template
      const updateResponse = await request(app)
        .put(`/api/templates/${templateId}`)
        .send({
          content: { ops: [{ insert: 'Updated\n' }] }
        })
        .expect(200);

      expect(updateResponse.body.content).toEqual({ ops: [{ insert: 'Updated\n' }] });
      expect(updateResponse.body.name).toBe('Original Name'); // Name unchanged
    });

    it('should update template metadata', async () => {
      // Create a template
      const createResponse = await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Content\n' }] },
          metadata: { name: 'Original Name', category: 'letter' }
        });

      const templateId = createResponse.body.id;

      // Update metadata
      const updateResponse = await request(app)
        .put(`/api/templates/${templateId}`)
        .send({
          metadata: { name: 'Updated Name', category: 'memo' }
        })
        .expect(200);

      expect(updateResponse.body.name).toBe('Updated Name');
      expect(updateResponse.body.metadata.category).toBe('memo');
      expect(updateResponse.body.content).toEqual({ ops: [{ insert: 'Content\n' }] }); // Content unchanged
    });

    it('should preserve createdAt when updating', async () => {
      // Create a template
      const createResponse = await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Content\n' }] },
          metadata: { name: 'Test' }
        });

      const templateId = createResponse.body.id;
      const originalCreatedAt = createResponse.body.metadata.createdAt;

      // Wait a bit to ensure timestamps would differ
      await new Promise(resolve => setTimeout(resolve, 10));

      // Update the template
      const updateResponse = await request(app)
        .put(`/api/templates/${templateId}`)
        .send({
          content: { ops: [{ insert: 'Updated\n' }] }
        })
        .expect(200);

      expect(updateResponse.body.metadata.createdAt).toBe(originalCreatedAt);
      expect(updateResponse.body.metadata.modifiedAt).not.toBe(originalCreatedAt);
    });

    it('should return 404 for non-existent template', async () => {
      const response = await request(app)
        .put('/api/templates/non-existent-id')
        .send({
          content: { ops: [{ insert: 'Content\n' }] }
        })
        .expect(404);

      expect(response.body.error.code).toBe('TEMPLATE_NOT_FOUND');
    });

    it('should return 400 if neither content nor metadata provided', async () => {
      const createResponse = await request(app)
        .post('/api/templates')
        .send({
          content: { ops: [{ insert: 'Content\n' }] }
        });

      const templateId = createResponse.body.id;

      const response = await request(app)
        .put(`/api/templates/${templateId}`)
        .send({})
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Error Handling', () => {
    it('should handle file system errors gracefully', async () => {
      const response = await request(app)
        .get('/api/templates/invalid-id')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code');
      expect(response.body.error).toHaveProperty('message');
      expect(response.body.error).toHaveProperty('details');
    });
  });
});
