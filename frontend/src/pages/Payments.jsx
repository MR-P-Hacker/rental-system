import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const Payments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [filter, setFilter] = useState({ status: '', page: 1 });
  const [total, setTotal] = useState(0);
  const [formData, setFormData] = useState({
    tenant_id: '', property_id: '', amount: '', due_date: '',
    payment_method: '', status: 'pending', late_fee: '0', notes: '',
  });
  const [tenants, setTenants] = useState([]);
  const [properties, setProperties] = useState([]);

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const res = await api.get('/payments', { params: { ...filter, limit: 10 } });
      setPayments(res.data.payments);
      setTotal(res.data.total);
    } catch (error) {
      console.error('Failed to fetch payments', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdowns = async () => {
    try {
      const [tenantsRes, propsRes] = await Promise.all([
        api.get('/tenants', { params: { limit: 100 } }),
        api.get('/properties', { params: { limit: 100 } }),
      ]);
      setTenants(tenantsRes.data.tenants);
      setProperties(propsRes.data.properties);
    } catch (error) {
      console.error('Failed to fetch dropdowns', error);
    }
  };

  useEffect(() => { fetchPayments(); }, [filter.page, filter.status]);
  useEffect(() => { if (user?.role !== 'tenant') fetchDropdowns(); }, []);

  const openModal = (payment = null) => {
    setEditingPayment(payment);
    if (payment) {
      setFormData({
        tenant_id: payment.tenant_id, property_id: payment.property_id,
        amount: payment.amount, due_date: payment.due_date?.split('T')[0] || '',
        payment_method: payment.payment_method || '', status: payment.status,
        late_fee: payment.late_fee || '0', notes: payment.notes || '',
      });
    } else {
      setFormData({
        tenant_id: '', property_id: '', amount: '', due_date: '',
        payment_method: '', status: 'pending', late_fee: '0', notes: '',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        amount: parseFloat(formData.amount),
        late_fee: parseFloat(formData.late_fee) || 0,
      };
      if (editingPayment) {
        await api.put(`/payments/${editingPayment.id}`, data);
      } else {
        await api.post('/payments', data);
      }
      setShowModal(false);
      fetchPayments();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save payment');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure?')) return;
    try {
      await api.delete(`/payments/${id}`);
      fetchPayments();
    } catch (error) {
      alert('Failed to delete payment');
    }
  };

  const handleMarkPaid = async (id) => {
    try {
      await api.put(`/payments/${id}`, { status: 'paid', payment_method: 'bank_transfer' });
      fetchPayments();
    } catch (error) {
      alert('Failed to update payment');
    }
  };

  const getStatusBadge = (status) => {
    const map = { paid: 'success', pending: 'warning', overdue: 'danger' };
    return <span className={`badge badge-${map[status] || 'secondary'}`}>{status}</span>;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <select className="form-control" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value, page: 1 })} style={{ width: '150px' }}>
            <option value="">All Status</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>
        {user?.role !== 'tenant' && (
          <button className="btn btn-primary" onClick={() => openModal()}>Add Payment</button>
        )}
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Tenant</th>
              <th>Property</th>
              <th>Amount</th>
              <th>Due Date</th>
              <th>Paid Date</th>
              <th>Method</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>Loading...</td></tr>
            ) : payments.length === 0 ? (
              <tr><td colSpan="8" style={{ textAlign: 'center', padding: '2rem' }}>No payments found</td></tr>
            ) : (
              payments.map(p => (
                <tr key={p.id}>
                  <td><strong>{p.tenant_name}</strong></td>
                  <td>{p.property_title}</td>
                  <td>${Number(p.amount).toLocaleString()}</td>
                  <td>{p.due_date?.split('T')[0]}</td>
                  <td>{p.paid_date?.split('T')[0] || '-'}</td>
                  <td>{p.payment_method || '-'}</td>
                  <td>{getStatusBadge(p.status)}</td>
                  <td>
                    {p.status !== 'paid' && user?.role !== 'tenant' && (
                      <button className="btn btn-success btn-sm" onClick={() => handleMarkPaid(p.id)} style={{ marginRight: '0.5rem' }}>Mark Paid</button>
                    )}
                    {user?.role !== 'tenant' && (
                      <>
                        <button className="btn btn-secondary btn-sm" onClick={() => openModal(p)} style={{ marginRight: '0.5rem' }}>Edit</button>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Delete</button>
                      </>
                    )}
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

      {showModal && user?.role !== 'tenant' && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingPayment ? 'Edit Payment' : 'Add Payment'}</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setShowModal(false)}>X</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {!editingPayment && (
                  <>
                    <div className="form-group">
                      <label>Tenant</label>
                      <select className="form-control" value={formData.tenant_id} onChange={(e) => setFormData({ ...formData, tenant_id: e.target.value })} required>
                        <option value="">Select Tenant</option>
                        {tenants.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                      </select>
                    </div>
                    <div className="form-group">
                      <label>Property</label>
                      <select className="form-control" value={formData.property_id} onChange={(e) => setFormData({ ...formData, property_id: e.target.value })} required>
                        <option value="">Select Property</option>
                        {properties.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
                      </select>
                    </div>
                  </>
                )}
                <div className="form-row">
                  <div className="form-group">
                    <label>Amount ($)</label>
                    <input type="number" step="0.01" className="form-control" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Due Date</label>
                    <input type="date" className="form-control" value={formData.due_date} onChange={(e) => setFormData({ ...formData, due_date: e.target.value })} required />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Status</label>
                    <select className="form-control" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="overdue">Overdue</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Payment Method</label>
                    <select className="form-control" value={formData.payment_method} onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}>
                      <option value="">Select</option>
                      <option value="cash">Cash</option>
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="check">Check</option>
                      <option value="credit_card">Credit Card</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>Late Fee ($)</label>
                  <input type="number" step="0.01" className="form-control" value={formData.late_fee} onChange={(e) => setFormData({ ...formData, late_fee: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Notes</label>
                  <textarea className="form-control" rows="2" value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingPayment ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;
