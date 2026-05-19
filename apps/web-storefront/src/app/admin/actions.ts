'use server';

import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { revalidatePath } from 'next/cache';

// دالة التحقق الآمن من هوية وصلاحية المدير العام للمنصة
async function getAuthenticatedAdminClient() {
  const cookieStore = cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value },
        set(name: string, value: string, options: any) { cookieStore.set({ name, value, ...options }) },
        remove(name: string, options: any) { cookieStore.set({ name, value: '', ...options }) },
      },
    }
  );

  // التأكد من أن المستخدم الحالي هو مسؤول المنصة
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) throw new Error("غير مصرح بالدخول");

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .single();

  if (!profile || profile.role !== 'platform_admin') {
    throw new Error("صلاحيات غير كافية لإدارة المنصة الكبرى");
  }

  return supabase;
}

// 1. جلب كافة إحصائيات المنصة الحية (المتاجر، الشحنات، الرحلات اللوجستية)
export async function getSuperAdminDashboardData() {
  const supabase = await getAuthenticatedAdminClient();

  // جلب المتاجر حياً
  const { data: tenants } = await supabase
    .from('tenants')
    .select('*')
    .order('created_at', { ascending: false });

  // جلب كافة الشحنات الجارية في جمهورية مصر العربية ومقار المحاور
  const { data: shipments } = await supabase
    .from('shipments')
    .select('id, status, total_weight, destination_governorate, tenant_id');

  // جلب خطوط السير والرحلات اللوجستية المجدولة للمناديب
  const { data: trips } = await supabase
    .from('route_trips')
    .select('*')
    .order('dispatch_date', { ascending: false });

  return {
    tenants: tenants || [],
    shipments: shipments || [],
    trips: trips || []
  };
}

// 2. تحديث خطة وعمولات المتجر ديناميكياً حياً في قاعدة البيانات
export async function updateTenantPlanType(tenantId: string, newPlan: 'BASIC' | 'PREMIUM' | 'ENTERPRISE') {
  const supabase = await getAuthenticatedAdminClient();

  const { error } = await supabase
    .from('tenants')
    .update({ plan_type: newPlan })
    .eq('id', tenantId);

  if (error) return { success: false, error: error.message };

  revalidatePath('/admin');
  return { success: true };
}

// 3. جدولة رحلة لوجستية جديدة لمندوب شحن (إنشاء خط سير حقيقي)
export async function scheduleNewRouteTrip(formData: FormData) {
  const supabase = await getAuthenticatedAdminClient();

  const max_capacity_kg = Number(formData.get('max_capacity_kg'));
  const dispatch_date = formData.get('dispatch_date') as string;

  // إدخال الرحلة الحية في جدول اللوجستيات
  const { error } = await supabase
    .from('route_trips')
    .insert({
      driver_id: '00000000-0000-0000-0000-000000000000', // معرف سائق افتراضي لحين التعيين الفردي
      line_id: '00000000-0000-0000-0000-000000000000',   // خط القاهرة-الإسكندرية الافتراضي
      max_capacity_kg,
      dispatch_date: new Date(dispatch_date).toISOString(),
      status: 'SCHEDULED'
    });

  if (error) return { success: false, error: error.message };

  revalidatePath('/admin');
  return { success: true };
}