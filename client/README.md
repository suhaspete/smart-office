# Smart Office Client

React frontend application for the Smart Office document editing system.

## Technology Stack

- **React 19** - UI framework
- **Vite** - Build tool and dev server
- **React Router** - Client-side routing
- **Axios** - HTTP client for API communication

## Development

### Start Development Server

```bash
npm run dev
```

The dev server will start on `http://localhost:5173` with API proxy configured to forward `/api` requests to `http://localhost:3000`.

### Build for Production

```bash
npm run build
```

This builds the app to the `build/` directory, which is served by the Node.js server.

## Project Structure

```
src/
├── api/              # API client and service modules
│   ├── client.js     # Axios instance with interceptors
│   ├── documents.js  # Document API methods
│   └── templates.js  # Template API methods
├── components/       # Reusable React components
│   └── Layout.jsx    # Main layout with navigation
├── pages/            # Page components
│   ├── Home.jsx      # Landing page
│   ├── Documents.jsx # Document list page
│   ├── Editor.jsx    # Document editor page
│   └── Templates.jsx # Template selector page
├── App.jsx           # Main app component with routing
├── main.jsx          # Entry point
└── index.css         # Global styles
```

## API Integration

The app communicates with the backend server through Axios. All API calls are centralized in the `src/api/` directory:

- `client.js` - Base Axios configuration with error handling
- `documents.js` - Document CRUD operations
- `templates.js` - Template management operations

## Routing

The app uses React Router with the following routes:

- `/` - Home page
- `/documents` - Document list
- `/editor/:id?` - Document editor (optional ID for editing existing documents)
- `/templates` - Template selector

## Development Workflow

1. Start the backend server: `npm run dev` (from root directory)
2. Start the frontend dev server: `npm run dev` (from client directory)
3. Access the app at `http://localhost:5173`
4. API requests are proxied to the backend at `http://localhost:3000`

## Building for Production

From the root directory:

```bash
npm run build:client
```

This builds the React app and outputs to `client/build/`, which is automatically served by the Express server.
