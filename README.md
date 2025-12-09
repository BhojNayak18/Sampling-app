# Sample Request Management System

A low-cost web application for managing sample requests between marketing and sampling departments.

## Features

- **Role-based access**: Marketing, Sampling, and Admin roles
- **Sample request workflow**: Draft → Submitted → In Progress → Ready → Dispatched → Delivered
- **Real-time updates**: Live dashboard for sampling department
- **Attachments**: Upload files with secure signed URLs
- **Comments**: Communication thread on each request
- **Status history**: Complete audit trail
- **Notifications**: Email and Slack alerts on status changes

## Tech Stack

- **Frontend**: Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend**: Supabase (Auth, Database, Storage, Realtime, Edge Functions)
- **Hosting**: Vercel
- **Notifications**: Resend (Email), Slack Webhooks

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account (free tier)
- Vercel account (free tier)

### 1. Clone and Install

```bash
git clone <repository-url>
cd sampling-app
npm install
```

### 2. Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the migration:
   ```sql
   -- Copy and run contents of supabase/migrations/001_initial_schema.sql
   ```
3. Go to **Storage** and create a bucket named `attachments` with **private** access
4. Go to **Database > Replication** and enable realtime for `sample_requests` table
5. Copy your project URL and anon key from **Settings > API**

### 3. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` with your Supabase credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### 5. Create Your First Admin User

1. Sign in with your email (magic link)
2. Go to Supabase Dashboard > Table Editor > users
3. Change your user's role from `marketing` to `admin`

## Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import project in [Vercel](https://vercel.com)
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Deploy

### Set Up Notifications (Optional)

#### Email (Resend)

1. Sign up at [resend.com](https://resend.com)
2. Get your API key
3. Deploy the Edge Function:
   ```bash
   supabase functions deploy notify-status-change
   ```
4. Add secrets:
   ```bash
   supabase secrets set RESEND_API_KEY=re_xxx
   supabase secrets set APP_URL=https://your-app.vercel.app
   ```

#### Slack

1. Create a Slack App with Incoming Webhooks
2. Add the webhook URL to Edge Function secrets:
   ```bash
   supabase secrets set SLACK_WEBHOOK_URL=https://hooks.slack.com/...
   ```

## Project Structure

```
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── admin/              # Admin panel
│   │   ├── auth/               # Auth callback
│   │   ├── dashboard/          # Sampling dashboard
│   │   ├── login/              # Login page
│   │   └── requests/           # Request management
│   ├── components/
│   │   ├── layout/             # Layout components
│   │   └── ui/                 # Reusable UI components
│   ├── hooks/                  # React hooks
│   ├── lib/
│   │   ├── supabase/           # Supabase client setup
│   │   ├── utils.ts            # Utility functions
│   │   └── validations/        # Zod schemas
│   └── types/                  # TypeScript types
├── supabase/
│   ├── functions/              # Edge Functions
│   └── migrations/             # Database migrations
└── public/                     # Static assets
```

## User Roles

| Role | Permissions |
|------|-------------|
| Marketing | Create requests, view own requests, add comments/attachments |
| Sampling | View all requests, update status, add comments/attachments |
| Admin | All permissions + user management |

## Free Tier Limits

| Service | Limit | Expected Usage |
|---------|-------|----------------|
| Supabase Database | 500MB | ~50MB/year |
| Supabase Storage | 1GB | Varies by attachment usage |
| Supabase Auth | 50K MAU | 90 users |
| Vercel | 100GB bandwidth | Well under |
| Resend | 100 emails/day | ~10-30/day |

## License

MIT
