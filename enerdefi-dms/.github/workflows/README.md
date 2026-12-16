# GitHub Actions CI/CD Workflows

> Overview of the CI/CD workflows for EnerDeFi DMS.

---

## 📋 Available Workflows

| Workflow | File | Trigger | Purpose |
|----------|------|---------|---------|
| **CI** | `ci.yml` | Push to `main`, `develop`, PRs | Lint, typecheck, unit tests, Docker build, Trivy security scan |
| **CD** | `cd.yml` | Push to `main` | Build & push images to GHCR, security scan, Helm deploy to k3s/k8s, rollback on failure |

---

## 🔧 CI Pipeline (`.github/workflows/ci.yml`)

### Steps

1. **Lint & Type Check** – `pnpm install` → `tsc --noEmit` → `biome check`
2. **Unit Tests** – `pnpm run test`
3. **Integration Tests** – Full API ↔ DB ↔ Redis ↔ Ollama stack
4. **Build Docker images** – API, Worker, Web (`docker compose build`)
5. **Security Scan** – Trivy vulnerability scan (SARIF output)

### Secrets Required

- `GITHUB_TOKEN` – auto-provided by GitHub Actions
- `DOCKER_PASSWORD` – for GHCR login (if not using GITHUB_TOKEN)

### Outputs

- **Docker images** pushed to `ghcr.io/alnwoks/hermes-starter-kit/enerdefi-dms-<api|worker|web>`
- **Trivy SARIF** results uploaded to GitHub Security tab

---

## 🚀 CD Pipeline (`.github/workflows/cd.yml`)

### Trigger

- Runs on push to `main` branch

### Steps

1. **Build & Push** – Build Docker images for API, Worker, Web; push to GHCR
2. **Security Scan** – Trivy vulnerability scan
3. **Deploy to K8s** – `helm upgrade --install enerdefi-dms` with configured values
4. **Rollback on Failure** – `helm rollback` if deployment fails

### Deployment Target

- Kubernetes cluster (k3s or managed K8s)
- Namespace: `enerdefi-dms`
- Values configured via environment variables (`K8S_NAMESPACE`, `GITHUB_SHA`, etc.)

### Outputs

- All services deployed to Kubernetes cluster
- Helm release version incremented
- Automatic rollback on failure

---

## 🔧 Local Development

### Running CI Locally

```bash
# From repo root
cd /opt/data/hermes-starter-kit/enerdefi-dms

# Run lint + typecheck
pnpm install
pnpm run tsc --noEmit
pnpm exec biome check .

# Run unit tests
pnpm test

# Run integration tests
docker compose up -d
pnpm exec pnpm run test:integration
```

---

## 📚 Related Docs

- Runbooks Index: `../runbooks/README.md`
- CI/CD Pipeline Overview: this file
- Deployment Runbooks:
  - `docker-compose-deploy-runbook.md`
  - `k8s-deploy-runbook.md`
  - `helm-deploy-runbook.md`
