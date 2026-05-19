import { Context, Next } from 'hono';
import { jwt } from 'hono/jwt';

export interface AuthUser {
  sub: string;
  email: string;
  role: string;
  tenant_id?: string;
}

// فحص وصلاحية الـ JWT وحقن بيانات المستخدم داخل سياق الطلب (Context)
export async function authMiddleware(c: Context, next: Next) {
  const authHeader = c.req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return c.json({ error: 'لم يتم توفير صلاحيات الوصول العادلة (تtoken مفقود)' }, 401);
  }

  const token = authHeader.split(' ')[1];
  
  try {
    // فك التtoken باستخدام سر Supabase JWT المخزن في متغيرات البيئة للـ Worker
    const payload = await jwt.verify(token, c.env.SUPABASE_JWT_SECRET) as unknown as AuthUser;
    
    // حقن بيانات المستخدم والـ Tenant المستخرج في الحقول المخصصة للطلب
    c.set('user', payload);
    
    // إذا كان المستخدم يتبع لمتجر معين، نتحقق من تطابقه مع نطاق المتجر الحالي
    const currentTenantId = c.get('tenantId');
    if (currentTenantId && payload.tenant_id && payload.tenant_id !== currentTenantId) {
      return c.json({ error: 'غير مصرح لك بالوصول إلى بيانات هذا المتجر' }, 403);
    }

    await next();
  } catch (error) {
    return c.json({ error: 'جلسة العمل غير صالحة أو منتهية الصلاحية' }, 401);
  }
}

// برمجية حظر الوصول بناءً على الأدوار الوظيفية (RBAC)
export function requireRole(roles: string[]) {
  return async (c: Context, next: Next) => {
    const user = c.get('user') as AuthUser;
    if (!user || !roles.includes(user.role)) {
      return c.json({ error: 'ليس لديك الصلاحيات الكافية لإتمام هذه العملية' }, 403);
    }
    await next();
  };
}