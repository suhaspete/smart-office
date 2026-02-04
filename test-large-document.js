/**
 * Script to test performance with large documents (50+ pages)
 * This creates a large document with multiple pages of content
 */

const axios = require('axios');

const API_BASE_URL = 'http://localhost:3000/api';

// Generate a large Quill Delta content (approximately 50 pages)
function generateLargeContent() {
  const ops = [];
  
  // Add title
  ops.push({ insert: 'Large Document Performance Test\n', attributes: { header: 1 } });
  ops.push({ insert: '\n' });
  
  // Generate 50 pages worth of content
  // Assuming ~500 words per page, ~3000 characters per page
  const pagesCount = 50;
  const wordsPerPage = 500;
  
  for (let page = 1; page <= pagesCount; page++) {
    // Page header
    ops.push({ insert: `Page ${page}\n`, attributes: { header: 2 } });
    ops.push({ insert: '\n' });
    
    // Generate paragraphs for this page
    const paragraphsPerPage = 5;
    for (let para = 1; para <= paragraphsPerPage; para++) {
      // Generate paragraph text
      const wordsInParagraph = Math.floor(wordsPerPage / paragraphsPerPage);
      const paragraphText = generateParagraph(wordsInParagraph);
      
      ops.push({ insert: paragraphText });
      ops.push({ insert: '\n\n' });
    }
    
    // Add a table every 10 pages
    if (page % 10 === 0) {
      ops.push({ insert: '\n' });
      ops.push({ insert: `Table ${page / 10}: Sample Data\n`, attributes: { bold: true } });
      
      // Simple table representation
      for (let row = 0; row < 5; row++) {
        ops.push({ insert: `Row ${row + 1}\tColumn A\tColumn B\tColumn C\n` });
      }
      ops.push({ insert: '\n' });
    }
  }
  
  return { ops };
}

function generateParagraph(wordCount) {
  const words = [
    'lorem', 'ipsum', 'dolor', 'sit', 'amet', 'consectetur', 'adipiscing', 'elit',
    'sed', 'do', 'eiusmod', 'tempor', 'incididunt', 'ut', 'labore', 'et', 'dolore',
    'magna', 'aliqua', 'enim', 'ad', 'minim', 'veniam', 'quis', 'nostrud',
    'exercitation', 'ullamco', 'laboris', 'nisi', 'aliquip', 'ex', 'ea', 'commodo',
    'consequat', 'duis', 'aute', 'irure', 'in', 'reprehenderit', 'voluptate',
    'velit', 'esse', 'cillum', 'fugiat', 'nulla', 'pariatur', 'excepteur', 'sint',
    'occaecat', 'cupidatat', 'non', 'proident', 'sunt', 'culpa', 'qui', 'officia',
    'deserunt', 'mollit', 'anim', 'id', 'est', 'laborum'
  ];
  
  const paragraph = [];
  for (let i = 0; i < wordCount; i++) {
    paragraph.push(words[Math.floor(Math.random() * words.length)]);
  }
  
  // Capitalize first letter
  let text = paragraph.join(' ');
  text = text.charAt(0).toUpperCase() + text.slice(1);
  
  // Add period at the end
  text += '.';
  
  return text;
}

async function createLargeDocument() {
  try {
    console.log('Generating large document content...');
    const content = generateLargeContent();
    
    console.log(`Generated content with ${content.ops.length} operations`);
    console.log('Creating document via API...');
    
    const startTime = Date.now();
    
    const response = await axios.post(`${API_BASE_URL}/documents`, {
      content: content,
      metadata: {
        title: 'Large Document Performance Test (50 pages)',
        createdAt: new Date().toISOString(),
        modifiedAt: new Date().toISOString(),
      }
    });
    
    const endTime = Date.now();
    const duration = endTime - startTime;
    
    console.log('\n✓ Document created successfully!');
    console.log(`  Document ID: ${response.data.id}`);
    console.log(`  Creation time: ${duration}ms`);
    console.log(`  Content size: ${JSON.stringify(content).length} bytes`);
    console.log(`\nYou can now test loading and editing this document in the browser.`);
    console.log(`URL: http://localhost:3000/editor/${response.data.id}`);
    
  } catch (error) {
    console.error('Error creating large document:', error.message);
    if (error.response) {
      console.error('Response:', error.response.data);
    }
  }
}

// Run the test
console.log('Large Document Performance Test');
console.log('================================\n');
createLargeDocument();
