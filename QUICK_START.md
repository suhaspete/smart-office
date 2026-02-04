# Smart Office - Quick Start Guide

## For Server Administrator

### First Time Setup

1. **Install Node.js 18+** (if not already installed)
   - Download: https://nodejs.org/

2. **Start the server:**
   - Windows: Double-click `start-server.bat`
   - Linux/Mac: Run `./start-server.sh` in terminal

3. **Note the Network URLs** shown in the console

4. **Share the LAN URL** with users (e.g., `http://192.168.1.100:3000`)

### Daily Operation

- **Start Server:** Run the startup script
- **Stop Server:** Press Ctrl+C in the console window
- **Keep Running:** Don't close the console window

## For Users

### Accessing Smart Office

1. Open your web browser (Chrome, Edge, or Firefox)
2. Go to: `http://<server-ip>:3000`
   - Example: `http://192.168.1.100:3000`
3. Bookmark this URL for easy access

### Creating Documents

1. Click **"New Document"**
2. Start typing or use voice input
3. Documents auto-save automatically
4. Use the toolbar for formatting

### Using Templates

1. Click **"New from Template"**
2. Select a template
3. Edit the pre-filled content
4. Save as a new document

### Voice Input

1. Click the microphone icon
2. Allow microphone access when prompted
3. Speak clearly
4. Text appears in the document
5. Click again to stop recording

## Troubleshooting

### Can't Connect to Server

- Check you're on the same network as the server
- Verify the server is running (check console)
- Try the URL again
- Ask your administrator for the correct URL

### Voice Input Not Working

- Use Chrome or Edge browser
- Allow microphone permissions
- Check your microphone is working
- Try refreshing the page

### Document Not Saving

- Check your internet connection to the server
- Wait a few seconds for auto-save
- Try manually saving (Ctrl+S)
- Contact your administrator if problem persists

## Need More Help?

- See `README.md` for detailed instructions
- See `LAN_DEPLOYMENT_GUIDE.md` for deployment details
- Check the server console for error messages
