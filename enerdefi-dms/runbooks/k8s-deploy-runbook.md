# Kubernetes Deployment Runbook

## Overview

Deploy EnerDeFi DMS to Kubernetes (k3s/k8s) using Helm charts.

## Prerequisites

- kubectl configured with a cluster access token (`git config --global user.tfsec ...` or `kubectl auth canirustoken`)
- Helm 3 installed
- k3s or any K8s-compatible cluster
- GitHub secrets configured for image registry and kubeconfig

## Steps

### 1. Install Dependencies

```bash
# Install kubectl, helm, k3s CLI
curl -L https://raw.githubusercontent.com/kubernetes/tools/install/k8s-install.sh | sh
```

### 2. Login to GitHub Secrets

```bash
echo "$GITHUB_TOKEN" | base64 -d > ~/.kube/config
git config --global user.email "factory@enerdefi.local"
git config --global user.name "EnerDeFi Factory Agent"
```

### 3. Push to GitHub First

```bash
cd /opt/data/hermes-starter-kit
git push origin enerdefi_dms
```

### 4. Deploy via Helm

```bash
# Option A: Manual values
helm upgrade --install enerdefi-dms charts/enerdefi-dms \
  --namespace enerdefi-dms \
  --create-namespace \
  --set api.image.tag=${GITHUB_SHA:-latest} \
  --wait

# Option B: Using environment variables from CI/CD workflow
# The CD workflow sets all values automatically.
```

### 5. Verify Deployment

```bash
# Check pods
kubectl get deployments -n enerdefi-dms
kubectl get pods -n enerdefi-dms
kubectl logs -f deployment/api -n enerdefi-dms

# Test API health
kubectl exec -n enerdefi-dms api -- curl http://localhost:3000/healthz
```

### 6. Monitor

```bash
# Service status
kubectl get services -n enerdefi-dms

# Pod events
kubectl describe pod <pod-name> -n enerdefi-dms

# Rollback on failure
helm rollback enerdefi-dms 0 || helm rollout undo enerdefi-dms
```

## Troubleshooting

| Symptom | Cause | Fix |
|---------|-------|-----|
| `postgres: connection refused` | Postgres not running; check port 5432 | Start postgres container, verify env vars match |
| `redis: connection refused` | Redis not running; check port 6379 | Start redis container |
| `ollama: connection refused` | Ollama not started; check port 11434 | Start ollama container, ensure GPU available |
| Worker stuck on PDF/OCR | Tesseract canvas polyfill missing | `pip install pdf2image` in worker Dockerfile |
| API returns 403 | Tier authorization mismatch | NDA must be signed in InvestorDataRoomAccess; check tier field |
| Web UI empty views | Parser classification failed | Ensure Excel formulas extract correctly; check `parseXlsx` output |

## Rollback

```bash
# Via Helm
helm rollback enerdefi-dms 0

# Or full rollback
helm rollback enerdefi-dms  # reverts to last known good release
```
