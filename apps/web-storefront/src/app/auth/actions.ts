'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createServerClient } from '@supabase/ssr';

// دالة مساعدة لإنشاء عميل Supabase آمن (تم تحويلها لـ async)
async function getSupabaseClient() {
  const cookieStore = await cookies(); // التعديل الجوهري لـ Next.js 15
  
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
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
    }
  );
}

// 1. إجراء إنشاء حساب تاجر
export async function signUpMerchant(formData: FormData) {
  const supabase = await getSupabaseClient(); // لاحظ وجود await
  
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;
  const fullName = formData.get('fullName') as string;
  const storeName = formData.get('storeName') as string;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        role: 'merchant_owner',
        full_name: fullName,
        store_name: storeName,
        company_name: storeName + ' ليميتد'
      }
    }
  });

  if (error) return { success: false, error: error.message };
  
  return redirect('/dashboard');
}

// 2. إجراء تسجيل الدخول
export async function signIn(formData: FormData) {
  const supabase = await getSupabaseClient(); // لاحظ وجود await
  
  const email = formData.get('email') as string;
  const password = formData.get('password') as string;

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) return { success: false, error: error.message };

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', data.user.id)
    .single();

  if (profile?.role === 'platform_admin') return redirect('/admin');
  if (profile?.role === 'merchant_owner') return redirect('/dashboard');
  
  return redirect('/marketplace');
}

// 3. إجراء تسجيل الخروج
export async function signOut() {
  const supabase = await getSupabaseClient(); // لاحظ وجود await
  await supabase.auth.signOut();
  return redirect('/login');
}