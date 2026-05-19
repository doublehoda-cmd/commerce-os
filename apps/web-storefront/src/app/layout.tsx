import React from 'react';
import './globals.css'; // تفعيل نظام التنسيق الموحد والـ Design Tokens للمنصة بأكملها

export const metadata = {
  title: 'Commerce OS - نظام التجارة المتكامل',
  description: 'الجيل القادم من منصات التجارة الإلكترونية متعددة المستأجرين والخدمات اللوجستية',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body>
        {children}
      </body>
    </html>
  );
}