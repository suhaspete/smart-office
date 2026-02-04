import { useEffect, useRef, useState } from 'react';
import Quill from 'quill';
import 'quill/dist/quill.snow.css';
import './Editor.css';
import VoiceInput from './VoiceInput';

const Editor = ({ 
  initialContent = null, 
  onChange = () => {}, 
  onSave = () => {},
  readOnly = false 
}) => {
  const editorRef = useRef(null);
  const quillRef = useRef(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!editorRef.current || quillRef.current) return;

    // Configure toolbar with all required formatting options
    const toolbarOptions = [
      [{ 'header': [1, 2, 3, 4, 5, 6, false] }],
      ['bold', 'italic', 'underline'],
      [{ 'align': [] }, { 'align': 'center' }, { 'align': 'right' }, { 'align': 'justify' }],
      [{ 'list': 'ordered'}, { 'list': 'bullet' }],
      ['blockquote'],
      [{ 'indent': '-1'}, { 'indent': '+1' }],
      ['link'],
      ['clean']
    ];

    // Initialize Quill editor
    const quill = new Quill(editorRef.current, {
      theme: 'snow',
      readOnly: readOnly,
      modules: {
        toolbar: toolbarOptions
      },
      placeholder: 'Start typing your document...'
    });

    quillRef.current = quill;

    // Load initial content if provided
    if (initialContent) {
      quill.setContents(initialContent);
    }

    // Handle content changes
    quill.on('text-change', () => {
      const content = quill.getContents();
      onChange(content);
    });

    // Cleanup
    return () => {
      if (quillRef.current) {
        quillRef.current = null;
      }
    };
  }, []);

  // Update read-only state
  useEffect(() => {
    if (quillRef.current) {
      quillRef.current.enable(!readOnly);
    }
  }, [readOnly]);

  // Update content when initialContent changes
  useEffect(() => {
    if (quillRef.current && initialContent && !quillRef.current.hasFocus()) {
      const currentContent = quillRef.current.getContents();
      if (JSON.stringify(currentContent) !== JSON.stringify(initialContent)) {
        quillRef.current.setContents(initialContent);
      }
    }
  }, [initialContent]);

  const handleSave = async () => {
    if (quillRef.current) {
      setIsSaving(true);
      const content = quillRef.current.getContents();
      await onSave(content);
      setIsSaving(false);
    }
  };

  const insertReceiverBlock = () => {
    if (quillRef.current) {
      const range = quillRef.current.getSelection();
      const index = range ? range.index : quillRef.current.getLength();
      
      quillRef.current.insertText(index, '\n', 'user');
      quillRef.current.insertText(index + 1, 'To:\n', 'user');
      quillRef.current.insertText(index + 4, '[Recipient Name]\n', 'user');
      quillRef.current.insertText(index + 22, '[Recipient Address]\n', 'user');
      quillRef.current.insertText(index + 43, '[City, State ZIP]\n\n', 'user');
      
      quillRef.current.setSelection(index + 5, 17);
    }
  };

  const insertSubjectLine = () => {
    if (quillRef.current) {
      const range = quillRef.current.getSelection();
      const index = range ? range.index : quillRef.current.getLength();
      
      quillRef.current.insertText(index, '\n', 'user');
      quillRef.current.insertText(index + 1, 'Subject: ', 'user');
      quillRef.current.formatText(index + 1, 9, { 'bold': true });
      quillRef.current.insertText(index + 10, '[Enter subject here]\n\n', 'user');
      
      quillRef.current.setSelection(index + 10, 20);
    }
  };

  const insertTable = () => {
    if (quillRef.current) {
      const range = quillRef.current.getSelection();
      const index = range ? range.index : quillRef.current.getLength();
      
      // Insert a simple 3x3 table using formatted text
      const tableHTML = '\n\n┌─────────┬─────────┬─────────┐\n│ Header 1│ Header 2│ Header 3│\n├─────────┼─────────┼─────────┤\n│ Cell 1  │ Cell 2  │ Cell 3  │\n├─────────┼─────────┼─────────┤\n│ Cell 4  │ Cell 5  │ Cell 6  │\n└─────────┴─────────┴─────────┘\n\n';
      
      quillRef.current.insertText(index, tableHTML, 'user');
      quillRef.current.setSelection(index + tableHTML.length);
    }
  };

  const handleVoiceTranscript = (transcript) => {
    if (quillRef.current && transcript) {
      // Get current cursor position
      const range = quillRef.current.getSelection();
      const index = range ? range.index : quillRef.current.getLength();
      
      // Insert transcribed text at cursor position
      quillRef.current.insertText(index, transcript + ' ', 'user');
      
      // Move cursor to end of inserted text
      quillRef.current.setSelection(index + transcript.length + 1);
      
      // Focus the editor
      quillRef.current.focus();
    }
  };

  return (
    <div className="editor-container">
      <div className="editor-controls">
        <button 
          onClick={insertReceiverBlock}
          className="editor-control-btn"
          disabled={readOnly}
          title="Insert Receiver Block"
        >
          📧 Receiver Block
        </button>
        <button 
          onClick={insertSubjectLine}
          className="editor-control-btn"
          disabled={readOnly}
          title="Insert Subject Line"
        >
          📝 Subject Line
        </button>
        <button 
          onClick={insertTable}
          className="editor-control-btn"
          disabled={readOnly}
          title="Insert Table"
        >
          📊 Insert Table
        </button>
        <div className="editor-controls-spacer"></div>
        <VoiceInput 
          onTranscript={handleVoiceTranscript}
          disabled={readOnly}
        />
        <button 
          onClick={handleSave}
          className="editor-save-btn"
          disabled={readOnly || isSaving}
          title="Save Document"
        >
          {isSaving ? '💾 Saving...' : '💾 Save'}
        </button>
      </div>
      <div ref={editorRef} className="editor-content" />
    </div>
  );
};

export default Editor;
