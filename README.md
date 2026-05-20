# Fitness-Pega

Family fitness tracker PWA — exercise, body measurements, nutrition, and AI coaching. Self-hosted on Raspberry Pi 5.

## Features

- **Daily workout guide** — pre-loaded exercise library with demo GIFs, built-in timer
- **Workout plans** — admin-created weekly plans, per-member assignments
- **Progress tracking** — streaks, achievements, family leaderboard
- **Body measurements** — weight, body fat, measurements with trend charts
- **Nutrition logging** — food diary, calorie/macro tracking, meal plans
- **PWA** — installable on iOS/Android home screen, push notifications, offline support
- **Weekly reports** — auto-generated and emailed via Resend
- **AI Coach** — rule-based suggestions, opt-in Claude API for personalized coaching
- **Multi-profile** — family profile switcher for shared devices
- **Auth** — email/password with recovery key, Google OAuth, Apple OAuth

## Tech Stack

Next.js 14 · TypeScript · Prisma (SQLite) · NextAuth.js v5 · Tailwind CSS · Recharts · Resend · Docker · PWA

## Quick Start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (for production/RPi)
- Raspberry Pi 5 (8GB) for self-hosting

### Development

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env
# Edit .env with your values (AUTH_SECRET, OAuth keys, etc.)

# Initialize database
npx prisma db push
npx prisma db seed

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Docker (Raspberry Pi 5)

```bash
# Build and start
docker compose up -d --build

# View logs
docker compose logs -f

# Stop
docker compose down
```

The app will be available on port 3000. Use Cloudflare Tunnel to expose it to the internet with HTTPS.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | SQLite file path (`file:./data/fitness-pega.db`) |
| `AUTH_SECRET` | Yes | NextAuth secret (generate: `openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID` | No | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | No | Google OAuth client secret |
| `AUTH_APPLE_ID` | No | Apple OAuth client ID |
| `AUTH_APPLE_SECRET` | No | Apple OAuth client secret |
| `RESEND_API_KEY` | No | Resend API key for email reports |
| `EMAIL_FROM` | No | Sender email address |
| `NEXTAUTH_URL` | Yes | App URL (e.g., `https://fitness.yourdomain.com`) |

## Cloudflare Tunnel Setup

```bash
# Install cloudflared
sudo apt install cloudflared

# Authenticate
cloudflared tunnel login

# Create tunnel
cloudflared tunnel create fitness-pega

# Configure (create config.yml)
# tunnel: <tunnel-id>
# ingress:
#   - hostname: fitness.yourdomain.com
#     service: http://localhost:3000
#   - service: http_status:404

# Run
cloudflared tunnel run fitness-pega
```

## Project Structure

```
├── CLAUDE.md            # Claude Code instructions
├── README.md            # This file
├── INSTRUCTION.md       # Detailed build instructions
├── DESIGN.md            # Design system documentation
├── docker-compose.yml   # Docker Compose config
├── Dockerfile           # Multi-stage ARM64 build
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── seed.ts          # Exercise library seed
├── public/
│   └── exercises/       # Exercise demo GIFs
└── src/
    ├── app/             # Next.js App Router
    ├── components/      # React components
    └── lib/             # Shared utilities
```

## License

Private — for family use.
