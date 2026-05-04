const MaintenanceRequest = require('../models/MaintenanceRequest');

const maintenanceController = {
  getAll: async (req, res) => {
    try {
      const { page, limit, status, priority, property_id, tenant_id } = req.query;
      const filters = {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 10,
        status: status || '',
        priority: priority || '',
        property_id: property_id || '',
        tenant_id: tenant_id || '',
      };

      if (req.user.role === 'tenant') {
        const pool = require('../config/database');
        const tenantResult = await pool.query('SELECT id FROM tenants WHERE user_id = $1', [req.user.id]);
        if (tenantResult.rows.length > 0) {
          filters.tenant_id = tenantResult.rows[0].id;
        } else {
          return res.json({ requests: [], total: 0 });
        }
      }

      const result = await MaintenanceRequest.findAll(filters);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch maintenance requests', error: error.message });
    }
  },

  getById: async (req, res) => {
    try {
      const request = await MaintenanceRequest.findById(req.params.id);
      if (!request) {
        return res.status(404).json({ success: false, message: 'Maintenance request not found' });
      }
      res.json({ success: true, data: request });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch maintenance request', error: error.message });
    }
  },

  create: async (req, res) => {
    try {
      const pool = require('../config/database');
      const tenantResult = await pool.query('SELECT id FROM tenants WHERE user_id = $1', [req.user.id]);

      if (tenantResult.rows.length === 0) {
        return res.status(400).json({ success: false, message: 'Tenant profile not found' });
      }

      const requestData = { ...req.body, tenant_id: tenantResult.rows[0].id };
      const request = await MaintenanceRequest.create(requestData);
      res.status(201).json({ success: true, message: 'Maintenance request created', data: request });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create maintenance request', error: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const existing = await MaintenanceRequest.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Maintenance request not found' });
      }

      const request = await MaintenanceRequest.update(req.params.id, req.body);
      res.json({ success: true, message: 'Maintenance request updated', data: request });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update maintenance request', error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const existing = await MaintenanceRequest.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Maintenance request not found' });
      }

      await MaintenanceRequest.delete(req.params.id);
      res.json({ success: true, message: 'Maintenance request deleted' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete maintenance request', error: error.message });
    }
  },

  getStats: async (req, res) => {
    try {
      const ownerId = req.user.role === 'landlord' ? req.user.id : null;
      const stats = await MaintenanceRequest.getStats(ownerId);
      res.json({ success: true, data: stats });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch stats', error: error.message });
    }
  },
};

module.exports = maintenanceController;
