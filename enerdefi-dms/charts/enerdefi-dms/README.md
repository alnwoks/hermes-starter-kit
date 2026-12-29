# Helm Charts – EnerDeFi DMS Kubernetes Deployment

> Helm charts for deploying EnerDeFi DMS to k3s/k8s clusters.

---

## 📋 Overview

| Aspect | Details |
|--------|---------|
| **Chart Name** | `enerdefi-dms` |
| **Version** | 0.1.0 |
| **Kubernetes** | ≥ 1.25 |
| **Helm** | ≥ 3.12 |

---

## 🗂️ Chart Structure

```
charts/enerdefi-dms/
├── Chart.yaml                # Chart metadata
├── values.yaml               # Default values
├── templates/
│   ├── api-deployment.yaml   # API Deployment + HPA
│   ├── worker-deployment.yaml # Worker Deployment
│   ├── web-deployment.yaml   # Web Deployment
│   ├── services.yaml         # ClusterIP Services (api, worker, web, postgres, redis, ollama)
│   ├── configmap.yaml        # Shared env vars
│   ├── secrets.yaml          # Secrets for DB/Redis/Ollama
│   ├── all-in-one.yaml       # Postgres, Redis, Ollama, Ingress
│   └── ingress.yaml          # Ingress for web
```

---

## 🔧 Configuration (`values.yaml`)

| Key | Default | Description |
|-----|---------|-------------|
| `api.replicaCount` | 2 | API pod replicas |
| `api.image.repository` | `enerdefi/dms-api` | Image name |
| `api.image.tag` | `0.1.0` | Image tag |
| `worker.replicaCount` | 2 | Worker replicas |
| `web.replicaCount` | 2 | Web replicas |
| `postgres.persistence.enabled` | `true` | Enable PVC |
| `redis.persistence.enabled` | `true` | Enable PVC |
| `ollama.persistence.enabled` | `true` | Enable PVC |
| `nginx.enabled` | `false` | Nginx ingress controller |

---

## 🚀 Deploy

```bash
# 1. Install/upgrade via Helm
helm upgrade --install enerdefi-dms ./charts/enerdefi-dms \
  --namespace enerdefi-dms \
  --create-namespace \
  --set api.image.tag=0.1.0 \
  --wait

# 2. Verify
kubectl get deployments -n enerdefi-dms
kubectl get pods -n enerdefi-dms
kubectl get services -n enerdefi-dms

# 3. Test
curl http://<ingress-host>/api/healthz
```

---

## 🔒 Secrets

Secrets are stored in `enerdefi-dms-secrets` Kubernetes Secret:

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: enerdefi-dms-secrets
type: Opaque
data:
  SUPABASE_URL: <base64>
  SUPABASE_SERVICE_ROLE_KEY: <base64>
  REDIS_URL: <base64>
  OLLAMA_HOST: <base64>
```

---

## 🧪 Testing

```bash
# Lint chart
helm lint ./charts/enerdefi-dms

# Dry-run
helm upgrade --install enerdefi-dms ./charts/enerdefi-dms --dry-run
```

---

## 📚 Related Docs

- Root README: `../../README.md`
- K8s Deploy Runbook: `../../runbooks/k8s-deploy-runbook.md`
- Helm Deploy Runbook: `../../runbooks/helm-deploy-runbook.md`
