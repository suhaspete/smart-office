// Global error handling middleware
const errorHandler = (err, req, res, next) => {
  // Log error for debugging
  console.error('Error:', err.message);
  console.error('Stack:', err.stack);

  // Handle specific error types
  if (err.message.includes('Document not found')) {
    return res.status(404).json({
      error: {
        code: 'DOCUMENT_NOT_FOUND',
        message: err.message,
        details: {}
      }
    });
  }

  if (err.message.includes('Template not found')) {
    return res.status(404).json({
      error: {
        code: 'TEMPLATE_NOT_FOUND',
        message: err.message,
        details: {}
      }
    });
  }

  if (err.message.includes('Failed to save document')) {
    return res.status(500).json({
      error: {
        code: 'SAVE_ERROR',
        message: 'Unable to save document',
        details: { originalError: err.message }
      }
    });
  }

  if (err.message.includes('Failed to save template')) {
    return res.status(500).json({
      error: {
        code: 'SAVE_ERROR',
        message: 'Unable to save template',
        details: { originalError: err.message }
      }
    });
  }

  if (err.message.includes('Failed to load document')) {
    return res.status(500).json({
      error: {
        code: 'LOAD_ERROR',
        message: 'Unable to load document',
        details: { originalError: err.message }
      }
    });
  }

  if (err.message.includes('Failed to load template')) {
    return res.status(500).json({
      error: {
        code: 'LOAD_ERROR',
        message: 'Unable to load template',
        details: { originalError: err.message }
      }
    });
  }

  if (err.message.includes('Failed to delete document')) {
    return res.status(500).json({
      error: {
        code: 'DELETE_ERROR',
        message: 'Unable to delete document',
        details: { originalError: err.message }
      }
    });
  }

  if (err.message.includes('Failed to list documents')) {
    return res.status(500).json({
      error: {
        code: 'LIST_ERROR',
        message: 'Unable to list documents',
        details: { originalError: err.message }
      }
    });
  }

  if (err.message.includes('Failed to list templates')) {
    return res.status(500).json({
      error: {
        code: 'LIST_ERROR',
        message: 'Unable to list templates',
        details: { originalError: err.message }
      }
    });
  }

  // Handle JSON parsing errors
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'INVALID_JSON',
        message: 'Invalid JSON in request body',
        details: {}
      }
    });
  }

  // Default error response
  res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred',
      details: {}
    }
  });
};

module.exports = errorHandler;
