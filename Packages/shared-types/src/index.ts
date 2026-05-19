import { z } from 'zod';

// 1. مخطط إنشاء منتج جديد للتاجر
export const CreateProductDTOSchema = z.object({
  name: z.string().min(2, "اسم المنتج مطلوب ويجب أن يكون أكثر من حرفين"),
  description: z.string().optional(),
  base_price: z.number().positive("السعر الأساسي يجب أن يكون رقماً موجباً"),
  pricing_type: z.enum(['FIXED', 'WEIGHT', 'DIMENSION']),
  weight_g: z.number().nonnegative().optional(),
  area_cm2: z.number().nonnegative().optional(),
  images: z.array(z.string().url("رابط الصورة غير صالح")).min(1, "يجب إضافة صورة واحدة على الأقل للمنتج"),
});

export type CreateProductDTO = z.infer<typeof CreateProductDTOSchema>;

// 2. مخطط مدخلات محرك التسعير الديناميكي
export const CalculatePriceDTOSchema = z.object({
  product_id: z.string().uuid("معرف المنتج غير صالح"),
  weight_g: z.number().nonnegative().optional(),
  area_cm2: z.number().nonnegative().optional(),
  quantity: z.number().int().positive().default(1),
});

export type CalculatePriceDTO = z.infer<typeof CalculatePriceDTOSchema>;

// 3. مخطط عناصر سلة المشتريات التابعة للطلب
export const CheckoutItemSchema = z.object({
  product_id: z.string().uuid("معرف المنتج غير صالح"),
  quantity: z.number().int().positive("الكمية يجب أن تكون 1 أو أكثر"),
  weight_g: z.number().nonnegative().optional(),
  area_cm2: z.number().nonnegative().optional(),
});

export type CheckoutItem = z.infer<typeof CheckoutItemSchema>;

// 4. مخطط إتمام الطلب وعناوين الشحن بجمهورية مصر العربية
export const CreateCheckoutDTOSchema = z.object({
  items: z.array(CheckoutItemSchema).min(1, "يجب أن تحتوي السلة على منتج واحد على الأقل"),
  shipping_address: z.object({
    governorate: z.string().min(2, "المحافظة مطلوبة"), // تم التصحيح هنا باستخدام تعليق JS صائب
    city: z.string().min(2, "المدينة أو المنطقة مطلوبة"),
    street: z.string().min(5, "العنوان التفصيلي مطلوب"),
    phone: z.string().regex(/^01[0125][0-9]{8}$/, "رقم الهاتف المحمول المصري غير صحيح"),
  }),
});

export type CreateCheckoutDTO = z.infer<typeof CreateCheckoutDTOSchema>;

// 5. DTO لإنشاء رحلة مجدولة لمندوب أو خط سير لوجستي
export const CreateRouteTripDTOSchema = z.object({
  line_id: z.string().uuid(),
  driver_id: z.string().uuid(),
  max_capacity_kg: z.number().int().positive().default(500),
  dispatch_date: z.string().datetime(),
});

export type CreateRouteTripDTO = z.infer<typeof CreateRouteTripDTOSchema>;

// 6. DTO لتجميع الشحنات داخل رحلة معينة (Batching Assignment)
export const BatchAssignShipmentsDTOSchema = z.object({
  trip_id: z.string().uuid(),
  shipment_ids: z.array(z.string().uuid()).min(1, "يجب تحديد شحنة واحدة على الأقل لإضافتها للرحلة"),
});

export type BatchAssignShipmentsDTO = z.infer<typeof BatchAssignShipmentsDTOSchema>;

// 7. DTO للتحقق من تسليم الشحنة عبر الـ QR Code الآمن (Handover Verification)
export const VerifyHandoverDTOSchema = z.object({
  shipment_id: z.string().uuid(),
  qr_token: z.string().min(10, "رمز الـ QR غير صالح"),
  next_status: z.enum(['HUB_COLLECTED', 'HUB_ARRIVED', 'DELIVERED']),
  target_hub_id: z.string().uuid().optional(),
});

export type VerifyHandoverDTO = z.infer<typeof VerifyHandoverDTOSchema>;