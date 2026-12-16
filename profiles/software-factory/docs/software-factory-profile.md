# Software Factory Agent Profile

This profile configures Hermes Agent as an autonomous software factory for building products end-to-end with open-source tools.

## What This Profile Does

- **Installs core build-quality skills**: TDD, systematic debugging, codebase inspection
- **Provides project scaffolding**: Creates `software-factory` profile, installs skills, sets up memory
- **Enforces factory constraints**: No fabricated output, parallel subagents with output_schema, quality gates via skills
- **Persists cross-session state**: Memory entries for stack decisions, environment, pitfalls

## Included Files

| Path | Purpose |
|------|---------|
| `config.yaml` | Hermes profile config — model sandbox + factory stack |
| `SOUL.md` | Agent persona + standing constraints |
| `.env.template` | Environment variable placeholders (never commit real secrets) |
| `cron/jobs.yaml` | Scheduled autonomous build missions |
| `software-factory-setup.sh` | One-shot setup script for fresh Hermes installs |
| `skills/` | Installed skill directories (TDD, debugging, inspection, etc.) |

## Quick Start

```bash
# 1. Install Hermes if not present
curl -fsSL https://hermesagent.com/install.sh | bash

# 2. Use the factory profile
hermes profile use software-factory

# 3. Start chatting with factory constraints
hermes chat -q "Build the EnerDeFi DMS per the product brief in /opt/data/attachments"

# 4. Or run the full setup script
bash /opt/data/hermes-starter-kit/profiles/software-factory/software-factory-setup.sh
```

## Factory Constraints Enforced

| Constraint | Mechanism |
|------------|-----------|
| No fabricated output | Every deliverable backed by real `terminal`/`read_file` output |
| Parallel workstreams | `delegate_task` with `output_schema` validation |
| Test-driven development | `software-development/test-driven-development` skill |
| Root-cause debugging | `software-development/systematic-debugging` skill enforced |
| Cross-session durability | `memory` tool stores stack/environment facts |
| Quality gates | `tsc --noEmit`, `biome check`, `vitest run` must all pass |

## Memory Entries (persist across sessions)

- `Factory stack: Fastify API + BullMQ workers + Next.js frontend, Supabase (PostgreSQL + pgvector + RLS + Storage + Realtime), Ollama for local LLM/embedding, Turborepo monorepo.`
- `Environment: HERMES_HOME=/opt/data, profiles at /opt/data/profiles/<name>, hermes CLI at /opt/hermes/bin/hermes, factory profile is 'software-factory'.`

## Authoring New Products

1. Create a new directory with product specs
2. Use `delegate_task` to spawn subagents with `output_schema`
3. Enforce TDD via the loaded skills
4. Report results with concrete deliverables (repo paths, migration SQL, API specs, test reports)
5. Save reusable lessons as skills via `skill_manage(action='create')`
