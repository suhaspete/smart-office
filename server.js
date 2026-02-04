// Load environment variables
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const compression = require('compression');
const path = require('path');
const fs = require('fs');
const os = require('os');

const app = express();

// Configuration from environment variables
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const DATA_DIR = process.env.DATA_DIR || './data';
const DOCUMENTS_DIR = process.env.DOCUMENTS_DIR || path.join(DATA_DIR, 'documents');
const TEMPLATES_DIR = process.env.TEMPLATES_DIR || path.join(DATA_DIR, 'templates');
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

// Configure CORS for LAN access
const corsOptions = {
  origin: CORS_ORIGIN === '*' ? '*' : CORS_ORIGIN.split(',').map(o => o.trim()),
  credentials: true,
  optionsSuccessStatus: 200
};

// Middleware
app.use(compression()); // Enable gzip compression for all responses
app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'client', 'build')));

// Create data directories if they don't exist
const dataDir = path.resolve(DATA_DIR);
const documentsDir = path.resolve(DOCUMENTS_DIR);
const templatesDir = path.resolve(TEMPLATES_DIR);

[dataDir, documentsDir, templatesDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Import routes and middleware
const documentRoutes = require('./server/routes/documents');
const templateRoutes = require('./server/routes/templates');
const errorHandler = require('./server/middleware/errorHandler');
const { initializeDefaultTemplates } = require('./server/services/defaultTemplates');

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Smart Office server is running' });
});

// API routes
app.use('/api/documents', documentRoutes);
app.use('/api/templates', templateRoutes);

// Error handling middleware (must be after all routes)
app.use(errorHandler);

// Serve React app for all other routes
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'client', 'build', 'index.html');
  if (fs.existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(200).send('Smart Office Server - Client not built yet');
  }
});

// Helper function to get local IP addresses
function getLocalIPAddresses() {
  const interfaces = os.networkInterfaces();
  const addresses = [];
  
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      // Skip internal and non-IPv4 addresses
      if (iface.family === 'IPv4' && !iface.internal) {
        addresses.push(iface.address);
      }
    }
  }
  
  return addresses;
}

// Start server
app.listen(PORT, HOST, async () => {
  console.log('\n===========================================');
  console.log('Smart Office Server Started Successfully');
  console.log('===========================================\n');
  
  console.log('Server Configuration:');
  console.log(`  Port: ${PORT}`);
  console.log(`  Host: ${HOST}`);
  console.log(`  Data Directory: ${dataDir}`);
  console.log(`  Documents Directory: ${documentsDir}`);
  console.log(`  Templates Directory: ${templatesDir}`);
  console.log(`  CORS Origin: ${CORS_ORIGIN}\n`);
  
  console.log('Access URLs:');
  console.log(`  Local:   http://localhost:${PORT}`);
  
  const localIPs = getLocalIPAddresses();
  if (localIPs.length > 0) {
    console.log('\n  Network (LAN):');
    localIPs.forEach(ip => {
      console.log(`    http://${ip}:${PORT}`);
    });
    console.log('\n  Share these URLs with other devices on your network!');
  }
  
  console.log('\n===========================================\n');
  
  // Initialize default templates
  await initializeDefaultTemplates();
});
