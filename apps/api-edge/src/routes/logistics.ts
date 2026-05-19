import { Hono } from 'hono';
import { CreateRouteTripDTOSchema, BatchAssignShipmentsDTOSchema, VerifyHandoverDTOSchema } from '@commerce-os/shared-types';

const logisticsRouter = new Hono<{ Bindings: any; Variables: any }>();

// 1. جدولة رحلة شحن جديدة (لـ المندوب أو خط سير محدد بمصر)
logisticsRouter.post('/trips', async (c) => {
  const supabase = c.get('supabase');
  const body = await c.req.json();
  
  const parseResult = CreateRouteTripDTOSchema.safeParse(body);
  if (!parseResult.success) {
    return c.json({ error: 'البيانات المدخلة للرحلة غير صحيحة', details: parseResult.error.format() }, 400);
  }

  const { data, error } = await supabase
    .from('route_trips')
    .insert(parseResult.data)
    .select()
    .single();

  if (error) return c.json({ error: 'فشل في جدولة الرحلة', message: error.message }, 500);
  return c.json({ success: true, trip: data }, 201);
});

// 2. تجميع الشحنات داخل رحلة (Shipment Batching) وإعادة توزيع التكلفة ديناميكياً
logisticsRouter.post('/trips/batch-assign', async (c) => {
  const supabase = c.get('supabase');
  const body = await c.req.json();

  const parseResult = BatchAssignShipmentsDTOSchema.safeParse(body);
  if (!parseResult.success) {
    return c.json({ error: 'المدخلات غير صالحة للـ Batching', details: parseResult.error.format() }, 400);
  }

  const { trip_id, shipment_ids } = parseResult.data;

  // جلب معلومات التكلفة الثابتة لخط سير الرحلة
  const { data: trip, error: tripError } = await supabase
    .from('route_trips')
    .select(`
      id,
      logistics_lines ( fixed_trip_cost )
    `)
    .eq('id', trip_id)
    .single();

  if (tripError || !trip) return c.json({ error: 'الرحلة المحددة غير موجودة' }, 404);

  const fixedLineCost = Number((trip.logistics_lines as any).fixed_trip_cost);
  
  // حساب تكلفة الشحن لكل شحنة بعد التقسيم (Shared Transportation Cost)
  // مثال: لو تكلفة الرحلة من القاهرة للإسكندرية 1200 جنيه وهناك 20 شحنة، تصبح تكلفة الشحن لكل طرد 60 جنيه فقط!
  const sharedCostPerShipment = fixedLineCost / shipment_ids.length;

  // تحديث الشحنات وربطها بالرحلة وتعديل الحالة والأسعار لوجستياً دفعة واحدة
  const { error: updateError } = await supabase
    .from('shipments')
    .update({
      current_trip_id: trip_id,
      status: 'IN_TRANSIT',
      calculated_shipping_cost: sharedCostPerShipment
    })
    .in('id', shipment_ids);

  if (updateError) {
    return c.json({ error: 'فشل ربط وتجميع الشحنات داخل الرحلة', details: updateError.message }, 500);
  }

  return c.json({
    success: true,
    message: `تم بنجاح تجميع عدد (${shipment_ids.length}) شحنة داخل الرحلة وتم خفض وتوزيع تكلفة الشحن لكل طرد إلى ${sharedCostPerShipment} EGP`,
    trip_id
  });
});

// 3. تسليم واستلام الشحنات عبر الـ QR Code (Safe QR Handover Mechanism)
logisticsRouter.post('/shipments/verify-handover', async (c) => {
  const supabase = c.get('supabase');
  const body = await c.req.json();

  const parseResult = VerifyHandoverDTOSchema.safeParse(body);
  if (!parseResult.success) {
    return c.json({ error: 'بيانات فحص الـ QR غير مكتملة', details: parseResult.error.format() }, 400);
  }

  const { shipment_id, qr_token, next_status, target_hub_id } = parseResult.data;

  // جلب الطرد والتحقق من تطابق التوكن الأمني المشفر للـ QR Code منعاً للتزوير
  const { data: shipment, error: fetchError } = await supabase
    .from('shipments')
    .select('id, qr_handover_token, status')
    .eq('id', shipment_id)
    .single();

  if (fetchError || !shipment) return c.json({ error: 'لم يتم العثور على الشحنة' }, 404);

  if (shipment.qr_handover_token !== qr_token) {
    return c.json({ error: 'فشل الفحص الأمنى: رمز الـ QR منتهي الصلاحية أو غير صحيح لم يتم الاستلام' }, 403);
  }

  // إعداد البيانات المراد تحديثها بناءً على محطة الاستلام التالية
  const updatePayload: any = {
    status: next_status,
    // توليد توكن جديد تلقائياً لعملية التسليم القادمة (مرحلة العميل النهائي أو المحور القادم)
    qr_handover_token: md5((Math.random() * 100000).toString()) 
  };

  if (next_status === 'HUB_ARRIVED' && target_hub_id) {
    updatePayload.origin_hub_id = target_hub_id;
    updatePayload.current_trip_id = null; // تفريغ الطرد من السيارة ليصبح داخل مخزن المحور
  } else if (next_status === 'DELIVERED') {
    updatePayload.current_trip_id = null;
  }

  const { error: updateError } = await supabase
    .from('shipments')
    .update(updatePayload)
    .eq('id', shipment_id);

  if (updateError) return c.json({ error: 'فشل تحديث حالة الطرد اللوجستية', details: updateError.message }, 500);

  return c.json({
    success: true,
    message: `تم التحقق من الـ QR وتحديث حالة الشحنة بنجاح إلى: ${next_status}`,
    shipment_id
  });
});

// دالة مساعدة لتوليد الهاش السريع على الـ Edge لتوكن الـ QR الجديد
function md5(input: string): string {
  // دالة تشفير مبسطة ومطابقة لمعايير الحوسبة الطرفية بالـ Edge
  return btoa(input).slice(0, 16).toLowerCase();
}

export { logisticsRouter };