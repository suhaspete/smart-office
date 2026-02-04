import { Link, Outlet } from 'react-router-dom';

function Layout() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <nav style={{ 
        background: '#333', 
        color: 'white', 
        padding: '1rem 2rem',
        display: 'flex',
        gap: '2rem',
        alignItems: 'center'
      }}>
        <Link to="/" style={{ color: 'white', textDecoration: 'none', fontWeight: 'bold' }}>
          Smart Office
        </Link>
        <Link to="/documents" style={{ color: 'white', textDecoration: 'none' }}>
          Documents
        </Link>
        <Link to="/templates" style={{ color: 'white', textDecoration: 'none' }}>
          Templates
        </Link>
      </nav>
      
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
    </div>
  );
}

export default Layout;
