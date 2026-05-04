const express = require('express');
const router = express.Router();
const tenantController = require('../controllers/tenantController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

router.use(auth);

router.get('/stats', tenantController.getStats);
router.get('/', authorize('admin', 'landlord'), tenantController.getAll);
router.get('/:id', tenantController.getById);
router.post('/', authorize('admin', 'landlord'), tenantController.create);
router.put('/:id', authorize('admin', 'landlord'), tenantController.update);
router.delete('/:id', authorize('admin', 'landlord'), tenantController.delete);

module.exports = router;
