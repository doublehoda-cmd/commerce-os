import { Hono } from 'hono';
import { CreateCheckoutDTOSchema } from '@commerce-os/shared-types';

const ordersRouter = new Hono<{ Bindings: any; Variables: any }>();

ordersRouter.post('/checkout', async (c) => {
  const supabase = c.get('supabase');
  const tenantId = c.get('tenantId');
  const salesChannel = c.get('salesChannel'); // مستخرج تلقائياً من الـ Host header عبر الـ Middleware
  const user = c.get('user'); // بيانات المشتري إذا كان مسجلاً

  const body = await c.req.json();
  const parseResult = CreateCheckoutDTOSchema.safeParse(body);
  
  if (!parseResult.success) {
    return c.json({ error: 'بيانات الطلب غير صالحة', details: parseResult.error.format() }, 400);
  }

  const { items, shipping_address } = parseResult.data;
  
  let subtotalAmount = 0;
  const processedItems = [];
  
  // نسبة عمولة المنصة الثابتة للسوق العام (مثال: 5%)
  const MARKETPLACE_COMMISSION_RATE = 0.05; 

  // 1. معالجة وتدقيق المنتجات وحساب أسعارها ديناميكياً من قاعدة البيانات لحمايتها من التلاعب
  for (const item of items) {
    const { data: product, error } = await supabase
      .from('tenant_products')
      .select('id, base_price, pricing_type, tenant_id')
      .eq('id', item.product_id)
      .single();

    if (error || !product) {
      return c.json({ error: `المنتج ذو المعرف ${item.product_id} غير موجود` }, 404);
    }

    // التأكد أن المنتجات تتبع لنفس المتجر إذا كنا نشتري من متجر مستقل
    if (salesChannel === 'STORE_FRONT' && product.tenant_id !== tenantId) {
      return c.json({ error: 'لا يمكن خلط منتجات متاجر مختلفة داخل سلة شراء المتجر المستقل' }, 400);
    }

    // احتساب السعر بناءً على محرك التسعير الديناميكي للمنصة
    let itemPrice = Number(product.base_price);
    if (product.pricing_type === 'WEIGHT' && item.pricing_inputs?.weight_g) {
      itemPrice = itemPrice * item.pricing_inputs.weight_g;
    } else if (product.pricing_type === 'AREA' && item.pricing_inputs?.width_cm && item.pricing_inputs?.height_cm) {
      itemPrice = itemPrice * (item.pricing_inputs.width_cm * item.pricing_inputs.height_cm);
    }

    const itemTotal = itemPrice * item.quantity;
    subtotalAmount += itemTotal;

    processedItems.push({
      tenant_product_id: product.id,
      quantity: item.quantity,
      price_at_purchase: itemPrice,
      pricing_inputs_snapshot: item.pricing_inputs || {},
      product_tenant_id: product.tenant_id // حفظ معرف التاجر لتوثيق الطلبات المجمعة في الماركت بليس
    });
  }

  // 2. تطبيق قواعد العمل الحاسمة للعمولات (Critical Business Rules)
  let platformCommission = 0;
  if (salesChannel === 'MARKETPLACE') {
    platformCommission = subtotalAmount * MARKETPLACE_COMMISSION_RATE;
  } else {
    platformCommission = 0; // التاجر لا يدفع أي عمولة للمنصة عند البيع من رابطه الخاص
  }

  const shippingAmount = 50.00; // سعر شحن افتراضي مؤقتاً لحين بناء نظام الشحن اللوجستي بمصر في الخطوة القادمة
  const totalAmount = subtotalAmount + shippingAmount;

  // 3. حفظ الطلب الرئيسي في قاعدة البيانات
  // ملاحظة: في الماركت بليس التوجيه يتم للتاجر صاحب المنتج الأول كمثال، أو يتم فصل الطلبات لاحقاً
  const targetTenant = salesChannel === 'STORE_FRONT' ? tenantId : processedItems[0].product_tenant_id;

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      tenant_id: targetTenant,
      customer_id: user?.sub || null, // اختياري في حال الشراء كـ زائر (Guest)
      sales_channel: salesChannel,
      subtotal_amount: subtotalAmount,
      shipping_amount: shippingAmount,
      platform_commission: platformCommission,
      total_amount: totalAmount,
      shipping_address: shipping_address,
      status: 'PENDING'
    })
    .select()
    .single();

  if (orderError) {
    return c.json({ error: 'فشل في تسجيل الطلب الرئيسي', details: orderError.message }, 500);
  }

  // 4. حفظ تفاصيل المنتجات الملحقة بالطلب (Order Items)
  const itemsToInsert = processedItems.map(item => ({
    order_id: order.id,
    tenant_product_id: item.tenant_product_id,
    quantity: item.quantity,
    price_at_purchase: item.price_at_purchase,
    pricing_inputs_snapshot: item.pricing_inputs_snapshot
  }));

  const { error: itemsError } = await supabase
    .from('order_items')
    .insert(itemsToInsert);

  if (itemsError) {
    return c.json({ error: 'فشل في حفظ تفاصيل المنتجات للطلب وبدء المعاملة المالية', details: itemsError.message }, 500);
  }

  return c.json({
    success: true,
    message: 'تم تسجيل الطلب بنجاح وهو قيد المراجعة والتحويل للشحن',
    order_id: order.id,
    sales_channel,
    financials: {
      subtotal: subtotalAmount,
      commission_collected: platformCommission,
      shipping: shippingAmount,
      total: totalAmount
    }
  }, 201);
});

export { ordersRouter };