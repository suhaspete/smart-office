const TemplateService = require('./TemplateService');

/**
 * Default templates in Quill Delta format
 * These templates are created on server initialization if they don't exist
 */

const businessLetterTemplate = {
  id: 'business-letter',
  name: 'Business Letter',
  description: 'Professional business letter with sender address, date, recipient block, and subject line',
  category: 'letter',
  content: {
    ops: [
      { insert: 'Your Name\n', attributes: { align: 'right' } },
      { insert: 'Your Company\n', attributes: { align: 'right' } },
      { insert: 'Your Address\n', attributes: { align: 'right' } },
      { insert: 'City, State ZIP\n', attributes: { align: 'right' } },
      { insert: '\n' },
      { insert: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + '\n\n' },
      { insert: 'Recipient Name\n' },
      { insert: 'Recipient Title\n' },
      { insert: 'Company Name\n' },
      { insert: 'Address\n' },
      { insert: 'City, State ZIP\n\n' },
      { insert: 'Subject: ', attributes: { bold: true } },
      { insert: '[Subject Line]\n\n' },
      { insert: 'Dear [Recipient Name],\n\n' },
      { insert: '[Opening paragraph - State the purpose of your letter]\n\n' },
      { insert: '[Body paragraph - Provide details and supporting information]\n\n' },
      { insert: '[Closing paragraph - Summarize and state next steps or call to action]\n\n' },
      { insert: 'Sincerely,\n\n\n' },
      { insert: 'Your Name\n' },
      { insert: 'Your Title\n' }
    ]
  }
};

const memoTemplate = {
  id: 'memo',
  name: 'Memo',
  description: 'Standard memorandum with header fields (TO, FROM, DATE, RE)',
  category: 'memo',
  content: {
    ops: [
      { insert: 'MEMORANDUM\n', attributes: { bold: true, header: 1 } },
      { insert: '\n' },
      { insert: 'TO: ', attributes: { bold: true } },
      { insert: '[Recipient Name/Department]\n' },
      { insert: 'FROM: ', attributes: { bold: true } },
      { insert: '[Your Name/Department]\n' },
      { insert: 'DATE: ', attributes: { bold: true } },
      { insert: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + '\n' },
      { insert: 'RE: ', attributes: { bold: true } },
      { insert: '[Subject]\n\n' },
      { insert: '─────────────────────────────────────────────\n\n' },
      { insert: 'Purpose\n', attributes: { bold: true, header: 2 } },
      { insert: '[State the purpose of this memo]\n\n' },
      { insert: 'Background\n', attributes: { bold: true, header: 2 } },
      { insert: '[Provide context and background information]\n\n' },
      { insert: 'Discussion\n', attributes: { bold: true, header: 2 } },
      { insert: '[Present main points, analysis, or findings]\n\n' },
      { insert: 'Action Items\n', attributes: { bold: true, header: 2 } },
      { insert: '[List specific actions required or recommendations]\n\n' },
      { insert: 'Conclusion\n', attributes: { bold: true, header: 2 } },
      { insert: '[Summarize key points and next steps]\n' }
    ]
  }
};

const reportTemplate = {
  id: 'report',
  name: 'Report',
  description: 'Formal report with title page and structured sections',
  category: 'report',
  content: {
    ops: [
      { insert: '\n\n\n' },
      { insert: '[REPORT TITLE]\n', attributes: { bold: true, header: 1, align: 'center' } },
      { insert: '\n' },
      { insert: '[Subtitle or Project Name]\n', attributes: { align: 'center' } },
      { insert: '\n\n' },
      { insert: 'Prepared by: [Your Name]\n', attributes: { align: 'center' } },
      { insert: 'Date: ' + new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) + '\n', attributes: { align: 'center' } },
      { insert: '\n\n\n' },
      { insert: '─────────────────────────────────────────────\n\n' },
      { insert: 'Executive Summary\n', attributes: { bold: true, header: 1 } },
      { insert: '[Provide a brief overview of the report\'s key findings and recommendations]\n\n' },
      { insert: '1. Introduction\n', attributes: { bold: true, header: 1 } },
      { insert: '1.1 Background\n', attributes: { bold: true, header: 2 } },
      { insert: '[Describe the context and background of the report]\n\n' },
      { insert: '1.2 Objectives\n', attributes: { bold: true, header: 2 } },
      { insert: '[State the objectives and scope of this report]\n\n' },
      { insert: '2. Methodology\n', attributes: { bold: true, header: 1 } },
      { insert: '[Describe the methods, approaches, or research conducted]\n\n' },
      { insert: '3. Findings\n', attributes: { bold: true, header: 1 } },
      { insert: '3.1 Key Finding 1\n', attributes: { bold: true, header: 2 } },
      { insert: '[Present first major finding with supporting details]\n\n' },
      { insert: '3.2 Key Finding 2\n', attributes: { bold: true, header: 2 } },
      { insert: '[Present second major finding with supporting details]\n\n' },
      { insert: '4. Analysis\n', attributes: { bold: true, header: 1 } },
      { insert: '[Analyze the findings and their implications]\n\n' },
      { insert: '5. Recommendations\n', attributes: { bold: true, header: 1 } },
      { insert: '[Provide specific recommendations based on the findings]\n\n' },
      { insert: '6. Conclusion\n', attributes: { bold: true, header: 1 } },
      { insert: '[Summarize the report and emphasize key takeaways]\n' }
    ]
  }
};

/**
 * Initialize default templates on server startup
 * Only creates templates if they don't already exist
 */
async function initializeDefaultTemplates() {
  const templateService = new TemplateService();
  
  try {
    await templateService.initialize();
    
    const templates = [businessLetterTemplate, memoTemplate, reportTemplate];
    
    for (const template of templates) {
      try {
        // Check if template already exists
        await templateService.loadTemplate(template.id);
        console.log(`Template "${template.name}" already exists, skipping...`);
      } catch (error) {
        // Template doesn't exist, create it
        if (error.message.includes('not found')) {
          await templateService.saveTemplate(
            template.id,
            template.content,
            {
              name: template.name,
              description: template.description,
              category: template.category,
              createdAt: new Date().toISOString()
            }
          );
          console.log(`Created default template: ${template.name}`);
        } else {
          console.error(`Error checking template ${template.name}:`, error.message);
        }
      }
    }
    
    console.log('Default templates initialization complete');
  } catch (error) {
    console.error('Failed to initialize default templates:', error.message);
  }
}

module.exports = { initializeDefaultTemplates };
