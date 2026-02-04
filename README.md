# Smart Office POC

Offline browser-based document creation and editing system designed for secure or offline environments.

## Quick Start

### Windows

```bash
start-server.bat
```

### Linux/Mac

```bash
chmod +x start-server.sh
./start-server.sh
```

The startup script will automatically:

1. Install dependencies if needed
2. Build the client application if needed
3. Start the server
4. Display access URLs for local and LAN connections

## Manual Installation

```bash
npm install
cd client && npm install
```

## Configuration

The server can be configured using environment variables. Copy `.env.example` to `.env` and modify as needed:

```bash
# Server Configuration
PORT=3000              # Port the server listens on
HOST=0.0.0.0          # Host address (0.0.0.0 allows LAN access)

# Storage Configuration
DATA_DIR=./data                    # Base directory for data storage
DOCUMENTS_DIR=./data/documents     # Directory for saved documents
TEMPLATES_DIR=./data/templates     # Directory for templates

# CORS Configuration
CORS_ORIGIN=*         # Allowed origins (* for all, or comma-separated list)

# Environment
NODE_ENV=production
```

### Configuration Options

- **PORT**: The port number the server listens on (default: 3000)
- **HOST**: The host address. Use `0.0.0.0` to allow LAN access, or `localhost` for local-only access
- **DATA_DIR**: Base directory for all data storage
- **DOCUMENTS_DIR**: Directory where documents are saved
- **TEMPLATES_DIR**: Directory where templates are stored
- **CORS_ORIGIN**: CORS configuration. Use `*` to allow all origins, or specify comma-separated URLs like `http://192.168.1.100:3000,http://192.168.1.101:3000`

## Development

### Start Backend Server

```bash
npm start
```

The server will start on the configured port (default: 3000) and display access URLs.

### Start Frontend Development Server

```bash
cd client
npm run dev
```

The frontend dev server will start on port 5173 with API proxy configured.

### Build Frontend for Production

```bash
npm run build:client
```

This builds the React app to `client/build/` which is served by the Express server.

## LAN Deployment

### Server Setup

1. **Install Node.js 18+** on the server machine
2. **Clone or copy** the project to the server
3. **Configure environment** (optional):
   ```bash
   cp .env.example .env
   # Edit .env with your preferred settings
   ```
4. **Run the startup script**:
   - Windows: `start-server.bat`
   - Linux/Mac: `./start-server.sh`

5. **Note the Network URLs** displayed in the console output

### Client Access

From any device on the same network:

1. Open a modern web browser (Chrome, Edge, or Firefox)
2. Navigate to one of the network URLs displayed by the server:
   ```
   http://<server-ip>:3000
   ```
   Example: `http://192.168.1.100:3000`

### Firewall Configuration

If clients cannot connect, ensure the server's firewall allows incoming connections on the configured port:

**Windows:**

```bash
netsh advfirewall firewall add rule name="Smart Office" dir=in action=allow protocol=TCP localport=3000
```

**Linux (ufw):**

```bash
sudo ufw allow 3000/tcp
```

**Linux (firewalld):**

```bash
sudo firewall-cmd --permanent --add-port=3000/tcp
sudo firewall-cmd --reload
```

### Network Requirements

- Server and clients must be on the same local network (LAN)
- No internet connection required
- Server machine must have a static IP or DHCP reservation (recommended)

## Testing LAN Connectivity

### From the Server Machine

1. Start the server using the startup script
2. Note the network IP addresses displayed
3. Open a browser and test: `http://localhost:3000`

### From Client Machines

1. Ensure you're on the same network as the server
2. Open a browser and navigate to: `http://<server-ip>:3000`
3. You should see the Smart Office editor interface
4. Test creating and saving a document

### Troubleshooting

For detailed troubleshooting information, see **[TROUBLESHOOTING.md](TROUBLESHOOTING.md)**.

#### Quick Solutions

##### Cannot Connect from Client Machines

**Symptoms:** Browser shows "Cannot connect", "Connection refused", or "ERR_CONNECTION_REFUSED"

**Solutions:**

1. Verify the server is running (check the console window)
2. Confirm you're using the correct IP address and port
3. Check firewall settings on the server machine
4. Ensure server and client are on the same network
5. Try pinging the server from the client: `ping <server-ip>`
6. Verify HOST is set to `0.0.0.0` in `.env` (not `localhost` or `127.0.0.1`)
7. Restart the server after making configuration changes

#### Server Won't Start

**Symptoms:** Error messages when running startup script, or server exits immediately

**Solutions:**

1. Check if the port is already in use:
   - Windows: `netstat -ano | findstr :3000`
   - Linux/Mac: `netstat -tulpn | grep :3000`
2. Verify Node.js is installed and correct version: `node --version` (should be 18+)
3. Check for error messages in the console output
4. Try a different port in `.env` (e.g., PORT=3001)
5. Ensure all dependencies are installed: `npm install`
6. Check disk space is available
7. Verify file permissions on the project directory

#### Documents Not Saving

**Symptoms:** Changes are lost, "Save failed" errors, or auto-save indicator shows error

**Solutions:**

1. Check file system permissions for the data directory
2. Verify DATA_DIR path in `.env` is writable
3. Check server console for error messages
4. Ensure sufficient disk space is available
5. Verify the documents directory exists and is accessible
6. Check network connection between client and server
7. Try manually saving with Ctrl+S

#### Voice Input Not Working

**Symptoms:** Microphone button doesn't work, no text appears, or permission errors

**Solutions:**

1. Use Chrome or Edge browser (best support for voice recognition)
2. Grant microphone permissions when prompted by the browser
3. Check browser settings to ensure microphone access is allowed
4. Verify your microphone is working (test in other applications)
5. Try refreshing the page and granting permissions again
6. Check browser console for error messages (F12 → Console tab)
7. Note: Some browsers may require initial internet connection to download speech recognition engine

#### Slow Performance

**Symptoms:** Slow loading, laggy typing, or delayed auto-save

**Solutions:**

1. Check server machine resources (CPU, memory, disk usage)
2. Reduce number of concurrent users
3. Use a more powerful server machine
4. Check network bandwidth and latency
5. Optimize large documents (split into smaller documents)
6. Clear browser cache and reload
7. Close unnecessary browser tabs and applications

#### Page Not Loading / Blank Screen

**Symptoms:** Browser shows blank page or "Client not built yet" message

**Solutions:**

1. Build the client application: `npm run build:client`
2. Verify the `client/build` directory exists and contains files
3. Clear browser cache and hard reload (Ctrl+Shift+R)
4. Check server console for errors
5. Try accessing from a different browser
6. Verify the startup script completed successfully

#### Template Not Appearing

**Symptoms:** Templates list is empty or specific template is missing

**Solutions:**

1. Check the `data/templates` directory exists
2. Verify template files are valid JSON
3. Restart the server to reinitialize default templates
4. Check server console for template loading errors
5. Verify file permissions on the templates directory

#### Network Discovery Issues

**Symptoms:** Can't find the server IP address or network URLs not displayed

**Solutions:**

1. Check server console output for displayed network URLs
2. Find server IP manually:
   - Windows: `ipconfig` (look for IPv4 Address)
   - Linux/Mac: `ifconfig` or `ip addr` (look for inet address)
3. Ensure server machine has a network connection
4. Use `hostname -I` on Linux to get all IP addresses
5. Check if multiple network adapters are present (use the correct one)

#### CORS Errors

**Symptoms:** Browser console shows CORS policy errors

**Solutions:**

1. Verify CORS_ORIGIN in `.env` is set to `*` or includes the client URL
2. Restart the server after changing CORS settings
3. Clear browser cache
4. Check that requests are going to the correct server URL
5. Ensure the client is accessing via the same protocol (http)

#### Port Already in Use

**Symptoms:** Error message "EADDRINUSE" or "Port 3000 is already in use"

**Solutions:**

1. Find and stop the process using the port:
   - Windows: `netstat -ano | findstr :3000` then `taskkill /PID <pid> /F`
   - Linux/Mac: `lsof -ti:3000 | xargs kill -9`
2. Change to a different port in `.env` (e.g., PORT=3001)
3. Restart your computer if the process can't be stopped
4. Check if another instance of the server is already running

## Production Deployment

1. Build the client: `npm run build:client`
2. Configure environment variables in `.env`
3. Start the server: `npm start` or use the startup script
4. Access at the displayed network URLs

## Project Structure

```
smart-office-poc/
├── server.js              # Express server entry point
├── .env                   # Environment configuration (not in git)
├── .env.example           # Example environment configuration
├── start-server.bat       # Windows startup script
├── start-server.sh        # Linux/Mac startup script
├── data/                  # Document and template storage
│   ├── documents/         # Saved documents
│   └── templates/         # Document templates
├── server/                # Server-side code
│   ├── services/          # Business logic
│   ├── routes/            # API routes
│   └── middleware/        # Express middleware
└── client/                # React frontend application
    ├── src/
    │   ├── api/           # API client modules
    │   ├── components/    # React components
    │   ├── pages/         # Page components
    │   └── App.jsx        # Main app with routing
    └── build/             # Production build output
```

## System Requirements

### Server Machine

- **Operating System**: Windows 10/11, macOS 10.15+, or Linux (Ubuntu 20.04+, CentOS 8+, etc.)
- **Node.js**: Version 18.0.0 or higher
- **RAM**: Minimum 512 MB, recommended 1 GB or more
- **Storage**: Minimum 100 MB for application, plus storage for documents
- **Network**: Ethernet or Wi-Fi connection to LAN

### Client Machines

- **Operating System**: Any OS with a modern web browser
- **Browser**:
  - Google Chrome 90+ (recommended for voice input)
  - Microsoft Edge 90+ (recommended for voice input)
  - Mozilla Firefox 88+
  - Safari 14+ (limited voice input support)
- **RAM**: Minimum 2 GB
- **Network**: Connection to the same LAN as the server
- **Microphone**: Required for voice input feature (optional)

### Network Requirements

- All devices must be on the same Local Area Network (LAN)
- No internet connection required for operation
- Recommended: Static IP or DHCP reservation for the server
- Firewall must allow incoming connections on the configured port (default: 3000)

## Features

- Rich text editing with formatting (bold, italic, underline, headings)
- Table support
- Voice input (browser-dependent)
- Document templates
- Auto-save functionality
- Offline operation (no internet required)
- Multi-user access over LAN

## Documentation

- **[README](README.md)** - This file, general overview and setup
- **[API Documentation](API_DOCUMENTATION.md)** - Complete REST API reference with examples
- **[Quick Start Guide](QUICK_START.md)** - Simple guide for users and administrators
- **[LAN Deployment Guide](LAN_DEPLOYMENT_GUIDE.md)** - Detailed deployment instructions
- **[Troubleshooting Guide](TROUBLESHOOTING.md)** - Comprehensive troubleshooting solutions

## Additional Resources

### For Developers

- API endpoints documentation: See [API_DOCUMENTATION.md](API_DOCUMENTATION.md)
- Project structure: See "Project Structure" section above
- Testing: Run `npm test` for backend tests, `cd client && npm test` for frontend tests

### For Administrators

- Configuration options: See "Configuration" section above
- Firewall setup: See "Firewall Configuration" in LAN Deployment section
- Troubleshooting: See [TROUBLESHOOTING.md](TROUBLESHOOTING.md)
- Backup procedures: See [LAN_DEPLOYMENT_GUIDE.md](LAN_DEPLOYMENT_GUIDE.md#maintenance)

### For Users

- Getting started: See [QUICK_START.md](QUICK_START.md)
- Using voice input: See "Voice Input" section in Quick Start Guide
- Using templates: See "Using Templates" section in Quick Start Guide
