import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Layout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', roles: ['admin', 'landlord', 'tenant'] },
    { path: '/properties', label: 'Properties', roles: ['admin', 'landlord', 'tenant'] },
    { path: '/tenants', label: 'Tenants', roles: ['admin', 'landlord'] },
    { path: '/payments', label: 'Payments', roles: ['admin', 'landlord', 'tenant'] },
    { path: '/maintenance', label: 'Maintenance', roles: ['admin', 'landlord', 'tenant'] },
  ];

  const filteredNav = navItems.filter(item => item.roles.includes(user?.role));

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{
        width: '250px',
        background: '#1e293b',
        color: '#fff',
        padding: '1.5rem 0',
        position: 'fixed',
        height: '100vh',
        overflowY: 'auto',
      }}>
        <div style={{ padding: '0 1.5rem', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: '700' }}>RentalManager</h2>
          <p style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.25rem' }}>
            {user?.role?.charAt(0).toUpperCase() + user?.role?.slice(1)} Portal
          </p>
        </div>
        <nav>
          {filteredNav.map(item => (
            <Link
              key={item.path}
              to={item.path}
              style={{
                display: 'block',
                padding: '0.75rem 1.5rem',
                color: location.pathname === item.path ? '#fff' : '#94a3b8',
                background: location.pathname === item.path ? 'rgba(255,255,255,0.1)' : 'transparent',
                borderLeft: location.pathname === item.path ? '3px solid #3b82f6' : '3px solid transparent',
                transition: 'all 0.2s',
              }}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main style={{ flex: 1, marginLeft: '250px' }}>
        <header style={{
          background: '#fff',
          borderBottom: '1px solid #e5e7eb',
          padding: '1rem 1.5rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          position: 'sticky',
          top: 0,
          zIndex: 10,
        }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: '600' }}>
            {filteredNav.find(item => item.path === location.pathname)?.label || 'Dashboard'}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>{user?.full_name}</span>
            <Link to="/profile" style={{ fontSize: '0.875rem', color: '#3b82f6' }}>Profile</Link>
            <button onClick={handleLogout} className="btn btn-secondary btn-sm">Logout</button>
          </div>
        </header>
        <div style={{ padding: '1.5rem' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
};

export default Layout;
