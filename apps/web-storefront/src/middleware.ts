import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
  
  // استخراج النطاق الحقيقي للطلب (مثل: localhost:3000 أو store.com أو test.platform.com)
  const host = request.headers.get('host') || '';

  // استثناء الملفات الثابتة، الصور، الفيف ايكون، ومسارات الـ API الداخلية من التحويل
  if (
    url.pathname.startsWith('/_next') ||
    url.pathname.startsWith('/api') ||
    url.pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // تحديد النطاق الأساسي للمنصة (السوق العام)
  const MAIN_DOMAIN = process.env.NEXT_PUBLIC_MAIN_DOMAIN || 'platform.com';
  
  // تنظيف الـ Host من المنافذ إذا وجد في بيئة التطوير (e.g., localhost:3000 -> localhost)
  const cleanHost = host.split(':')[0];

  // حالة 1: إذا كان الطلب قادماً للنطاق الرئيسي للمنصة (الماركت بليس العام)
  if (cleanHost === MAIN_DOMAIN || cleanHost === 'localhost') {
    // توجيه الطلبات العادية إلى مجلد الـ marketplace الداخلي
    if (url.pathname === '/') {
      url.pathname = '/marketplace';
      return NextResponse.rewrite(url);
    }
    return NextResponse.next();
  }

  // حالة 2: الطلب قادم من متجر مستقل لتاجر (Subdomain أو Custom Domain مخصص)
  // تحويل الطلب صامتاً إلى المجلد الخاص بالمستأجرين وتمرير النطاق كمتغير ديناميكي
  url.pathname = `/_tenants/${cleanHost}${url.pathname}`;
  
  return NextResponse.rewrite(url);
}