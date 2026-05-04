const express = require('express');
const router = express.Router();
const propertyController = require('../controllers/propertyController');
const auth = require('../middleware/auth');
const authorize = require('../middleware/authorize');

router.use(auth);

router.get('/stats', propertyController.getStats);
router.get('/', propertyController.getAll);
router.get('/:id', propertyController.getById);
router.post('/', authorize('admin', 'landlord'), propertyController.create);
router.put('/:id', authorize('admin', 'landlord'), propertyController.update);
router.delete('/:id', authorize('admin', 'landlord'), propertyController.delete);

module.exports = router;
