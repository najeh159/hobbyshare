import { z } from 'zod';
import {
  CONDITIONS,
  CURRENCY_CODES,
  REPORT_REASONS,
  REPORT_TARGET_TYPES,
  findCountry,
} from '../constants.js';
import { parseDateOnly } from '../utils/dates.js';
// Keep fallback validation messages in Derja even when a field is missing or
// malformed before a schema-specific message applies.
z.config({
  customError: (issue) => {
    switch (issue.code) {
      case 'invalid_type':
        return issue.input === undefined ? 'هذا الخانة لازم.' : 'نوع القيمة هذا ما صحيحش.';
      case 'too_small':
        return 'القيمة قصيرة برشة.';
      case 'too_big':
        return 'القيمة كبيرة برشة.';
      case 'invalid_format':
        return 'الصيغة هذا ما صحيحش.';
      case 'invalid_value':
        return 'اختار قيمة من اللائحة.';
      default:
        return undefined;
    }
  },
});

const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'استعمل صيغة YYYY-MM-DD للتواريخ.')
  .refine(
    (value) => parseDateOnly(value) !== null,
    'تاريخ الرزنامة هذا ما صحيحش.'
  );
  
const countryCode = z
  .string()
  .trim()
  .refine((value) => Boolean(findCountry(value)), 'اختار بلد مدعوم.');

const location = z.object({
  city: z.string().trim().min(2, 'اكتب المدينة.').max(60),
  countryCode,
});

const image = z
  .string()
  .min(1)
  .max(600)
  .refine(
    (value) => value.startsWith('/uploads/') || /^https?:\/\//.test(value),
    'رابط صورة واحد ما صحيحش.'
  );

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'اكتب اسمك.').max(60),
  email: z.string().trim().toLowerCase().email('اكتب إيميل صحيح.'),
  password: z.string().min(8, 'استعمل 8 حروف على الأقل.').max(72),
  location,
  phone: z.string().trim().max(30).optional().default(''),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('اكتب إيميل صحيح.'),
  password: z.string().min(1, 'اكتب كلمة السر.').max(72),
});

export const verifyEmailSchema = z.object({
  token: z.string().trim().min(20, 'رابط التأكيد هذا ما صحيحش.').max(200),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('اكتب إيميل صحيح.'),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(20, 'رابط تجديد كلمة السر هذا ما صحيحش.').max(200),
  password: z.string().min(8, 'استعمل 8 حروف على الأقل.').max(72),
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
  title: z.string().trim().min(4, 'عطي الحاجة عنوان.').max(100),
  description: z
    .string()
    .trim()
    .min(20, 'وصف الحاجة في 20 حرف على الأقل.')
    .max(2000),
  category: z.string().trim().min(2, 'اختار نوع.').max(40, 'اسم النوع 40 حرف كحد أقصى.'),
  dailyPrice: z.coerce
    .number({ invalid_type_error: 'اكتب سعر النهار.' })
    .positive('سعر النهار لازم يكون أكبر من صفر.')
    .max(100000),
  currency: z.enum(CURRENCY_CODES, { message: 'اختار العملة.' }),
  images: z.array(image).min(1, 'زيد صورة على الأقل.').max(6, 'زيد 6 تصاور كحد أقصى.'),
  location,
  condition: z.enum(CONDITIONS, { message: 'اختار حالة الحاجة.' }),
  availability: z.object({
    from: dateOnly,
    to: dateOnly,
  }),
});

export const updateListingSchema = createListingSchema.partial();

export const categoryRequestSchema = z.object({
  name: z.string().trim().min(2, 'عطي النوع اسم.').max(40, 'اسم النوع 40 حرف كحد أقصى.'),
  note: z.string().trim().max(300, 'خلّي الملاحظة تحت 300 حرف.').optional().default(''),
});

export const categoryRequestReviewSchema = z.object({
  status: z.enum(['approved', 'rejected'], { message: 'اختار تقبل ولا ترفض.' }),
  note: z.string().trim().max(300, 'خلّي الملاحظة تحت 300 حرف.').optional().default(''),
});

export const createBookingSchema = z.object({
  listingId: z.string().min(1, 'اختار حاجة.'),
  startDate: dateOnly,
  endDate: dateOnly,
});

export const createReviewSchema = z.object({
  bookingId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(4, 'اكتب كلمة ولا زوز.').max(600),
});

export const handoverItemSchema = z.object({
  item: z.string().trim().min(1).max(40),
  done: z.boolean(),
});

export const pushSubscribeSchema = z.object({
  endpoint: z.string().trim().url('اشتراك الإشعارات هذا ما صحيحش.').max(1000),
  keys: z.object({
    p256dh: z.string().trim().min(10).max(200),
    auth: z.string().trim().min(4).max(100),
  }),
});

export const pushUnsubscribeSchema = z.object({
  endpoint: z.string().trim().url('اشتراك الإشعارات هذا ما صحيحش.').max(1000),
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
          message: 'تاريخ نهاية السدّ لازم يكون نفس تاريخ البداية ولا بعدها.',
          path: ['endDate'],
        })
    )
    .max(60, 'تنجم تسدّ 60 فترة كحد أقصى في المرة.'),
});

export const listingStatusSchema = z.object({
  status: z.enum(['active', 'paused']),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1, 'اكتب رسالة.').max(2000, 'خلّي الرسالة تحت 2000 حرف.'),
});

export const reportSchema = z.object({
  targetType: z.enum(REPORT_TARGET_TYPES),
  targetId: z.string().min(1, 'اختار شنوّة تبلّغ عليه.'),
  reason: z.enum(REPORT_REASONS, { message: 'اختار سبب.' }),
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
  email: z.string().trim().toLowerCase().email('اكتب إيميل العضو.'),
  permissions: adminPermissionsSchema.optional(),
});

export const adminUpdateSchema = z.object({
  permissions: adminPermissionsSchema,
});
