# Runbooks – EnerDeFi DMS Deployment & Testing

> Deployment and operational runbooks for the EnerDeFi DMS stack.

---

## 🗂️ Runbook Index

| Runbook | Path | Purpose |
|---------|------|---------|
| Docker Compose Local Deploy | `docker-compose-deploy-runbook.md` | Single-host stack deployment |
| Kubernetes/k3s Deploy | `k8s-deploy-runbook.md` | K8s/k3s cluster deployment |
| Helm Deploy | `helm-deploy-runbook.md` | Helm chart deployment |
| CI/CD Pipeline | `testing-and-ci-cd.md` | Testing procedures, test runner, CI/CD overview |

---

## 🏃 Quick Start – Docker Compose (Local)

```bash
cd /opt/data/hermes-starter-kit/enerdefi-dms

# Copy env template
cp .env.example .env
# Edit .env with your secrets

# Start stack
docker compose up -d

# Verify health
curl http://localhost:80/healthz

# Stop & clean
docker compose down -v --remove-orphans
```

---

## 📦 Kubernetes Deployment

```bash
helm upgrade --install enerdefi-dms charts/enerdefi-dms \
  --namespace enerdefi-dms \
  --create-namespace \
  --set api.image.tag=0.1.0 \
  --wait
```

---

## 🧪 Testing

Run the local test suite:

```bash
./runtests.sh
```

---

## 🔒 Security

- RLS-enforced PostgreSQL
- Zero-retention LLM (Ollama)
- Secrets via `.env` / Kubernetes Secrets

---

## 📚 Related Docs

- CI/CD Overview: `testing-and-ci-cd.md`
- Docker Compose Runbook: `docker-compose-deploy-runbook.md`
- Kubernetes Deploy Runbook: `k8s-deploy-runbook.md`
- Helm Deploy Runbook: `helm-deploy-runbook.md`