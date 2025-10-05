variable "region" { type = string; default = "eu-central-1" }
variable "cluster_name" { type = string; default = "vgl-eks" }
variable "vpc_id" { type = string }
variable "private_subnet_ids" { type = list(string) }
