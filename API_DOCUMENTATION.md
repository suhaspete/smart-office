# Smart Office API Documentation

This document provides detailed information about the Smart Office REST API endpoints.

## Base URL

```
http://<server-ip>:<port>/api
```

Default: `http://localhost:3000/api`

## Response Format

All API responses follow a consistent JSON format.

### Success Response

```json
{
  "id": "string",
  "content": {},
  "metadata": {}
}
```

### Error Response

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {}
  }
}
```

## Common HTTP Status Codes

- `200 OK` - Request succeeded
- `201 Created` - Resource created successfully
- `400 Bad Request` - Invalid request data
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

---

## Health Check

### Check Server Status

```http
GET /api/health
```

Check if the server is running and responsive.

**Response:**

```json
{
  "status": "ok",
  "message": "Smart Office server is running"
}
```

---

## Documents API

### Create Document

```http
POST /api/documents
```

Create a new document.

**Request Body:**

```json
{
  "content": {
    "ops": []
  },
  "metadata": {
    "title": "My Document",
    "author": "John Doe"
  }
}
```

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| content | Object | Yes | Document content in Quill Delta format |
| content.ops | Array | Yes | Array of Quill operations |
| metadata | Object | No | Document metadata |
| metadata.title | String | No | Document title |
| metadata.author | String | No | Document author |

**Response:** `201 Created`

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "My Document",
  "content": {
    "ops": []
  },
  "metadata": {
    "title": "My Document",
    "author": "John Doe",
    "createdAt": "2026-02-05T10:30:00.000Z",
    "modifiedAt": "2026-02-05T10:30:00.000Z"
  }
}
```

**Errors:**

- `400` - Missing or invalid content

---

### List Documents

```http
GET /api/documents
```

Retrieve a list of all documents.

**Response:** `200 OK`

```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "My Document",
    "content": {
      "ops": []
    },
    "metadata": {
      "title": "My Document",
      "author": "John Doe",
      "createdAt": "2026-02-05T10:30:00.000Z",
      "modifiedAt": "2026-02-05T10:30:00.000Z"
    }
  }
]
```

---

### Get Document

```http
GET /api/documents/:id
```

Retrieve a specific document by ID.

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Document ID (UUID) |

**Response:** `200 OK`

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "My Document",
  "content": {
    "ops": [
      { "insert": "Hello World\n" }
    ]
  },
  "metadata": {
    "title": "My Document",
    "author": "John Doe",
    "createdAt": "2026-02-05T10:30:00.000Z",
    "modifiedAt": "2026-02-05T10:30:00.000Z"
  }
}
```

**Errors:**

- `400` - Invalid or missing document ID
- `404` - Document not found

---

### Update Document

```http
PUT /api/documents/:id
```

Update an existing document.

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Document ID (UUID) |

**Request Body:**

```json
{
  "content": {
    "ops": [
      { "insert": "Updated content\n" }
    ]
  },
  "metadata": {
    "title": "Updated Title"
  }
}
```

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| content | Object | No* | Updated document content |
| metadata | Object | No* | Updated metadata |

*At least one of `content` or `metadata` must be provided.

**Response:** `200 OK`

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Updated Title",
  "content": {
    "ops": [
      { "insert": "Updated content\n" }
    ]
  },
  "metadata": {
    "title": "Updated Title",
    "author": "John Doe",
    "createdAt": "2026-02-05T10:30:00.000Z",
    "modifiedAt": "2026-02-05T11:45:00.000Z"
  }
}
```

**Errors:**

- `400` - Invalid request (missing both content and metadata)
- `404` - Document not found

---

### Delete Document

```http
DELETE /api/documents/:id
```

Delete a document.

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Document ID (UUID) |

**Response:** `200 OK`

```json
{
  "success": true,
  "message": "Document deleted successfully",
  "id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Errors:**

- `400` - Invalid or missing document ID
- `404` - Document not found

---

## Templates API

### List Templates

```http
GET /api/templates
```

Retrieve a list of all templates.

**Response:** `200 OK`

```json
[
  {
    "id": "business-letter",
    "name": "Business Letter",
    "content": {
      "ops": []
    },
    "metadata": {
      "name": "Business Letter",
      "description": "Standard business letter format",
      "category": "letter",
      "createdAt": "2026-02-05T10:00:00.000Z",
      "modifiedAt": "2026-02-05T10:00:00.000Z"
    }
  }
]
```

---

### Get Template

```http
GET /api/templates/:id
```

Retrieve a specific template by ID.

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Template ID |

**Response:** `200 OK`

```json
{
  "id": "business-letter",
  "name": "Business Letter",
  "content": {
    "ops": [
      { "insert": "Your Company Name\n" },
      { "attributes": { "align": "right" }, "insert": "\n" }
    ]
  },
  "metadata": {
    "name": "Business Letter",
    "description": "Standard business letter format",
    "category": "letter",
    "createdAt": "2026-02-05T10:00:00.000Z",
    "modifiedAt": "2026-02-05T10:00:00.000Z"
  }
}
```

**Errors:**

- `400` - Invalid or missing template ID
- `404` - Template not found

---

### Create Template

```http
POST /api/templates
```

Create a new template.

**Request Body:**

```json
{
  "content": {
    "ops": []
  },
  "metadata": {
    "name": "My Template",
    "description": "Custom template",
    "category": "custom"
  }
}
```

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| content | Object | Yes | Template content in Quill Delta format |
| content.ops | Array | Yes | Array of Quill operations |
| metadata | Object | No | Template metadata |
| metadata.name | String | No | Template name |
| metadata.description | String | No | Template description |
| metadata.category | String | No | Template category |

**Response:** `201 Created`

```json
{
  "id": "custom-template-123",
  "name": "My Template",
  "content": {
    "ops": []
  },
  "metadata": {
    "name": "My Template",
    "description": "Custom template",
    "category": "custom",
    "createdAt": "2026-02-05T12:00:00.000Z",
    "modifiedAt": "2026-02-05T12:00:00.000Z"
  }
}
```

**Errors:**

- `400` - Missing or invalid content

---

### Update Template

```http
PUT /api/templates/:id
```

Update an existing template.

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | String | Yes | Template ID |

**Request Body:**

```json
{
  "content": {
    "ops": [
      { "insert": "Updated template content\n" }
    ]
  },
  "metadata": {
    "name": "Updated Template Name",
    "description": "Updated description"
  }
}
```

**Parameters:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| content | Object | No* | Updated template content |
| metadata | Object | No* | Updated metadata |

*At least one of `content` or `metadata` must be provided.

**Response:** `200 OK`

```json
{
  "id": "custom-template-123",
  "name": "Updated Template Name",
  "content": {
    "ops": [
      { "insert": "Updated template content\n" }
    ]
  },
  "metadata": {
    "name": "Updated Template Name",
    "description": "Updated description",
    "category": "custom",
    "createdAt": "2026-02-05T12:00:00.000Z",
    "modifiedAt": "2026-02-05T13:30:00.000Z"
  }
}
```

**Errors:**

- `400` - Invalid request (missing both content and metadata)
- `404` - Template not found

---

## Data Models

### Quill Delta Format

Documents and templates use Quill Delta format for rich text content. Delta is a JSON-based format that represents document content as a series of operations.

**Example:**

```json
{
  "ops": [
    { "insert": "Hello " },
    { "attributes": { "bold": true }, "insert": "World" },
    { "insert": "\n" }
  ]
}
```

**Common Attributes:**

- `bold`: Boolean - Bold text
- `italic`: Boolean - Italic text
- `underline`: Boolean - Underlined text
- `header`: Number (1-6) - Heading level
- `align`: String ('left', 'center', 'right') - Text alignment
- `list`: String ('ordered', 'bullet') - List type

**Learn more:** [Quill Delta Documentation](https://quilljs.com/docs/delta/)

---

## Error Codes

| Code | Description |
|------|-------------|
| `VALIDATION_ERROR` | Request validation failed |
| `DOCUMENT_NOT_FOUND` | Requested document does not exist |
| `TEMPLATE_NOT_FOUND` | Requested template does not exist |
| `FILE_SYSTEM_ERROR` | Error reading/writing to file system |
| `INTERNAL_ERROR` | Unexpected server error |

---

## Example Usage

### JavaScript (Axios)

```javascript
import axios from 'axios';

const API_BASE = 'http://localhost:3000/api';

// Create a document
async function createDocument(content, metadata) {
  const response = await axios.post(`${API_BASE}/documents`, {
    content,
    metadata
  });
  return response.data;
}

// Get all documents
async function getDocuments() {
  const response = await axios.get(`${API_BASE}/documents`);
  return response.data;
}

// Update a document
async function updateDocument(id, content, metadata) {
  const response = await axios.put(`${API_BASE}/documents/${id}`, {
    content,
    metadata
  });
  return response.data;
}

// Delete a document
async function deleteDocument(id) {
  const response = await axios.delete(`${API_BASE}/documents/${id}`);
  return response.data;
}
```

### cURL

```bash
# Create a document
curl -X POST http://localhost:3000/api/documents \
  -H "Content-Type: application/json" \
  -d '{"content":{"ops":[{"insert":"Hello World\n"}]},"metadata":{"title":"Test"}}'

# Get all documents
curl http://localhost:3000/api/documents

# Get a specific document
curl http://localhost:3000/api/documents/550e8400-e29b-41d4-a716-446655440000

# Update a document
curl -X PUT http://localhost:3000/api/documents/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -d '{"content":{"ops":[{"insert":"Updated content\n"}]}}'

# Delete a document
curl -X DELETE http://localhost:3000/api/documents/550e8400-e29b-41d4-a716-446655440000
```

---

## Rate Limiting

Currently, there is no rate limiting implemented. For production deployments, consider adding rate limiting middleware to prevent abuse.

## CORS Configuration

CORS is configured via the `CORS_ORIGIN` environment variable:

- `*` - Allow all origins (default)
- Comma-separated list - Allow specific origins (e.g., `http://192.168.1.100:3000,http://192.168.1.101:3000`)

## Security Considerations

1. **No Authentication**: The current implementation does not include authentication. All API endpoints are publicly accessible.
2. **No Authorization**: There are no access controls on documents or templates.
3. **Input Validation**: Basic validation is performed on request data.
4. **File System Access**: Documents are stored on the file system with no encryption.

For production use in sensitive environments, consider implementing:
- User authentication and authorization
- Document-level permissions
- Encryption at rest
- Audit logging
- Input sanitization
- Request rate limiting

---

## Support

For issues or questions about the API:
1. Check the main README.md for general documentation
2. Review the LAN_DEPLOYMENT_GUIDE.md for deployment issues
3. Check server console logs for error details
