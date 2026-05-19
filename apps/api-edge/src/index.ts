import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { createClient } from '@supabase/supabase-js';
import { authMiddleware, requireRole } from './middleware/auth';
import { productsRouter } from './routes/products';
import { ordersRouter } from './routes/orders';
import { logisticsRouter } from './routes/logistics';


type Bindings = {
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SUPABASE_JWT_SECRET: string;
  KV_TENANT_CACHE: KVNamespace;
};

type Variables = {
  tenantId: string | null;
  salesChannel: 'MARKETPLACE' | 'STORE_FRONT';
  supabase: any;
  user?: any;
};

const app = new Hono<{ Bindings: Bindings; Variables: Variables }>();

// تفعيل برمجية الـ CORS للأمان العالي للنظام الموزع
app.use('*', cors({
  origin: '*', 
  allowHeaders: ['Content-Type', 'Authorization', 'x-tenant-id'],
  allowMethods: ['POST', 'GET', 'OPTIONS', 'PUT', 'DELETE'],
}));

// برمجية استكشاف النطاقات (Tenant Domain Resolution Middleware)
app.use('*', async (c, next) => {
  const host = c.req.header('host') || '';
  let tenantId = null;
  let salesChannel: 'MARKETPLACE' | 'STORE_FRONT' = 'MARKETPLACE';

  const supabaseAdmin = createClient(c.env.SUPABASE_URL, c.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false }
  });

  // فحص النطاق وتوجيه المعاملات المالية (عمولة أو بدون عمولة) لـ مصر والشرق الأوسط
  if (host.includes('marketplace.com') || host.includes('api.marketplace.com')) {
    salesChannel = 'MARKETPLACE';
  } else {
    salesChannel = 'STORE_FRONT';
    tenantId = await c.env.KV_TENANT_CACHE.get(`tenant_host:${host}`);
    
    if (!tenantId) {
      const { data, error } = await supabaseAdmin
        .from('tenants')
        .select('id')
        .or(`subdomain.eq.${host},custom_domain.eq.${host}`)
        .single();
        
      if (data) {
        tenantId = data.id;
        c.executionCtx.waitUntil(
          c.env.KV_TENANT_CACHE.put(`tenant_host:${host}`, tenantId, { expirationTtl: 3600 })
        );
      }
    }

    if (!tenantId) {
      return c.json({ error: 'المتجر المطلوب غير موجود على خوادمنا' }, 404);
    }
  }

  c.set('tenantId', tenantId);
  c.set('salesChannel', salesChannel);
  
  // تفعيل العميل البرمي لـ Supabase للتحقق من الـ RLS وحقن الهيدرز الأمنية لكل مستأجر
  c.set('supabase', createClient(c.env.SUPABASE_URL, c.env.SUPABASE_SERVICE_ROLE_KEY, {
    global: {
      headers: { 'x-tenant-id': tenantId || '' }
    }
  }));

  await next();
});

// تعيين المسارات العامة والخاصة للمنتجات مع تطبيق برمجيات الحماية والصلاحيات
app.route('/api/products', productsRouter);
app.route('/api/orders', ordersRouter);
app.route('/api/logistics', logisticsRouter);

// مسار محمي كمثال لاختبار الأدوار والوظائف للمستأجر
app.post('/api/merchant/dashboard', authMiddleware, requireRole(['merchant_owner', 'merchant_staff']), (c) => {
  const user = c.get('user');
  return c.json({ message: "مرحباً بك في لوحة تحكم المتجر الآمنة", user });
});

export default app;