'use server';

import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { revalidatePath } from 'next/cache';

// دالة مهيأة للعمل داخل بيئة Edge Runtime
async function getSupabaseClient() {
  const cookieStore = await cookies();
  
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: any) {
        try {
          cookieStore.set(name, value, options);
        } catch (error) {}
      },
      remove(name: string, options: any) {
        try {
          cookieStore.delete(name);
        } catch (error) {}
      },
    },
  });
}

// 1. جلب البيانات الحقيقية للتاجر
export async function getMerchantDashboardData() {
  // تم إضافة await هنا، هذا هو مفتاح الحل!
  const supabase = await getSupabaseClient();
  
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) throw new Error("مستعمل غير مصرح له");

  const { data: profile } = await supabase
    .from('profiles')
    .select('tenant_id')
    .eq('id', authData.user.id)
    .single();

  if (!profile || !profile.tenant_id) return { products: [], stats: { directSales: 0, marketplaceSales: 0 } };

  const { data: tenantProducts } = await supabase
    .from('tenant_products')
    .select(`catalog_products (id, name, base_price, pricing_type)`)
    .eq('tenant_id', profile.tenant_id);

  const { data: orders } = await supabase
    .from('orders')
    .select('total_amount, sales_channel')
    .eq('tenant_id', profile.tenant_id);

  const products = tenantProducts?.map((tp: any) => tp.catalog_products) || [];
  
  const directSales = orders?.filter(o => o.sales_channel === 'STORE_FRONT').reduce((acc, o) => acc + Number(o.total_amount), 0) || 0;
  const marketplaceSales = orders?.filter(o => o.sales_channel === 'MARKETPLACE').reduce((acc, o) => acc + Number(o.total_amount), 0) || 0;

  return { products, stats: { directSales, marketplaceSales } };
}

// 2. إضافة منتج حقيقي
export async function createRealProduct(formData: FormData) {
  // تم إضافة await هنا أيضاً
  const supabase = await getSupabaseClient();
  
  const { data: authData } = await supabase.auth.getUser();
  if (!authData.user) return { success: false, error: "يجب تسجيل الدخول" };

  const { data: profile } = await supabase.from('profiles').select('tenant_id').eq('id', authData.user.id).single();

  if (!profile?.tenant_id) return { success: false, error: "فشل التعرف على المتجر" };

  const name = formData.get('name') as string;
  const base_price = Number(formData.get('base_price'));
  const pricing_type = formData.get('pricing_type') as any;

  const { data: product, error: pError } = await supabase
    .from('catalog_products')
    .insert({
      name,
      base_price,
      pricing_type,
      images: ['https://res.cloudinary.com/demo/image/upload/sample.jpg']
    })
    .select()
    .single();

  if (pError) return { success: false, error: pError.message };

  const { error: linkError } = await supabase
    .from('tenant_products')
    .insert({
      tenant_id: profile.tenant_id,
      product_id: product.id
    });

  if (linkError) return { success: false, error: linkError.message };

  revalidatePath('/dashboard');
  return { success: true };
}