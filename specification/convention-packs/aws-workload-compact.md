# aws-workload-compact

`aws-workload-compact` is a concrete Convention Pack — a Specification Artifact that
applies the abstract [Convention Pack](../convention-pack.md) concept to AWS workload
accounts with shorter names. It is selected explicitly by a
[Naming Request](../naming-request.md)'s `convention` field:

```yaml
convention: aws-workload-compact
```

This document describes `aws-workload-compact`'s policy conceptually. It does not
define YAML, JSON, or any machine-readable representation (see
[`README.md`](./README.md#scope-of-this-iteration)).

## Purpose

[`aws-workload-default`](./aws-workload-default.md) includes `functional.resource_type`
and the full AWS Region code in every name, for example
`lamassu-dev-us-east-1-cloudfront-aws-acm-certificate`, which keeps names long.
Abbreviating them in `aws-workload-default` would change every name it
already generates, which is a breaking change. `aws-workload-compact` is a separate
pack instead: it is identical to `aws-workload-default` except that it abbreviates
`functional.resource_type` and `deployment.location`, so existing consumers of
`aws-workload-default` are unaffected and new consumers can opt in. The same example
becomes `lamassu-dev-use1-cloudfront-acm`.

## Identity defaults, required attributes, override policy, and metadata projection

Identical to [`aws-workload-default`](./aws-workload-default.md#identity-defaults),
[`aws-workload-default`](./aws-workload-default.md#required-attributes),
[`aws-workload-default`](./aws-workload-default.md#override-policy), and
[`aws-workload-default`](./aws-workload-default.md#metadata-projection) respectively.

## Naming projection

The same `naming_component_order`, `separator`, `casing`, and `character_replacements`
as `aws-workload-default`, with two added abbreviation tables, for
`deployment.location` and `functional.resource_type`:

```yaml
naming_component_order:
  - organizational.system
  - functional.service
  - deployment.environment
  - deployment.location
  - functional.component
  - functional.resource_type
  - deployment.instance
separator: "-"
casing: lower
abbreviations:
  deployment.environment:
    production: prod
    staging: stg
    development: dev
  deployment.location:
    af-south-1: afs1
    ap-east-1: ape1
    ap-east-2: ape2
    ap-northeast-1: apne1
    ap-northeast-2: apne2
    ap-northeast-3: apne3
    ap-south-1: aps1
    ap-south-2: aps2
    ap-southeast-1: apse1
    ap-southeast-2: apse2
    ap-southeast-3: apse3
    ap-southeast-4: apse4
    ap-southeast-5: apse5
    ap-southeast-6: apse6
    ap-southeast-7: apse7
    ca-central-1: cac1
    ca-west-1: caw1
    cn-north-1: cnn1
    cn-northwest-1: cnnw1
    eu-central-1: euc1
    eu-central-2: euc2
    eu-north-1: eun1
    eu-south-1: eus1
    eu-south-2: eus2
    eu-west-1: euw1
    eu-west-2: euw2
    eu-west-3: euw3
    il-central-1: ilc1
    me-central-1: mec1
    me-south-1: mes1
    mx-central-1: mxc1
    sa-east-1: sae1
    us-east-1: use1
    us-east-2: use2
    us-gov-east-1: usge1
    us-gov-west-1: usgw1
    us-west-1: usw1
    us-west-2: usw2
  functional.resource_type:
    aws_acm_certificate: acm
    aws_ami: ami
    aws_ami_copy: amicopy
    aws_ami_from_instance: amiinst
    aws_api_gateway_api_key: apikey
    aws_api_gateway_authorizer: authorizer
    aws_api_gateway_client_certificate: clientcert
    aws_api_gateway_domain_name: domainv1
    aws_api_gateway_domain_name_access_association: domainassoc
    aws_api_gateway_model: model
    aws_api_gateway_request_validator: validator
    aws_api_gateway_rest_api: api
    aws_api_gateway_stage: stage
    aws_api_gateway_usage_plan: plan
    aws_api_gateway_vpc_link: vpclink
    aws_apigatewayv2_api: apiv2
    aws_apigatewayv2_authorizer: authv2
    aws_apigatewayv2_domain_name: domainv2
    aws_apigatewayv2_model: modelv2
    aws_apigatewayv2_portal: portal
    aws_apigatewayv2_portal_product: product
    aws_apigatewayv2_stage: stagev2
    aws_apigatewayv2_vpc_link: linkv2
    aws_cloudfront_anycast_ip_list: anycast
    aws_cloudfront_cache_policy: cache
    aws_cloudfront_connection_function: connfn
    aws_cloudfront_connection_group: conngrp
    aws_cloudfront_distribution: cf
    aws_cloudfront_distribution_tenant: tenant
    aws_cloudfront_field_level_encryption_profile: fleprofile
    aws_cloudfront_function: cffn
    aws_cloudfront_key_group: keygrp
    aws_cloudfront_key_value_store: kvs
    aws_cloudfront_multitenant_distribution: mtcf
    aws_cloudfront_origin_access_control: oac
    aws_cloudfront_origin_request_policy: originreq
    aws_cloudfront_public_key: pubkey
    aws_cloudfront_realtime_log_config: rtlog
    aws_cloudfront_response_headers_policy: headers
    aws_cloudfront_trust_store: trust
    aws_cloudfront_vpc_origin: origin
    aws_cloudwatch_log_group: log
    aws_cloudwatch_metric_alarm: alarm
    aws_cognito_identity_pool: identitypool
    aws_cognito_user_group: group
    aws_cognito_user_pool: userpool
    aws_cognito_user_pool_client: client
    aws_cognito_user_pool_domain: domain
    aws_customer_gateway: cgw
    aws_dax_cluster: dax
    aws_dax_parameter_group: daxparam
    aws_dax_subnet_group: daxsubnet
    aws_db_cluster_snapshot: clustersnap
    aws_db_event_subscription: dbevent
    aws_db_instance: dbi
    aws_db_instance_automated_backup: autobackup
    aws_db_option_group: dboption
    aws_db_parameter_group: dbparam
    aws_db_proxy: dbproxy
    aws_db_proxy_default_target_group: proxytarget
    aws_db_proxy_endpoint: proxyep
    aws_db_security_group: dbsecurity
    aws_db_snapshot: snap
    aws_db_snapshot_copy: snapcopy
    aws_db_snapshot_tenant_database: tenantsnap
    aws_db_subnet_group: dbsubnet
    aws_default_network_acl: defaultacl
    aws_default_route_table: defaultrtb
    aws_default_security_group: defaultsg
    aws_default_subnet: defaultsubnet
    aws_default_vpc: defaultvpc
    aws_default_vpc_dhcp_options: defaultdhcp
    aws_dsql_cluster: dsql
    aws_dsql_stream: dsqlstream
    aws_dynamodb_backup: ddbbackup
    aws_dynamodb_global_secondary_index: gsi
    aws_dynamodb_global_table: globalddb
    aws_dynamodb_local_secondary_index: lsi
    aws_dynamodb_table: ddb
    aws_dynamodb_table_replica: replica
    aws_ebs_snapshot: ebssnap
    aws_ebs_snapshot_copy: ebssnapcopy
    aws_ebs_snapshot_import: ebssnapimport
    aws_ebs_volume: ebs
    aws_ebs_volume_copy: ebscopy
    aws_ec2_application_status_check: appcheck
    aws_ec2_capacity_block_reservation: capblock
    aws_ec2_capacity_manager_data_export: capexport
    aws_ec2_capacity_reservation: capres
    aws_ec2_capacity_reservation_fleet: capfleet
    aws_ec2_carrier_gateway: cagw
    aws_ec2_client_vpn_endpoint: cvpn
    aws_ec2_fleet: fleet
    aws_ec2_fpga_image: afi
    aws_ec2_host: host
    aws_ec2_instance_connect_endpoint: eice
    aws_ec2_instance_event_window: eventwindow
    aws_ec2_local_gateway_route_table: lgwrtb
    aws_ec2_local_gateway_route_table_virtual_interface_group_association: lgwvifgrpassoc
    aws_ec2_local_gateway_route_table_vpc_association: lgwvpcassoc
    aws_ec2_local_gateway_virtual_interface: lgwvif
    aws_ec2_local_gateway_virtual_interface_group: lgwvifgrp
    aws_ec2_managed_prefix_list: pl
    aws_ec2_network_insights_access_scope: niscope
    aws_ec2_network_insights_access_scope_analysis: niscopeanalysis
    aws_ec2_network_insights_analysis: nianalysis
    aws_ec2_network_insights_path: nipath
    aws_ec2_networking_flex_cost_allocation_policy: fcapolicy
    aws_ec2_public_ipv4_pool: ipv4pool
    aws_ec2_secondary_network: secnet
    aws_ec2_secondary_subnet: secsubnet
    aws_ec2_subnet_cidr_reservation: cidrres
    aws_ec2_traffic_mirror_filter: tmfilter
    aws_ec2_traffic_mirror_filter_rule: tmrule
    aws_ec2_traffic_mirror_session: tmsession
    aws_ec2_traffic_mirror_target: tmtarget
    aws_ec2_transit_gateway: tgw
    aws_ec2_transit_gateway_attachment: tgwattach
    aws_ec2_transit_gateway_connect: tgwconnect
    aws_ec2_transit_gateway_connect_peer: tgwpeer
    aws_ec2_transit_gateway_metering_policy: tgwmetering
    aws_ec2_transit_gateway_multicast_domain: tgwmcast
    aws_ec2_transit_gateway_network_function_attachment: tgwnfa
    aws_ec2_transit_gateway_peering_attachment: tgwpeering
    aws_ec2_transit_gateway_peering_attachment_accepter: tgwpeeringaccept
    aws_ec2_transit_gateway_policy_table: tgwpolicy
    aws_ec2_transit_gateway_route_table: tgwrtb
    aws_ec2_transit_gateway_vpc_attachment: tgwvpc
    aws_ec2_transit_gateway_vpc_attachment_accepter: tgwvpcaccept
    aws_ecs_capacity_provider: ecscp
    aws_ecs_cluster: ecs
    aws_ecs_express_gateway_service: ecsexpress
    aws_ecs_service: ecssvc
    aws_ecs_task_definition: task
    aws_ecs_task_set: taskset
    aws_egress_only_internet_gateway: eigw
    aws_eip: eip
    aws_eks_access_entry: eksaccess
    aws_eks_addon: addon
    aws_eks_capability: ekscap
    aws_eks_cluster: eks
    aws_eks_fargate_profile: fargate
    aws_eks_identity_provider_config: eksidp
    aws_eks_node_group: nodegroup
    aws_eks_pod_identity_association: podidentity
    aws_flow_log: flowlog
    aws_iam_group: iamgroup
    aws_iam_group_policy: grouppolicy
    aws_iam_instance_profile: profile
    aws_iam_openid_connect_provider: oidc
    aws_iam_policy: policy
    aws_iam_role: role
    aws_iam_role_policy: rolepolicy
    aws_iam_saml_provider: saml
    aws_iam_server_certificate: servercert
    aws_iam_user: user
    aws_iam_user_policy: userpolicy
    aws_iam_virtual_mfa_device: mfa
    aws_identitystore_group: idgroup
    aws_identitystore_user: iduser
    aws_instance: ec2
    aws_internet_gateway: igw
    aws_key_pair: keypair
    aws_kinesis_firehose_delivery_stream: firehose
    aws_kinesis_stream: kinesis
    aws_kinesisanalyticsv2_application: flink
    aws_kms_alias: alias
    aws_kms_key: kms
    aws_lambda_alias: alias
    aws_lambda_capacity_provider: capacity
    aws_lambda_code_signing_config: signing
    aws_lambda_event_source_mapping: esm
    aws_lambda_function: lambda
    aws_lambda_layer: fnlayer
    aws_lambda_layer_version: layer
    aws_lambda_layer_version_permission: layersid
    aws_lambda_microvm_image: vmimage
    aws_lambda_network_connector: netconn
    aws_lambda_permission: sid
    aws_lambda_runtime: runtime
    aws_lambda_runtime_alias: rtalias
    aws_lambda_runtime_version: rtver
    aws_lambda_web_function: webfn
    aws_lambda_web_function_endpoint: webep
    aws_launch_template: lt
    aws_lb: lb
    aws_nat_gateway: nat
    aws_network_acl: nacl
    aws_network_interface: eni
    aws_placement_group: pg
    aws_rds_blue_green_deployment: bluegreen
    aws_rds_branch: dbbranch
    aws_rds_capacity_reservation: dbcapacity
    aws_rds_cluster: aurora
    aws_rds_cluster_automated_backup: clusterbackup
    aws_rds_cluster_endpoint: clusterep
    aws_rds_cluster_group: dbgroup
    aws_rds_cluster_group_automated_backup: groupbackup
    aws_rds_cluster_group_snapshot: groupsnap
    aws_rds_cluster_instance: auroradb
    aws_rds_cluster_parameter_group: clusterparam
    aws_rds_cluster_snapshot_copy: clustersnapcopy
    aws_rds_custom_db_engine_version: cev
    aws_rds_data_group: datagroup
    aws_rds_data_group_endpoint: dataep
    aws_rds_export_task: dbexport
    aws_rds_global_cluster: globaldb
    aws_rds_integration: dbintegration
    aws_rds_multi_az_cluster: multiaz
    aws_rds_reserved_instance: reserveddb
    aws_rds_shard_group: shard
    aws_rds_tenant_database: pdb
    aws_route_table: rtb
    aws_s3_bucket: s3
    aws_secretsmanager_secret: secret
    aws_security_group: sg
    aws_sns_platform_application: snsapp
    aws_sns_topic: sns
    aws_sns_topic_fifo: sns
    aws_spot_fleet_request: spotfleet
    aws_spot_instance_request: spot
    aws_sqs_queue: sqs
    aws_sqs_queue_fifo: sqs
    aws_ssm_parameter: param
    aws_sso_instance: sso
    aws_ssoadmin_application: ssoapp
    aws_ssoadmin_permission_set: pset
    aws_ssoadmin_trusted_token_issuer: issuer
    aws_subnet: subnet
    aws_verifiedaccess_endpoint: vaendpoint
    aws_verifiedaccess_group: vagroup
    aws_verifiedaccess_instance: vainstance
    aws_verifiedaccess_trust_provider: vatrust
    aws_vpc: vpc
    aws_vpc_block_public_access_exclusion: vpcbpa
    aws_vpc_dhcp_options: dhcp
    aws_vpc_encryption_control: vpcenc
    aws_vpc_endpoint: vpce
    aws_vpc_endpoint_service: vpces
    aws_vpc_ipam: ipam
    aws_vpc_ipam_external_resource_verification_token: ipamtoken
    aws_vpc_ipam_internet_registry_association: ipamirr
    aws_vpc_ipam_pool: ipampool
    aws_vpc_ipam_pool_cidr_allocation: ipamalloc
    aws_vpc_ipam_prefix_list_resolver: ipamplr
    aws_vpc_ipam_prefix_list_resolver_target: ipamplrtarget
    aws_vpc_ipam_resource_discovery: ipamrd
    aws_vpc_ipam_resource_discovery_association: ipamrdassoc
    aws_vpc_ipam_scope: ipamscope
    aws_vpc_peering_connection: pcx
    aws_vpc_peering_connection_accepter: pcxaccept
    aws_vpc_route_server: routeserver
    aws_vpc_route_server_endpoint: rsendpoint
    aws_vpc_route_server_peer: rspeer
    aws_vpc_security_group_egress_rule: sgegress
    aws_vpc_security_group_ingress_rule: sgingress
    aws_vpn_concentrator: vpnconc
    aws_vpn_connection: vpn
    aws_vpn_gateway: vgw
character_replacements:
  "_": "-"
```

A resource type without an entry keeps its full resolved value, with `_` replaced by
`-`, exactly as under `aws-workload-default` (see
[`convention-pack.md#abbreviations`](../convention-pack.md#abbreviations)).
Abbreviation runs before character replacement, so the entries above match the
underscored resource types.

AWS publishes no short Region codes, so the `deployment.location` table is this pack's
own convention. Every entry follows one rule: the first segment of the Region code,
the initial of any middle segment (`gov`), the initials of the direction (`c`, `e`,
`n`, `s`, `w`, `ne`, `nw`, `se`), and the number. For example, `eu-west-1` becomes
`euw1`, `ap-southeast-2` becomes `apse2`, and `us-gov-west-1` becomes `usgw1`. The
table lists the 34 commercial Regions, the two AWS GovCloud (US) Regions, and the two
China Regions. A Region without an entry, such as a newly launched one, keeps its full
code until an entry is added. Abbreviation applies only to the generated name: the
resolved `deployment.location` and projected tags keep the full Region code.

For example, a `production` `aws_sqs_queue` resource for the `ingestion` service of the
`telemetry-platform` system, with no `location`, `component`, or `instance` resolved,
generates the valid name `telemetry-platform-ingestion-prod-sqs`. Deployed to
`eu-west-1`, it generates `telemetry-platform-ingestion-prod-euw1-sqs`.

This pack declares the same nine resource-type naming overrides as
`aws-workload-default`:

- **`aws_api_gateway_stage`** (see
  [API Gateway stage naming override](./aws-workload-default.md#api-gateway-stage-naming-override))
  — the environment, followed by the instance when one is resolved: `prod`, or
  `prod-v2`. The stage name is a path segment of the invoke URL, so nothing else is
  in it, and it is the same in both AWS workload packs.
- **`aws_cognito_user_pool_domain`** (see
  [Cognito user pool domain naming override](./aws-workload-default.md#cognito-user-pool-domain-naming-override))
  — the prefix of a Cognito-managed sign-in domain, without the Region, which the
  hostname already carries, or the resource type: `telemetry-platform-ingestion-prod`.
  It is the same in both AWS workload packs.
- **`aws_ecr_repository`** (see
  [ECR repository naming override](./aws-workload-default.md#ecr-repository-naming-override))
  — `<system>/<service>[/<component>]`. Environment remains required and is projected
  as a tag, but is omitted from the repository name. For example, `cloud` system and
  `backend` service produce `cloud/backend` in both AWS workload packs.
- **`aws_kms_alias`** (see
  [KMS alias naming override](./aws-workload-default.md#kms-alias-naming-override)) —
  the `alias/` prefix AWS KMS requires, followed by the name without the resource
  type. The Region is still abbreviated, for example
  `alias/telemetry-platform-ingestion-prod-euw1`.
- **`aws_s3_bucket`** (see
  [S3 bucket naming override](./aws-workload-default.md#s3-bucket-naming-override)) —
  a name in the Amazon S3 account regional namespace, which ends with the AWS Account
  ID, the full Region code, and `-an`, and omits the resource type. The override
  declares its own `abbreviations`, so the Region is not abbreviated in a bucket name.
  For example, the `ingestion` service of the `telemetry-platform` system, deployed to
  `eu-west-1` in account `123456789012`, generates
  `telemetry-platform-ingestion-prod-123456789012-eu-west-1-an` in both AWS workload
  packs.
- **`aws_sqs_queue_fifo`** and **`aws_sns_topic_fifo`** (see
  [FIFO queue and topic naming override](./aws-workload-default.md#fifo-queue-and-topic-naming-override))
  — the `.fifo` suffix AWS requires, after the name of the standard counterpart:
  `telemetry-platform-ingestion-prod-sqs.fifo` and
  `telemetry-platform-ingestion-prod-sns.fifo`. This pack's overrides declare only the
  `suffix`, because its abbreviation table already maps the two FIFO resource types to
  `sqs` and `sns`; `aws-workload-default` has no such table and abbreviates them in the
  override instead.
- **`aws_secretsmanager_secret`** (see
  [Secrets Manager secret naming override](./aws-workload-default.md#secrets-manager-secret-naming-override))
  — a `/`-separated name, for example `telemetry-platform/prod/ingestion/worker`, so
  that it does not end with a hyphen followed by six characters. It has no resource
  type or location level, so it is the same in both AWS workload packs.
- **`aws_ssm_parameter`** (see
  [SSM parameter naming override](./aws-workload-default.md#ssm-parameter-naming-override))
  — a path starting with `/`, for example `/lamassu/dev/dns-validation/example-com`.
  The path has no resource type or location level, so it is the same in both AWS
  workload packs.

The `alias`, `s3`, `secret`, and `param` abbreviations therefore no longer appear in a
name this pack generates. They stay in the table for the deprecated
[`aws-workload-scoped`](./aws-workload-scoped.md) pack, which takes its abbreviations
from this pack and declares none of those four overrides. The `stage` and `domain`
abbreviations appear in no pack's names, since every AWS workload pack declares those
two overrides; they are listed so that the table covers every AWS resource type.

The `oac` abbreviation matters: a CloudFront origin access control name allows 64
characters, which `aws-workload-default`'s full resource type exceeds as soon as a
Region is in the name. When the default pack reports `max-length` for a resource type,
this pack is the recommended alternative; neither pack truncates a name.

## Compatibility

Changes to `aws-workload-compact`'s naming component ordering, separator, character
replacements, or abbreviations are potentially breaking. Adding an abbreviation for a
resource type that had none changes that resource type's names, so it is potentially
breaking too. Adding `character_replacements` (Specification v1.6) changed every
generated name with `_` in a caller-supplied value. Every abbreviation other than the
first five (`acm`, `role`, `lambda`, `s3`, `param`) was added together with its
Resource Definition, so no name generated for a cataloged resource type changed.
Adding the `deployment.location` abbreviations changed every generated name that
includes a listed Region code (for example, `-us-east-1-` became `-use1-`), which is a
breaking change for names with a location; names without a location are unchanged.
Adding an entry for a Region that had none changes that Region's names in the same way.
Adding the `aws_s3_bucket` and `aws_ssm_parameter` naming overrides changed every name
generated for those two resource types: a bucket name is now an account regional
namespace name, which ends with the AWS Account ID, the full Region code, and `-an`,
no longer includes the resource type, and is invalid without the account ID or a
Region; a parameter name is now a path instead of a `-`-separated name. The new
parameter path is the one the deprecated
[`aws-ssm-parameter-path`](./aws-ssm-parameter-path.md) pack generates. The new bucket
name is not the one the deprecated [`aws-workload-scoped`](./aws-workload-scoped.md)
pack generates, which starts with the account alias and ends in `-s3`. Adding the
`aws_kms_alias` and `aws_secretsmanager_secret` naming overrides changed every name
generated for those two resource types as well: an alias name now starts with `alias/`
and no longer ends in `-alias`, and a secret name is now a `/`-separated name with no
location, which no longer ends in `-secret`.
`aws-workload-compact` follows
[Semantic Versioning](https://semver.org/).

## Relationship with the Specification

Identical to
[`aws-workload-default`'s relationship with the Specification](./aws-workload-default.md#relationship-with-the-specification).

## Validation scenarios

- **Full Region in an S3 bucket name** — a Naming Request selects
  `aws-workload-compact` for an `aws_s3_bucket` with `deployment.location` resolved to
  `eu-west-1`; the name ends in `-eu-west-1-an`, not `-euw1-an`.
- **Bucket in two accounts** — the same Naming Request for an `aws_s3_bucket` is
  evaluated with two different AWS Account IDs as the Provider Scope ID; the two names
  differ. With no Provider Scope ID, the result is invalid.
- **Abbreviated Region** — a Naming Request selects `aws-workload-compact` with
  `deployment.location` resolved to `eu-west-1`; the name contains `euw1`, and the
  resolved Resource Identity still carries `eu-west-1`.
- **Unlisted Region** — `deployment.location` resolves to a value with no abbreviation
  entry; the name contains the full value.
- **Unabbreviated resource type** — a Naming Request selects `aws-workload-compact` for
  a resource type with no abbreviation entry; the name contains the full resource type,
  exactly as under `aws-workload-default`.

## API Gateway models and named v2 stages

For `aws_api_gateway_model` and `aws_apigatewayv2_model`, the naming override uses an empty
separator and removes `_` and `-` from components to generate an alphanumeric model name.
The remaining characters are subject to validation. For `aws_apigatewayv2_stage`, use the
same environment and optional instance projection as `aws_api_gateway_stage` (for example
`prod-blue`). The caller selects the AWS-managed `$default` stage explicitly.

## Database resource names

For a DAX cluster, join the service, environment and optional instance with hyphens.
This projection fits short workload identities within the 20-character cluster limit.
For an Oracle tenant database or an Aurora PostgreSQL data group, use the service
alone as the database name. Supply a short alphanumeric service beginning with a letter.
For an RDS custom engine version, use the service alone and preserve underscores.
Supply the complete engine version, including its engine-specific numeric prefix.
All four overrides require `functional.service`.
