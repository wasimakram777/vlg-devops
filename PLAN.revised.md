# PLAN.md — VGL DevOps Challenge (Reviewed) 

## 1) Summary of changes

**Local DX**
- Added Dockerfiles for both apps and a `docker-compose.yml` to run the stack (`frontend:3000`, `backend:8080`).
- Kubernetes base manifests in `k8s/` (+ Kustomize) with an **AWS overlay** that switches to ALB Ingress and patches images.

**CI/CD**
- **CI (`.github/workflows/ci.yml`)**: caches deps, lints, and runs tests for frontend (Node/pnpm) and backend (Composer/PHP).
- **CD (`cd-eks.yml`)**: builds/pushes images to **ECR** (tags `sha` + `latest`) and deploys to **EKS** with `kubectl apply -k k8s/overlays/aws`, dynamically patching images to the pushed tags.
- **Terraform (`infra/aws`)**: minimal, working modules for **ECR** and an **EKS** cluster using managed node groups and IRSA enabled.

**Minor app changes**
- Nuxt runtime config + API base handling so the frontend can talk to `backend` in Compose and via service DNS in K8s.
- Health/readiness probes for both services.

## 2) Assumptions

- **AWS prerequisites**: existing VPC + private subnets passed to the EKS module; ACM cert + Route53 zone managed outside this repo.
- **Auth to AWS from GitHub**: OIDC + `AWS_ROLE_TO_ASSUME` secret (with ECR push, EKS access). Also `AWS_ACCOUNT_ID`, `AWS_REGION`, `EKS_CLUSTER_NAME`.
- **DB**: SQLite for dev; for prod, MySQL-compatible (e.g., Aurora Serverless v2) provisioned separately; migrations handled by the backend on boot or CI job.
- **Ingress**: ALB Controller installed on the cluster (via Helm) and ExternalDNS (optional) to manage DNS. Certificates brought by ACM.
- **Secrets**: App secrets/config come from GitHub Secrets at build time and/or Kubernetes Secrets via IRSA; no plaintext in repo.

## 3) Next steps (if I had more time)

- **Production-grade frontend image**: switch Nuxt to a multi‑stage build (Nitro) and run the compiled server instead of `pnpm dev`.
- **Cluster add‑ons**: install AWS Load Balancer Controller (IRSA), ExternalDNS, metrics-server, Cluster Autoscaler, descheduler.
- **Security/Compliance**: enable ECR image scan on push, Trivy in CI, Snyk/npm audit/composer‑audit, Dependabot, signed images (cosign).
- **Observability**: Prometheus/Grafana (or EKS Blueprints addon), structured JSON logs, OpenTelemetry traces.
- **Release strategy**: namespace per env, Helm + Kustomize overlays, canary/blue‑green via ALB annotations, `kubectl rollout verify` gates.
- **FinOps**: right‑size node groups; add spot + on‑demand mix with PDBs; ECR lifecycle; log retention; CloudFront for frontend; autoscaling/HPA.
- **Platform hardening**: NetworkPolicies, pod security standards, requests/limits + HPA, secret store (ASM/SecretsManager via CSI/IRSA).
- **DB & migrations**: create Terraform for Aurora + parameter groups, apply migrations in a controlled job, add backups and PITR.

## 4) Risks, cost & scaling considerations

- **Spot interruption risk**: mitigated with multi‑AZ, mixed instance policy, PodDisruptionBudgets and graceful termination.
- **Ingress/egress cost**: ALB per env + data transfer; consider CloudFront for frontend and keep backend private behind ALB.
- **Cold starts / autoscaling**: ensure readiness probes + min replicas for p99 UX; use HPA on CPU/RPS.
- **Secrets & supply chain**: enforce OIDC‑only deploys, image signing/verification, no long‑lived credentials.
- **DB growth**: scale reads via replicas; plan for maintenance (schema changes, migrations) and caching (API layer/CDN).

---

### Small fixes applied during review

- **docker‑compose frontend healthcheck**: fixed to query port **3000** instead of 8080.
- Marked `k8s` manifests as baseline; production images and add‑ons (ALB Controller/ExternalDNS) are called out above.

