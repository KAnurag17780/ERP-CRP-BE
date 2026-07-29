const { Router } = require('express');
const { z } = require('zod');
const inventoryController = require('../controllers/inventory.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = Router();

router.use(authenticate);

// Validation schemas
const movementSchema = z.object({
  product_id: z.string().uuid('Invalid product ID'),
  type: z.enum(['in', 'out', 'adjustment'], {
    errorMap: () => ({ message: 'Type must be "in", "out", or "adjustment"' }),
  }),
  quantity: z.number().int().positive('Quantity must be a positive integer'),
  reference: z.string().max(255).optional().or(z.literal('')),
  notes: z.string().optional().or(z.literal('')),
});

// Routes
router.post('/movements', validate(movementSchema), inventoryController.recordMovement);
router.get('/movements', inventoryController.getMovements);

module.exports = router;
