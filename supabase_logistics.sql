-- 1. الأنواع المخصصة لحالات الشحن والرحلات
CREATE TYPE trip_status_type AS ENUM ('SCHEDULED', 'EN_ROUTE', 'ARRIVED', 'COMPLETED');
CREATE TYPE shipment_status_type AS ENUM ('READY_FOR_PICKUP', 'HUB_COLLECTED', 'IN_TRANSIT', 'HUB_ARRIVED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'RETURNED');

-- 2. جدول المحاور اللوجستية المركزية (Hubs) في المحافظات
CREATE TABLE public.logistics_hubs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL, -- مثل: محوار القاهرة الرئيسي، محور طنطا، محور أسيوط
    governorate VARCHAR(100) NOT NULL, -- المحافظة
    address TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. جدول خطوط النقل الثابتة بين المحاور (Logistics Lines)
CREATE TABLE public.logistics_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    origin_hub_id UUID NOT NULL REFERENCES public.logistics_hubs(id) ON DELETE CASCADE,
    destination_hub_id UUID NOT NULL REFERENCES public.logistics_hubs(id) ON DELETE CASCADE,
    line_code VARCHAR(50) UNIQUE NOT NULL, -- مثل: CAI-ALX (القاهرة-الإسكندرية)
    fixed_trip_cost DECIMAL(12,2) NOT NULL, -- التكلفة الإجمالية للرحلة (مثلاً 1500 جنيه للسيارة)
    CONSTRAINT check_hubs_distinct CHECK (origin_hub_id <> destination_hub_id)
);

-- 4. جدول الرحلات المجدولة للمناديب وسيارات النقل (Trips)
CREATE TABLE public.route_trips (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    line_id UUID NOT NULL REFERENCES public.logistics_lines(id) ON DELETE RESTRICT,
    driver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT, -- المندوب/السائق
    status trip_status_type NOT NULL DEFAULT 'SCHEDULED',
    max_capacity_kg INTEGER NOT NULL DEFAULT 500, -- الحمولة القصوى بالكيلو
    dispatch_date TIMESTAMPTZ NOT NULL, -- موعد انطلاق الرحلة
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. جدول الشحنات التفصيلي المربوط بالطلبات (Shipments)
CREATE TABLE public.shipments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL UNIQUE REFERENCES public.orders(id) ON DELETE CASCADE,
    tracking_number VARCHAR(100) UNIQUE NOT NULL, -- رقم التتبع الفريد
    status shipment_status_type NOT NULL DEFAULT 'READY_FOR_PICKUP',
    
    origin_hub_id UUID REFERENCES public.logistics_hubs(id),
    destination_hub_id UUID REFERENCES public.logistics_hubs(id),
    current_trip_id UUID REFERENCES public.route_trips(id) ON DELETE SET NULL,
    
    -- الـ Token السري المخصص لتوليد الـ QR Code لعمليات التسليم والـ Handover الآمنة
    qr_handover_token VARCHAR(255) NOT NULL DEFAULT md5(random()::text),
    
    actual_weight_kg DECIMAL(6,2) NOT NULL DEFAULT 1.00,
    calculated_shipping_cost DECIMAL(12,2) NOT NULL DEFAULT 0.00, -- التكلفة بعد تقسيم مصاريف الرحلة المشتركة
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. تفعيل الـ RLS لحماية العمليات اللوجستية
ALTER TABLE public.logistics_hubs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.logistics_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;

-- سياسات الأمان: المندوب/السائق والمسؤولين فقط يمكنهم التعديل والقراءة
CREATE POLICY "Logistics shared access policy" ON public.shipments
    FOR ALL 
    TO authenticated
    USING (
        auth.uid() IN (SELECT id FROM public.profiles WHERE role IN ('platform_admin', 'driver')) OR
        order_id IN (SELECT id FROM public.orders WHERE tenant_id = public.get_auth_tenant_id())
    );