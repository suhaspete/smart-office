import { Link } from 'react-router-dom';

function Home() {
  return (
    <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Smart Office</h1>
      <p>Offline document creation and editing system</p>
      
      <div style={{ marginTop: '2rem', display: 'flex', gap: '1rem' }}>
        <Link to="/documents">
          <button style={{ padding: '1rem 2rem', fontSize: '1rem', cursor: 'pointer' }}>
            My Documents
          </button>
        </Link>
        <Link to="/templates">
          <button style={{ padding: '1rem 2rem', fontSize: '1rem', cursor: 'pointer' }}>
            Templates
          </button>
        </Link>
      </div>
    </div>
  );
}

export default Home;
