-- تفعيل نوع قناة البيع ونوع حالة الطلب
CREATE TYPE sales_channel_type AS ENUM ('STORE_FRONT', 'MARKETPLACE');
CREATE TYPE order_status_type AS ENUM ('PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED');

-- جدول الطلبات الرئيسي
CREATE TABLE public.orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    customer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    
    sales_channel sales_channel_type NOT NULL,
    status order_status_type NOT NULL DEFAULT 'PENDING',
    
    subtotal_amount DECIMAL(12, 2) NOT NULL,
    shipping_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    platform_commission DECIMAL(12, 2) NOT NULL DEFAULT 0.00, -- ستكون 0 إذا كانت القناة STORE_FRONT
    total_amount DECIMAL(12, 2) NOT NULL,
    
    shipping_address JSONB NOT NULL, -- معلومات الشحن التفصيلية في مصر
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- جدول تفاصيل المنتجات داخل الطلب
CREATE TABLE public.order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
    tenant_product_id UUID NOT NULL REFERENCES public.tenant_products(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price_at_purchase DECIMAL(12, 2) NOT NULL, -- السعر وقت الشراء للحماية من التغييرات اللاحقة
    pricing_inputs_snapshot JSONB DEFAULT '{}'::jsonb -- لتوثيق مدخلات الوزن أو المساحة التي حُسب السعر بناءً عليها
);

-- تفعيل الـ RLS لحماية البيانات
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- سياسة أمان: التاجر يرى طلبات متجره فقط، والمشتري يرى طلباته الشخصية فقط
CREATE POLICY "Orders multi-tenant isolation" ON public.orders
    FOR ALL
    TO authenticated
    USING (
        tenant_id = public.get_auth_tenant_id() OR 
        customer_id = auth.uid()
    );

CREATE POLICY "Order items multi-tenant isolation" ON public.order_items
    FOR ALL
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM public.orders 
            WHERE orders.id = order_items.order_id AND 
            (orders.tenant_id = public.get_auth_tenant_id() OR orders.customer_id = auth.uid())
        )
    );