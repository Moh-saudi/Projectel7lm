# دليل النشر - منصة الحلم

## 🚀 خيارات النشر المتاحة

### 1. Vercel (مستحسن للمشاريع الصغيرة والمتوسطة)

#### الخطوات:
1. **إنشاء حساب Vercel:**
   - اذهب إلى [vercel.com](https://vercel.com)
   - سجل دخول بحساب GitHub

2. **ربط المستودع:**
   - اضغط "New Project"
   - اختر المستودع من GitHub
   - Vercel سيكتشف تلقائياً أنه مشروع Next.js

3. **إعداد متغيرات البيئة:**
   ```bash
   # في لوحة تحكم Vercel > Settings > Environment Variables
   NEXT_PUBLIC_FIREBASE_API_KEY=your_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_bucket
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
   SUPABASE_SERVICE_ROLE_KEY=your_service_key
   NEXT_PUBLIC_APP_URL=https://your-domain.vercel.app
   ```

4. **النشر:**
   - اضغط "Deploy"
   - انتظر انتهاء البناء
   - المشروع سيكون متاح على رابط Vercel

### 2. Netlify

#### الخطوات:
1. **إنشاء حساب Netlify:**
   - اذهب إلى [netlify.com](https://netlify.com)
   - سجل دخول بحساب GitHub

2. **ربط المستودع:**
   - اضغط "New site from Git"
   - اختر المستودع
   - إعدادات البناء:
     - Build command: `npm run build`
     - Publish directory: `.next`

3. **إعداد متغيرات البيئة:**
   - Site settings > Environment variables
   - أضف جميع متغيرات البيئة

### 3. Railway

#### الخطوات:
1. **إنشاء حساب Railway:**
   - اذهب إلى [railway.app](https://railway.app)
   - سجل دخول بحساب GitHub

2. **ربط المستودع:**
   - اضغط "New Project"
   - اختر "Deploy from GitHub repo"
   - اختر المستودع

3. **إعداد متغيرات البيئة:**
   - Variables tab
   - أضف جميع متغيرات البيئة

### 4. Docker (للخوادم الخاصة)

#### الخطوات:
1. **بناء الصورة:**
   ```bash
   docker build -t el7lm-platform .
   ```

2. **تشغيل الحاوية:**
   ```bash
   docker run -p 3000:3000 --env-file .env.local el7lm-platform
   ```

3. **استخدام Docker Compose:**
   ```bash
   docker-compose up -d
   ```

### 5. خادم VPS (Ubuntu/CentOS)

#### المتطلبات:
- Node.js 18+
- PM2
- Nginx (اختياري)

#### الخطوات:
1. **رفع الملفات:**
   ```bash
   scp -r . user@server:/var/www/el7lm-platform
   ```

2. **تثبيت التبعيات:**
   ```bash
   cd /var/www/el7lm-platform
   npm install
   npm run build
   ```

3. **تشغيل التطبيق:**
   ```bash
   npm install -g pm2
   pm2 start npm --name "el7lm-platform" -- start
   pm2 save
   pm2 startup
   ```

4. **إعداد Nginx (اختياري):**
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## 🔧 إعدادات ما بعد النشر

### 1. إعداد Firebase
- تأكد من إضافة النطاق الجديد في Firebase Console
- تحديث إعدادات Authentication > Authorized domains
- تحديث إعدادات Firestore > Rules

### 2. إعداد Supabase
- إضافة النطاق الجديد في Supabase Dashboard
- تحديث إعدادات Storage > Policies
- تحديث إعدادات Database > RLS Policies

### 3. إعداد النطاق المخصص
- إضافة CNAME record يشير إلى خادم النشر
- إعداد SSL Certificate
- تحديث متغير `NEXT_PUBLIC_APP_URL`

## 📊 مراقبة الأداء

### 1. Vercel Analytics
```bash
npm install @vercel/analytics
```

### 2. Google Analytics
```bash
npm install gtag
```

### 3. Error Monitoring
```bash
npm install @sentry/nextjs
```

## 🔒 الأمان

### 1. متغيرات البيئة
- لا تشارك ملف `.env.local`
- استخدم متغيرات البيئة في منصة النشر
- راجع الأذونات بانتظام

### 2. Firebase Security Rules
```javascript
// Firestore Rules
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 3. Supabase RLS
```sql
-- Enable RLS
ALTER TABLE players ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own data" ON players
  FOR SELECT USING (auth.uid() = id);
```

## 🚨 استكشاف الأخطاء

### مشاكل شائعة:
1. **خطأ في متغيرات البيئة:**
   - تأكد من إضافة جميع المتغيرات المطلوبة
   - تحقق من أسماء المتغيرات (case-sensitive)

2. **مشاكل Firebase:**
   - تحقق من إعدادات المشروع
   - تأكد من تفعيل الخدمات المطلوبة

3. **مشاكل Supabase:**
   - تحقق من إعدادات Storage
   - تأكد من صحة المفاتيح

4. **مشاكل البناء:**
   - تحقق من إصدار Node.js
   - امسح `node_modules` وأعد التثبيت

## 📞 الدعم

للحصول على المساعدة:
- راجع الوثائق الرسمية
- تحقق من Issues في المستودع
- تواصل مع فريق التطوير

---

**نصائح مهمة:**
- اختبر التطبيق محلياً قبل النشر
- احتفظ بنسخة احتياطية من البيانات
- راقب الأداء بعد النشر
- حدث التبعيات بانتظام
