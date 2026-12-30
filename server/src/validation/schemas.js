import { z } from 'zod';
import {
  CONDITIONS,
  CURRENCY_CODES,
  REPORT_REASONS,
  REPORT_TARGET_TYPES,
  findCountry,
} from '../constants.js';
import { parseDateOnly } from '../utils/dates.js';
// Keep fallback validation messages readable in English even when a field is
// missing or malformed before a schema-specific message applies.
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case 'invalid_type':
        return issue.input === undefined ? 'This field is required.' : 'Invalid value type.';
      case 'too_small':
        return 'Value is too short.';
      case 'too_big':
        return 'Value is too large.';
      case 'invalid_format':
        return 'Invalid format.';
      case 'invalid_value':
        return 'Select a value from the list.';
      default:
        return undefined;
    }
  },
});

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the format YYYY-MM-DD for dates.')
  .refine(
    (value) => parseDateOnly(value) !== null,
    'Invalid calendar date.'
  );
  
const countryCode = z
  .string()
  .trim()
  .refine((value) => Boolean(findCountry(value)), 'Select a supported country.');

const location = z.object({
  city: z.string().trim().min(2, 'Enter the city.').max(60),
  countryCode,
});

const image = z
  .string()
  .min(1)
  .max(600)
  .refine(
    (value) => value.startsWith('/uploads/') || /^https?:\/\//.test(value),
    'Invalid image URL.'
  );

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email.'),
  password: z.string().min(8, 'Use at least 8 characters.').max(72),
  location,
  phone: z.string().trim().max(30).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email.'),
  password: z.string().min(1, 'Enter your password.').max(72),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(20, 'Invalid confirmation link.').max(200),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email.'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, 'Invalid password reset link.').max(200),
  password: z.string().min(8, 'Use at least 8 characters.').max(72),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  bio: z.string().trim().max(500).optional(),
  avatar: z.string().trim().max(600).optional(),
  phone: z.string().trim().max(30).optional(),
  preferredCurrency: z.enum(CURRENCY_CODES).optional(),
  emailNotifications: z.boolean().optional(),
  location: location.optional(),
});

export const createListingSchema = z.object({
  title: z.string().trim().min(4, 'Give the item a title.').max(100),
  description: z
    .string()
    .trim()
    .min(20, 'Describe the item in at least 20 characters.')
    .max(2000),
  category: z.string().trim().min(2, 'Select a category.').max(40, 'Category name can be up to 40 characters long.'),
  dailyPrice: z.coerce
    .number({ invalid_type_error: 'Enter a daily price.' })
    .positive('Daily price must be greater than zero.')
    .max(100000),
  currency: z.enum(CURRENCY_CODES, { message: 'Select a currency.' }),
  images: z.array(image).min(1, 'Add at least one image.').max(6, 'You can upload up to 6 images.'),
  location,
  condition: z.enum(CONDITIONS, { message: 'Select the item condition.' }),
  availability: z.object({
    from: dateOnly,
    to: dateOnly,
  }),
});

export const updateListingSchema = createListingSchema.partial();

export const categoryRequestSchema = z.object({
  name: z.string().trim().min(2, 'Give the category a name.').max(40, 'Category name can be up to 40 characters long.'),
  note: z.string().trim().max(300, 'Keep the note under 300 characters.').optional().default(''),
});

export const categoryRequestReviewSchema = z.object({
  status: z.enum(['approved', 'rejected'], { message: 'Select approve or reject.' }),
  note: z.string().trim().max(300, 'Keep the note under 300 characters.').optional().default(''),
});

export const createBookingSchema = z.object({
  listingId: z.string().min(1, 'Select an item.'),
  startDate: dateOnly,
  endDate: dateOnly,
});

export const createReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(4, 'Write a comment.').max(600),
});

export const handoverItemSchema = z.object({
  item: z.string().trim().min(1).max(40),
  done: z.boolean(),
});

export const pushSubscribeSchema = z.object({
  endpoint: z.string().trim().url('Invalid notification subscription.').max(1000),
  keys: z.object({
    p256dh: z.string().trim().min(10).max(200),
    auth: z.string().trim().min(4).max(100),
  }),
});

export const pushUnsubscribeSchema = z.object({
  endpoint: z.string().trim().url('Invalid notification subscription.').max(1000),
});

export const blockedDatesSchema = z.object({
  ranges: z
    .array(
      z
        .object({
          startDate: dateOnly,
          endDate: dateOnly,
          note: z.string().trim().max(120).optional().default(''),
        })
        .refine((range) => range.endDate >= range.startDate, {
          message: 'End date must be the same as or after the start date.',
          path: ['endDate'],
        })
    )
    .max(60, 'You can block up to 60 periods at a time.'),
});

export const listingStatusSchema = z.object({
  status: z.enum(['active', 'paused']),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1, 'Enter a message.').max(2000, 'Keep the message under 2000 characters.'),
});

export const reportSchema = z.object({
  targetType: z.enum(REPORT_TARGET_TYPES),
  targetId: z.string().min(1, 'Select what you are reporting.'),
  reason: z.enum(REPORT_REASONS, { message: 'Select a reason.' }),
  details: z.string().trim().max(600).optional().default(''),
});

export const reportUpdateSchema = z.object({
  status: z.enum(['open', 'resolved', 'dismissed']),
  note: z.string().trim().max(400).optional().default(''),
  action: z.enum(['none', 'hide_listing', 'restore_listing', 'remove_review']).optional().default('none'),
});

const adminPermissionsSchema = z
  .object({
    stats: z.boolean().optional(),
    reports: z.boolean().optional(),
    members: z.boolean().optional(),
    categories: z.boolean().optional(),
    emails: z.boolean().optional(),
  })
  .partial();

export const adminGrantSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter the member\'s email.'),
  permissions: adminPermissionsSchema.optional(),
});

export const adminUpdateSchema = z.object({
  permissions: adminPermissionsSchema,
});
