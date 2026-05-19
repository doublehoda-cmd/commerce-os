export const runtime = 'edge';
import React from 'react';
import { getSuperAdminDashboardData, updateTenantPlanType, scheduleNewRouteTrip } from './actions';
import { signOut } from '../auth/actions';

export const revalidate = 0; // ممنوع كاش تماماً في لوحة التحكم الإدارية لضمان دقة الأرقام المالية

export default async function PlatformAdminDashboardPage() {
  const { tenants, shipments, trips } = await getSuperAdminDashboardData();

  // احتساب الإحصائيات الفيدرالية الحية للمنصة
  const activeTenantsCount = tenants.length;
  const totalShipmentsInTransit = shipments.filter(s => s.status !== 'DELIVERED').length;
  const premiumStoresCount = tenants.filter(t => t.plan_type === 'PREMIUM' || t.plan_type === 'ENTERPRISE').length;

  // إجراء سيرفر حركي لتغيير الخطة مباشرة من الجدول
  const handlePlanChange = async (formData: FormData) => {
    'use server';
    const tenantId = formData.get('tenantId') as string;
    const planType = formData.get('planType') as any;
    await updateTenantPlanType(tenantId, planType);
  };

  // إجراء سيرفر لجدولة خط شحن
  const handleScheduleTrip = async (formData: FormData) => {
    'use server';
    await scheduleNewRouteTrip(formData);
  };

  return (
    <div className="min-h-screen p-8">
      {/* هيدر التحكم الأعلى للمنصة */}
      <header className="flex justify-between items-center border-b border-brand-border pb-6 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-black text-white">Commerce OS - الإدارة الفيدرالية الكبرى</h1>
            <span className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-mono font-bold px-2 py-0.5 rounded animate-pulse">
              ROOT_ADMIN
            </span>
          </div>
          <p className="text-slate-400 text-sm mt-1">التحكم المركزي في حسابات العمولات، خطط المتاجر، وشبكة النقل واللوجستيات بمصر.</p>
        </div>
        <form action={signOut}>
          <button type="submit" className="bg-brand-error/20 hover:bg-brand-error/40 border border-brand-error/50 text-brand-error text-xs font-bold px-4 py-2 rounded-enterprise transition">
            إغلاق الجلسة الأمنية
          </button>
        </form>
      </header>

      {/* مؤشرات الأداء الحية للمنصة بأكملها */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        <div className="cos-card border-r-4 border-r-indigo-500">
          <span className="text-slate-400 text-xs font-bold uppercase">إجمالي المتاجر والعلامات المستضافة</span>
          <h3 className="text-3xl font-black text-white mt-2">{activeTenantsCount} شركة نشطة</h3>
          <p className="text-slate-500 text-xs mt-2">منها <span className="text-indigo-400 font-bold">{premiumStoresCount}</span> مفعّلين على باقات الـ Premium والـ Enterprise</p>
        </div>

        <div className="cos-card border-r-4 border-r-amber-500">
          <span className="text-slate-400 text-xs font-bold uppercase">الطرود واللوجستيات الجارية بالجمهورية</span>
          <h3 className="text-3xl font-black text-amber-400 mt-2">{totalShipmentsInTransit} طرد قيد الحركة</h3>
          <p className="text-slate-500 text-xs mt-2">موزعة على محاور الشحن والمستودعات الإقليمية حياً</p>
        </div>

        <div className="cos-card border-r-4 border-r-brand-success">
          <span className="text-slate-400 text-xs font-bold uppercase">معدل كفاءة تجميع الشحنات (Batching Rate)</span>
          <h3 className="text-3xl font-black text-brand-success mt-2">
            {trips.length > 0 ? (shipments.length / trips.length).toFixed(1) : 0} طرد / رحلة
          </h3>
          <p className="text-slate-500 text-xs mt-2">مؤشر خفض التكلفة اللوجستية الإجمالية في مصر لتنافسية السوق</p>
        </div>
      </section>

      {/* جداول البيانات الحية والتحكم */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* جدول التحكم في المتاجر والعمولات */}
        <div className="cos-card lg:col-span-2">
          <h2 className="text-lg font-bold text-white mb-4 border-b border-brand-border pb-2">إدارة الحسابات والشركات المستأجرة</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="text-slate-400 border-b border-brand-border">
                  <th className="pb-3 font-bold">اسم الشركة</th>
                  <th className="pb-3 font-bold">تاريخ التأسيس</th>
                  <th className="pb-3 font-bold">الباقة التشغيلية الحالية</th>
                  <th className="pb-3 font-bold">الإجراء الفوري</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border/40">
                {tenants.map((tenant: any) => (
                  <tr key={tenant.id} className="text-slate-300 hover:bg-slate-800/40 transition">
                    <td className="py-4 font-semibold text-white">{tenant.name}</td>
                    <td className="py-4 text-xs text-slate-500 font-mono">{new Date(tenant.created_at).toLocaleDateString('ar-EG')}</td>
                    <td className="py-4">
                      <span className={`text-xs px-2.5 py-1 rounded font-bold border ${
                        tenant.plan_type === 'ENTERPRISE' ? 'bg-purple-500/10 border-purple-500/30 text-purple-400' :
                        tenant.plan_type === 'PREMIUM' ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' :
                        'bg-slate-500/10 border-slate-500/30 text-slate-400'
                      }`}>
                        {tenant.plan_type}
                      </span>
                    </td>
                    <td className="py-4">
                      {/* فورم حركي لتعديل باقة وعمولة التاجر حياً بسيرفر أكشن */}
                      <form action={handlePlanChange} className="flex gap-2">
                        <input type="hidden" name="tenantId" value={tenant.id} />
                        <select name="planType" className="bg-brand-dark border border-brand-border rounded px-2 py-1 text-xs text-white focus:outline-none">
                          <option value="BASIC">BASIC (عمولة 5%)</option>
                          <option value="PREMIUM">PREMIUM (عمولة 3%)</option>
                          <option value="ENTERPRISE">ENTERPRISE (خاصة)</option>
                        </select>
                        <button type="submit" className="bg-brand-primary text-white text-xs px-2.5 py-1 rounded hover:bg-brand-primaryHover transition">
                          تحديث
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* جدولة وإدارة اللوجستيات المركزية */}
        <div className="cos-card lg:col-span-1">
          <h2 className="text-lg font-bold text-white mb-4 border-b border-brand-border pb-2">جدولة رحلات خطوط النقل بمصر</h2>
          
          <form action={handleScheduleTrip} className="space-y-4 mb-6">
            <div>
              <label className="cos-label">تاريخ ووقت التحرك اللوجستي</label>
              <input name="dispatch_date" type="datetime-local" required className="cos-input" />
            </div>
            <div>
              <label className="cos-label">السعة الاستيعابية القصوى للشاحنة (كجم)</label>
              <input name="max_capacity_kg" type="number" defaultValue="1000" required className="cos-input" />
            </div>
            <button type="submit" className="cos-btn-primary">
              جدولة خط السير وتعيين سيارة للـ Batching
            </button>
          </form>

          <h3 className="text-sm font-bold text-slate-400 mb-3">الرحلات المجدولة الحالية</h3>
          <div className="space-y-3 max-h-60 overflow-y-auto">
            {trips.length === 0 ? (
              <div className="text-xs text-slate-600 text-center py-6">لا توجد رحلات شحن مجدولة حالياً.</div>
            ) : (
              trips.map((trip: any) => (
                <div key={trip.id} className="bg-brand-dark p-3 rounded border border-brand-border flex justify-between items-center">
                  <div>
                    <p className="text-xs text-white font-bold">سعة الشاحنة: {trip.max_capacity_kg} كجم</p>
                    <p className="text-[10px] text-slate-500 font-mono mt-1">
                      {new Date(trip.dispatch_date).toLocaleString('ar-EG')}
                    </p>
                  </div>
                  <span className="text-[10px] bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 px-2 py-0.5 rounded font-bold">
                    {trip.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}