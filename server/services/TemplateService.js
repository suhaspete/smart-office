const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

class TemplateService {
  constructor(storagePath = './data/templates') {
    this.storagePath = storagePath;
  }

  async initialize() {
    try {
      await fs.mkdir(this.storagePath, { recursive: true });
    } catch (error) {
      throw new Error(`Failed to initialize template storage: ${error.message}`);
    }
  }

  async saveTemplate(id, content, metadata = {}) {
    try {
      const templateId = id || uuidv4();
      const timestamp = new Date().toISOString();
      
      const template = {
        id: templateId,
        name: metadata.name || 'Untitled Template',
        description: metadata.description || '',
        content: content,
        metadata: {
          createdAt: metadata.createdAt || timestamp,
          modifiedAt: timestamp,
          category: metadata.category || 'general'
        }
      };

      const filePath = path.join(this.storagePath, `${templateId}.json`);
      await fs.writeFile(filePath, JSON.stringify(template, null, 2), 'utf8');
      
      return template;
    } catch (error) {
      throw new Error(`Failed to save template: ${error.message}`);
    }
  }

  async loadTemplate(id) {
    try {
      const filePath = path.join(this.storagePath, `${id}.json`);
      const fileContent = await fs.readFile(filePath, 'utf8');
      return JSON.parse(fileContent);
    } catch (error) {
      if (error.code === 'ENOENT') {
        throw new Error(`Template not found: ${id}`);
      }
      throw new Error(`Failed to load template: ${error.message}`);
    }
  }

  async listTemplates() {
    try {
      await this.initialize();
      const files = await fs.readdir(this.storagePath);
      const jsonFiles = files.filter(file => file.endsWith('.json'));
      
      const templates = await Promise.all(
        jsonFiles.map(async (file) => {
          try {
            const filePath = path.join(this.storagePath, file);
            const fileContent = await fs.readFile(filePath, 'utf8');
            const template = JSON.parse(fileContent);
            
            return {
              id: template.id,
              name: template.name,
              description: template.description,
              category: template.metadata.category,
              createdAt: template.metadata.createdAt,
              modifiedAt: template.metadata.modifiedAt
            };
          } catch (error) {
            return null;
          }
        })
      );
      
      return templates.filter(tpl => tpl !== null);
    } catch (error) {
      throw new Error(`Failed to list templates: ${error.message}`);
    }
  }
}

module.exports = TemplateService;
