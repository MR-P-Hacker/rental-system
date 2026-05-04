const Tenant = require('../models/Tenant');
const User = require('../models/User');
const Property = require('../models/Property');

const tenantController = {
  getAll: async (req, res) => {
    try {
      const { page, limit, search, status, property_id } = req.query;
      const filters = {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 10,
        search: search || '',
        status: status || '',
        property_id: property_id || '',
      };

      if (req.user.role === 'landlord') {
        const props = await Property.findAll({ owner_id: req.user.id, limit: 1000 });
        if (props.properties.length === 0) {
          return res.json({ tenants: [], total: 0 });
        }
        filters.property_id = null;
      }

      const result = await Tenant.findAll(filters);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch tenants', error: error.message });
    }
  },

  getById: async (req, res) => {
    try {
      const tenant = await Tenant.findById(req.params.id);
      if (!tenant) {
        return res.status(404).json({ success: false, message: 'Tenant not found' });
      }
      res.json({ success: true, data: tenant });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch tenant', error: error.message });
    }
  },

  create: async (req, res) => {
    try {
      const tenant = await Tenant.create(req.body);
      res.status(201).json({ success: true, message: 'Tenant created', data: tenant });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create tenant', error: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const existing = await Tenant.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Tenant not found' });
      }

      const tenant = await Tenant.update(req.params.id, req.body);
      res.json({ success: true, message: 'Tenant updated', data: tenant });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update tenant', error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const existing = await Tenant.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Tenant not found' });
      }

      await Tenant.delete(req.params.id);
      res.json({ success: true, message: 'Tenant deleted' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete tenant', error: error.message });
    }
  },

  getStats: async (req, res) => {
    try {
      const ownerId = req.user.role === 'landlord' ? req.user.id : null;
      const stats = await Tenant.getStats(ownerId);
      res.json({ success: true, data: stats });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch stats', error: error.message });
    }
  },
};

module.exports = tenantController;
