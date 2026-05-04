import { useState, useEffect } from 'react';
import api from '../services/api';

const Tenants = () => {
  const [tenants, setTenants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingTenant, setEditingTenant] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [formData, setFormData] = useState({
    user_id: '', property_id: '', lease_start_date: '', lease_end_date: '',
    monthly_rent: '', emergency_contact_name: '', emergency_contact_phone: '',
    emergency_contact_email: '', status: 'active', notes: '',
  });
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);

  const fetchTenants = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tenants', { params: { page, limit: 10, search } });
      setTenants(res.data.tenants);
      setTotal(res.data.total);
    } catch (error) {
      console.error('Failed to fetch tenants', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdowns = async () => {
    try {
      const [usersRes, propsRes] = await Promise.all([
        api.get('/auth/profile'),
        api.get('/properties', { params: { limit: 100 } }),
      ]);
      setProperties(propsRes.data.properties);
    } catch (error) {
      console.error('Failed to fetch dropdowns', error);
    }
  };

  useEffect(() => { fetchTenants(); }, [page, search]);
  useEffect(() => { fetchDropdowns(); }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchTenants();
  };

  const openModal = (tenant = null) => {
    setEditingTenant(tenant);
    if (tenant) {
      setFormData({
        user_id: tenant.user_id, property_id: tenant.property_id,
        lease_start_date: tenant.lease_start_date?.split('T')[0] || '',
        lease_end_date: tenant.lease_end_date?.split('T')[0] || '',
        monthly_rent: tenant.monthly_rent || '',
        emergency_contact_name: tenant.emergency_contact_name || '',
        emergency_contact_phone: tenant.emergency_contact_phone || '',
        emergency_contact_email: tenant.emergency_contact_email || '',
        status: tenant.status, notes: tenant.notes || '',
      });
    } else {
      setFormData({
        user_id: '', property_id: '', lease_start_date: '', lease_end_date: '',
        monthly_rent: '', emergency_contact_name: '', emergency_contact_phone: '',
        emergency_contact_email: '', status: 'active', notes: '',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingTenant) {
        await api.put(`/tenants/${editingTenant.id}`, formData);
      } else {
        await api.post('/tenants', formData);
      }
      setShowModal(false);
      fetchTenants();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save tenant');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure?')) return;
    try {
      await api.delete(`/tenants/${id}`);
      fetchTenants();
    } catch (error) {
      alert('Failed to delete tenant');
    }
  };

  const getStatusBadge = (status) => {
    const map = { active: 'success', inactive: 'secondary', evicted: 'danger' };
    return <span className={`badge badge-${map[status] || 'secondary'}`}>{status}</span>;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem' }}>
          <input className="form-control" placeholder="Search tenants..." value={search} onChange={(e) => setSearch(e.target.value)} style={{ width: '250px' }} />
          <button type="submit" className="btn btn-primary">Search</button>
        </form>
        <button className="btn btn-primary" onClick={() => openModal()}>Add Tenant</button>
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Phone</th>
              <th>Property</th>
              <th>Lease End</th>
              <th>Monthly Rent</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>Loading...</td></tr>
            ) : tenants.length === 0 ? (
              <tr><td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>No tenants found</td></tr>
            ) : (
              tenants.map(t => (
                <tr key={t.id}>
                  <td><strong>{t.full_name}</strong></td>
                  <td>{t.email}</td>
                  <td>{t.phone}</td>
                  <td>{t.property_title || 'N/A'}</td>
                  <td>{t.lease_end_date?.split('T')[0] || 'N/A'}</td>
                  <td>${Number(t.monthly_rent).toLocaleString()}</td>
                  <td>{getStatusBadge(t.status)}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openModal(t)} style={{ marginRight: '0.5rem' }}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {total > 10 && (
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
          {Array.from({ length: Math.ceil(total / 10) }, (_, i) => i + 1).map(p => (
            <button key={p} className={p === page ? 'active' : ''} onClick={() => setPage(p)}>{p}</button>
          ))}
          <button disabled={page === Math.ceil(total / 10)} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingTenant ? 'Edit Tenant' : 'Add Tenant'}</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>X</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editingTenant && (
                  <div className="form-group">
                    <label>User Email (for new tenant registration)</label>
                    <input className="form-control" value={formData.user_id} onChange={(e) => setFormData({ ...formData, user_id: e.target.value })} placeholder="Enter user ID" />
                  </div>
                )}
                <div className="form-group">
                  <label>Property</label>
                  <select className="form-control" value={formData.property_id} onChange={(e) => setFormData({ ...formData, property_id: e.target.value })}>
                    <option value="">Select Property</option>
                    {properties.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Lease Start</label>
                    <input type="date" className="form-control" value={formData.lease_start_date} onChange={(e) => setFormData({ ...formData, lease_start_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Lease End</label>
                    <input type="date" className="form-control" value={formData.lease_end_date} onChange={(e) => setFormData({ ...formData, lease_end_date: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Monthly Rent ($)</label>
                  <input type="number" step="0.01" className="form-control" value={formData.monthly_rent} onChange={(e) => setFormData({ ...formData, monthly_rent: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Emergency Contact Name</label>
                  <input className="form-control" value={formData.emergency_contact_name} onChange={(e) => setFormData({ ...formData, emergency_contact_name: e.target.value })} />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Emergency Phone</label>
                    <input className="form-control" value={formData.emergency_contact_phone} onChange={(e) => setFormData({ ...formData, emergency_contact_phone: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label>Emergency Email</label>
                    <input type="email" className="form-control" value={formData.emergency_contact_email} onChange={(e) => setFormData({ ...formData, emergency_contact_email: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select className="form-control" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="evicted">Evicted</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Notes</label>
                  <textarea className="form-control" rows="2" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingTenant ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Tenants;
