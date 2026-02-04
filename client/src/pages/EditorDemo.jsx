import { useState } from 'react';
import Editor from '../components/Editor';
import './EditorDemo.css';

const EditorDemo = () => {
  const [content, setContent] = useState(null);
  const [saveStatus, setSaveStatus] = useState('');

  const handleChange = (newContent) => {
    setContent(newContent);
  };

  const handleSave = async (content) => {
    setSaveStatus('Saving...');
    // Simulate save operation
    await new Promise(resolve => setTimeout(resolve, 500));
    console.log('Saved content:', content);
    setSaveStatus('Saved successfully!');
    setTimeout(() => setSaveStatus(''), 2000);
  };

  return (
    <div className="editor-demo">
      <header className="editor-demo-header">
        <h1>Smart Office - Document Editor</h1>
        {saveStatus && <span className="save-status">{saveStatus}</span>}
      </header>
      <div className="editor-demo-content">
        <Editor 
          initialContent={content}
          onChange={handleChange}
          onSave={handleSave}
        />
      </div>
    </div>
  );
};

export default EditorDemo;
