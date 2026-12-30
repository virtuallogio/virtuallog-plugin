# Parameters of the CloudFormation templates

"Launch Stack" in the last column means that the link on the registration page
fills the value in: leave it as it is. "Required" means that there is no
default. The names, the allowed values and the defaults are checked against the
templates that customers use.

## Simple

One stack, 12 parameters.

| Parameter | Allowed values | Default | What it is |
| - | - | - | - |
| `LicenseArn` | Text | Required | The license from AWS Marketplace. Launch Stack |
| `SellerECRUri` | Text | Required | Where the VirtualLog image comes from. Launch Stack |
| `SellerDeploymentTopicArn` | ARN of an SNS topic `virtuallog-deploy-…` | Required | Through it, the install learns about new versions. Launch Stack |
| `ImageTag` | Text | `latest` | The version to run. Launch Stack fills in the current one. When you launch the stack again or change `TaskCpu` or `TaskMemory`, set it to the version that the install runs, shown at the bottom of its side menu, or it goes back to the older one |
| `ApiKey` | Text | Required | The license key. Launch Stack. Never ask for it |
| `OpenSearchVersion` | Text | `OpenSearch_3.5` | Keep the default |
| `OpenSearchInstanceCount` | `1`, `2`, `4` | `2` | Number of OpenSearch nodes. 1 stores the logs once, 2 keeps a full copy on the second node (from version 1.2.1). 4 is allowed, but adds no further copy and no space for logs. Launch Stack fills in 2 and you can change it. See "Sizes" |
| `OpenSearchInstanceType` | An OpenSearch instance type, `<family>.<size>.search` | `t3.medium.search` | Type of every node. See "Sizes" |
| `OpenSearchVolumeSize` | 10 or more | `100` | Storage of every node, in GB. See "Sizes" |
| `TaskCpu` | `256`, `512`, `1024`, `2048` | `512` | CPU of the VirtualLog container, 1024 for one vCPU. See "Sizes" |
| `TaskMemory` | `512`, `1024`, `2048`, `4096` | `1024` | Memory of the container, in MB. See "Sizes" |
| `CertificateArn` | ARN of a certificate in AWS Certificate Manager | Empty | For HTTPS, in the region of the stack. Empty means plain HTTP on port 80 |

## Advanced: foundation

The first stack, 24 parameters. It keeps everything that has to last. On the
registration page, a form fills these in from the customer's choices.

| Parameter | Allowed values | Default | What it is |
| - | - | - | - |
| `EnvironmentName` | 2 to 23 lowercase letters, digits and hyphens, starting with a letter | `virtuallog` | Names the resources. The application stack needs the same value |
| `NetworkMode` | `public`, `private`, `existing` | `public` | `public`: a new VPC, without a NAT Gateway. `private`: a new VPC, with the containers and OpenSearch behind a NAT Gateway, about $42 more per month in Frankfurt, plus the data it processes. `existing`: the customer's VPC |
| `ExistingVpcId` | A VPC ID | Empty | Needed with `NetworkMode` `existing` |
| `ExistingVpcCidr` | An IPv4 range, such as `10.20.0.0/16` | Empty | Needed with `NetworkMode` `existing`: the range of the VPC |
| `ExistingAppSubnet1` | A subnet ID | Empty | Needed with `NetworkMode` `existing`: for the containers and a new OpenSearch. It has to reach the internet |
| `ExistingAppSubnet2` | A subnet ID | Empty | The same, in another availability zone |
| `ExistingAssignPublicIp` | `ENABLED`, `DISABLED` | `DISABLED` | `ENABLED` only if the two subnets above are public ones without a NAT Gateway |
| `ExistingLoadBalancerSubnet1` | A subnet ID | Empty | A public subnet, for a new load balancer in an existing VPC |
| `ExistingLoadBalancerSubnet2` | A subnet ID | Empty | The same, in another availability zone |
| `OpenSearchMode` | `new`, `existing` | `new` | `new` creates an OpenSearch domain, which stays when the stack is deleted. `existing` uses the customer's |
| `OpenSearchVersion` | Text | `OpenSearch_3.5` | For a new domain. Keep the default |
| `OpenSearchInstanceCount` | `1`, `2`, `4` | `2` | For a new domain, as in Simple |
| `OpenSearchInstanceType` | An OpenSearch instance type, `<family>.<size>.search` | `t3.medium.search` | For a new domain, as in Simple |
| `OpenSearchVolumeSize` | 10 or more | `100` | For a new domain, as in Simple |
| `ExistingOpenSearchEndpoint` | A host name without `https://`, optionally with a port | Empty | Needed with `OpenSearchMode` `existing`. The server needs a publicly trusted certificate |
| `ExistingOpenSearchDomainArn` | ARN of an Amazon OpenSearch Service domain | Empty | For a domain reached with IAM. Before the application stack, its access policy has to allow the role in the output `TaskRoleArn` |
| `ExistingOpenSearchCredentialsSecretArn` | Full ARN of a secret in AWS Secrets Manager | Empty | For a server reached with a user name and a password. The secret holds the keys `username` and `password` and is made by the customer. Don't ask for its contents |
| `ExistingOpenSearchSecurityGroupId` | A security group ID | Empty | Optional, for a server in the same VPC. The stack opens port 443 to the containers |
| `SearchIndexName` | 1 to 60 lowercase letters, digits, `_` and `-`, starting with a letter | `virtuallog-logs` | Name of the index with the logs |
| `LoadBalancerMode` | `new`, `existing` | `new` | `new` creates a load balancer open to the internet. `existing` uses the customer's target group and needs `NetworkMode` `existing` |
| `CertificateArn` | ARN of a certificate in AWS Certificate Manager | Empty | For HTTPS on a new load balancer, in the region of the stack |
| `DomainName` | A DNS name, such as `logs.example.com` | Empty | For a new load balancer. Needs `HostedZoneId` or `CertificateArn` |
| `HostedZoneId` | ID of a public Route 53 hosted zone | Empty | With `DomainName`: the stack creates the DNS record and, if `CertificateArn` is empty, the certificate |
| `ExistingTargetGroupArn` | ARN of a target group | Empty | Needed with `LoadBalancerMode` `existing`: target type `ip`, port 8080, health check `GET /health-check`. HTTPS and the DNS are then set on the customer's load balancer |

## Advanced: application

The second stack, 9 parameters. It can be deleted and launched again without
losing logs, users or settings.

| Parameter | Allowed values | Default | What it is |
| - | - | - | - |
| `EnvironmentName` | 2 to 23 lowercase letters, digits and hyphens, starting with a letter | `virtuallog` | The same value as in the foundation |
| `ImageTag` | Text | `latest` | As in Simple. Launch Stack |
| `SellerECRUri` | Text | Required | As in Simple. Launch Stack |
| `SellerDeploymentTopicArn` | ARN of an SNS topic `virtuallog-deploy-…` | Required | As in Simple. Launch Stack |
| `LicenseArn` | Text | Required | As in Simple. Launch Stack |
| `ApiKey` | Text | Required | The license key. Launch Stack. Never ask for it |
| `TaskCpu` | `256`, `512`, `1024`, `2048` | `512` | As in Simple |
| `TaskMemory` | `512`, `1024`, `2048`, `4096` | `1024` | As in Simple |
| `TrustedProxyHops` | 0 to 3 | `1` | Proxies in front of the containers that add the client's address. Keep 1 with the foundation's load balancer. With the customer's own: 1 for an Application Load Balancer, 2 for CloudFront in front of one, 0 for a Network Load Balancer |

## Sizes

**CPU and memory.** AWS accepts only these pairs. The template doesn't check
them, so a wrong pair fails during the launch.

| `TaskCpu` | `TaskMemory` |
| - | - |
| `256` | `512`, `1024`, `2048` |
| `512` | `1024`, `2048`, `4096` |
| `1024` | `2048`, `4096` |
| `2048` | `4096` |

**Instance type.** `t3.small.search` and `t3.medium.search` are for tests and
small volumes. For production, choose `m6g`, `m7g` (general purpose), `r6g` or
`r7g` (more memory), in `large`, `xlarge`, `2xlarge` or `4xlarge`, for example
`m7g.large.search`.

**Storage.** Choose `OpenSearchVolumeSize` so that a single node holds all the
logs. From version 1.2.1, a second node keeps a full copy of them, so losing a
node doesn't lose the logs. It adds safety, not space. More than two nodes hold
no further copy and add no space either. With two nodes, search and new logs
can still stop until AWS replaces a lost one. Version 1.2.0 and earlier keep no
copy.

The limit is 100 GB on `t3.small.search` and 200 GB on `t3.medium.search`. For
the other types, see
https://docs.aws.amazon.com/opensearch-service/latest/developerguide/limits.html
