import { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

const Properties = () => {
  const { user } = useAuth();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [formData, setFormData] = useState({
    title: '', description: '', address: '', city: '', state: '', zip_code: '',
    property_type: 'apartment', bedrooms: 1, bathrooms: 1, square_feet: '',
    monthly_rent: '', deposit: '', status: 'available', amenities: '',
  });

  const fetchProperties = async () => {
    setLoading(true);
    try {
      const params = { page, limit: 10, search };
      const res = await api.get('/properties', { params });
      setProperties(res.data.properties);
      setTotal(res.data.total);
    } catch (error) {
      console.error('Failed to fetch properties', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProperties(); }, [page, search]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchProperties();
  };

  const openModal = (property = null) => {
    setEditingProperty(property);
    if (property) {
      setFormData({
        title: property.title, description: property.description, address: property.address,
        city: property.city, state: property.state, zip_code: property.zip_code,
        property_type: property.property_type, bedrooms: property.bedrooms,
        bathrooms: property.bathrooms, square_feet: property.square_feet || '',
        monthly_rent: property.monthly_rent, deposit: property.deposit || '',
        status: property.status, amenities: property.amenities?.join(', ') || '',
      });
    } else {
      setFormData({
        title: '', description: '', address: '', city: '', state: '', zip_code: '',
        property_type: 'apartment', bedrooms: 1, bathrooms: 1, square_feet: '',
        monthly_rent: '', deposit: '', status: 'available', amenities: '',
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const data = {
        ...formData,
        amenities: formData.amenities.split(',').map(a => a.trim()).filter(Boolean),
        bedrooms: parseInt(formData.bedrooms),
        bathrooms: parseFloat(formData.bathrooms),
        square_feet: formData.square_feet ? parseInt(formData.square_feet) : null,
        monthly_rent: parseFloat(formData.monthly_rent),
        deposit: formData.deposit ? parseFloat(formData.deposit) : null,
      };

      if (editingProperty) {
        await api.put(`/properties/${editingProperty.id}`, data);
      } else {
        await api.post('/properties', data);
      }
      setShowModal(false);
      fetchProperties();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save property');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this property?')) return;
    try {
      await api.delete(`/properties/${id}`);
      fetchProperties();
    } catch (error) {
      alert('Failed to delete property');
    }
  };

  const getStatusBadge = (status) => {
    const map = { available: 'success', rented: 'info', maintenance: 'warning' };
    return <span className={`badge badge-${map[status] || 'secondary'}`}>{status}</span>;
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem' }}>
          <input
            className="form-control"
            placeholder="Search properties..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '250px' }}
          />
          <button type="submit" className="btn btn-primary">Search</button>
        </form>
        {user?.role !== 'tenant' && (
          <button className="btn btn-primary" onClick={() => openModal()}>Add Property</button>
        )}
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table className="table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Address</th>
              <th>Type</th>
              <th>Beds/Baths</th>
              <th>Rent</th>
              <th>Status</th>
              {user?.role !== 'tenant' && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>Loading...</td></tr>
            ) : properties.length === 0 ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '2rem' }}>No properties found</td></tr>
            ) : (
              properties.map(prop => (
                <tr key={prop.id}>
                  <td><strong>{prop.title}</strong></td>
                  <td>{prop.city}, {prop.state}</td>
                  <td>{prop.property_type}</td>
                  <td>{prop.bedrooms} / {prop.bathrooms}</td>
                  <td>${Number(prop.monthly_rent).toLocaleString()}</td>
                  <td>{getStatusBadge(prop.status)}</td>
                  {user?.role !== 'tenant' && (
                    <td>
                      <button className="btn btn-secondary btn-sm" onClick={() => openModal(prop)} style={{ marginRight: '0.5rem' }}>Edit</button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(prop.id)}>Delete</button>
                    </td>
                  )}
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
              <h3>{editingProperty ? 'Edit Property' : 'Add Property'}</h3>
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
                  <textarea className="form-control" rows="2" value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
                </div>
                <div className="form-group">
                  <label>Address</label>
                  <input className="form-control" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} required />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>City</label>
                    <input className="form-control" value={formData.city} onChange={(e) => setFormData({ ...formData, city: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>State</label>
                    <input className="form-control" value={formData.state} onChange={(e) => setFormData({ ...formData, state: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Zip Code</label>
                    <input className="form-control" value={formData.zip_code} onChange={(e) => setFormData({ ...formData, zip_code: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Property Type</label>
                    <select className="form-control" value={formData.property_type} onChange={(e) => setFormData({ ...formData, property_type: e.target.value })}>
                      <option value="apartment">Apartment</option>
                      <option value="house">House</option>
                      <option value="condo">Condo</option>
                      <option value="townhouse">Townhouse</option>
                      <option value="studio">Studio</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label>Status</label>
                    <select className="form-control" value={formData.status} onChange={(e) => setFormData({ ...formData, status: e.target.value })}>
                      <option value="available">Available</option>
                      <option value="rented">Rented</option>
                      <option value="maintenance">Maintenance</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Bedrooms</label>
                    <input type="number" className="form-control" value={formData.bedrooms} onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })} min="0" required />
                  </div>
                  <div className="form-group">
                    <label>Bathrooms</label>
                    <input type="number" step="0.5" className="form-control" value={formData.bathrooms} onChange={(e) => setFormData({ ...formData, bathrooms: e.target.value })} min="0" required />
                  </div>
                  <div className="form-group">
                    <label>Sq Ft</label>
                    <input type="number" className="form-control" value={formData.square_feet} onChange={(e) => setFormData({ ...formData, square_feet: e.target.value })} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label>Monthly Rent ($)</label>
                    <input type="number" step="0.01" className="form-control" value={formData.monthly_rent} onChange={(e) => setFormData({ ...formData, monthly_rent: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label>Deposit ($)</label>
                    <input type="number" step="0.01" className="form-control" value={formData.deposit} onChange={(e) => setFormData({ ...formData, deposit: e.target.value })} />
                  </div>
                </div>
                <div className="form-group">
                  <label>Amenities (comma-separated)</label>
                  <input className="form-control" value={formData.amenities} onChange={(e) => setFormData({ ...formData, amenities: e.target.value })} placeholder="parking, laundry, gym" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingProperty ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Properties;
