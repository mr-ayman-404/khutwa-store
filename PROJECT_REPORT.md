# التقرير المعماري — متجر «خطوة | KHUTWA»

## 1. نظرة عامة
- **المشروع:** متجر **«خطوة | KHUTWA»** للأحذية (عربي RTL / إنجليزي LTR، وضع فاتح وداكن).
- **الأدوار والصفحات:**
  - **المشتري (بدون حساب):**
    - الكتالوج الرئيسي (`/#/`) مع البحث الفوري، شريط الماركات، التصنيفات الديناميكية، الفلترة والترتيب، والـ Skeleton Loader.
    - صفحة تفاصيل المنتج (`/#/product/:slug`) مع مسار تنقل قابل للنقر (`الرئيسية › القسم › التصنيف › المنتج`)، عارض 360° وثلاثي الأبعاد، وجدول مواصفات كامل.
    - السلة والمفضلة (محفوظتان محلياً في `localStorage`) مع توحيد عدّادات الهيدر، وإتمام الطلب عبر **واتساب**.
  - **الأدمن (صاحب المتجر فقط):**
    - تسجيل الدخول (`/#/admin/login`) — محصور على الأدمن فقط بدون تسجيل عام.
    - لوحة إدارة المنتجات (`/#/admin`): معالج إضافة/تعديل من 4 خطوات، أداة قص ومعاينة الصور بنسبة `4:4.2`، إضافة ماركة وتصنيف جديدين مباشرة، بحث/فلترة/ترتيب/صفحات، ونافذة تأكيد الحذف.
- **تدفق البيانات:**
  - المشتري: `ProductsContext` ← `sessionStorage` cache ← `PostgrestClient` (قراءة فقط) ← Supabase (`products.card`, `brands`, `categories`).
  - الأدمن: `AdminApp` (lazy) ← `@supabase/supabase-js` (Auth + Storage + DB) ← Supabase (محمي بـ RLS ودالة `is_admin()`).

## 2. تقنيات الواجهة الأمامية (Frontend)
- **الإطار:** React `19.3.1` + TypeScript `7.0.2` + Vite `8.4.4`.
- **المكتبات:**
  - `three` (`0.187.0`) للعرض ثلاثي الأبعاد (معزول في lazy chunk).
  - `@supabase/postgrest-js` عميل قراءة خفيف للمشتري.
  - `@supabase/supabase-js` عميل كامل للأدمن (Auth + Storage) محمّل كسولاً فقط عند `/#/admin`.
- **الخطوط:** `Thmanyah Serif Display` & `Thmanyah Serif Text` بصيغة `woff2` مع `font-display: swap`.
- **نظام التصميم:** متغيرات CSS معزولة لكل وحدة (`tokens.css`، `base.css`، `catalog.css`، `shoe-card.css`، `product.css`، `add-product.css`).

## 3. تقنيات الخلفية (Backend) وقاعدة البيانات
- **المنصة:** Supabase (PostgreSQL + Auth + Storage) + استضافة **Vercel**.
- **الجداول والعلاقات:**
  - `public.admins (user_id PK → auth.users)` + دالة `public.is_admin()`.
  - `public.brands (slug PK, name_ar, name_en, logo_url, sort_order, is_active)`.
  - `public.categories (slug PK, name_ar, name_en, sort_order, is_active)` *(ملف Migration: `supabase/migrations/20261226000001_categories.sql`)*.
  - `public.products (id UUID PK, slug UNIQUE, brand FK → brands, category, gender, fit, price_sar, old_price_sar, is_new, featured, is_published, sizes JSONB, highlights TEXT[], detailed_specs JSONB, extra_options JSONB, search_tags TEXT[], card JSONB)`.
  - `public.product_colours (id UUID PK, product_id FK → products CASCADE, name_ar, name_en, hex, sku, position, images JSONB)`.
  - **Trigger:** يحدّث عمود `products.card` تلقائياً عند أي تغيير في `product_colours` لتسريع الكتالوج بدون join.
- **التخزين (Storage):** حاوية `product-images` (قراءة عامة، كتابة وحذف للأدمن فقط عبر `is_admin()`).
- **الوسائط:** تحويل كل صورة مرفوعة إلى `WebP` بنسختين (`480px` للكتالوج و`1200px` للتفاصيل) مع كاش `31536000` وحفاظ كامل على الشفافية الأصلية.
- **المصادقة:** بريد إلكتروني وكلمة مرور للأدمن فقط عبر Supabase Auth (بدون تسجيل عام).

## 4. شجرة المجلدات الأساسية
```text
khutwa-store/
├── public/                 # شعارات الماركات، الخطوط، favicon، وصور fallback
├── supabase/
│   ├── migrations/         # SQL schema + RLS + categories migration
│   └── seed.sql            # بذور الماركات + تعليق إضافة الأدمن
├── src/
│   ├── admin/              # كود الأدمن المعزول (Auth, API, Login, Crop, Select, AR→EN)
│   ├── brand/              # مكوّن الشعار ومسارات SVG
│   ├── components/         # Header, Footer, ShoeCard, Cart, Favorites, Drawer, 3D/360°
│   ├── config/             # رقم واتساب المتجر
│   ├── contexts/           # Products, Cart, Favourites, Theme
│   ├── data/               # الأنواع والبيانات التجريبية المحلية (fallback)
│   ├── i18n/               # العربية والإنجليزية (RTL/LTR)
│   ├── lib/                # عميل Supabase الخفيف، mappers، cache، واتساب، معالجة الصور
│   ├── pages/              # HomeCatalog, ProductDetail, AddProduct, صفحات المعاينة
│   ├── styles/             # ملفات CSS المعزولة
│   └── three/              # بناء مجسّم الحذاء ثلاثي الأبعاد
├── .env.example            # قالب متغيرات البيئة
├── .gitignore              # تجاهل node_modules وdist و.env.local
├── ADMIN_GUIDE.md          # دليل إضافة/إزالة حسابات الأدمن
└── vercel.json             # هيدرز الكاش + SPA rewrite
```

## 5. متغيرات البيئة المطلوبة (`.env.example`)
- `VITE_WHATSAPP_NUMBER` — رقم واتساب المتجر بصيغة دولية بدون `+` أو مسافات.
- `VITE_SUPABASE_URL` — رابط مشروع Supabase.
- `VITE_SUPABASE_ANON_KEY` — المفتاح العام (`sb_publishable_...`) المحمي بـ RLS.

## 6. قائمة جاهزية النشر
### قبل `git push` والنشر الأول
- [x] إنشاء `.gitignore` لحماية `.env.local` وتجاهل `node_modules/` و`dist/`.
- [x] إضافة `preconnect` لنطاق Supabase في `index.html`.
- [x] فصل ملفات CSS الكسولة (`preview.css`, `concepts.css`, `viewer3d.css`).
- [x] إضافة `loading="lazy" decoding="async"` على الصور الثانوية.
- [ ] تشغيل `supabase/migrations/20261226000001_categories.sql` في **Supabase SQL Editor** لإزالة خطأ `404` وحفظ التصنيفات الجديدة عبر كل الأجهزة.
- [ ] إضافة متغيرات البيئة الثلاثة في إعدادات **Vercel**.
- [ ] التأكد من إيقاف **Allow new users to sign up** في **Supabase Authentication**.

### تحسينات مؤجلة اختيارية
- تنظيف أو ضغط صور `public/shoes/` (`4.74 MB`) إذا لم تعد هناك حاجة للـ fallback المحلي.
- تقليل أوزان الخطوط المحمّلة في `public/fonts/` إن لزم.
- إضافة `eslint` واختبارات آلية أساسية (Unit / E2E).
