"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VerifyHandoverDTOSchema = exports.BatchAssignShipmentsDTOSchema = exports.CreateRouteTripDTOSchema = exports.CreateCheckoutDTOSchema = exports.CheckoutItemSchema = exports.CalculatePriceDTOSchema = exports.CreateProductDTOSchema = void 0;
const zod_1 = require("zod");
// 1. مخطط إنشاء منتج جديد للتاجر
exports.CreateProductDTOSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, "اسم المنتج مطلوب ويجب أن يكون أكثر من حرفين"),
    description: zod_1.z.string().optional(),
    base_price: zod_1.z.number().positive("السعر الأساسي يجب أن يكون رقماً موجباً"),
    pricing_type: zod_1.z.enum(['FIXED', 'WEIGHT', 'DIMENSION']),
    weight_g: zod_1.z.number().nonnegative().optional(),
    area_cm2: zod_1.z.number().nonnegative().optional(),
    images: zod_1.z.array(zod_1.z.string().url("رابط الصورة غير صالح")).min(1, "يجب إضافة صورة واحدة على الأقل للمنتج"),
});
// 2. مخطط مدخلات محرك التسعير الديناميكي
exports.CalculatePriceDTOSchema = zod_1.z.object({
    product_id: zod_1.z.string().uuid("معرف المنتج غير صالح"),
    weight_g: zod_1.z.number().nonnegative().optional(),
    area_cm2: zod_1.z.number().nonnegative().optional(),
    quantity: zod_1.z.number().int().positive().default(1),
});
// 3. مخطط عناصر سلة المشتريات التابعة للطلب
exports.CheckoutItemSchema = zod_1.z.object({
    product_id: zod_1.z.string().uuid("معرف المنتج غير صالح"),
    quantity: zod_1.z.number().int().positive("الكمية يجب أن تكون 1 أو أكثر"),
    weight_g: zod_1.z.number().nonnegative().optional(),
    area_cm2: zod_1.z.number().nonnegative().optional(),
});
// 4. مخطط إتمام الطلب وعناوين الشحن بجمهورية مصر العربية
exports.CreateCheckoutDTOSchema = zod_1.z.object({
    items: zod_1.z.array(exports.CheckoutItemSchema).min(1, "يجب أن تحتوي السلة على منتج واحد على الأقل"),
    shipping_address: zod_1.z.object({
        governorate: zod_1.z.string().min(2, "المحافظة مطلوبة"), // تم التصحيح هنا باستخدام تعليق JS صائب
        city: zod_1.z.string().min(2, "المدينة أو المنطقة مطلوبة"),
        street: zod_1.z.string().min(5, "العنوان التفصيلي مطلوب"),
        phone: zod_1.z.string().regex(/^01[0125][0-9]{8}$/, "رقم الهاتف المحمول المصري غير صحيح"),
    }),
});
// 5. DTO لإنشاء رحلة مجدولة لمندوب أو خط سير لوجستي
exports.CreateRouteTripDTOSchema = zod_1.z.object({
    line_id: zod_1.z.string().uuid(),
    driver_id: zod_1.z.string().uuid(),
    max_capacity_kg: zod_1.z.number().int().positive().default(500),
    dispatch_date: zod_1.z.string().datetime(),
});
// 6. DTO لتجميع الشحنات داخل رحلة معينة (Batching Assignment)
exports.BatchAssignShipmentsDTOSchema = zod_1.z.object({
    trip_id: zod_1.z.string().uuid(),
    shipment_ids: zod_1.z.array(zod_1.z.string().uuid()).min(1, "يجب تحديد شحنة واحدة على الأقل لإضافتها للرحلة"),
});
// 7. DTO للتحقق من تسليم الشحنة عبر الـ QR Code الآمن (Handover Verification)
exports.VerifyHandoverDTOSchema = zod_1.z.object({
    shipment_id: zod_1.z.string().uuid(),
    qr_token: zod_1.z.string().min(10, "رمز الـ QR غير صالح"),
    next_status: zod_1.z.enum(['HUB_COLLECTED', 'HUB_ARRIVED', 'DELIVERED']),
    target_hub_id: zod_1.z.string().uuid().optional(),
});
