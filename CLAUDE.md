# CLAUDE.md — Fitness-Pega

## Project Context

**Fitness-Pega** is a family fitness PWA for exercise tracking, body measurements, nutrition logging, and AI coaching. Built for a single family to self-host on a Raspberry Pi 5 (8GB) behind Cloudflare Tunnel.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript (strict) |
| Database | SQLite via Prisma ORM |
| Auth | NextAuth.js v5 (Credentials + Google + Apple) |
| Styling | Tailwind CSS with design tokens |
| Charts | Recharts |
| Email | Resend SDK |
| Icons | Lucide React |
| PWA | Service worker + manifest |
| Container | Docker (multi-stage, ARM64 compatible) |
| Host | Raspberry Pi 5, Cloudflare Tunnel |

## Project Structure

```
src/
  app/                  # Next.js App Router pages
    api/                # API routes (auth, families, exercises, etc.)
    login/              # Login page
    register/           # Registration page
    layout.tsx          # Root layout (fonts, metadata, PWA viewport)
    page.tsx            # Home — today's workout
  components/
    auth/               # LoginForm, RegisterForm
    layout/             # TopNav, BottomNav, ProfileSwitcher
    ui/                 # Shared UI primitives (Button, Input, Card, Timer)
  lib/
    auth.ts             # NextAuth.js configuration
    prisma.ts           # Prisma client singleton
    utils.ts            # Shared utilities
prisma/
  schema.prisma         # Database schema
  seed.ts               # Exercise library seed data
public/
  exercises/            # Exercise demo GIFs (self-hosted)
data/                   # SQLite database (Docker volume mount)
```

## Conventions

### Naming
- **Files**: PascalCase for components (`LoginForm.tsx`), kebab-case for utilities (`auth-utils.ts`)
- **Variables/functions**: camelCase
- **Database**: camelCase for column names
- **Routes**: kebab-case (`/family/invite`)

### Code Style
- No semicolons (TypeScript strict mode)
- Single quotes for strings
- Arrow functions by default, `function` for server actions
- `type` imports preferred over `interface` for props
- No default exports except Next.js page files and layout
- Server components by default; add `"use client"` only when needed

### Components
- Server components for data fetching
- Client components isolated to interactive leaves
- Props types colocated in the component file
- Use `cn()` helper for conditional classes

### API Routes
- RESTful: `/api/[resource]` for collections, `/api/[resource]/[id]` for items
- Validate with Zod, return typed JSON responses
- Use NextResponse helpers for status codes

### Database
- Prisma client imported from `@/lib/prisma`
- Always use `prisma` singleton (never create new instances)
- Migrations with `npx prisma migrate dev --name <name>`
- Seed data in `prisma/seed.ts`

## Commands

```bash
# Development
npm run dev                 # Start dev server (http://localhost:3000)
npm run db:studio           # Open Prisma Studio (DB GUI)

# Database
npm run db:generate         # Generate Prisma client
npm run db:push             # Push schema changes (no migration)
npm run db:migrate          # Create and apply migration
npm run db:seed             # Seed exercise library

# Build & Deploy
npm run build               # Production build
docker compose up -d --build  # Build and run Docker container

# Docker
docker compose up -d        # Start in background
docker compose logs -f      # Follow logs
docker compose down         # Stop and remove container
```

## Required Skills

This project requires these Claude Code skill sets (installed at `~/.claude/skills/`):

1. **[Superpowers](https://github.com/obra/superpowers)** — 14 skills for architecture, planning, testing, code review, debugging, verification
2. **[Andrej Karpathy Skills](https://github.com/multica-ai/andrej-karpathy-skills)** — `karpathy-guidelines` for simplicity-first coding, surgical changes, assumptions surfacing

Both skill sets are installed and active. Link target: `~/.claude/skills/<skill-name>` → `superpowers/skills/<skill-name>` or `andrej-karpathy-skills/skills/karpathy-guidelines`.

## Required Workflow (Every Phase)

This workflow is mandatory. Skills are loaded via the `Skill` tool and override default behavior.

### Before Coding

1. **Invoke `brainstorming` skill** — for creative/feature work: explore context, ask clarifying questions, propose approaches, get design approval
2. **Invoke `writing-plans` skill** — for multi-step tasks: create implementation plan with file paths, verification steps, and checkpoints
3. **Invoke `karpathy-guidelines` skill** — before writing code: surface assumptions, prioritize simplicity, define verifiable success criteria
4. **Invoke `using-git-worktrees` skill** — for feature work needing isolation: create worktree or branch

### During Coding

1. **Invoke `test-driven-development` skill** — write tests before implementation code
2. **Small commits** — commit each logical change separately with descriptive messages
3. **Implementation checklist** — use `TaskCreate`/`TaskUpdate` to track progress; mark complete only after verification

### After Coding

1. **Invoke `requesting-code-review` skill** — verify work meets requirements before claiming completion
2. **Invoke `systematic-debugging` skill** — if any test fails or unexpected behavior occurs, before proposing fixes
3. **Invoke `verification-before-completion` skill** — run verification commands and confirm output before making ANY success claims

### Before Reporting Done

Run ALL of these commands and confirm they pass:

```bash
npm run typecheck              # tsc --noEmit — zero errors
npm run build                 # next build — all routes compile
npx prisma validate           # Prisma schema is valid
npm test                      # vitest run — all tests pass
npx tsx prisma/seed.ts        # Seed still works
```

If any command fails, do NOT claim the phase is complete.

## Implementation Rule

**Do not mark a phase complete without running the skill-based review/checklist.** This means:

1. Before claiming any phase/task complete, invoke `verification-before-completion`
2. Run the mandatory checks (typecheck, build, prisma validate, tests, seed)
3. If all pass, then and only then mark the phase complete
4. If any check fails, invoke `systematic-debugging` before proposing fixes
5. This rule applies to EVERY phase — Phase 3, 4, 5, 6, and beyond

## Key Design Decisions

- SQLite for zero-setup on RPi 5; upgrade to PostgreSQL when needed (one-line Prisma change)
- PWA from day one for installable mobile experience
- Hybrid AI: rule-based suggestions by default, opt-in Claude API for deeper personalization
- ARM64 Docker images for RPi 5 compatibility
- Self-hosted exercise GIFs in `/public/exercises/` (no CDN dependency)
- Recovery key: 12-word mnemonic (stored as bcrypt hash)
