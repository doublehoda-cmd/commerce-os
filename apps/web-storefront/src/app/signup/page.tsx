'use client';

import React, { useState, useTransition } from 'react';
import { signUpMerchant } from '../auth/actions';

export default function SignupPage() {
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await signUpMerchant(formData);
      if (result && !result.success) {
        setErrorMessage(result.error || 'حدث خطأ غير متوقع أثناء إعداد حسابك.');
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto w-full max-w-md text-center mb-6">
        <h2 className="text-3xl font-black tracking-tight text-white">ابدأ عملك التجاري اليوم</h2>
        <p className="mt-2 text-sm text-slate-400">أنشئ حساب تاجر حقيقي وفعل متجرك المستقل في دقائق</p>
      </div>

      <div className="sm:mx-auto w-full max-w-md">
        <div className="cos-card">
          {errorMessage && (
            <div className="mb-4 bg-brand-error/20 border border-brand-error/50 text-red-200 text-xs p-3 rounded-enterprise font-semibold">
              ⚠️ {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="cos-label">الاسم الكامل للتاجر</label>
              <input name="fullName" type="text" required className="cos-input" placeholder="الاسم الثنائي أو الثلاثي" />
            </div>

            <div>
              <label className="cos-label">اسم المتجر / العلامة التجارية</label>
              <input name="storeName" type="text" required className="cos-input" placeholder="مثال: فاشن ستور" />
            </div>

            <div>
              <label className="cos-label">البريد الإلكتروني للعمل</label>
              <input name="email" type="email" required className="cos-input" placeholder="name@company.com" />
            </div>

            <div>
              <label className="cos-label">كلمة المرور الحماية</label>
              <input name="password" type="password" required className="cos-input" placeholder="••••••••" />
            </div>

            <button type="submit" disabled={isPending} className="cos-btn-primary">
              {isPending ? 'جاري تهيئة قاعدة البيانات وبناء متجرك...' : 'تأسيس المتجر والانطلاق للوحة التحكم'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <a href="/login" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">لديك حساب بالفعل؟ سجل دخولك الآن</a>
          </div>
        </div>
      </div>
    </div>
  );
}