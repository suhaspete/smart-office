const fs = require('fs').promises;
const path = require('path');
const TemplateService = require('../server/services/TemplateService');

const TEST_STORAGE_PATH = './test-data/templates';

describe('TemplateService', () => {
  let templateService;

  beforeEach(async () => {
    templateService = new TemplateService(TEST_STORAGE_PATH);
    await templateService.initialize();
  });

  afterEach(async () => {
    try {
      const files = await fs.readdir(TEST_STORAGE_PATH);
      await Promise.all(
        files.map(file => fs.unlink(path.join(TEST_STORAGE_PATH, file)))
      );
      await fs.rmdir(TEST_STORAGE_PATH);
    } catch (error) {
      // Directory might not exist, ignore
    }
  });

  describe('initialize', () => {
    it('should create storage directory if it does not exist', async () => {
      const newService = new TemplateService('./test-data/new-templates');
      await newService.initialize();
      
      const stats = await fs.stat('./test-data/new-templates');
      expect(stats.isDirectory()).toBe(true);
      
      await fs.rmdir('./test-data/new-templates');
    });

    it('should not throw error if directory already exists', async () => {
      await expect(templateService.initialize()).resolves.not.toThrow();
    });
  });

  describe('saveTemplate', () => {
    it('should save a new template with generated ID', async () => {
      const content = { ops: [{ insert: 'Template content\n' }] };
      const metadata = {
        name: 'Business Letter',
        description: 'Standard business letter template',
        category: 'letter'
      };

      const result = await templateService.saveTemplate(null, content, metadata);

      expect(result).toHaveProperty('id');
      expect(result.name).toBe('Business Letter');
      expect(result.description).toBe('Standard business letter template');
      expect(result.content).toEqual(content);
      expect(result.metadata.category).toBe('letter');
      expect(result.metadata.createdAt).toBeDefined();
      expect(result.metadata.modifiedAt).toBeDefined();
    });

    it('should save template with provided ID', async () => {
      const templateId = 'custom-template-id';
      const content = { ops: [{ insert: 'Content\n' }] };
      const metadata = { name: 'Custom Template' };

      const result = await templateService.saveTemplate(templateId, content, metadata);

      expect(result.id).toBe(templateId);
      expect(result.name).toBe('Custom Template');
    });

    it('should use default values for missing metadata', async () => {
      const content = { ops: [] };
      
      const result = await templateService.saveTemplate(null, content);

      expect(result.name).toBe('Untitled Template');
      expect(result.description).toBe('');
      expect(result.metadata.category).toBe('general');
    });

    it('should persist template to file system', async () => {
      const templateId = 'test-template';
      const content = { ops: [{ insert: 'Test\n' }] };
      
      await templateService.saveTemplate(templateId, content, { name: 'Test' });

      const filePath = path.join(TEST_STORAGE_PATH, `${templateId}.json`);
      const fileContent = await fs.readFile(filePath, 'utf8');
      const savedTemplate = JSON.parse(fileContent);

      expect(savedTemplate.id).toBe(templateId);
      expect(savedTemplate.content).toEqual(content);
    });

    it('should update modifiedAt timestamp when saving existing template', async () => {
      const templateId = 'update-test';
      const content = { ops: [{ insert: 'Original\n' }] };
      
      const first = await templateService.saveTemplate(templateId, content, { 
        name: 'Original',
        createdAt: '2024-01-01T00:00:00.000Z'
      });

      await new Promise(resolve => setTimeout(resolve, 10));

      const updated = await templateService.saveTemplate(templateId, content, { 
        name: 'Updated',
        createdAt: first.metadata.createdAt
      });

      expect(updated.metadata.createdAt).toBe(first.metadata.createdAt);
      expect(updated.metadata.modifiedAt).not.toBe(first.metadata.modifiedAt);
    });

    it('should throw error on file system failure', async () => {
      const invalidService = new TemplateService('/invalid/path/that/cannot/be/created');
      const content = { ops: [] };

      await expect(
        invalidService.saveTemplate('test', content)
      ).rejects.toThrow('Failed to save template');
    });
  });

  describe('loadTemplate', () => {
    it('should load existing template', async () => {
      const templateId = 'load-test';
      const content = { ops: [{ insert: 'Load test\n' }] };
      const metadata = { name: 'Load Test', category: 'test' };
      
      await templateService.saveTemplate(templateId, content, metadata);
      const loaded = await templateService.loadTemplate(templateId);

      expect(loaded.id).toBe(templateId);
      expect(loaded.name).toBe('Load Test');
      expect(loaded.content).toEqual(content);
      expect(loaded.metadata.category).toBe('test');
    });

    it('should throw error when template does not exist', async () => {
      await expect(
        templateService.loadTemplate('non-existent')
      ).rejects.toThrow('Template not found: non-existent');
    });

    it('should throw error on invalid JSON', async () => {
      const templateId = 'invalid-json';
      const filePath = path.join(TEST_STORAGE_PATH, `${templateId}.json`);
      await fs.writeFile(filePath, 'invalid json content', 'utf8');

      await expect(
        templateService.loadTemplate(templateId)
      ).rejects.toThrow('Failed to load template');
    });
  });

  describe('listTemplates', () => {
    it('should return empty array when no templates exist', async () => {
      const templates = await templateService.listTemplates();
      expect(templates).toEqual([]);
    });

    it('should list all templates with metadata', async () => {
      await templateService.saveTemplate('template-1', { ops: [] }, {
        name: 'Template 1',
        description: 'First template',
        category: 'letter'
      });
      
      await templateService.saveTemplate('template-2', { ops: [] }, {
        name: 'Template 2',
        description: 'Second template',
        category: 'memo'
      });

      const templates = await templateService.listTemplates();

      expect(templates).toHaveLength(2);
      expect(templates[0]).toHaveProperty('id');
      expect(templates[0]).toHaveProperty('name');
      expect(templates[0]).toHaveProperty('description');
      expect(templates[0]).toHaveProperty('category');
      expect(templates[0]).toHaveProperty('createdAt');
      expect(templates[0]).toHaveProperty('modifiedAt');
      expect(templates[0]).not.toHaveProperty('content');
    });

    it('should filter out invalid JSON files', async () => {
      await templateService.saveTemplate('valid', { ops: [] }, { name: 'Valid' });
      
      const invalidPath = path.join(TEST_STORAGE_PATH, 'invalid.json');
      await fs.writeFile(invalidPath, 'not json', 'utf8');

      const templates = await templateService.listTemplates();

      expect(templates).toHaveLength(1);
      expect(templates[0].id).toBe('valid');
    });

    it('should only include .json files', async () => {
      await templateService.saveTemplate('template-1', { ops: [] }, { name: 'Template 1' });
      
      const txtPath = path.join(TEST_STORAGE_PATH, 'readme.txt');
      await fs.writeFile(txtPath, 'text file', 'utf8');

      const templates = await templateService.listTemplates();

      expect(templates).toHaveLength(1);
    });

    it('should initialize storage directory if it does not exist', async () => {
      const newService = new TemplateService('./test-data/list-test-templates');
      
      const templates = await newService.listTemplates();

      expect(templates).toEqual([]);
      
      await fs.rmdir('./test-data/list-test-templates');
    });
  });
});
