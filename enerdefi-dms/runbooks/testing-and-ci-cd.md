# EnerDeFi DMS – Testing & CI/CD

> Testing procedures, local test runner, and CI/CD pipeline documentation.

---

## 📋 Test Runner Script

**File:** `runtests.sh`

The `runtests.sh` script automates the complete local test cycle:

1. Stops any existing containers and cleans volumes
2. Builds all Docker images (API, Worker, Web)
3. Starts the full stack via Docker Compose
4. Waits for health endpoints to become reachable
5. Runs unit tests for API, Worker, and Web services
6. Runs integration tests (API ↔ DB ↔ Redis)
7. Verifies API health and sample requests

### Running Tests Locally

```bash
# From the repo root
cd /opt/data/hermes-starter-kit/enerdefi-dms

# Run full test suite
./runtests.sh
```

---

## 📦 CI/CD Pipelines

| Pipeline | File | Trigger | Purpose |
|----------|------|---------|---------|
| **CI** | `.github/workflows/ci.yml` | Push to `main`, `develop`, PRs | Lint, typecheck, unit tests, Docker build, Trivy security scan |
| **CD** | `.github/workflows/cd.yml` | Push to `main` | Build & push images to GHCR, security scan, Helm deploy to k3s/k8s, rollback on failure |

### CI Pipeline Steps

1. Lint & Type Check (`tsc --noEmit`, `biome check`)
2. Unit Tests (`vitest run`)
3. Integration Tests (against Postgres + Redis service containers)
4. Build Docker images (API, Worker, Web)
5. Security Scan (Trivy)

### CD Pipeline Steps

1. Build and push Docker images to GHCR (`ghcr.io/alnwoks/hermes-starter-kit/enerdefi-dms-<service>`)
2. Security Scan (Trivy SARIF upload)
3. Deploy to Kubernetes via Helm (`helm upgrade --install`)
4. Rollback on failure

---

## 🛠️ GitHub Secrets Required

| Secret | Description |
|--------|-------------|
| `GITHUB_TOKEN` | Auto-provided by GitHub Actions |
| `KUBE_CONFIG` | Base64-encoded kubeconfig for CD deploy |

---

## 📚 Related Docs

| Doc | Path |
|-----|------|
| Docker Compose Runbook | `runbooks/docker-compose-deploy-runbook.md` |
| Kubernetes Deploy Runbook | `runbooks/k8s-deploy-runbook.md` |
| Helm Deploy Runbook | `runbooks/helm-deploy-runbook.md` |
| Runbooks Index | `runbooks/README.md` |