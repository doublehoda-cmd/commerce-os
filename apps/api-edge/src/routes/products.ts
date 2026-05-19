import { Hono } from 'hono';
import { CreateProductDTOSchema, CalculatePriceDTOSchema } from '@commerce-os/shared-types';

const productsRouter = new Hono<{ Bindings: any; Variables: any }>();

// 1. إنشاء منتج جديد (خاص بالتاجر فقط ومحمي بـ RLS والـ Auth)
productsRouter.post('/', async (c) => {
  const supabase = c.get('supabase');
  const tenantId = c.get('tenantId');
  
  if (!tenantId) {
    return c.json({ error: 'لا يمكن إنشاء منتج خارج سياق متجر مستقل' }, 400);
  }

  const body = await c.req.json();
  const parseResult = CreateProductDTOSchema.safeParse(body);
  
  if (!parseResult.success) {
    return c.json({ error: 'بيانات المنتج غير صالحة', details: parseResult.error.format() }, 400);
  }

  const productData = parseResult.data;

  // إدخال البيانات في قاعدة البيانات مع تفعيل الـ RLS تلقائياً عبر سياق الهيدر الممرر
  const { data, error } = await supabase
    .from('tenant_products')
    .insert({
      tenant_id: tenantId,
      catalog_product_id: productData.catalog_product_id || null,
      name: productData.name,
      slug: productData.slug,
      pricing_type: productData.pricing_type,
      base_price: productData.base_price,
      pricing_metadata: productData.pricing_metadata,
      images: productData.images,
      is_published: productData.is_published
    })
    .select()
    .single();

  if (error) {
    return c.json({ error: 'فشل حفظ المنتج في قاعدة البيانات', message: error.message }, 500);
  }

  return c.json({ success: true, data }, 201);
});

// 2. محرك الاحتساب الديناميكي للأسعار عند الطلب (Dynamic Pricing Engine)
productsRouter.post('/calculate-price', async (c) => {
  const supabase = c.get('supabase');
  const body = await c.req.json();
  
  const parseResult = CalculatePriceDTOSchema.safeParse(body);
  if (!parseResult.success) {
    return c.json({ error: 'المدخلات الحسابية للتسعير غير مكتملة', details: parseResult.error.format() }, 400);
  }

  const { product_id, inputs } = parseResult.data;

  // جلب المنتج وسياق التسعير الخاص به من الـ Edge Cache أو قاعدة البيانات مباشرة
  const { data: product, error } = await supabase
    .from('tenant_products')
    .select('base_price, pricing_type, pricing_metadata')
    .eq('id', product_id)
    .single();

  if (error || !product) {
    return c.json({ error: 'المنتج غير موجود' }, 404);
  }

  let finalPrice = Number(product.base_price);

  // تشغيل خوارزميات محرك التسعير بناءً على النوع المختار
  switch (product.pricing_type) {
    case 'WEIGHT':
      if (!inputs.weight_g) return c.json({ error: 'الوزن بالغرام مطلوب لحساب سعر هذا المنتج' }, 400);
      // حساب السعر: السعر الأساسي لكل غرام * الوزن الفعلي
      finalPrice = Number(product.base_price) * inputs.weight_g;
      break;

    case 'AREA':
      if (!inputs.width_cm || !inputs.height_cm) {
        return c.json({ error: 'العرض والارتفاع بالسنتيمتر مطلوبان لحساب سعر هذا المنتج' }, 400);
      }
      // حساب السعر: السعر الأساسي لكل سم² * المساحة الإجمالية
      const area = inputs.width_cm * inputs.height_cm;
      finalPrice = Number(product.base_price) * area;
      break;

    case 'FIXED':
    default:
      finalPrice = Number(product.base_price);
      break;
  }

  return c.json({
    product_id,
    pricing_type: product.pricing_type,
    calculated_price: parseFloat(finalPrice.toFixed(2)),
    currency: 'EGP'
  });
});

export { productsRouter };