import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const Maintenance = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRequest, setEditingRequest] = useState(null);
  const [filter, setFilter] = useState({ status: '', priority: '', page: 1 });
  const [total, setTotal] = useState(0);
  const [formData, setFormData] = useState({
    title: '', description: '', category: '', priority: 'medium',
    assigned_to: '', scheduled_date: '', cost: '', notes: '',
  });
  const [properties, setProperties] = useState([]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const res = await api.get('/maintenance', { params: { ...filter, limit: 10 } });
      setRequests(res.data.requests);
      setTotal(res.data.total);
    } catch (error) {
      console.error('Failed to fetch maintenance requests', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdowns = async () => {
    try {
      const res = await api.get('/properties', { params: { limit: 100 } });
      setProperties(res.data.properties);
    } catch (error) {
      console.error('Failed to fetch dropdowns', error);
    }
  };

  useEffect(() => { fetchRequests(); }, [filter.page, filter.status, filter.priority]);
  useEffect(() => { if (user?.role !== 'tenant') fetchDropdowns(); }, []);

  const openModal = (request = null) => {
    setEditingRequest(request);
    if (request) {
      setFormData({
        title: request.title, description: request.description, category: request.category,
        priority: request.priority, assigned_to: request.assigned_to || '',
        scheduled_date: request.scheduled_date?.split('T')[0] || '',
        cost: request.cost || '', notes: request.notes || '',
      });
    } else {
      setFormData({
        title: '', description: '', category: '', priority: 'medium',
        assigned_to: '', scheduled_date: '', cost: '', notes: '',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = { ...formData, property_id: formData.property_id };
      if (editingRequest) {
        await api.put(`/maintenance/${editingRequest.id}`, data);
      } else {
        const tenantRes = await api.get('/tenants', { params: { limit: 1 } });
        if (tenantRes.data.tenants?.length > 0) {
          data.property_id = tenantRes.data.tenants[0].property_id;
        }
        await api.post('/maintenance', data);
      }
      setShowModal(false);
      fetchRequests();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save request');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure?')) return;
    try {
      await api.delete(`/maintenance/${id}`);
      fetchRequests();
    } catch (error) {
      alert('Failed to delete request');
    }
  };

  const getStatusBadge = (status) => {
    const map = { open: 'info', in_progress: 'warning', completed: 'success', cancelled: 'secondary' };
    return <span className={`badge badge-${map[status] || 'secondary'}`}>{status.replace('_', ' ')}</span>;
  };

  const getPriorityBadge = (priority) => {
    const map = { low: 'secondary', medium: 'warning', high: 'danger' };
    return <span className={`badge badge-${map[priority] || 'secondary'}`}>{priority}</span>;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <select className="form-control" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value, page: 1 })} style={{ width: '140px' }}>
            <option value="">All Status</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="completed">Completed</option>
          </select>
          <select className="form-control" value={filter.priority} onChange={(e) => setFilter({ ...filter, priority: e.target.value, page: 1 })} style={{ width: '140px' }}>
            <option value="">All Priority</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>
        <button className="btn btn-primary" onClick={() => openModal()}>New Request</button>
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Property</th>
              <th>Category</th>
              <th>Priority</th>
              <th>Status</th>
              <th>Created</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>Loading...</td></tr>
            ) : requests.length === 0 ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No maintenance requests</td></tr>
            ) : (
              requests.map(r => (
                <tr key={r.id}>
                  <td><strong>{r.title}</strong></td>
                  <td>{r.property_title}</td>
                  <td>{r.category}</td>
                  <td>{getPriorityBadge(r.priority)}</td>
                  <td>{getStatusBadge(r.status)}</td>
                  <td>{new Date(r.created_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openModal(r)} style={{ marginRight: '0.5rem' }}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(r.id)}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {total > 10 && (
        <div className="pagination">
          <button disabled={filter.page === 1} onClick={() => setFilter(f => ({ ...f, page: f.page - 1 }))}>Previous</button>
          {Array.from({ length: Math.ceil(total / 10) }, (_, i) => i + 1).map(p => (
            <button key={p} className={p === filter.page ? 'active' : ''} onClick={() => setFilter(f => ({ ...f, page: p }))}>{p}</button>
          ))}
          <button disabled={filter.page === Math.ceil(total / 10)} onClick={() => setFilter(f => ({ ...f, page: f.page + 1 }))}>Next</button>
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingRequest ? 'Edit Request' : 'New Maintenance Request'}</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>X</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Title</label>
                  <input className="form-control" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Description</label>
                  <textarea className="form-control" rows="3" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Category</label>
                    <select className="form-control" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} required>
                      <option value="">Select</option>
                      <option value="plumbing">Plumbing</option>
                      <option value="electrical">Electrical</option>
                      <option value="hvac">HVAC</option>
                      <option value="appliance">Appliance</option>
                      <option value="structural">Structural</option>
                      <option value="pest">Pest Control</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Priority</label>
                    <select className="form-control" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
                {user?.role !== 'tenant' && (
                  <>
                    <div className="form-row">
                      <div className="form-group">
                        <label>Status</label>
                        <select className="form-control" value={formData.status || 'open'} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </div>
                      <div className="form-group">
                        <label>Scheduled Date</label>
                        <input type="date" className="form-control" value={formData.scheduled_date} onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label>Estimated Cost ($)</label>
                      <input type="number" step="0.01" className="form-control" value={formData.cost} onChange={(e) => setFormData({ ...formData, cost: e.target.value })} />
                    </div>
                  </>
                )}
                <div className="form-group">
                  <label>Notes</label>
                  <textarea className="form-control" rows="2" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingRequest ? 'Update' : 'Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Maintenance;
