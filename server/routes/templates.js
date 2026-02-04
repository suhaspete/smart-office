const express = require('express');
const router = express.Router();
const TemplateService = require('../services/TemplateService');

const templateService = new TemplateService('./data/templates');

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

module.exports = router;
