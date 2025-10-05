# AWS Infra (Terraform) — Optional Skeleton

## ECR
```
cd infra/aws/ecr
terraform init
terraform apply -auto-approve -var 'prefix=vgl'
```

## EKS (example)
Provide your existing VPC and private subnets:
```
cd infra/aws/eks
terraform init
terraform apply -auto-approve \
  -var 'vpc_id=vpc-xxxxxxxx' \
  -var 'private_subnet_ids=["subnet-aaa","subnet-bbb"]' \
  -var 'cluster_name=vgl-eks'
```

Then install AWS Load Balancer Controller and deploy `k8s/overlays/aws`.
