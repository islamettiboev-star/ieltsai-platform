# 🚀 IELTS AI Platform - Deployment Guide

## 📋 Vercel Deployment

### 1. Vercel CLI orqali

```bash
# Vercel CLI o'rnatish
npm i -g vercel

# Login
vercel login

# Project root'ga o'ting
cd IELTS-AI-Platform

# Deploy
vercel

# Production deploy
vercel --prod
```

### 2. Vercel Dashboard orqali

1. [Vercel Dashboard](https://vercel.com) ga kiring
2. "Add New Project" tugmasini bosing
3. GitHub repo'ni ulang yoki papkani drag & drop qiling
4. Environment Variables qo'shing (quyida)
5. Deploy tugmasini bosing

---

## 🔐 Environment Variables

Vercel Dashboard → Settings → Environment Variables ga quyidagilarni qo'ying:

### Required:
```
GEMINI_KEY=AIza...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJhbGc...
JWT_SECRET=your-secret-key-here-min-32-chars
OWNER_EMAIL=islamettiboev@gmail.com
```

### Optional:
```
OPENAI_KEY=sk-...
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxx
TELEGRAM_BOT_TOKEN=xxx:xxx
CLICK_SECRET=xxx
PAYME_SECRET=xxx
```

---

## 🗄️ Supabase Setup

### 1. Supabase Project Yaratish

1. [Supabase](https://supabase.com) ga kiring
2. "New Project" tugmasini bosing
3. Project nomi va database password kiriting
4. Region tanlang
5. Project yaratishni kuting (2-3 daqiqa)

### 2. Database Schema

1. Supabase Dashboard → SQL Editor ga kiring
2. `supabase-schema.sql` faylini oching
3. SQL kodini copy qiling
4. SQL Editor'ga yopishtiring
5. "Run" tugmasini bosing

### 3. Storage Bucket

1. Supabase Dashboard → Storage ga kiring
2. "New bucket" tugmasini bosing
3. Bucket name: `videos`
4. Public bucket: ✅ (checked)
5. "Create bucket" tugmasini bosing

### 4. API Keys

1. Supabase Dashboard → Settings → API ga kiring
2. `Project URL` ni copy qiling → `SUPABASE_URL`
3. `anon public` key ni copy qiling → `SUPABASE_KEY`

---

## 🔑 API Keys Olish

### Gemini API Key

1. [Google AI Studio](https://aistudio.google.com/app/apikey) ga kiring
2. "Create API Key" tugmasini bosing
3. Key ni copy qiling → `GEMINI_KEY`

### OpenAI API Key (Optional)

1. [OpenAI Platform](https://platform.openai.com/api-keys) ga kiring
2. "Create new secret key" tugmasini bosing
3. Key ni copy qiling → `OPENAI_KEY`

---

## ✅ Deployment Tekshirish

### 1. API Endpoints

Deploy qilgandan keyin quyidagi endpointlarni tekshiring:

```
GET  https://your-app.vercel.app/api/chat
POST https://your-app.vercel.app/api/auth/email
POST https://your-app.vercel.app/api/invite/generate
POST https://your-app.vercel.app/api/invite/validate
POST https://your-app.vercel.app/api/video/upload
```

### 2. Frontend

```
https://your-app.vercel.app
```

---

## 🐛 Troubleshooting

### API ishlamayapti

1. Environment Variables tekshiring
2. Vercel Functions logs'ni ko'ring
3. API endpoint URL'ni tekshiring

### Database xatolik

1. Supabase connection string tekshiring
2. RLS policies tekshiring
3. Table names to'g'ri ekanligini tekshiring

### Authentication xatolik

1. JWT_SECRET tekshiring
2. Token expiration tekshiring
3. CORS settings tekshiring

---

## 📞 Support

Savollar uchun: [Telegram](https://t.me/islombek_ielts)

---

© 2024 IELTS AI Platform

