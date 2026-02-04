# Smart Office LAN Deployment Guide

This guide provides step-by-step instructions for deploying Smart Office on a local area network (LAN) for multi-user access.

## Prerequisites

- Node.js 18 or higher installed on the server machine
- Server and client machines on the same local network
- Modern web browser on client machines (Chrome, Edge, or Firefox recommended)

## Server Setup

### Step 1: Prepare the Server Machine

1. **Choose a server machine** that will host the application
   - This can be any computer on your network
   - Recommended: A dedicated machine or one that stays powered on
   - Ensure it has adequate storage for documents

2. **Install Node.js** if not already installed
   - Download from: https://nodejs.org/
   - Verify installation: `node --version` (should show v18 or higher)

### Step 2: Install Smart Office

1. **Copy the Smart Office files** to the server machine
   - Extract or clone the project to a directory (e.g., `C:\smart-office` or `/opt/smart-office`)

2. **Open a terminal/command prompt** in the project directory

3. **Run the startup script:**

   **Windows:**
   ```bash
   start-server.bat
   ```

   **Linux/Mac:**
   ```bash
   chmod +x start-server.sh
   ./start-server.sh
   ```

   The script will automatically:
   - Install all required dependencies
   - Build the client application
   - Start the server
   - Display access URLs

### Step 3: Note the Network URLs

When the server starts, you'll see output like this:

```
===========================================
Smart Office Server Started Successfully
===========================================

Server Configuration:
  Port: 3000
  Host: 0.0.0.0
  Data Directory: D:\smart-office\data
  Documents Directory: D:\smart-office\data\documents
  Templates Directory: D:\smart-office\data\templates
  CORS Origin: *

Access URLs:
  Local:   http://localhost:3000

  Network (LAN):
    http://192.168.1.100:3000

  Share these URLs with other devices on your network!

===========================================
```

**Important:** Note the Network (LAN) URL(s) - these are what client machines will use to access the application.

## Configuration (Optional)

### Custom Port or Settings

If you need to customize the server configuration:

1. **Copy the example environment file:**
   ```bash
   cp .env.example .env
   ```

2. **Edit `.env` file** with your preferred settings:
   ```
   PORT=3000              # Change to use a different port
   HOST=0.0.0.0          # Keep as 0.0.0.0 for LAN access
   DATA_DIR=./data       # Change to use a different storage location
   CORS_ORIGIN=*         # Restrict to specific IPs if needed
   ```

3. **Restart the server** for changes to take effect

### Firewall Configuration

If client machines cannot connect, you may need to allow incoming connections through the firewall:

**Windows Firewall:**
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

## Client Setup

### Connecting from Client Machines

1. **Ensure the client machine is on the same network** as the server

2. **Open a web browser** (Chrome, Edge, or Firefox recommended)

3. **Navigate to the server's LAN URL:**
   ```
   http://<server-ip>:3000
   ```
   Example: `http://192.168.1.100:3000`

4. **Bookmark the URL** for easy access in the future

### Testing the Connection

1. **Create a test document:**
   - Click "New Document"
   - Type some text
   - The document should auto-save

2. **Verify from another client:**
   - Connect from a different machine
   - The document should appear in the document list

## Network Requirements

### Same Network
- Server and all clients must be on the same local network (LAN)
- They should be able to ping each other
- No internet connection is required

### Static IP (Recommended)
For consistent access, configure the server machine with a static IP address or DHCP reservation:

**Windows:**
1. Open Network Settings
2. Change adapter options
3. Right-click your network adapter → Properties
4. Select "Internet Protocol Version 4 (TCP/IPv4)" → Properties
5. Select "Use the following IP address"
6. Enter IP address, subnet mask, and gateway

**Linux:**
Edit `/etc/network/interfaces` or use NetworkManager depending on your distribution.

## Troubleshooting

### Cannot Connect from Client Machines

**Problem:** Browser shows "Cannot connect" or "Connection refused"

**Solutions:**
1. Verify the server is running (check the console window)
2. Verify you're using the correct IP address and port
3. Check firewall settings on the server
4. Ensure server and client are on the same network
5. Try pinging the server from the client: `ping <server-ip>`
6. Verify HOST is set to `0.0.0.0` in `.env` (not `localhost`)

### Server Won't Start

**Problem:** Error when running the startup script

**Solutions:**
1. Check if the port is already in use:
   - Windows: `netstat -ano | findstr :3000`
   - Linux: `netstat -tulpn | grep :3000`
2. Verify Node.js is installed: `node --version`
3. Try a different port in `.env`
4. Check for error messages in the console

### Documents Not Saving

**Problem:** Changes are not persisted

**Solutions:**
1. Check file system permissions for the data directory
2. Verify DATA_DIR path in `.env` is writable
3. Check server console for error messages
4. Ensure sufficient disk space

### Slow Performance

**Problem:** Application is slow or unresponsive

**Solutions:**
1. Check server machine resources (CPU, memory, disk)
2. Reduce number of concurrent users
3. Use a more powerful server machine
4. Check network bandwidth

### Voice Input Not Working

**Problem:** Voice dictation doesn't work

**Solutions:**
1. Voice input requires a compatible browser (Chrome or Edge recommended)
2. Grant microphone permissions when prompted
3. Check browser console for errors
4. Voice recognition may require initial internet connection for some browsers

## Best Practices

### Server Management

1. **Keep the server running:** Don't close the terminal/command prompt window
2. **Use a dedicated machine:** For production use, dedicate a machine as the server
3. **Regular backups:** Backup the `data/` directory regularly
4. **Monitor disk space:** Ensure adequate storage for documents

### User Guidelines

1. **Bookmark the URL:** Have users bookmark the server URL for easy access
2. **Document naming:** Use descriptive names for documents
3. **Regular saves:** Although auto-save is enabled, manually save important work
4. **Browser compatibility:** Use Chrome, Edge, or Firefox for best experience

### Security Considerations

1. **Network isolation:** Keep the server on a trusted network
2. **Physical security:** Secure the server machine physically
3. **Access control:** Consider network-level access controls if needed
4. **Data backup:** Implement regular backup procedures

## Maintenance

### Updating Smart Office

1. Stop the server (Ctrl+C in the terminal)
2. Replace the application files with the new version
3. Run the startup script again

### Backing Up Data

The `data/` directory contains all documents and templates:

```bash
# Windows
xcopy /E /I data data-backup-%date%

# Linux/Mac
cp -r data data-backup-$(date +%Y%m%d)
```

### Viewing Logs

Server logs are displayed in the console window. To save logs to a file:

**Windows:**
```bash
node server.js > server.log 2>&1
```

**Linux/Mac:**
```bash
node server.js > server.log 2>&1 &
```

## Support

For issues or questions:
1. Check this guide's troubleshooting section
2. Review the main README.md file
3. Check the server console for error messages
4. Verify network connectivity between server and clients

## Quick Reference

### Server Commands

```bash
# Start server (Windows)
start-server.bat

# Start server (Linux/Mac)
./start-server.sh

# Stop server
Ctrl+C in the terminal window

# Test configuration
node test-config.js
```

### Important Files

- `.env` - Server configuration
- `data/documents/` - Saved documents
- `data/templates/` - Document templates
- `server.log` - Server logs (if redirected)

### Default Settings

- Port: 3000
- Host: 0.0.0.0 (all network interfaces)
- CORS: Allow all origins
- Storage: `./data/` directory
