# Supabase Setup for portfoliosystem

## 1. إنشاء مشروع جديد في Supabase
1. افتح https://app.supabase.com
2. أنشئ مشروع جديد واختر اسم المشروع المناسب
3. انسخ `API URL` و `anon key` ثم خزنهم في ملف إعدادات المشروع

## 2. تنفيذ مخطط قاعدة البيانات
1. افتح `SQL Editor` في لوحة Supabase
2. انسخ محتوى `supabase_schema.sql`
3. اضغط Run

## 3. إعداد الجداول
الجداول المطلوبة لهذا المشروع:
- `clients`
  - `id`: UUID
  - `name`: نص
  - `phone`: نص
  - `note`: نص
  - `portfolio_date`: تاريخ
  - `finish_date`: تاريخ
  - `portfolio_group`: منطقي
  - `den_group`: منطقي
  - `created_at`: طابع زمني
  - `updated_at`: طابع زمني

## 4. إعدادات CORS و الشبكة
- أضف نطاق التطبيق الخاص بك إلى `Settings -> API -> Allowed origins`
- تأكد أن `anon key` يستخدم فقط للقراءة والكتابة من الواجهة الأمامية
- لا تشارك `service_role key` في الكود العام

## 5. ربط المشروع مع Supabase
يمكنك استخدام مكتبة Supabase JS عبر CDN أو npm:

CDN example:
```html
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
```

npm example:
```bash
npm install @supabase/supabase-js
```

## 6. الاتصال بقاعدة البيانات
أضف ملف إعدادات أو استخدم المتغيرات:
```js
const SUPABASE_URL = "https://YOUR_PROJECT.supabase.co";
const SUPABASE_ANON_KEY = "YOUR_ANON_KEY";
const supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
```

## 7. استخدام Supabase في Visual Studio Code
1. افتح Visual Studio Code.
2. اذهب إلى `Extensions` وابحث عن `Supabase` ثم ثبّت الإضافة.
3. سجّل دخولك إلى حساب Supabase داخل الإضافة.
4. افتح المشروع في VS Code.
5. من الإضافة يمكنك التوصّل بالمشروع وتشغيل SQL مباشرة على قاعدة البيانات.
6. استخدم `supabase_schema.sql` في SQL editor داخل Supabase أو من داخل الإضافة لتنشئة الجداول.

## 8. مثال ربط التطبيق بقاعدة البيانات
أنشئ ملفًا باسم `supabase_client.js` بناءً على `supabase_client.example.js` وضع فيه `SUPABASE_URL` و `SUPABASE_ANON_KEY`.
ثم استخدم `supabase_integration.js` للقراءة والكتابة على جدول `clients`.

## 9. ملاحظات مهمة
- استخدم `anon key` فقط في الواجهة الأمامية.
- لا تضف أي معلومات سرية إلى المستودع العام.
- إذا كنت تريد عمليات محفوظة أكثر أماناً، استخدم edge functions أو middleware على الخادم.
