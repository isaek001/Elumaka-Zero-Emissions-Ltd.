import { z } from 'zod'

const phoneRegex = /^(\+?234|0)[789][01]\d{8}$/

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(3, 'Enter your full name').max(80, 'Name is too long'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    phone: z
      .string()
      .trim()
      .min(1, 'Phone number is required')
      .refine((value) => phoneRegex.test(value.replace(/[\s-]/g, '')), 'Enter a valid Nigerian phone number'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
    acceptTerms: z.literal(true, {
      errorMap: () => ({ message: 'Please accept the terms to continue' }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
})

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/\d/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  })

export const profileSchema = z.object({
  fullName: z.string().trim().min(3, 'Enter your full name').max(80),
  phone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .refine((value) => phoneRegex.test(value.replace(/[\s-]/g, '')), 'Enter a valid Nigerian phone number'),
  address: z.string().trim().max(240).optional().or(z.literal('')),
  city: z.string().trim().max(80).optional().or(z.literal('')),
  state: z.string().trim().max(80).optional().or(z.literal('')),
})

export const checkoutSchema = z.object({
  customerName: z.string().trim().min(3, 'Enter the full name of the recipient'),
  customerEmail: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  customerPhone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .refine((value) => phoneRegex.test(value.replace(/[\s-]/g, '')), 'Enter a valid Nigerian phone number'),
  fulfilmentMethod: z.literal('delivery').optional(),
  state: z.string().trim().min(1, 'Select a state'),
  city: z.string().trim().min(2, 'Enter your city or town'),
  address: z.string().trim().min(8, 'Enter a delivery address (street, area, landmark)'),
  notes: z.string().trim().max(500, 'Keep instructions under 500 characters').optional().or(z.literal('')),
  paymentProvider: z.enum(['paystack']),
  couponCode: z.string().trim().optional().or(z.literal('')),
})

export const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Select a rating').max(5),
  title: z.string().trim().max(100, 'Keep the title under 100 characters').optional().or(z.literal('')),
  body: z
    .string()
    .trim()
    .min(10, 'Share at least 10 characters about your experience')
    .max(1200, 'Keep your review under 1200 characters'),
})

/** Leaves room for the daily usage line inside the 2000 characters the server keeps. */
export const MESSAGE_MAX = 1900

export const contactSchema = z.object({
  name: z.string().trim().min(3, 'Enter your name'),
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  phone: z
    .string()
    .trim()
    .min(1, 'Phone number is required')
    .refine((value) => phoneRegex.test(value.replace(/[\s-]/g, '')), 'Enter a valid Nigerian phone number'),
  subject: z.string().trim().min(3, 'Add a short subject'),
  message: z
    .string()
    .trim()
    .min(20, 'Tell us a little more (at least 20 characters)')
    .max(MESSAGE_MAX, `Keep your message under ${MESSAGE_MAX} characters`),
  dailyUsage: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || (/^\d+(\.\d+)?$/.test(value) && Number(value) > 0 && Number(value) <= 100000),
      'Enter a number in kWh, for example 12.5',
    )
    .default(''),
})

/** The daily usage figure travels below the message text, so it reaches the inbox and the saved record. */
export function contactMessageText({ message, dailyUsage }) {
  return dailyUsage ? `${message}\n\nDaily power usage: ${dailyUsage} kWh` : message
}

export const batchSchema = z.object({
  name: z.string().trim().min(3, 'Give the batch a name'),
  shippingDate: z.string().min(1, 'Select a shipping date'),
  expectedArrivalDate: z.string().min(1, 'Select an expected arrival date'),
  origin: z.string().trim().min(2, 'Enter the origin'),
  destination: z.string().trim().min(2, 'Enter the destination'),
  maxCapacity: z.coerce.number().int().min(1, 'Capacity must be at least 1'),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
})

export const productSchema = z.object({
  name: z.string().trim().min(3, 'Enter a product name'),
  categoryId: z.string().min(1, 'Choose a category'),
  brand: z.string().trim().min(1, 'Enter the brand or manufacturer'),
  model: z.string().trim().optional().or(z.literal('')),
  sku: z.string().trim().min(2, 'Enter a SKU'),
  price: z.coerce.number().min(1, 'Enter a selling price'),
  compareAtPrice: z.coerce.number().min(0).optional().default(0),
  stockQuantity: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  lowStockThreshold: z.coerce.number().int().min(0).optional().default(5),
  warranty: z.string().trim().optional().or(z.literal('')),
  shortDescription: z.string().trim().max(220).optional().or(z.literal('')),
  description: z.string().trim().min(20, 'Add a product description'),
  isActive: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
})

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Enter a category name'),
  description: z.string().trim().max(240).optional().or(z.literal('')),
  parentId: z.string().optional().or(z.literal('')),
  imageUrl: z.string().trim().optional().or(z.literal('')),
  sortOrder: z.coerce.number().int().optional().default(0),
  isActive: z.boolean().optional().default(true),
})

export const serviceSchema = z.object({
  title: z.string().trim().min(3, 'Enter a service title'),
  summary: z.string().trim().min(10, 'Add a short summary'),
  description: z.string().trim().min(20, 'Add a description'),
  imageUrl: z.string().trim().optional().or(z.literal('')),
  priceFrom: z.coerce.number().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
})

/** Validate with zod and return {success, data, errors}. */
export function validate(schema, values) {
  const result = schema.safeParse(values)
  if (result.success) return { success: true, data: result.data, errors: {} }
  const errors = {}
  for (const issue of result.error.issues) {
    const key = issue.path[0] ?? '_form'
    if (!errors[key]) errors[key] = issue.message
  }
  return { success: false, data: null, errors }
}
