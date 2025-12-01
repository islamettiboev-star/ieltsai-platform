# 🚀 IELTS AI Platform - Ultra-Modern Learning System

## 🎨 Design Features

- ✅ **Futuristic AI Design** - Neon gradients (#7C4DFF → #4FC3F7), brutalism, glassmorphism
- ✅ **Ultra-Modern UI** - Massive headings, high contrast, thick borders, rectangular elements
- ✅ **Neon Glow Effects** - Cyan and pink accents, soft shadows, frosted glass panels
- ✅ **Brutalist Geometry** - 0 radius, 3-5px borders, rectangular cards
- ✅ **Responsive Layout** - Mobile-friendly, modern tech aesthetic

## 📋 Platform Features

- ✅ **Backend API** - Vercel serverless functions (Node.js)
- ✅ **Database** - Supabase integration (PostgreSQL)
- ✅ **AI Chat** - Gemini API (backend orqali, xavfsiz)
- ✅ **Auth System** - Google, Telegram, Email login
- ✅ **Invite System** - Live session uchun invite code
- ✅ **Video/Audio Upload** - Owner uchun (faqat owner)
- ✅ **Owner/Admin System** - Role-based access control
- ✅ **Test System** - Reading, Listening, Writing, Speaking
- ✅ **AI Analytics** - Kuchli/zaif tahlil, 7 kunlik reja
- ✅ **Jitsi Live Class** - Screen share, chat, controls

---

## 🚀 Deployment

### 1. Vercel'ga Deploy

```bash
# Vercel CLI orqali
npm i -g vercel
vercel login
vercel
```

### 2. Environment Variables

Vercel Dashboard → Settings → Environment Variables ga qo'ying:

```
GEMINI_KEY=AIza...
OPENAI_KEY=sk-...
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJhbGc...
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
TELEGRAM_BOT_TOKEN=xxx
JWT_SECRET=your-secret-key
OWNER_EMAIL=islamettiboev@gmail.com
```

### 3. Supabase Setup

1. [Supabase](https://supabase.com) ga kiring
2. Yangi project yarating
3. SQL Editor'da quyidagi jadvalni yarating:

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE,
  name TEXT,
  photo_url TEXT,
  provider TEXT,
  provider_id TEXT,
  role TEXT DEFAULT 'user',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Invites table
CREATE TABLE invites (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT UNIQUE NOT NULL,
  room_name TEXT,
  created_by TEXT,
  expires_at TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Videos table
CREATE TABLE videos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  file_name TEXT,
  file_path TEXT,
  file_url TEXT,
  file_type TEXT,
  category TEXT,
  uploaded_by TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Chat history
CREATE TABLE chat_history (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT,
  message TEXT,
  response TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('videos', 'videos', true);
```

---

## 📁 Structure

```
IELTS-AI-Platform/
├── api/                      # Backend (Vercel serverless)
│   ├── chat.js              # AI Chat endpoint
│   ├── auth/
│   │   ├── google.js        # Google OAuth
│   │   ├── telegram.js      # Telegram login
│   │   └── email.js         # Email login
│   ├── invite/
│   │   ├── generate.js      # Generate invite (owner)
│   │   └── validate.js      # Validate invite
│   ├── video/
│   │   └── upload.js        # Video/Audio upload (owner)
│   └── database.js          # Database CRUD
├── index.html               # Frontend (Ultra-modern design)
├── app.js                   # Frontend JS (Backend integration)
├── package.json             # Dependencies
├── vercel.json              # Vercel config
├── supabase-schema.sql      # Database schema
├── DEPLOY.md                # Deployment guide
└── README.md                # This file
```

---

## 🔐 Security

- API keys backend'da saqlanadi
- JWT token authentication
- Role-based access control
- Owner email: `islamettiboev@gmail.com`

---

© 2024 IELTS AI Platform

