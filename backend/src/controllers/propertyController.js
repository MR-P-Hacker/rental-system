const Property = require('../models/Property');

const propertyController = {
  getAll: async (req, res) => {
    try {
      const { page, limit, search, status, property_type } = req.query;
      const filters = {
        page: parseInt(page) || 1,
        limit: parseInt(limit) || 10,
        search: search || '',
        status: status || '',
        property_type: property_type || '',
      };

      if (req.user.role === 'landlord') {
        filters.owner_id = req.user.id;
      }

      const result = await Property.findAll(filters);
      res.json({ success: true, ...result });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch properties', error: error.message });
    }
  },

  getById: async (req, res) => {
    try {
      const property = await Property.findById(req.params.id);
      if (!property) {
        return res.status(404).json({ success: false, message: 'Property not found' });
      }

      if (req.user.role === 'landlord' && property.owner_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }

      res.json({ success: true, data: property });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch property', error: error.message });
    }
  },

  create: async (req, res) => {
    try {
      const propertyData = { ...req.body, owner_id: req.user.id };
      const property = await Property.create(propertyData);
      res.status(201).json({ success: true, message: 'Property created', data: property });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to create property', error: error.message });
    }
  },

  update: async (req, res) => {
    try {
      const existing = await Property.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Property not found' });
      }

      if (req.user.role === 'landlord' && existing.owner_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }

      const property = await Property.update(req.params.id, req.body);
      res.json({ success: true, message: 'Property updated', data: property });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to update property', error: error.message });
    }
  },

  delete: async (req, res) => {
    try {
      const existing = await Property.findById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Property not found' });
      }

      if (req.user.role === 'landlord' && existing.owner_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
      }

      await Property.delete(req.params.id);
      res.json({ success: true, message: 'Property deleted' });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to delete property', error: error.message });
    }
  },

  getStats: async (req, res) => {
    try {
      const ownerId = req.user.role === 'landlord' ? req.user.id : null;
      const stats = await Property.getStats(ownerId);
      res.json({ success: true, data: stats });
    } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch stats', error: error.message });
    }
  },
};

module.exports = propertyController;
