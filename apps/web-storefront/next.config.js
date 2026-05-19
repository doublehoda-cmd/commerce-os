/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // 1. إعدادات الصور الموثوقة
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'res.cloudinary.com' },
      { protocol: 'https', hostname: '*.supabase.co' }
    ],
  },

  // 2. إعدادات الـ Edge Runtime الموحدة
  // ملاحظة: لا نحتاج لتعريفها كـ "experimental" في النسخ الحديثة
  // الأفضل هو تحديد الـ runtime في ملفات الصفحات (page.tsx) كما اتفقنا
};

module.exports = nextConfig;