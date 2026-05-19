-- دالة برمجية مؤتمتة لربط نظام الحماية بالجداول الحقيقية عند التسجيل (Signup Trigger)
CREATE OR REPLACE FUNCTION public.handle_new_user_onboarding()
RETURNS TRIGGER AS $$
DECLARE
    assigned_tenant_id UUID;
    user_role text;
BEGIN
    -- استخراج الصلاحية الممررة من الواجهة الأمامية أثناء التسجيل (المقيمة في الـ metadata)
    user_role := COALESCE(new.raw_user_meta_data->>'role', 'customer');

    -- إذا كان المستخدم تاجراً، ننشئ له متجراً مستقلاً (Tenant) فوراً وبشكل تلقائي
    IF user_role = 'store_admin' THEN
        INSERT INTO public.tenants (name, company_name, plan_type)
        VALUES (
            COALESCE(new.raw_user_meta_data->>'store_name', 'متجر جديد'),
            COALESCE(new.raw_user_meta_data->>'company_name', 'شركة جديدة'),
            'PREMIUM'
        )
        RETURNING id INTO assigned_tenant_id;
    ELSE
        -- إذا كان مشتري عادي أو مندوب شحن، لا ننشئ له متجر
        assigned_tenant_id := NULL;
    END IF;

    -- إدخال البيانات الحقيقية في جدول الحسابات الشخصية
    INSERT INTO public.profiles (id, tenant_id, full_name, role)
    VALUES (
        new.id,
        assigned_tenant_id,
        COALESCE(new.raw_user_meta_data->>'full_name', 'مستخدم جديد'),
        user_role::user_role
    );

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- تفعيل التريجر ليعمل تلقائياً عند إضافة أي مستخدم في نظام Supabase Auth
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_onboarding();