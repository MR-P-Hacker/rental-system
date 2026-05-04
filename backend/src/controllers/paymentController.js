const Payment = require('../models/Payment');

const paymentController = {
  getAll: async (req, res) => {
    try {
      const { page, limit, status, tenant_id, property_id, date_from, date_to } = req.query;
      const filters = {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 10,
        status: status || '',
        tenant_id: tenant_id || '',
        property_id: property_id || '',
        date_from: date_from || '',
        date_to: date_to || '',
      };

      const result = await Payment.findAll(filters);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch payments', error: error.message });
    }
  },

  getById: async (req, res) => {
    try {
      const payment = await Payment.findById(req.params.id);
      if (!payment) {
        return res.status(404).json({ success: false, message: 'Payment not found' });
      }
      res.json({ success: true, data: payment });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch payment', error: error.message });
    }
  },

  create: async (req, res) => {
    try {
      const payment = await Payment.create(req.body);
      res.status(201).json({ success: true, message: 'Payment record created', data: payment });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create payment', error: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const existing = await Payment.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Payment not found' });
      }

      const payment = await Payment.update(req.params.id, req.body);
      res.json({ success: true, message: 'Payment updated', data: payment });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update payment', error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const existing = await Payment.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Payment not found' });
      }

      await Payment.delete(req.params.id);
      res.json({ success: true, message: 'Payment deleted' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete payment', error: error.message });
    }
  },

  getStats: async (req, res) => {
    try {
      const ownerId = req.user.role === 'landlord' ? req.user.id : null;
      const stats = await Payment.getStats(ownerId);
      res.json({ success: true, data: stats });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch stats', error: error.message });
    }
  },
};

module.exports = paymentController;
