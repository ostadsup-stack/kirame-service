# حل مشكلة "GOOGLE_SHEET_ID manquant"

## الخطوة 1: التأكد من وجود ملف .env

1. افتح المجلد الرئيسي للمشروع: `kirame service`
2. تأكد أن هناك ملف باسم **`.env`** (لاحظ النقطة في البداية)
3. إذا لم تجده، أنشئ ملفًا جديدًا باسم `.env` (بدون أي امتداد مثل .txt)

> **ملاحظة:** قد يخفي النظام الملفات التي تبدأ بنقطة. في Linux: اضغط `Ctrl+H` في مدير الملفات لإظهارها.

---

## الخطوة 2: محتوى ملف .env الصحيح

افتح ملف `.env` وتأكد أنه يحتوي **بالضبط** على هذا المحتوى (بدون مسافات زائدة أو علامات اقتباس):

```
GOOGLE_SHEET_ID=1Pr9klmdv3_HOUYWGLOxzPfn0gAbFtQ1ggaw9jxcZGPk
GOOGLE_APPLICATION_CREDENTIALS=./credentials.json
PORT=3000
```

### قواعد مهمة:
- **لا تضع مسافات** قبل أو بعد علامة `=`
- **لا تضع علامات اقتباس** حول القيم
- **سطر واحد** لكل متغير
- لا يوجد مسافات في بداية السطور
- تأكد أن اسم الملف `.env` وليس `env` أو `.env.txt`

---

## الخطوة 3: موقع الملفات

يجب أن تكون البنية كالتالي:

```
kirame service/
├── .env                 ← هنا
├── credentials.json     ← هنا
├── server.js
├── package.json
└── public/
    └── index.html
```

كل من `.env` و `credentials.json` يجب أن يكونا **في نفس المجلد** الذي يوجد فيه `server.js`.

---

## الخطوة 4: تشغيل الخادم من المجلد الصحيح

1. افتح الطرفية (Terminal)
2. انتقل لمجلد المشروع:
   ```bash
   cd "/home/iso/Desktop/kirame service"
   ```
3. شغّل الخادم:
   ```bash
   npm start
   ```

عند التشغيل الصحيح، يجب أن ترى:
```
Kirame Service — serveur sur http://localhost:3000
✓ Google Sheets configuré
```

إذا رأيت `⚠ GOOGLE_SHEET_ID manquant` فالخطأ ما زال موجوداً.

---

## الخطوة 5: التحقق يدوياً

في الطرفية، نفّذ:

```bash
cd "/home/iso/Desktop/kirame service"
node -e "require('dotenv').config({path: require('path').join(__dirname,'.env')}); console.log('GOOGLE_SHEET_ID:', process.env.GOOGLE_SHEET_ID || 'MANQUANT');"
```

- إذا ظهر `GOOGLE_SHEET_ID: 1Pr9klmdv3_HOUYWGLOxzPfn0gAbFtQ1ggaw9jxcZGPk` ← الإعداد صحيح
- إذا ظهر `MANQUANT` ← ملف `.env` غير محمّل (تحقق من الخطوات 1–3)

---

## الخطوة 6: إذا كنت تنشر على Vercel / Netlify / Render

على منصات الاستضافة، ملف `.env` المحلي **لا يُرفع**. يجب إضافة المتغيرات من لوحة التحكم:

1. اذهب لإعدادات المشروع → **Environment Variables**
2. أضف:
   - `GOOGLE_SHEET_ID` = `1Pr9klmdv3_HOUYWGLOxzPfn0gAbFtQ1ggaw9jxcZGPk`
   - `GOOGLE_SERVICE_ACCOUNT_JSON` = محتوى ملف `credentials.json` بالكامل (انسخه كسطر واحد، مع الاحتفاظ بعلامات الاقتباس داخل JSON)

---

## الخطوة 7: مشاكل الترميز (Encoding)

إذا أنشأت `.env` من برنامج مثل Notepad على Windows، قد يضيف BOM ويسبب مشاكل.

**الحل:** استخدم محرر نصوص مثل VS Code أو Cursor، وافتح `.env` ثم:
- File → Save with Encoding
- اختر **UTF-8** (بدون BOM)

---

## ملخص سريع

| المشكلة | الحل |
|---------|------|
| ملف .env غير موجود | أنشئ ملف `.env` في مجلد المشروع |
| الملف في مجلد خاطئ | ضع `.env` بجانب `server.js` |
| مسافات أو علامات اقتباس زائدة | احذفها، استخدم الصيغة أعلاه |
| تشغيل من مجلد آخر | استخدم `cd` للانتقال لمجلد المشروع أولاً |
| نشر على سيرفر خارجي | أضف المتغيرات في لوحة الاستضافة |
