import React from 'react';
import { getLiveTenantStorefrontData } from '../../marketplace/actions';

interface TenantPageProps {
  params: {
    domain: string;
  };
}

export const revalidate = 60; // كاش أطول للمتاجر المستقلة لتخفيف الضغط وزيادة سرعة الـ SEO للتاجر

export default async function TenantStorefrontPage({ params }: TenantPageProps) {
  const currentDomain = decodeURIComponent(params.domain);
  const { storeName, products, found } = await getLiveTenantStorefrontData(currentDomain);

  if (!found) {
    return (
      <div className="min-h-screen flex flex-col justify-center items-center text-center p-6">
        <h1 className="text-4xl font-black text-brand-error mb-2">404 - المتجر غير موجود</h1>
        <p className="text-slate-400 text-sm">عذراً، الرابط أو المتجر الذي تحاول زيارته غير مسجل في قواعد بيانات المنصة.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* هيدر مخصص يحمل اسم العلامة التجارية للتاجر حياً */}
      <nav className="bg-brand-surface border-b border-brand-border sticky top-0 z-50 px-6 py-4 flex justify-between items-center shadow-sm">
        <span className="text-xl font-black tracking-tight text-brand-primary uppercase">
          ✨ {storeName}
        </span>
        <div className="text-xs bg-brand-success/10 border border-brand-success/30 text-brand-success font-bold px-3 py-1.5 rounded-enterprise">
          رابط بيع مباشر (عمولة المنصة 0%)
        </div>
      </nav>

      {/* الكاتالوج الخاص بالمتجر المختار */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-10">
          <h1 className="text-4xl font-black text-white">أحدث تشكيلاتنا</h1>
          <p className="text-slate-400 mt-2 text-sm">مرحباً بك في متجرنا المستقل، تسوق بضائعنا الأصلية الحية من المستودع مباشرة.</p>
        </div>

        {products.length === 0 ? (
          <div className="cos-card text-center py-24 text-slate-500">
            يرحب بك التاجر! لم يتم عرض منتجات في هذا الرابط حتى هذه اللحظة.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {products.map((product: any) => (
              <div key={product.id} className="cos-card p-0 overflow-hidden flex flex-col group hover:border-brand-primary transition-colors">
                <div 
                  className="h-56 bg-slate-950 bg-cover bg-center" 
                  style={{ backgroundImage: `url(${product.images?.[0] || 'https://res.cloudinary.com/demo/image/upload/sample.jpg'})` }} 
                />
                <div className="p-6 flex flex-col flex-grow">
                  <h3 className="font-bold text-lg text-white group-hover:text-brand-primary transition-colors">{product.name}</h3>
                  <p className="text-xs text-slate-500 mt-1 font-mono">ID: {product.id.split('-')[0]}...</p>
                  
                  <div className="flex justify-between items-center mt-6 border-t border-brand-border/60 pt-4 w-full">
                    <span className="text-2xl font-black text-white">{product.base_price.toLocaleString()} EGP</span>
                    <span className="text-xs bg-brand-dark border border-brand-border text-slate-400 px-2.5 py-1 rounded">
                      حساب: {product.pricing_type}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}