const { Router } = require('express');
const { z } = require('zod');
const contactsController = require('../controllers/contacts.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = Router();

// All contact routes require authentication
router.use(authenticate);

// Validation schemas
const createContactSchema = z.object({
  name: z.string().min(1, 'Name is required').max(255),
  email: z.string().email('Invalid email').optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  company: z.string().max(255).optional().or(z.literal('')),
  status: z.enum(['lead', 'prospect', 'customer', 'churned']).optional(),
  notes: z.string().optional().or(z.literal('')),
});

const updateContactSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(50).optional().or(z.literal('')),
  company: z.string().max(255).optional().or(z.literal('')),
  status: z.enum(['lead', 'prospect', 'customer', 'churned']).optional(),
  notes: z.string().optional().or(z.literal('')),
});

// Routes
router.get('/', contactsController.getAll);
router.get('/:id', contactsController.getById);
router.post('/', validate(createContactSchema), contactsController.create);
router.put('/:id', validate(updateContactSchema), contactsController.update);
router.delete('/:id', contactsController.remove);

module.exports = router;
