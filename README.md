# TOVA MVP v2 — Recovery Capture + Cloud Save

**TOVA = Towing Operations & Vehicle Assessment**

This version moves TOVA past a static prototype. It now contains the infrastructure for:

- Email/password account creation and sign-in
- First-time towing company workspace setup
- New recovery job capture
- Camera capture and multi-select photo library attachment
- Scene-photo previews/removal before saving
- Saving recovery jobs to Supabase/PostgreSQL
- Uploading scene images to a private Supabase Storage bucket
- Company-scoped Row Level Security (RLS)
- The existing TOVA scene → assess → recover → report → bill workflow

## 1. Create the Expo project

```bash
npx create-expo-app@latest TOVA
cd TOVA
```

Replace the generated `app` directory with this starter's `app` directory, and copy `src` and `supabase` into the project root.

## 2. Install the dependencies

```bash
npx expo install expo-image-picker @react-native-async-storage/async-storage
npm install @supabase/supabase-js
```

## 3. Create a Supabase project

Create a Supabase project, open the SQL editor, and run:

`supabase/schema.sql`

This creates the TOVA tables, a private `recovery-media` storage bucket, and company-scoped security policies.

## 4. Configure environment variables

Copy `.env.example` to `.env` and fill in the values from the Supabase project Connect dialog:

```env
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

Never put a Supabase service-role/secret key in the Expo client.

## 5. Development auth note

Supabase email/password sign-up commonly requires email confirmation. For local MVP testing, either implement deep links for confirmation or temporarily disable email confirmation in the project's Auth provider settings. Re-enable an appropriate confirmation flow before production.

## 6. Run TOVA

```bash
npx expo start
```

Then open on iPhone/Android with Expo Go, or launch a simulator.

## What happens now

1. User creates/signs into a TOVA account.
2. User creates the towing company workspace.
3. User starts a recovery.
4. User enters dispatch, vehicle and scene notes.
5. User captures or selects scene photographs.
6. `Save Recovery + Photos` creates the job record and uploads the scene media.
7. Media is private and company-scoped.

## Next build milestone

**TOVA AI Scene Assessment**

The next module should take a saved job plus selected scene images and create a *draft* structured assessment with separate fields for:

- operator-entered facts
- directly visible observations
- uncertain/inferred observations
- scene hazards
- suggested recovery considerations
- equipment actually used vs. equipment suggested
- report-ready narrative

AI output must remain unapproved until an operator confirms it.
