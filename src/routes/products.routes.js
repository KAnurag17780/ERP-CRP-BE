const { Router } = require('express');
const { z } = require('zod');
const productsController = require('../controllers/products.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = Router();

router.use(authenticate);

// Validation schemas
const createProductSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  sku: z.string().min(1, 'SKU is required').max(100),
  description: z.string().optional().or(z.literal('')),
  unit_price: z.number().min(0, 'Price must be non-negative'),
  current_stock: z.number().int().min(0, 'Stock must be non-negative').optional(),
  low_stock_threshold: z.number().int().min(0).optional(),
  category: z.string().max(100).optional().or(z.literal('')),
});

const updateProductSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  sku: z.string().min(1).max(100).optional(),
  description: z.string().optional().or(z.literal('')),
  unit_price: z.number().min(0).optional(),
  low_stock_threshold: z.number().int().min(0).optional(),
  category: z.string().max(100).optional().or(z.literal('')),
  is_active: z.boolean().optional(),
});

// Routes
router.get('/low-stock', productsController.getLowStock);
router.get('/', productsController.getAll);
router.get('/:id', productsController.getById);
router.post('/', validate(createProductSchema), productsController.create);
router.put('/:id', validate(updateProductSchema), productsController.update);
router.delete('/:id', productsController.remove);

module.exports = router;
