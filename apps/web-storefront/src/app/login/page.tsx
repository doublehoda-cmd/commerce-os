'use client';

import React, { useState, useTransition } from 'react';
import { signIn } from '../auth/actions';

export default function LoginPage() {
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    const formData = new FormData(event.currentTarget);

    startTransition(async () => {
      const result = await signIn(formData);
      if (result && !result.success) {
        setErrorMessage(result.error || 'البريد الإلكتروني أو كلمة المرور غير صحيحة.');
      }
    });
  };

  return (
    <div className="min-h-screen flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto w-full max-w-md text-center mb-6">
        <h2 className="text-3xl font-black text-white tracking-tight">بوابة تسجيل الدخول الموحدة</h2>
        <p className="mt-2 text-sm text-slate-400">ادخل إلى بيئة عملك لإدارة التجارة والخدمات اللوجستية حياً</p>
      </div>

      <div className="sm:mx-auto w-full max-w-md">
        <div className="cos-card">
          {errorMessage && (
            <div className="mb-4 bg-brand-error/20 border border-brand-error/50 text-red-200 text-xs p-3 rounded-enterprise font-semibold">
              ❌ {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="cos-label">البريد الإلكتروني</label>
              <input name="email" type="email" required className="cos-input" placeholder="you@example.com" />
            </div>

            <div>
              <label className="cos-label">كلمة المرور</label>
              <input name="password" type="password" required className="cos-input" placeholder="••••••••" />
            </div>

            <button type="submit" disabled={isPending} className="cos-btn-primary">
              {isPending ? 'جاري التحقق وفك التشفير للأمان...' : 'تسجيل الدخول الآمن'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <a href="/signup" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">ليس لديك حساب؟ أسس شركتك معنا مجاناً</a>
          </div>
        </div>
      </div>
    </div>
  );
}