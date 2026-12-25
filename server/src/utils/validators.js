import { z } from 'zod';
import { MOVEMENT_TYPES } from '../models/StockMovement.js';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid identifier format.');

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.').max(160),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters.')
    .max(128)
    .regex(/[A-Za-z]/, 'Password must contain at least one letter.')
    .regex(/[0-9]/, 'Password must contain at least one number.'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please provide a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

export const updateUserSchema = z
  .object({
    role: z.enum(['admin', 'staff']).optional(),
    isActive: z.boolean().optional(),
    name: z.string().trim().min(2).max(120).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required.').max(80),
  description: z.string().trim().max(400).optional().default(''),
});

export const updateCategorySchema = categorySchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update.' }
);

export const supplierSchema = z.object({
  name: z.string().trim().min(2, 'Supplier name is required.').max(140),
  contactPerson: z.string().trim().max(120).optional().default(''),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(160)
    .refine((val) => val === '' || z.string().email().safeParse(val).success, {
      message: 'Please provide a valid email address.',
    })
    .optional()
    .default(''),
  phone: z.string().trim().max(40).optional().default(''),
  address: z.string().trim().max(300).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

export const updateSupplierSchema = supplierSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update.' }
);

const optionalObjectId = z
  .union([objectIdSchema, z.literal(''), z.null()])
  .transform((val) => (val === '' || val === undefined ? null : val))
  .optional();

export const createProductSchema = z.object({
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'SKU must be at least 2 characters.')
    .max(48)
    .regex(/^[A-Z0-9._-]+$/, 'SKU may only contain letters, numbers, dots, underscores, and hyphens.'),
  name: z.string().trim().min(2, 'Product name is required.').max(160),
  description: z.string().trim().max(1000).optional().default(''),
  category: objectIdSchema,
  supplier: optionalObjectId,
  costPrice: z.coerce.number().finite().min(0, 'Cost price cannot be negative.'),
  sellingPrice: z.coerce.number().finite().min(0, 'Selling price cannot be negative.'),
  quantity: z.coerce.number().int('Quantity must be a whole number.').min(0, 'Quantity cannot be negative.').default(0),
  reorderLevel: z.coerce.number().int('Reorder level must be a whole number.').min(0, 'Reorder level cannot be negative.').default(10),
  unit: z.string().trim().min(1).max(24).optional().default('pcs'),
  status: z.enum(['active', 'archived']).optional().default('active'),
});

export const updateProductSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .toUpperCase()
      .min(2)
      .max(48)
      .regex(/^[A-Z0-9._-]+$/, 'SKU may only contain letters, numbers, dots, underscores, and hyphens.')
      .optional(),
    name: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().max(1000).optional(),
    category: objectIdSchema.optional(),
    supplier: optionalObjectId,
    costPrice: z.coerce.number().finite().min(0).optional(),
    sellingPrice: z.coerce.number().finite().min(0).optional(),
    reorderLevel: z.coerce.number().int().min(0).optional(),
    unit: z.string().trim().min(1).max(24).optional(),
    status: z.enum(['active', 'archived']).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update.',
  });

export const createMovementSchema = z.object({
  productId: objectIdSchema,
  movementType: z.enum(MOVEMENT_TYPES),
  quantity: z.coerce.number().int('Quantity must be a whole number.').min(1, 'Quantity must be at least 1.'),
  direction: z.enum(['increase', 'decrease']).optional(),
  reason: z.string().trim().max(300).optional().default(''),
  reference: z.string().trim().max(80).optional().default(''),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
