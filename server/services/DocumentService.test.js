const fs = require('fs').promises;
const path = require('path');
const DocumentService = require('./DocumentService');

const TEST_STORAGE_PATH = './test-data/documents';

describe('DocumentService', () => {
  let documentService;

  beforeEach(async () => {
    documentService = new DocumentService(TEST_STORAGE_PATH);
    await documentService.initialize();
  });

  afterEach(async () => {
    try {
      const files = await fs.readdir(TEST_STORAGE_PATH);
      await Promise.all(
        files.map(file => fs.unlink(path.join(TEST_STORAGE_PATH, file)))
      );
      await fs.rmdir(TEST_STORAGE_PATH);
    } catch (error) {
      // Ignore cleanup errors
    }
  });

  describe('initialize', () => {
    it('should create storage directory if it does not exist', async () => {
      const newService = new DocumentService('./test-data/new-documents');
      await newService.initialize();
      
      const stats = await fs.stat('./test-data/new-documents');
      expect(stats.isDirectory()).toBe(true);
      
      await fs.rmdir('./test-data/new-documents');
    });
  });

  describe('saveDocument', () => {
    it('should save a document with generated ID when no ID provided', async () => {
      const content = { ops: [{ insert: 'Hello World' }] };
      const metadata = { title: 'Test Document', author: 'Test User' };
      
      const result = await documentService.saveDocument(null, content, metadata);
      
      expect(result.id).toBeDefined();
      expect(result.title).toBe('Test Document');
      expect(result.content).toEqual(content);
      expect(result.metadata.author).toBe('Test User');
      expect(result.metadata.createdAt).toBeDefined();
      expect(result.metadata.modifiedAt).toBeDefined();
    });

    it('should save a document with provided ID', async () => {
      const documentId = 'test-doc-123';
      const content = { ops: [{ insert: 'Test content' }] };
      
      const result = await documentService.saveDocument(documentId, content);
      
      expect(result.id).toBe(documentId);
    });

    it('should write document to file system', async () => {
      const documentId = 'test-doc-456';
      const content = { ops: [{ insert: 'File test' }] };
      
      await documentService.saveDocument(documentId, content);
      
      const filePath = path.join(TEST_STORAGE_PATH, `${documentId}.json`);
      const fileContent = await fs.readFile(filePath, 'utf8');
      const savedDoc = JSON.parse(fileContent);
      
      expect(savedDoc.id).toBe(documentId);
      expect(savedDoc.content).toEqual(content);
    });

    it('should use default values for missing metadata', async () => {
      const content = { ops: [] };
      
      const result = await documentService.saveDocument(null, content);
      
      expect(result.title).toBe('Untitled Document');
      expect(result.metadata.author).toBe('Unknown');
      expect(result.metadata.templateId).toBeNull();
    });

    it('should update modifiedAt timestamp on save', async () => {
      const documentId = 'test-doc-789';
      const content = { ops: [{ insert: 'Original' }] };
      
      const firstSave = await documentService.saveDocument(documentId, content);
      
      await new Promise(resolve => setTimeout(resolve, 10));
      
      const updatedContent = { ops: [{ insert: 'Updated' }] };
      const secondSave = await documentService.saveDocument(
        documentId,
        updatedContent,
        { createdAt: firstSave.metadata.createdAt }
      );
      
      expect(secondSave.metadata.createdAt).toBe(firstSave.metadata.createdAt);
      expect(secondSave.metadata.modifiedAt).not.toBe(firstSave.metadata.modifiedAt);
    });
  });

  describe('loadDocument', () => {
    it('should load an existing document', async () => {
      const documentId = 'load-test-1';
      const content = { ops: [{ insert: 'Load me' }] };
      const metadata = { title: 'Load Test', author: 'Tester' };
      
      await documentService.saveDocument(documentId, content, metadata);
      const loaded = await documentService.loadDocument(documentId);
      
      expect(loaded.id).toBe(documentId);
      expect(loaded.title).toBe('Load Test');
      expect(loaded.content).toEqual(content);
      expect(loaded.metadata.author).toBe('Tester');
    });

    it('should throw error when document does not exist', async () => {
      await expect(
        documentService.loadDocument('non-existent-id')
      ).rejects.toThrow('Document not found: non-existent-id');
    });

    it('should preserve all document properties', async () => {
      const documentId = 'preserve-test';
      const content = { ops: [{ insert: 'Test', attributes: { bold: true } }] };
      const metadata = {
        title: 'Preserve Test',
        author: 'Author',
        templateId: 'template-123'
      };
      
      await documentService.saveDocument(documentId, content, metadata);
      const loaded = await documentService.loadDocument(documentId);
      
      expect(loaded.content.ops[0].attributes).toEqual({ bold: true });
      expect(loaded.metadata.templateId).toBe('template-123');
    });
  });

  describe('listDocuments', () => {
    it('should return empty array when no documents exist', async () => {
      const documents = await documentService.listDocuments();
      expect(documents).toEqual([]);
    });

    it('should list all documents with metadata', async () => {
      await documentService.saveDocument('doc-1', { ops: [] }, { title: 'Doc 1' });
      await documentService.saveDocument('doc-2', { ops: [] }, { title: 'Doc 2' });
      await documentService.saveDocument('doc-3', { ops: [] }, { title: 'Doc 3' });
      
      const documents = await documentService.listDocuments();
      
      expect(documents).toHaveLength(3);
      expect(documents.map(d => d.title)).toContain('Doc 1');
      expect(documents.map(d => d.title)).toContain('Doc 2');
      expect(documents.map(d => d.title)).toContain('Doc 3');
    });

    it('should return only metadata, not full content', async () => {
      const largeContent = { ops: [{ insert: 'x'.repeat(10000) }] };
      await documentService.saveDocument('doc-large', largeContent, { title: 'Large Doc' });
      
      const documents = await documentService.listDocuments();
      
      expect(documents[0]).toHaveProperty('id');
      expect(documents[0]).toHaveProperty('title');
      expect(documents[0]).toHaveProperty('createdAt');
      expect(documents[0]).toHaveProperty('modifiedAt');
      expect(documents[0]).toHaveProperty('author');
      expect(documents[0]).not.toHaveProperty('content');
    });

    it('should handle corrupted files gracefully', async () => {
      await documentService.saveDocument('doc-good', { ops: [] }, { title: 'Good' });
      
      const corruptedPath = path.join(TEST_STORAGE_PATH, 'corrupted.json');
      await fs.writeFile(corruptedPath, 'invalid json{', 'utf8');
      
      const documents = await documentService.listDocuments();
      
      expect(documents).toHaveLength(1);
      expect(documents[0].title).toBe('Good');
    });
  });

  describe('deleteDocument', () => {
    it('should delete an existing document', async () => {
      const documentId = 'delete-test-1';
      await documentService.saveDocument(documentId, { ops: [] });
      
      const result = await documentService.deleteDocument(documentId);
      
      expect(result.success).toBe(true);
      expect(result.id).toBe(documentId);
      
      await expect(
        documentService.loadDocument(documentId)
      ).rejects.toThrow('Document not found');
    });

    it('should throw error when deleting non-existent document', async () => {
      await expect(
        documentService.deleteDocument('non-existent')
      ).rejects.toThrow('Document not found: non-existent');
    });

    it('should remove file from file system', async () => {
      const documentId = 'delete-test-2';
      await documentService.saveDocument(documentId, { ops: [] });
      
      const filePath = path.join(TEST_STORAGE_PATH, `${documentId}.json`);
      let fileExists = true;
      
      try {
        await fs.access(filePath);
      } catch {
        fileExists = false;
      }
      expect(fileExists).toBe(true);
      
      await documentService.deleteDocument(documentId);
      
      fileExists = true;
      try {
        await fs.access(filePath);
      } catch {
        fileExists = false;
      }
      expect(fileExists).toBe(false);
    });
  });
});
