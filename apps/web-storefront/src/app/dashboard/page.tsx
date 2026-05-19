import React from 'react';
import { getMerchantDashboardData, createRealProduct } from './actions';
import { signOut } from '../auth/actions';

export default async function MerchantDashboardPage() {
  // جلب البيانات الحية مباشرة من قاعدة البيانات عند تحميل الصفحة على السيرفر
  const { products, stats } = await getMerchantDashboardData();

  // دالة لمعالجة إرسال الفورم حياً عبر السيرفر أكشن
  const handleAddProductAction = async (formData: FormData) => {
    'use server';
    await createRealProduct(formData);
  };

  return (
    <div className="min-h-screen p-8">
      {/* هيدر اللوحة الموحد */}
      <header className="flex justify-between items-center border-b border-brand-border pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-black text-white">Commerce OS - إدارة المتجر الحية</h1>
          <p className="text-slate-400 text-sm mt-1">بيانات حقيقية مستقاة مباشرة من خادم السحابة دون تزييف.</p>
        </div>
        <form action={signOut}>
          <button type="submit" className="bg-brand-error/20 hover:bg-brand-error/40 border border-brand-error/50 text-brand-error text-xs font-bold px-4 py-2 rounded-enterprise transition">
            تسجيل الخروج الآمن
          </button>
        </form>
      </header>

      {/* بطاقات المؤشرات المالية الحقيقية */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="cos-card border-r-4 border-r-brand-success">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">مبيعات الرابط المباشر (Storefront)</span>
          <h3 className="text-3xl font-black text-brand-success mt-2">{stats.directSales.toLocaleString()} EGP</h3>
          <p className="text-slate-500 text-xs mt-2">صافي الربح المستحق: <span className="text-brand-success font-bold">100%</span> (عمولة المنصة 0%)</p>
        </div>

        <div className="cos-card border-r-4 border-r-brand-primary">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">مبيعات السوق العام (Marketplace)</span>
          <h3 className="text-3xl font-black text-brand-primary mt-2">{stats.marketplaceSales.toLocaleString()} EGP</h3>
          <p className="text-slate-500 text-xs mt-2">خصم عمولة التشغيل (5%): <span className="text-brand-error font-bold">-{ (stats.marketplaceSales * 0.05).toLocaleString() } EGP</span></p>
        </div>

        <div className="cos-card">
          <span className="text-slate-400 text-xs font-bold uppercase tracking-wider">إجمالي البضائع والمنتجات المرفوعة</span>
          <h3 className="text-3xl font-black text-white mt-2">{products.length} منتج نشط</h3>
          <p className="text-slate-500 text-xs mt-2">مزامنة فورية حية مؤمنة بسياسات الـ RLS</p>
        </div>
      </section>

      {/* نموذج الإضافة والجدول الحقيقي */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* استمارة إضافة منتج حقيقي بقاعدة البيانات */}
        <div className="cos-card lg:col-span-1">
          <h2 className="text-lg font-bold text-white mb-4 border-b border-brand-border pb-2">إضافة منتج حقيقي للكاتالوج</h2>
          
          <form action={handleAddProductAction} className="space-y-4">
            <div>
              <label className="cos-label">اسم المنتج للجمهور</label>
              <input name="name" type="text" required className="cos-input" placeholder="مثال: ساعة يد ذكية مقاومة للماء" />
            </div>

            <div>
              <label className="cos-label">السعر الأساسي (EGP)</label>
              <input name="base_price" type="number" required className="cos-input" placeholder="0.00" />
            </div>

            <div>
              <label className="cos-label">آلية حساب التسعير</label>
              <select name="pricing_type" className="cos-input bg-brand-surface">
                <option value="FIXED">سعر ثابت للقطعة</option>
                <option value="WEIGHT">قائم على الوزن (شحن وغرامات)</option>
                <option value="DIMENSION">قائم على المساحة (سنتيمتر مربع)</option>
              </select>
            </div>

            <button type="submit" className="cos-btn-primary">
              تفعيل وحفظ في قاعدة البيانات فوراً
            </button>
          </form>
        </div>

        {/* جدول المنتجات الحية للتاجر */}
        <div className="cos-card lg:col-span-2">
          <h2 className="text-lg font-bold text-white mb-4 border-b border-brand-border pb-2">المخزن النشط والكتالوج الفعلي</h2>
          
          {products.length === 0 ? (
            <div className="text-center py-16 text-slate-500 text-sm">
              لا توجد منتجات حقيقية في مخزنك حالياً. استخدم النموذج لإضافة أول منتج.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="text-slate-400 border-b border-brand-border">
                    <th className="pb-3 font-bold">معرف المنتج الفريد</th>
                    <th className="pb-3 font-bold">اسم المنتج</th>
                    <th className="pb-3 font-bold">آلية التسعير</th>
                    <th className="pb-3 font-bold">السعر الأساسي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/40">
                  {products.map((prod: any) => (
                    <tr key={prod.id} className="text-slate-300 hover:bg-slate-800/40 transition">
                      <td className="py-4 text-xs font-mono text-slate-500">{prod.id}</td>
                      <td className="py-4 font-semibold text-white">{prod.name}</td>
                      <td className="py-4">
                        <span className="bg-brand-dark text-slate-400 text-xs px-2 py-1 rounded border border-brand-border">
                          {prod.pricing_type}
                        </span>
                      </td>
                      <td className="py-4 font-bold text-indigo-400">{prod.base_price} EGP</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}