const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class DocumentService {
  constructor(storagePath = './data/documents') {
    this.storagePath = storagePath;
  }

  async initialize() {
    try {
      await fs.mkdir(this.storagePath, { recursive: true });
    } catch (error) {
      throw new Error(`Failed to initialize document storage: ${error.message}`);
    }
  }

  async saveDocument(id, content, metadata = {}) {
    try {
      const documentId = id || uuidv4();
      const timestamp = new Date().toISOString();
      
      const document = {
        id: documentId,
        title: metadata.title || 'Untitled Document',
        content: content,
        metadata: {
          createdAt: metadata.createdAt || timestamp,
          modifiedAt: timestamp,
          author: metadata.author || 'Unknown',
          templateId: metadata.templateId || null
        }
      };

      const filePath = path.join(this.storagePath, `${documentId}.json`);
      await fs.writeFile(filePath, JSON.stringify(document, null, 2), 'utf8');
      
      return document;
    } catch (error) {
      throw new Error(`Failed to save document: ${error.message}`);
    }
  }

  async loadDocument(id) {
    try {
      const filePath = path.join(this.storagePath, `${id}.json`);
      const fileContent = await fs.readFile(filePath, 'utf8');
      return JSON.parse(fileContent);
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new Error(`Document not found: ${id}`);
      }
      throw new Error(`Failed to load document: ${error.message}`);
    }
  }

  async listDocuments() {
    try {
      await this.initialize();
      const files = await fs.readdir(this.storagePath);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      const documents = await Promise.all(
        jsonFiles.map(async (file) => {
          try {
            const filePath = path.join(this.storagePath, file);
            const fileContent = await fs.readFile(filePath, 'utf8');
            const document = JSON.parse(fileContent);
            
            return {
              id: document.id,
              title: document.title,
              createdAt: document.metadata.createdAt,
              modifiedAt: document.metadata.modifiedAt,
              author: document.metadata.author
            };
          } catch (error) {
            return null;
          }
        })
      );
      
      return documents.filter(doc => doc !== null);
    } catch (error) {
      throw new Error(`Failed to list documents: ${error.message}`);
    }
  }

  async deleteDocument(id) {
    try {
      const filePath = path.join(this.storagePath, `${id}.json`);
      await fs.unlink(filePath);
      return { success: true, id };
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new Error(`Document not found: ${id}`);
      }
      throw new Error(`Failed to delete document: ${error.message}`);
    }
  }
}

module.exports = DocumentService;
