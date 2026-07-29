const { Router } = require('express');
const { z } = require('zod');
const ordersController = require('../controllers/orders.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = Router();

router.use(authenticate);

// Validation schemas
const createOrderSchema = z.object({
  contact_id: z.string().uuid('Invalid contact ID').optional().nullable(),
  items: z.array(
    z.object({
      product_id: z.string().uuid('Invalid product ID'),
      quantity: z.number().int().positive('Quantity must be a positive integer'),
      unit_price: z.number().min(0).optional(),
    })
  ).min(1, 'Order must have at least one item'),
  notes: z.string().optional().or(z.literal('')),
  tax_rate: z.number().min(0).max(100).optional(),
});

const updateStatusSchema = z.object({
  status: z.enum(['confirmed', 'shipped', 'delivered', 'cancelled'], {
    errorMap: () => ({ message: 'Invalid order status' }),
  }),
});

// Routes
router.get('/dashboard-stats', ordersController.getDashboardStats);
router.get('/', ordersController.getAll);
router.get('/:id', ordersController.getById);
router.post('/', validate(createOrderSchema), ordersController.create);
router.put('/:id/status', validate(updateStatusSchema), ordersController.updateStatus);

module.exports = router;
