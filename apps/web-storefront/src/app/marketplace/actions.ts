'use server';

import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

function getSupabaseClient() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value },
      },
    }
  );
}

// 1. جلب كافة منتجات المنصة حياً للسوق العام (Marketplace)
export async function getLiveMarketplaceProducts() {
  const supabase = getSupabaseClient();
  
  const { data, error } = await supabase
    .from('catalog_products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error("فشل جلب منتجات السوق العام:", error.message);
    return [];
  }
  return data || [];
}

// 2. جلب منتجات متجر تاجر معين حياً بناءً على النطاق المستضيف (Domain Resolver)
export async function getLiveTenantStorefrontData(domain: string) {
  const supabase = getSupabaseClient();

  // تنظيف النطاق (مثل تحويل nike.localhost إلى اسم المتجر الصافي "nike")
  const tenantSubdomain = domain.split('.')[0];

  // أ) البحث عن معرف المستأجر (Tenant ID) الحقيقي المرتبط بهذا النطاق في قاعدة البيانات
  const { data: tenant, error: tError } = await supabase
    .from('tenants')
    .select('id, name')
    .ilike('name', tenantSubdomain) // مطابقة اسم المتجر بالنطاق
    .single();

  if (tError || !tenant) {
    return { storeName: tenantSubdomain, products: [], found: false };
  }

  // ب) جلب المنتجات المربوطة حصرياً بهذا التاجر حياً عبر الـ Join لمنع تسريب بضائع التجار الآخرين
  const { data: tenantProducts, error: pError } = await supabase
    .from('tenant_products')
    .select(`
      catalog_products (
        id,
        name,
        base_price,
        pricing_type,
        images
      )
    `)
    .eq('tenant_id', tenant.id);

  if (pError) return { storeName: tenant.name, products: [], found: true };

  const products = tenantProducts?.map((tp: any) => tp.catalog_products).filter(Boolean) || [];

  return {
    storeName: tenant.name,
    products,
    found: true
  };
}