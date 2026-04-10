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

## GitHub : `Permission denied` أو `403` — حساب خاطئ

إذا ظهرت رسالة مثل:

`Permission to USER/REPO denied to AUTRE_COMPTE`

فـ Git يستخدم **اعتمادات حساب آخر** (مثلاً محفوظة في النظام). يجب الدفع بحساب **مالك المستودع** أو بـ **token** من ذلك الحساب.

### 1) محاولة حذف اعتماد GitHub المحفوظ (Linux)

من مجلد المشروع:

```bash
printf 'protocol=https\nhost=github.com\n\n' | git credential reject
```

ثم أعد المحاولة:

```bash
git push -u origin main
```

عند الطلب: **Username** = اسم مستخدم GitHub الصحيح، **Password** = **Personal Access Token** (ليس كلمة مرور الحساب). أنشئ الـ token من: GitHub → Settings → Developer settings → Personal access tokens.

### 1bis) فرض حساب المالك في رابط `origin` (مفيد عند ظهور `denied to AUTRE_COMPTE`)

يخزّن أحياناً النظام أو Cursor token حساب قديم لـ `github.com`. جعل اسم المستخدم داخل الـ URL يقلّل الخلط:

```bash
git remote set-url origin https://OWNER@github.com/OWNER/REPO.git
```

استبدل `OWNER` و`REPO` (مثال: نفس اسم المستخدم في المسار والمستودع). ثم:

```bash
git push -u origin main
```

وأدخل **Personal Access Token** لحساب **OWNER** عند الطلب (كلمة المرور في الطرفية).

### 2) إن استمرت المشكلة

- في **Cursor / VS Code**: إعدادات البحث عن `git` أو `credential`، أو سجّل الخروج من أي امتداد GitHub يستخدم حساباً آخر.
- احذف إدخال `github.com` من **مدير كلمات المرور** في النظام (مثل GNOME Keyring / Seahorse).
- أو غيّر الـ remote لمستودع تحت حسابك الحالي:  
  `git remote set-url origin https://github.com/VOTRE_USER/VOTRE_REPO.git`

### 3) رابط الـ remote الصحيح

استخدم دائماً:

`https://github.com/USER/REPO.git`

ولا تنسخ مسارات الويب مثل `/upload/main`.

---

## ملخص سريع

| المشكلة | الحل |
|---------|------|
| ملف .env غير موجود | أنشئ ملف `.env` في مجلد المشروع |
| الملف في مجلد خاطئ | ضع `.env` بجانب `server.js` |
| مسافات أو علامات اقتباس زائدة | احذفها، استخدم الصيغة أعلاه |
| تشغيل من مجلد آخر | استخدم `cd` للانتقال لمجلد المشروع أولاً |
| نشر على سيرفر خارجي | أضف المتغيرات في لوحة الاستضافة |
| GitHub 403 / denied لحساب آخر | `git credential reject` ثم push مع المستخدم + token الصحيحين |
