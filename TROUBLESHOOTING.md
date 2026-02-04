# Smart Office Troubleshooting Guide

This guide provides solutions to common issues you may encounter when using Smart Office.

## Table of Contents

- [Connection Issues](#connection-issues)
- [Server Issues](#server-issues)
- [Document Issues](#document-issues)
- [Voice Input Issues](#voice-input-issues)
- [Performance Issues](#performance-issues)
- [Browser Issues](#browser-issues)
- [Network Issues](#network-issues)
- [Configuration Issues](#configuration-issues)

---

## Connection Issues

### Cannot Connect from Client Machines

**Symptoms:**
- Browser shows "Cannot connect"
- "Connection refused" error
- "ERR_CONNECTION_REFUSED" message
- Page doesn't load

**Possible Causes:**
- Server is not running
- Wrong IP address or port
- Firewall blocking connections
- Server and client on different networks
- Server configured for localhost only

**Solutions:**

1. **Verify server is running**
   - Check the server console window is open and showing "Server Started Successfully"
   - Look for any error messages in the console

2. **Confirm correct URL**
   - Use the Network (LAN) URL shown in the server console
   - Format: `http://<server-ip>:3000`
   - Example: `http://192.168.1.100:3000`
   - Do NOT use `localhost` or `127.0.0.1` from client machines

3. **Check firewall settings**
   
   Windows:
   ```bash
   netsh advfirewall firewall add rule name="Smart Office" dir=in action=allow protocol=TCP localport=3000
   ```
   
   Linux (ufw):
   ```bash
   sudo ufw allow 3000/tcp
   ```
   
   Linux (firewalld):
   ```bash
   sudo firewall-cmd --permanent --add-port=3000/tcp
   sudo firewall-cmd --reload
   ```

4. **Verify same network**
   - Server and client must be on the same LAN
   - Check Wi-Fi network name or ethernet connection
   - Try pinging the server: `ping <server-ip>`

5. **Check HOST configuration**
   - Open `.env` file on the server
   - Ensure `HOST=0.0.0.0` (not `localhost` or `127.0.0.1`)
   - Restart server after changes

6. **Restart the server**
   - Stop the server (Ctrl+C)
   - Run the startup script again
   - Wait for "Server Started Successfully" message

---

## Server Issues

### Server Won't Start

**Symptoms:**
- Error messages when running startup script
- Server exits immediately
- "Cannot start server" message
- Console window closes immediately

**Possible Causes:**
- Port already in use
- Node.js not installed or wrong version
- Missing dependencies
- Insufficient permissions
- Disk space issues

**Solutions:**

1. **Check if port is in use**
   
   Windows:
   ```bash
   netstat -ano | findstr :3000
   ```
   If a process is using the port:
   ```bash
   taskkill /PID <pid> /F
   ```
   
   Linux/Mac:
   ```bash
   netstat -tulpn | grep :3000
   # Or kill the process:
   lsof -ti:3000 | xargs kill -9
   ```

2. **Verify Node.js installation**
   ```bash
   node --version
   ```
   Should show v18.0.0 or higher. If not, install from https://nodejs.org/

3. **Install dependencies**
   ```bash
   npm install
   cd client && npm install
   ```

4. **Try a different port**
   - Edit `.env` file
   - Change `PORT=3000` to `PORT=3001` (or another port)
   - Save and restart server

5. **Check disk space**
   - Ensure adequate free space on the drive
   - Minimum 100 MB recommended

6. **Check file permissions**
   - Ensure you have read/write permissions on the project directory
   - On Linux/Mac, you may need to adjust permissions:
     ```bash
     chmod -R 755 /path/to/smart-office
     ```

7. **Review error messages**
   - Read the error output carefully
   - Common errors and solutions:
     - `EADDRINUSE`: Port in use (see solution 1)
     - `EACCES`: Permission denied (see solution 6)
     - `MODULE_NOT_FOUND`: Missing dependencies (see solution 3)

### Server Crashes or Stops Unexpectedly

**Symptoms:**
- Server console closes
- "Server stopped" message
- Clients lose connection

**Solutions:**

1. **Check server logs**
   - Look for error messages before the crash
   - Common causes: Out of memory, disk full, unhandled errors

2. **Monitor resources**
   - Check CPU and memory usage
   - Ensure adequate resources available

3. **Restart the server**
   - Use the startup script
   - Monitor for recurring crashes

4. **Check for corrupted files**
   - Verify document and template files are valid JSON
   - Remove or fix corrupted files in `data/` directory

---

## Document Issues

### Documents Not Saving

**Symptoms:**
- Changes are lost after refresh
- "Save failed" error message
- Auto-save indicator shows error
- Red error notification

**Possible Causes:**
- Network connection lost
- Insufficient disk space
- File permission issues
- Server error
- Corrupted document

**Solutions:**

1. **Check network connection**
   - Verify client can reach server
   - Try accessing server URL in browser
   - Check for network interruptions

2. **Verify disk space**
   - Ensure server has adequate free space
   - Check `data/documents/` directory size

3. **Check file permissions**
   - Verify `data/documents/` directory is writable
   - On Linux/Mac:
     ```bash
     chmod -R 755 data/documents
     ```

4. **Check server console**
   - Look for error messages
   - Common errors:
     - `ENOSPC`: No space left on device
     - `EACCES`: Permission denied
     - `ENOENT`: Directory not found

5. **Try manual save**
   - Press Ctrl+S (or Cmd+S on Mac)
   - Check if error message provides details

6. **Verify DATA_DIR configuration**
   - Check `.env` file
   - Ensure `DATA_DIR` path exists and is writable
   - Restart server after changes

7. **Copy content as backup**
   - Select all text (Ctrl+A)
   - Copy to clipboard (Ctrl+C)
   - Save to a local file as backup

### Cannot Load Document

**Symptoms:**
- Document doesn't appear in list
- "Document not found" error
- Blank editor when opening document

**Solutions:**

1. **Refresh the page**
   - Press F5 or Ctrl+R
   - Check if document appears

2. **Check document exists**
   - Look in `data/documents/` directory on server
   - Verify the `.json` file exists

3. **Verify file format**
   - Open the document file in a text editor
   - Ensure it's valid JSON
   - Check for corruption

4. **Check server console**
   - Look for errors when loading documents
   - May indicate file system issues

5. **Restart the server**
   - Stop and start the server
   - Try loading the document again

### Document List Empty

**Symptoms:**
- No documents shown
- "No documents found" message
- Document list doesn't load

**Solutions:**

1. **Create a test document**
   - Click "New Document"
   - Type some text
   - Save and check if it appears

2. **Check documents directory**
   - Verify `data/documents/` exists
   - Check if any `.json` files are present

3. **Check server console**
   - Look for errors loading documents
   - May indicate permission or path issues

4. **Verify configuration**
   - Check `DOCUMENTS_DIR` in `.env`
   - Ensure path is correct

---

## Voice Input Issues

### Voice Input Not Working

**Symptoms:**
- Microphone button doesn't respond
- No text appears when speaking
- "Voice input not supported" message
- Permission denied errors

**Possible Causes:**
- Unsupported browser
- Microphone permissions not granted
- Microphone not working
- Browser security restrictions

**Solutions:**

1. **Use supported browser**
   - Chrome 90+ (recommended)
   - Edge 90+ (recommended)
   - Firefox 88+ (limited support)
   - Safari has limited support

2. **Grant microphone permissions**
   - Click the microphone icon
   - When prompted, click "Allow"
   - Check browser address bar for microphone icon
   - Click it to manage permissions

3. **Check browser settings**
   
   Chrome/Edge:
   - Go to Settings → Privacy and security → Site settings
   - Click "Microphone"
   - Ensure the site is allowed
   
   Firefox:
   - Click the lock icon in address bar
   - Check microphone permissions

4. **Test microphone**
   - Try microphone in another application
   - Check system sound settings
   - Ensure microphone is not muted

5. **Refresh the page**
   - Hard refresh: Ctrl+Shift+R
   - Grant permissions again when prompted

6. **Check browser console**
   - Press F12 to open developer tools
   - Go to Console tab
   - Look for error messages
   - Common errors:
     - `NotAllowedError`: Permission denied
     - `NotFoundError`: No microphone found
     - `NotSupportedError`: Browser doesn't support feature

7. **Try HTTPS (if available)**
   - Some browsers require HTTPS for microphone access
   - Note: Smart Office uses HTTP by default for LAN

### Voice Recognition Inaccurate

**Symptoms:**
- Wrong words transcribed
- Gibberish text
- Missing words

**Solutions:**

1. **Speak clearly**
   - Speak at normal pace
   - Enunciate words
   - Reduce background noise

2. **Check microphone quality**
   - Use a better microphone if available
   - Position microphone closer

3. **Use Chrome or Edge**
   - These browsers have better speech recognition
   - May require initial internet connection for engine download

4. **Check language settings**
   - Ensure browser language matches your speech
   - Check system language settings

---

## Performance Issues

### Slow Performance

**Symptoms:**
- Slow page loading
- Laggy typing
- Delayed auto-save
- Unresponsive interface

**Possible Causes:**
- Server resource constraints
- Network latency
- Large documents
- Too many concurrent users
- Browser issues

**Solutions:**

1. **Check server resources**
   
   Windows:
   - Open Task Manager (Ctrl+Shift+Esc)
   - Check CPU and memory usage
   
   Linux/Mac:
   - Run `top` or `htop`
   - Check node process usage

2. **Reduce concurrent users**
   - Limit number of simultaneous connections
   - Use a more powerful server machine

3. **Optimize documents**
   - Split large documents into smaller ones
   - Remove unnecessary formatting
   - Limit document size to reasonable length

4. **Check network**
   - Test network speed between client and server
   - Use wired connection if possible
   - Check for network congestion

5. **Clear browser cache**
   - Chrome/Edge: Ctrl+Shift+Delete
   - Select "Cached images and files"
   - Clear and reload

6. **Close unnecessary tabs**
   - Close other browser tabs
   - Close unused applications
   - Free up system resources

7. **Restart browser**
   - Close and reopen browser
   - Try a different browser

8. **Restart server**
   - Stop and start the server
   - May clear memory leaks

### High Memory Usage

**Symptoms:**
- Server using excessive RAM
- System slowdown
- Out of memory errors

**Solutions:**

1. **Restart the server**
   - Stop and start to clear memory

2. **Reduce document size**
   - Limit individual document size
   - Archive old documents

3. **Upgrade server hardware**
   - Add more RAM
   - Use a more powerful machine

---

## Browser Issues

### Page Not Loading / Blank Screen

**Symptoms:**
- Blank white page
- "Client not built yet" message
- Page doesn't render

**Possible Causes:**
- Client not built
- Build files missing
- Browser cache issues
- JavaScript errors

**Solutions:**

1. **Build the client**
   ```bash
   npm run build:client
   ```
   Wait for build to complete

2. **Verify build files**
   - Check `client/build/` directory exists
   - Should contain `index.html` and other files

3. **Clear browser cache**
   - Hard reload: Ctrl+Shift+R (Cmd+Shift+R on Mac)
   - Or clear cache: Ctrl+Shift+Delete

4. **Check browser console**
   - Press F12
   - Look for JavaScript errors
   - Red error messages indicate issues

5. **Try different browser**
   - Test in Chrome, Edge, or Firefox
   - Rules out browser-specific issues

6. **Verify startup script completed**
   - Check server console output
   - Should show "Server Started Successfully"

### JavaScript Errors

**Symptoms:**
- Features not working
- Console shows errors
- Broken functionality

**Solutions:**

1. **Clear cache and reload**
   - Ctrl+Shift+R
   - May fix cached JavaScript issues

2. **Check browser version**
   - Ensure browser is up to date
   - Update to latest version

3. **Disable browser extensions**
   - Try in incognito/private mode
   - Disable ad blockers or security extensions

4. **Rebuild client**
   ```bash
   npm run build:client
   ```

---

## Network Issues

### Network Discovery Issues

**Symptoms:**
- Can't find server IP address
- Network URLs not displayed
- Don't know how to connect

**Solutions:**

1. **Check server console**
   - Look for "Network (LAN)" section
   - URLs are displayed when server starts

2. **Find IP manually**
   
   Windows:
   ```bash
   ipconfig
   ```
   Look for "IPv4 Address" under your network adapter
   
   Linux/Mac:
   ```bash
   ifconfig
   # or
   ip addr
   # or
   hostname -I
   ```
   Look for inet address (usually 192.168.x.x or 10.x.x.x)

3. **Check network connection**
   - Ensure server is connected to network
   - Check Wi-Fi or ethernet connection

4. **Multiple network adapters**
   - If multiple IPs shown, use the one matching your LAN
   - Usually starts with 192.168 or 10.0

### CORS Errors

**Symptoms:**
- Browser console shows CORS policy errors
- "Access-Control-Allow-Origin" errors
- API requests failing

**Solutions:**

1. **Check CORS configuration**
   - Open `.env` file
   - Verify `CORS_ORIGIN=*`
   - Or add specific origins: `CORS_ORIGIN=http://192.168.1.100:3000,http://192.168.1.101:3000`

2. **Restart server**
   - Stop and start server after changing `.env`

3. **Clear browser cache**
   - Ctrl+Shift+Delete
   - Clear cached data

4. **Check request URL**
   - Ensure using correct server URL
   - Must match the URL in browser address bar

---

## Configuration Issues

### Port Already in Use

**Symptoms:**
- "EADDRINUSE" error
- "Port 3000 is already in use"
- Server won't start

**Solutions:**

1. **Find and stop the process**
   
   Windows:
   ```bash
   netstat -ano | findstr :3000
   taskkill /PID <pid> /F
   ```
   
   Linux/Mac:
   ```bash
   lsof -ti:3000 | xargs kill -9
   ```

2. **Use different port**
   - Edit `.env` file
   - Change `PORT=3000` to `PORT=3001`
   - Save and restart server

3. **Check for other instances**
   - Ensure no other Smart Office server is running
   - Check for node processes

4. **Restart computer**
   - If process can't be stopped
   - Last resort solution

### Environment Variables Not Working

**Symptoms:**
- Configuration changes not taking effect
- Server using default values
- Settings ignored

**Solutions:**

1. **Verify .env file exists**
   - Check project root directory
   - Copy from `.env.example` if missing:
     ```bash
     cp .env.example .env
     ```

2. **Check file format**
   - No spaces around `=`
   - Correct format: `PORT=3000`
   - Incorrect: `PORT = 3000`

3. **Restart server**
   - Changes require server restart
   - Stop (Ctrl+C) and start again

4. **Check for typos**
   - Variable names are case-sensitive
   - Must match exactly: `PORT`, `HOST`, etc.

5. **Test configuration**
   ```bash
   npm run test:config
   ```

---

## Template Issues

### Templates Not Appearing

**Symptoms:**
- Template list is empty
- Specific template missing
- "No templates found"

**Solutions:**

1. **Check templates directory**
   - Verify `data/templates/` exists
   - Should contain `.json` files

2. **Restart server**
   - Default templates are created on startup
   - Stop and start server

3. **Verify file format**
   - Template files must be valid JSON
   - Check for syntax errors

4. **Check server console**
   - Look for template loading errors
   - May indicate file issues

5. **Check permissions**
   - Ensure `data/templates/` is readable
   - On Linux/Mac:
     ```bash
     chmod -R 755 data/templates
     ```

### Cannot Save Template

**Symptoms:**
- "Save template failed" error
- Template doesn't appear in list

**Solutions:**

1. **Check disk space**
   - Ensure adequate free space

2. **Verify permissions**
   - `data/templates/` must be writable

3. **Check server console**
   - Look for error messages

4. **Try different name**
   - Avoid special characters
   - Use alphanumeric names

---

## Getting More Help

If you've tried the solutions above and still have issues:

1. **Check server console logs**
   - Error messages provide valuable clues
   - Note the exact error message

2. **Review documentation**
   - [README.md](README.md) - General setup
   - [LAN_DEPLOYMENT_GUIDE.md](LAN_DEPLOYMENT_GUIDE.md) - Deployment details
   - [API_DOCUMENTATION.md](API_DOCUMENTATION.md) - API reference

3. **Check system requirements**
   - Verify Node.js version: `node --version`
   - Ensure browser is supported
   - Check network configuration

4. **Test with minimal setup**
   - Use default configuration
   - Test on same machine first
   - Add complexity gradually

5. **Gather information**
   - Operating system and version
   - Node.js version
   - Browser and version
   - Exact error messages
   - Steps to reproduce

---

## Quick Reference

### Common Commands

```bash
# Check Node.js version
node --version

# Install dependencies
npm install

# Build client
npm run build:client

# Start server
npm start

# Test configuration
npm run test:config

# Find process using port (Windows)
netstat -ano | findstr :3000

# Find process using port (Linux/Mac)
lsof -ti:3000

# Kill process (Windows)
taskkill /PID <pid> /F

# Kill process (Linux/Mac)
kill -9 <pid>

# Find IP address (Windows)
ipconfig

# Find IP address (Linux/Mac)
ifconfig
hostname -I
```

### Important Files

- `.env` - Server configuration
- `data/documents/` - Saved documents
- `data/templates/` - Document templates
- `client/build/` - Built frontend files
- `server.js` - Server entry point

### Default Settings

- Port: 3000
- Host: 0.0.0.0
- CORS: Allow all origins (*)
- Data directory: ./data

### Browser Shortcuts

- Hard reload: Ctrl+Shift+R (Cmd+Shift+R on Mac)
- Developer tools: F12
- Clear cache: Ctrl+Shift+Delete
- Save document: Ctrl+S (Cmd+S on Mac)
