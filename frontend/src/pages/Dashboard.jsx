import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    properties: { total_properties: 0, available: 0, rented: 0, total_monthly_income: 0 },
    tenants: { total_tenants: 0, active_tenants: 0 },
    payments: { total_collected: 0, total_outstanding: 0, paid: 0, pending: 0, overdue: 0 },
    maintenance: { total_requests: 0, open: 0, urgent: 0 },
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [propRes, tenantRes, payRes, maintRes] = await Promise.all([
          api.get('/properties/stats'),
          user.role !== 'tenant' ? api.get('/tenants/stats') : Promise.resolve({ data: { data: {} } }),
          api.get('/payments/stats'),
          api.get('/maintenance/stats'),
        ]);

        setStats({
          properties: propRes.data.data,
          tenants: tenantRes.data.data,
          payments: payRes.data.data,
          maintenance: maintRes.data.data,
        });
      } catch (error) {
        console.error('Failed to fetch stats', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [user.role]);

  if (loading) return <div>Loading dashboard...</div>;

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1.5rem', marginBottom: '2rem' }}>
        {user.role !== 'tenant' && (
          <>
            <div className="stat-card">
              <div className="stat-value">{stats.properties.total_properties}</div>
              <div className="stat-label">Total Properties</div>
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
                <span className="badge badge-success">{stats.properties.available} Available</span>
                <span className="badge badge-info" style={{ marginLeft: '0.25rem' }}>{stats.properties.rented} Rented</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-value">{stats.tenants.total_tenants}</div>
              <div className="stat-label">Total Tenants</div>
              <div style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
                <span className="badge badge-success">{stats.tenants.active_tenants} Active</span>
              </div>
            </div>
          </>
        )}
        <div className="stat-card">
          <div className="stat-value">${Number(stats.payments.total_collected).toLocaleString()}</div>
          <div className="stat-label">Total Collected</div>
          <div style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
            <span className="badge badge-warning">${Number(stats.payments.total_outstanding).toLocaleString()} Outstanding</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.maintenance.total_requests}</div>
          <div className="stat-label">Maintenance Requests</div>
          <div style={{ marginTop: '0.5rem', fontSize: '0.75rem' }}>
            <span className="badge badge-danger">{stats.maintenance.urgent} Urgent</span>
            <span className="badge badge-secondary" style={{ marginLeft: '0.25rem' }}>{stats.maintenance.open} Open</span>
          </div>
        </div>
      </div>

      {user.role === 'landlord' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          <div className="card">
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Quick Actions</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link to="/properties" className="btn btn-primary">Manage Properties</Link>
              <Link to="/tenants" className="btn btn-secondary">View Tenants</Link>
              <Link to="/payments" className="btn btn-secondary">View Payments</Link>
              <Link to="/maintenance" className="btn btn-secondary">Maintenance Requests</Link>
            </div>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Monthly Income Overview</h3>
            <div style={{ fontSize: '2.5rem', fontWeight: '700', color: '#16a34a' }}>
              ${Number(stats.properties.total_monthly_income).toLocaleString()}
            </div>
            <div style={{ color: '#6b7280', fontSize: '0.875rem' }}>Expected monthly rental income</div>
          </div>
        </div>
      )}

      {user.role === 'tenant' && (
        <div className="card">
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem' }}>Welcome, {user.full_name}!</h3>
          <p style={{ color: '#6b7280' }}>
            Use the navigation menu to view your property details, make payments, or submit maintenance requests.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem' }}>
            <Link to="/payments" className="btn btn-primary">View Payments</Link>
            <Link to="/maintenance" className="btn btn-secondary">Submit Request</Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
