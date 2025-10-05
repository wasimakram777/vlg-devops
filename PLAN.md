# PLAN.md — VGL DevOps Challenge

## 1) Summary of Changes

**Local developer experience (DX) & reproducibility**
- Added **Dockerfiles** for both apps:
  - `packages/backend/Dockerfile` — PHP 8.3 + Swoole base, Composer install.
  - `packages/frontend/Dockerfile` — Node 20 + pnpm, installs deps and runs Nuxt dev server.
- Added **docker-compose.yml** to run the full stack locally (ports 3000/8080).
- Added **Kubernetes (Minikube) manifests** under `k8s/` with Deployments, Services, Ingress, and a ConfigMap. Includes `kustomization.yaml` for simple apply.
- Added **Kustomize overlay for AWS/EKS** under `k8s/overlays/aws` with ALB Ingress annotations and image tag patching for ECR images.

**App tweaks (small, low-risk)**
- Frontend now honors `NUXT_PUBLIC_BACKEND_BASE` via `runtimeConfig.public`. This allows the frontend to talk to the backend Service inside Kubernetes (`http://backend.vgl.svc.cluster.local:8080`) without code hacks.
  - Files changed: `packages/frontend/nuxt.config.ts`, `packages/frontend/server/utils/backend.ts`

**CI/CD**
- Added **GitHub Actions** for CI: `.github/workflows/ci.yml` (lint + tests for FE, lint for BE).
- Added **GitHub Actions** for CD to EKS: `.github/workflows/cd-eks.yml`
  - Builds/pushes images to **ECR**
  - Patches **Kustomize** AWS overlay with the new tag
  - Applies manifests to EKS and waits for rollout

**Infra as Code (Terraform skeletons)**
- `infra/aws/ecr` — creates ECR repos for `frontend` and `backend`.
- `infra/aws/eks` — minimal EKS cluster skeleton (assumes VPC & private subnets).

**Docs & Ops**
- `ops/README-LOCAL-SETUP.md` — copy‑paste instructions for Docker & Minikube.
- `Makefile` — shortcuts: `docker-up`, `docker-down`, `dev`, `test`, `lint`.

---

## 2) How to Run

### Option A — Docker (fastest)
```bash
docker compose up --build -d
# Frontend: http://localhost:3000
# Backend:  http://localhost:8080
```

### Option B — Minikube (Kubernetes)
```bash
minikube start
minikube addons enable ingress
eval $(minikube docker-env)

# Build images inside Minikube
minikube image build -t vgl-backend:dev -f packages/backend/Dockerfile .
minikube image build -t vgl-frontend:dev -f packages/frontend/Dockerfile .

# Deploy
kubectl apply -k k8s/
kubectl -n vgl get pods,svc,ingress

# Access (Ingress with dev host)
echo "127.0.0.1 vgl.localdev.me" | sudo tee -a /etc/hosts
open http://vgl.localdev.me/
```

> Probes: backend `/artists`, frontend `/`. Both Services are `ClusterIP`; Ingress exposes the frontend.

---

## 3) AWS Deployment (EKS)

**Artifacts & flow**
1. Create ECR repos (`infra/aws/ecr`) and an **OIDC-backed CI role**.
2. Create or reuse an EKS cluster (`infra/aws/eks` or existing platform cluster).
3. Install **AWS Load Balancer Controller** in the cluster.
4. Set `secrets` in GitHub: `AWS_ACCOUNT_ID`, `AWS_ROLE_TO_ASSUME_ARN`.
5. Push to `main` → **cd-eks** workflow builds images, pushes to ECR, patches Kustomize overlay, deploys with `kubectl apply -k k8s/overlays/aws`.
6. Route 53 + ACM (optional) for TLS; update `ingress-patch.yaml` with certificate ARN.

**Notes**
- The AWS overlay exposes **only** the frontend via ALB. The frontend calls the backend via cluster DNS.
- To use **HTTPS**, set `alb.ingress.kubernetes.io/certificate-arn` and add the HTTPS listener in `ingress-patch.yaml`.

**Alternative** — ECS Fargate
- If the org prefers ECS, replicate the above with two Fargate Services behind an ALB, path/host routing, and RDS for the backend.

---

## 4) Assumptions

- **Backend is stateless for reads**; production uses MySQL (per README). Dev uses SQLite.
- No persistent uploads/state in the frontend. Static assets are bundled.
- GitHub Actions with **AWS OIDC** is allowed (no long‑lived keys).
- DNS and TLS are handled in AWS via Route 53 + ACM.
- High traffic is expected; we should prefer horizontal scale and caching over vertical growth.

---

## 5) Next Steps (If I had more time)

**Production hardening**
- Add a dedicated `/healthz` route in backend and light **/ready** check (DB reachability flag).
- Switch frontend image to **multi‑stage production build** (`pnpm build`) + run `pnpm preview` or serve via Nginx.
- Configure **RDS Aurora MySQL Serverless v2** and wire backend DSN via Secrets Manager + IRSA (on EKS).
- Replace simple in‑process cache with **Redis** (ElastiCache) for shared caching between pods.
- Add **OpenTelemetry** tracing (OTLP exporter), **Prometheus metrics** & Grafana dashboards.
- Add **WAF** on the ALB, basic rate limiting, and a CDN (CloudFront) in front of the frontend.
- Blue/green or canary deployments (Argo Rollouts or native Deployment strategies).

**Security**
- GitHub **OIDC** with least‑privilege IAM; no static AWS keys.
- Manage secrets via **AWS Secrets Manager**; mount via CSI driver on EKS.
- Turn on **Snyk/Dependabot** + container scanning + IaC scanning in CI.

**DX**
- Add **Skaffold** for iterative dev (`skaffold dev` with Minikube).
- Pre-commit hooks (lint, typecheck, unit tests).
- Seed scripts for the backend (doctrine fixtures).

---

## 6) Risks, Cost & Scaling Considerations

**Scaling**
- Backend runs on **Swoole** (evented). Favor **horizontal autoscaling** (HPA on CPU/latency).
- DB connections: ensure proper pool sizing; consider **read replicas**; guard N+1 in Doctrine.
- Apply caching at multiple layers (HTTP cache headers for static, Redis for API).

**Cost / FinOps**
- Use **spot** nodes with EKS managed node groups (as in Terraform skeleton).
- Rightsize requests/limits; set **HPA** to scale to zero in off‑hours in non-production.
- Prefer **ECR scan on push**; prune unused images (lifecycle policy).
- Consider **CloudFront** in front of the frontend ALB for caching and lower egress.
- Use **Aurora Serverless v2** with autoscaling for variable workloads.
- Centralized logging via **CloudWatch Logs** with retention policies (e.g., 7–14 days for app logs).

**Reliability**
- PodDisruptionBudget (PDB) and **multi‑AZ** nodes for HA.
- Regular backups & tested restores (RDS snapshots).

---

## 7) What’s Missing / Known Gaps (time-boxed)

- No `/healthz` route in the backend yet (probes use `/artists` which is OK, but explicit health is better).
- Terraform for EKS is a **skeleton** (expects VPC/subnets). In a real setup I’d manage VPC, EKS, ALB controller, IRSA, and add per‑env workspaces/modules.
- Frontend Dockerfile is **dev‑oriented** for Minikube; add a proper production Dockerfile next.
- No WAF/CDN config (documented in next steps).

---

## 8) File Map (added/changed)

- **Added**
  - `packages/backend/Dockerfile`
  - `packages/frontend/Dockerfile`
  - `docker-compose.yml`
  - `k8s/*` (namespace, cm, deployments, services, ingress, kustomization)
  - `k8s/overlays/aws/*` (ALB ingress + image patches)
  - `.github/workflows/ci.yml` (CI)
  - `.github/workflows/cd-eks.yml` (CD to EKS)
  - `infra/aws/ecr/*` (Terraform)
  - `infra/aws/eks/*` (Terraform)
  - `ops/README-LOCAL-SETUP.md`
  - `Makefile`
- **Changed**
  - `packages/frontend/nuxt.config.ts` (+`runtimeConfig.public`)
  - `packages/frontend/server/utils/backend.ts` (prefers `backendBase` if set)

---

## 9) Quick Summary

- **Local**: `docker compose up` **or** `minikube + k8s/`
- **CI**: GitHub Actions for lint/tests
- **CD**: GitHub Actions builds → ECR → deploys to **EKS** via Kustomize overlay
- **Infra**: Terraform skeletons for ECR & EKS, ready to extend
- **Cost**: spot nodes, autoscaling, CloudFront, Aurora Serverless v2
