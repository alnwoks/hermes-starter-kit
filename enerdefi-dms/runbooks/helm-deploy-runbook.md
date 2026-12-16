# Helm Chart Deployment Runbook

## Overview

Deploy EnerDeFi DMS via Helm chart to k3s/k8s.

## Steps

### 1. Prerequisites

- Helm 3.x installed (`helm version`)
- k3s or any Kubernetes cluster
- kubectl configured with cluster access
- GitHub secrets with image registry auth

### 2. Prepare Helm Chart

```bash
# Verify chart structure
helm lint charts/enerdefi-dms

# Validate default values
helm show charts/enerdefi-dms
```

### 3. Deploy to k3s/k8s

```bash
# Basic deployment
helm upgrade --install enerdefi-dms charts/enerdefi-dms \
  --namespace enerdefi-dms \
  --create-namespace \
  --set api.image.tag=0.1.0 \
  --set api.replicaCount=2 \
  --set worker.replicaCount=2 \
  --set web.replicaCount=2 \
  --wait

# With custom values
helm upgrade --install enerdefi-dms charts/enerdefi-dms \
  --namespace enerdefi-dms \
  --create-namespace \
  -f values-production.yaml \
  --wait
```

### 4. Verify Deployment

```bash
# List all resources
kubectl get all -n enerdefi-dms

# Check ingress
kubectl get ingress -n enerdefi-dms

# View logs
kubectl logs deployment/api -n enerdefi-dms
kubectl logs deployment/worker -n enerdefi-dms
kubectl logs deployment/web -n enerdefi-dms

# Test connectivity
curl http://dms.local/api/healthz  # if ingress hosts set
```

### 5. Rollback

```bash
# Revert to previous release
helm rollback enerdefi-dms 0 || helm rollout undo enerdefi-dms

# Or chart version rollback
helm upgrade --install enerdefi-dms ./charts/enerdefi-dms \
  --namespace enerdefi-dms \
  --version 0.0.1
```

### 6. Uninstall

```bash
helm uninstall enerdefi-dms -n enerdefi-dms
# or
helm package charts/enerdefi-dms
helm uninstall enerdefi-dms -n enerdefi-dms
```

## CI/CD Integration

The following GitHub Actions workflow integrates Helm deployment:

```yaml
# See .github/workflows/cd.yml for full config
deploy-to-k8s:
  needs: [build-and-push]
  if: github.ref == 'refs/heads/main'
  steps:
    - name: Deploy using Helm
      env:
        K8S_NAMESPACE: enerdefi-dms
        K8S_REPO: alnwoks/hermes-starter-kit
      run: |
        helm upgrade --install enerdefi-dms charts/enerdefi-dms \
          --namespace ${K8S_NAMESPACE} \
          --create-namespace \
          --set imageRegistry=${GITHUB_REGISTRY:-ghcr.io} \
          --set api.image.tag=${GITHUB_SHA:-latest} \
          --set api.replicaCount=2 \
          --wait
```

## Runbook Reference

See `runbooks/k8s-deploy-runbook.md` for full deployment guide.
