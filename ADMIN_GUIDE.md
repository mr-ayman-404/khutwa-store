# دليل إدارة حسابات الأدمن — متجر «خطوة»

تم حصر تسجيل الدخول في لوحة التحكم على **صاحب المتجر (Admin)** فقط باستخدام **Supabase Auth** وجدول `public.admins` مع سياسات **RLS**. لا يوجد تسجيل عام للمشترين.

## 1. الوصول إلى لوحة التحكم
- الرابط المباشر (مخفي عن القوائم العامة): **`/#/admin/login`**
- اختصار لوحة المفاتيح: **`Ctrl + Shift + A`** من أي صفحة في المتجر.
- اختصار خفي بالماوس: **ثلاث نقرات متتالية** على نص حقوق المتجر أسفل الفوتر.

## 2. إضافة أدمن جديد (عبر لوحة Supabase)
1. تأكد أن التسجيل العام مغلق:
   `Authentication → Sign In / Providers → Email → Disable "Allow new users to sign up"`
2. أنشئ الحساب الجديد يدوياً:
   `Authentication → Users → Add user → Create new user`
   (أدخل البريد الإلكتروني وكلمة مرور قوية وفعّل **Auto Confirm User**).
3. امنحه صلاحية الأدمن عبر **SQL Editor**:
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'NEW_ADMIN_EMAIL'
   on conflict do nothing;
   ```
4. للتحقق من الأدمن الحاليين:
   ```sql
   select u.email, a.created_at
   from public.admins a
   join auth.users u on u.id = a.user_id;
   ```

## 3. إزالة صلاحية أدمن
```sql
delete from public.admins
where user_id = (select id from auth.users where email = 'ADMIN_EMAIL');
```
بمجرد حذفه من `public.admins`، ستمنعه دالة `is_admin()` وسياسات **RLS** فوراً من الإضافة أو التعديل أو الحذف أو رفع الصور، حتى لو كان لديه حساب في `auth.users`.
