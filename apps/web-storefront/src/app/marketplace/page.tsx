export const runtime = 'edge';
import React from 'react';
import { getLiveMarketplaceProducts } from './actions';

export const revalidate = 30; // كاش ذكي على السيرفر يتجدد تلقائياً كل 30 ثانية لأعلى أداء تحت ضغط الزوار

export default async function PublicMarketplacePage() {
  const products = await getLiveMarketplaceProducts();

  return (
    <div className="min-h-screen">
      {/* هيدر المنصة الفاخر والموحد */}
      <nav className="bg-brand-surface border-b border-brand-border px-6 py-4 flex justify-between items-center shadow-md">
        <span className="text-2xl font-black tracking-wider text-white">MENA Marketplace</span>
        <div className="flex gap-4 items-center">
          <span className="text-xs bg-amber-400/10 border border-amber-400/30 text-amber-400 font-bold px-3 py-1.5 rounded-enterprise">
            قناة المنصة العامة (عمولة تشغيل 5%)
          </span>
          <a href="/signup" className="text-xs bg-brand-primary text-white font-bold px-4 py-2 rounded-enterprise hover:bg-brand-primaryHover transition">
            افتح متجرك معنا
          </a>
        </div>
      </nav>

      {/* محتوى السوق */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* البانر الترويجي الاحترافي */}
        <section className="bg-gradient-to-r from-indigo-950 to-purple-950 border border-brand-border rounded-enterprise p-10 mb-12 shadow-xl">
          <h1 className="text-4xl font-black text-white">أكبر سوق تجاري للمتاجر المستقلة</h1>
          <p className="text-slate-400 mt-2 text-lg">تسوّق بأمان مباشر من المصنع، بضائع حقيقية مشحونة بأحدث التقنيات اللوجستية.</p>
        </section>

        <h2 className="text-2xl font-bold text-white mb-6">المنتجات الحية المعروضة الآن</h2>

        {products.length === 0 ? (
          <div className="cos-card text-center py-20 text-slate-500">
            لا توجد منتجات مرفوعة في الماركت بليس حالياً من أي تاجر.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {products.map((product: any) => (
              <div key={product.id} className="cos-card p-0 overflow-hidden flex flex-col group hover:border-brand-primary transition-colors">
                {/* عرض الصورة الحقيقية من السيرفر */}
                <div 
                  className="h-48 bg-slate-950 bg-cover bg-center group-hover:scale-[1.01] transition-transform" 
                  style={{ backgroundImage: `url(${product.images?.[0] || 'https://res.cloudinary.com/demo/image/upload/sample.jpg'})` }} 
                />
                <div className="p-5 flex flex-col flex-grow">
                  <h3 className="font-bold text-white truncate text-base">{product.name}</h3>
                  <p className="text-xs text-brand-primary mt-1 font-semibold">بواسطة تاجر معتمد في المنصة</p>
                  
                  <div className="flex justify-between items-center mt-6 border-t border-brand-border/60 pt-4 w-full">
                    <span className="font-black text-lg text-white">{product.base_price.toLocaleString()} EGP</span>
                    <button className="bg-brand-primary hover:bg-brand-primaryHover text-white text-xs font-bold px-3.5 py-2 rounded-enterprise transition-colors cursor-pointer">
                      شراء المنتج
                    </button>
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