// Public entry point for @lksnext/iac-conventions-catalog.
//
// A static, immutable catalog of two separate artifact families (Milestone 3.1:
// Resource Definitions; Milestone 4.2: Convention Packs), each with its own lookup
// API, keyed by its own identifier:
//
//   ResourceType       -> getResourceDefinition -> ResourceDefinition
//   ConventionPackId   -> getConventionPack     -> ConventionPack
//
// A caller passes both, alongside a NamingRequest and EvaluationContext, to
// @lksnext/iac-conventions-core's evaluate(). The catalog performs no evaluation
// itself — see docs/architecture/resource-definition-catalog.md and
// docs/architecture/convention-pack-catalog.md for the full architecture and package
// boundary rationale.

import type {
  ConventionPack,
  ConventionPackId,
  ResourceDefinition,
  ResourceType,
} from "@lksnext/iac-conventions-core";
import { AWS_ACM_CERTIFICATE } from "./aws/acm-certificate.js";
import { AWS_AMI_RESOURCES } from "./aws/ami.js";
import { AWS_API_GATEWAY_API_KEY } from "./aws/api-gateway-api-key.js";
import { AWS_API_GATEWAY_AUTHORIZER } from "./aws/api-gateway-authorizer.js";
import { AWS_API_GATEWAY_CLIENT_CERTIFICATE } from "./aws/api-gateway-client-certificate.js";
import { AWS_API_GATEWAY_DOMAIN_NAME } from "./aws/api-gateway-domain-name.js";
import { AWS_API_GATEWAY_DOMAIN_NAME_ACCESS_ASSOCIATION } from "./aws/api-gateway-domain-name-access-association.js";
import { AWS_API_GATEWAY_MODEL } from "./aws/api-gateway-model.js";
import { AWS_API_GATEWAY_REQUEST_VALIDATOR } from "./aws/api-gateway-request-validator.js";
import { AWS_API_GATEWAY_REST_API } from "./aws/api-gateway-rest-api.js";
import { AWS_API_GATEWAY_STAGE } from "./aws/api-gateway-stage.js";
import { AWS_API_GATEWAY_USAGE_PLAN } from "./aws/api-gateway-usage-plan.js";
import { AWS_API_GATEWAY_VPC_LINK } from "./aws/api-gateway-vpc-link.js";
import { AWS_APIGATEWAYV2_API } from "./aws/apigatewayv2-api.js";
import { AWS_APIGATEWAYV2_AUTHORIZER } from "./aws/apigatewayv2-authorizer.js";
import { AWS_APIGATEWAYV2_DOMAIN_NAME } from "./aws/apigatewayv2-domain-name.js";
import { AWS_APIGATEWAYV2_MODEL } from "./aws/apigatewayv2-model.js";
import { AWS_APIGATEWAYV2_PORTAL } from "./aws/apigatewayv2-portal.js";
import { AWS_APIGATEWAYV2_PORTAL_PRODUCT } from "./aws/apigatewayv2-portal-product.js";
import { AWS_APIGATEWAYV2_STAGE } from "./aws/apigatewayv2-stage.js";
import { AWS_APIGATEWAYV2_VPC_LINK } from "./aws/apigatewayv2-vpc-link.js";
import { AWS_CLOUDFRONT_ANYCAST_IP_LIST } from "./aws/cloudfront-anycast-ip-list.js";
import { AWS_CLOUDFRONT_CACHE_POLICY } from "./aws/cloudfront-cache-policy.js";
import { AWS_CLOUDFRONT_CONNECTION_FUNCTION } from "./aws/cloudfront-connection-function.js";
import { AWS_CLOUDFRONT_CONNECTION_GROUP } from "./aws/cloudfront-connection-group.js";
import { AWS_CLOUDFRONT_DISTRIBUTION } from "./aws/cloudfront-distribution.js";
import { AWS_CLOUDFRONT_DISTRIBUTION_TENANT } from "./aws/cloudfront-distribution-tenant.js";
import { AWS_CLOUDFRONT_FIELD_LEVEL_ENCRYPTION_PROFILE } from "./aws/cloudfront-field-level-encryption-profile.js";
import { AWS_CLOUDFRONT_FUNCTION } from "./aws/cloudfront-function.js";
import { AWS_CLOUDFRONT_KEY_GROUP } from "./aws/cloudfront-key-group.js";
import { AWS_CLOUDFRONT_KEY_VALUE_STORE } from "./aws/cloudfront-key-value-store.js";
import { AWS_CLOUDFRONT_MULTITENANT_DISTRIBUTION } from "./aws/cloudfront-multitenant-distribution.js";
import { AWS_CLOUDFRONT_ORIGIN_ACCESS_CONTROL } from "./aws/cloudfront-origin-access-control.js";
import { AWS_CLOUDFRONT_ORIGIN_REQUEST_POLICY } from "./aws/cloudfront-origin-request-policy.js";
import { AWS_CLOUDFRONT_PUBLIC_KEY } from "./aws/cloudfront-public-key.js";
import { AWS_CLOUDFRONT_REALTIME_LOG_CONFIG } from "./aws/cloudfront-realtime-log-config.js";
import { AWS_CLOUDFRONT_RESPONSE_HEADERS_POLICY } from "./aws/cloudfront-response-headers-policy.js";
import { AWS_CLOUDFRONT_TRUST_STORE } from "./aws/cloudfront-trust-store.js";
import { AWS_CLOUDFRONT_VPC_ORIGIN } from "./aws/cloudfront-vpc-origin.js";
import { AWS_CLOUDWATCH_LOG_GROUP } from "./aws/cloudwatch-log-group.js";
import { AWS_CLOUDWATCH_METRIC_ALARM } from "./aws/cloudwatch-metric-alarm.js";
import { AWS_COGNITO_IDENTITY_POOL } from "./aws/cognito-identity-pool.js";
import { AWS_COGNITO_USER_GROUP } from "./aws/cognito-user-group.js";
import { AWS_COGNITO_USER_POOL } from "./aws/cognito-user-pool.js";
import { AWS_COGNITO_USER_POOL_CLIENT } from "./aws/cognito-user-pool-client.js";
import { AWS_COGNITO_USER_POOL_DOMAIN } from "./aws/cognito-user-pool-domain.js";
import { AWS_DAX_CLUSTER } from "./aws/dax-cluster.js";
import { AWS_DAX_PARAMETER_GROUP } from "./aws/dax-parameter-group.js";
import { AWS_DAX_SUBNET_GROUP } from "./aws/dax-subnet-group.js";
import { AWS_DB_CLUSTER_SNAPSHOT } from "./aws/db-cluster-snapshot.js";
import { AWS_DB_EVENT_SUBSCRIPTION } from "./aws/db-event-subscription.js";
import { AWS_DB_INSTANCE } from "./aws/db-instance.js";
import { AWS_DB_INSTANCE_AUTOMATED_BACKUP } from "./aws/db-instance-automated-backup.js";
import { AWS_DB_OPTION_GROUP } from "./aws/db-option-group.js";
import { AWS_DB_PARAMETER_GROUP } from "./aws/db-parameter-group.js";
import { AWS_DB_PROXY } from "./aws/db-proxy.js";
import { AWS_DB_PROXY_DEFAULT_TARGET_GROUP } from "./aws/db-proxy-default-target-group.js";
import { AWS_DB_PROXY_ENDPOINT } from "./aws/db-proxy-endpoint.js";
import { AWS_DB_SECURITY_GROUP } from "./aws/db-security-group.js";
import { AWS_DB_SNAPSHOT } from "./aws/db-snapshot.js";
import { AWS_DB_SNAPSHOT_COPY } from "./aws/db-snapshot-copy.js";
import { AWS_DB_SNAPSHOT_TENANT_DATABASE } from "./aws/db-snapshot-tenant-database.js";
import { AWS_DB_SUBNET_GROUP } from "./aws/db-subnet-group.js";
import { AWS_DSQL_CLUSTER } from "./aws/dsql-cluster.js";
import { AWS_DSQL_STREAM } from "./aws/dsql-stream.js";
import { AWS_DYNAMODB_BACKUP } from "./aws/dynamodb-backup.js";
import { AWS_DYNAMODB_GLOBAL_SECONDARY_INDEX } from "./aws/dynamodb-global-secondary-index.js";
import { AWS_DYNAMODB_GLOBAL_TABLE } from "./aws/dynamodb-global-table.js";
import { AWS_DYNAMODB_LOCAL_SECONDARY_INDEX } from "./aws/dynamodb-local-secondary-index.js";
import { AWS_DYNAMODB_TABLE } from "./aws/dynamodb-table.js";
import { AWS_DYNAMODB_TABLE_REPLICA } from "./aws/dynamodb-table-replica.js";
import { AWS_EBS_RESOURCES } from "./aws/ebs.js";
import { AWS_EC2_RESOURCES } from "./aws/ec2.js";
import { AWS_ECR_REPOSITORY } from "./aws/ecr-repository.js";
import { AWS_ECS_RESOURCES } from "./aws/ecs.js";
import { AWS_EKS_RESOURCES } from "./aws/eks.js";
import { AWS_IAM_GROUP } from "./aws/iam-group.js";
import { AWS_IAM_GROUP_POLICY } from "./aws/iam-group-policy.js";
import { AWS_IAM_INSTANCE_PROFILE } from "./aws/iam-instance-profile.js";
import { AWS_IAM_OPENID_CONNECT_PROVIDER } from "./aws/iam-openid-connect-provider.js";
import { AWS_IAM_POLICY } from "./aws/iam-policy.js";
import { AWS_IAM_ROLE } from "./aws/iam-role.js";
import { AWS_IAM_ROLE_POLICY } from "./aws/iam-role-policy.js";
import { AWS_IAM_SAML_PROVIDER } from "./aws/iam-saml-provider.js";
import { AWS_IAM_SERVER_CERTIFICATE } from "./aws/iam-server-certificate.js";
import { AWS_IAM_USER } from "./aws/iam-user.js";
import { AWS_IAM_USER_POLICY } from "./aws/iam-user-policy.js";
import { AWS_IAM_VIRTUAL_MFA_DEVICE } from "./aws/iam-virtual-mfa-device.js";
import { AWS_IDENTITYSTORE_GROUP } from "./aws/identitystore-group.js";
import { AWS_IDENTITYSTORE_USER } from "./aws/identitystore-user.js";
import { AWS_KINESIS_FIREHOSE_DELIVERY_STREAM } from "./aws/kinesis-firehose-delivery-stream.js";
import { AWS_KINESIS_STREAM } from "./aws/kinesis-stream.js";
import { AWS_KINESISANALYTICSV2_APPLICATION } from "./aws/kinesisanalyticsv2-application.js";
import { AWS_KMS_ALIAS } from "./aws/kms-alias.js";
import { AWS_KMS_KEY } from "./aws/kms-key.js";
import { AWS_LAMBDA_ALIAS } from "./aws/lambda-alias.js";
import { AWS_LAMBDA_CAPACITY_PROVIDER } from "./aws/lambda-capacity-provider.js";
import { AWS_LAMBDA_CODE_SIGNING_CONFIG } from "./aws/lambda-code-signing-config.js";
import { AWS_LAMBDA_EVENT_SOURCE_MAPPING } from "./aws/lambda-event-source-mapping.js";
import { AWS_LAMBDA_FUNCTION } from "./aws/lambda-function.js";
import { AWS_LAMBDA_LAYER } from "./aws/lambda-layer.js";
import { AWS_LAMBDA_LAYER_VERSION } from "./aws/lambda-layer-version.js";
import { AWS_LAMBDA_LAYER_VERSION_PERMISSION } from "./aws/lambda-layer-version-permission.js";
import { AWS_LAMBDA_MICROVM_IMAGE } from "./aws/lambda-microvm-image.js";
import { AWS_LAMBDA_NETWORK_CONNECTOR } from "./aws/lambda-network-connector.js";
import { AWS_LAMBDA_PERMISSION } from "./aws/lambda-permission.js";
import { AWS_LAMBDA_RUNTIME } from "./aws/lambda-runtime.js";
import { AWS_LAMBDA_RUNTIME_ALIAS } from "./aws/lambda-runtime-alias.js";
import { AWS_LAMBDA_RUNTIME_VERSION } from "./aws/lambda-runtime-version.js";
import { AWS_LAMBDA_WEB_FUNCTION } from "./aws/lambda-web-function.js";
import { AWS_LAMBDA_WEB_FUNCTION_ENDPOINT } from "./aws/lambda-web-function-endpoint.js";
import { AWS_LB } from "./aws/lb.js";
import { AWS_RDS_BLUE_GREEN_DEPLOYMENT } from "./aws/rds-blue-green-deployment.js";
import { AWS_RDS_BRANCH } from "./aws/rds-branch.js";
import { AWS_RDS_CAPACITY_RESERVATION } from "./aws/rds-capacity-reservation.js";
import { AWS_RDS_CLUSTER } from "./aws/rds-cluster.js";
import { AWS_RDS_CLUSTER_AUTOMATED_BACKUP } from "./aws/rds-cluster-automated-backup.js";
import { AWS_RDS_CLUSTER_ENDPOINT } from "./aws/rds-cluster-endpoint.js";
import { AWS_RDS_CLUSTER_GROUP } from "./aws/rds-cluster-group.js";
import { AWS_RDS_CLUSTER_GROUP_AUTOMATED_BACKUP } from "./aws/rds-cluster-group-automated-backup.js";
import { AWS_RDS_CLUSTER_GROUP_SNAPSHOT } from "./aws/rds-cluster-group-snapshot.js";
import { AWS_RDS_CLUSTER_INSTANCE } from "./aws/rds-cluster-instance.js";
import { AWS_RDS_CLUSTER_PARAMETER_GROUP } from "./aws/rds-cluster-parameter-group.js";
import { AWS_RDS_CLUSTER_SNAPSHOT_COPY } from "./aws/rds-cluster-snapshot-copy.js";
import { AWS_RDS_CUSTOM_DB_ENGINE_VERSION } from "./aws/rds-custom-db-engine-version.js";
import { AWS_RDS_DATA_GROUP } from "./aws/rds-data-group.js";
import { AWS_RDS_DATA_GROUP_ENDPOINT } from "./aws/rds-data-group-endpoint.js";
import { AWS_RDS_EXPORT_TASK } from "./aws/rds-export-task.js";
import { AWS_RDS_GLOBAL_CLUSTER } from "./aws/rds-global-cluster.js";
import { AWS_RDS_INTEGRATION } from "./aws/rds-integration.js";
import { AWS_RDS_MULTI_AZ_CLUSTER } from "./aws/rds-multi-az-cluster.js";
import { AWS_RDS_RESERVED_INSTANCE } from "./aws/rds-reserved-instance.js";
import { AWS_RDS_SHARD_GROUP } from "./aws/rds-shard-group.js";
import { AWS_RDS_TENANT_DATABASE } from "./aws/rds-tenant-database.js";
import { AWS_S3_BUCKET } from "./aws/s3-bucket.js";
import { AWS_SECRETSMANAGER_SECRET } from "./aws/secretsmanager-secret.js";
import { AWS_SNS_PLATFORM_APPLICATION } from "./aws/sns-platform-application.js";
import { AWS_SNS_TOPIC } from "./aws/sns-topic.js";
import { AWS_SNS_TOPIC_FIFO } from "./aws/sns-topic-fifo.js";
import { AWS_SQS_QUEUE } from "./aws/sqs-queue.js";
import { AWS_SQS_QUEUE_FIFO } from "./aws/sqs-queue-fifo.js";
import { AWS_SSM_PARAMETER } from "./aws/ssm-parameter.js";
import { AWS_SSO_INSTANCE } from "./aws/sso-instance.js";
import { AWS_SSOADMIN_APPLICATION } from "./aws/ssoadmin-application.js";
import { AWS_SSOADMIN_PERMISSION_SET } from "./aws/ssoadmin-permission-set.js";
import { AWS_SSOADMIN_TRUSTED_TOKEN_ISSUER } from "./aws/ssoadmin-trusted-token-issuer.js";
import { AWS_VPC_RESOURCES } from "./aws/vpc.js";
import { AZURE_COMPUTE_GALLERY } from "./azure/compute-gallery.js";
import { AZURE_KEY_VAULT } from "./azure/key-vault.js";
import { AZURE_LINUX_VIRTUAL_MACHINE } from "./azure/linux-virtual-machine.js";
import { AZURE_LOG_ANALYTICS_WORKSPACE } from "./azure/log-analytics-workspace.js";
import { AZURE_NETWORK_SECURITY_GROUP } from "./azure/network-security-group.js";
import { AZURE_POSTGRESQL_FLEXIBLE_SERVER } from "./azure/postgresql-flexible-server.js";
import { AZURE_RESOURCE_GROUP } from "./azure/resource-group.js";
import { AZURE_SUBNET } from "./azure/subnet.js";
import { AZURE_VIRTUAL_NETWORK } from "./azure/virtual-network.js";
import { AWS_SSM_PARAMETER_PATH } from "./convention-packs/aws-ssm-parameter-path.js";
import { AWS_WORKLOAD_COMPACT } from "./convention-packs/aws-workload-compact.js";
import { AWS_WORKLOAD_DEFAULT } from "./convention-packs/aws-workload-default.js";
import { AWS_WORKLOAD_SCOPED } from "./convention-packs/aws-workload-scoped.js";
import { AZURE_WORKLOAD_COMPACT } from "./convention-packs/azure-workload-compact.js";
import { AZURE_WORKLOAD_DEFAULT } from "./convention-packs/azure-workload-default.js";
import { AZURE_WORKLOAD_UNDERSCORE } from "./convention-packs/azure-workload-underscore.js";
import { deepFreeze } from "./internal/deep-freeze.js";

/**
 * Every catalog entry, keyed by its own `resource_type` (enforced by
 * `test/runtime/catalog.test.mjs`'s identity-invariant test, since TypeScript's index
 * signature alone cannot express "this object's key equals this value's field"). This
 * is the single source of truth `getResourceDefinition`/`listResourceTypes` both
 * derive from — no separate `resourceTypes`/`awsResources` array is kept in sync by
 * hand.
 *
 * Each individual definition (for example, `AWS_S3_BUCKET`) is already deep-frozen at
 * its own definition site (see `./internal/deep-freeze.ts`); `deepFreeze` is applied
 * again here to the outer map itself, since the map object is a value in its own
 * right, distinct from any entry it contains.
 */
const resourceDefinitions: Readonly<Record<ResourceType, ResourceDefinition>> = deepFreeze({
  ...AWS_AMI_RESOURCES,
  ...AWS_EBS_RESOURCES,
  ...AWS_EC2_RESOURCES,
  ...AWS_ECS_RESOURCES,
  ...AWS_EKS_RESOURCES,
  ...AWS_VPC_RESOURCES,
  [AWS_ACM_CERTIFICATE.resource_type]: AWS_ACM_CERTIFICATE,
  [AWS_API_GATEWAY_API_KEY.resource_type]: AWS_API_GATEWAY_API_KEY,
  [AWS_API_GATEWAY_AUTHORIZER.resource_type]: AWS_API_GATEWAY_AUTHORIZER,
  [AWS_API_GATEWAY_CLIENT_CERTIFICATE.resource_type]: AWS_API_GATEWAY_CLIENT_CERTIFICATE,
  [AWS_API_GATEWAY_DOMAIN_NAME.resource_type]: AWS_API_GATEWAY_DOMAIN_NAME,
  [AWS_API_GATEWAY_DOMAIN_NAME_ACCESS_ASSOCIATION.resource_type]:
    AWS_API_GATEWAY_DOMAIN_NAME_ACCESS_ASSOCIATION,
  [AWS_API_GATEWAY_MODEL.resource_type]: AWS_API_GATEWAY_MODEL,
  [AWS_API_GATEWAY_REQUEST_VALIDATOR.resource_type]: AWS_API_GATEWAY_REQUEST_VALIDATOR,
  [AWS_API_GATEWAY_REST_API.resource_type]: AWS_API_GATEWAY_REST_API,
  [AWS_API_GATEWAY_STAGE.resource_type]: AWS_API_GATEWAY_STAGE,
  [AWS_API_GATEWAY_USAGE_PLAN.resource_type]: AWS_API_GATEWAY_USAGE_PLAN,
  [AWS_API_GATEWAY_VPC_LINK.resource_type]: AWS_API_GATEWAY_VPC_LINK,
  [AWS_APIGATEWAYV2_API.resource_type]: AWS_APIGATEWAYV2_API,
  [AWS_APIGATEWAYV2_AUTHORIZER.resource_type]: AWS_APIGATEWAYV2_AUTHORIZER,
  [AWS_APIGATEWAYV2_DOMAIN_NAME.resource_type]: AWS_APIGATEWAYV2_DOMAIN_NAME,
  [AWS_APIGATEWAYV2_MODEL.resource_type]: AWS_APIGATEWAYV2_MODEL,
  [AWS_APIGATEWAYV2_PORTAL.resource_type]: AWS_APIGATEWAYV2_PORTAL,
  [AWS_APIGATEWAYV2_PORTAL_PRODUCT.resource_type]: AWS_APIGATEWAYV2_PORTAL_PRODUCT,
  [AWS_APIGATEWAYV2_STAGE.resource_type]: AWS_APIGATEWAYV2_STAGE,
  [AWS_APIGATEWAYV2_VPC_LINK.resource_type]: AWS_APIGATEWAYV2_VPC_LINK,
  [AWS_CLOUDFRONT_ANYCAST_IP_LIST.resource_type]: AWS_CLOUDFRONT_ANYCAST_IP_LIST,
  [AWS_CLOUDFRONT_CACHE_POLICY.resource_type]: AWS_CLOUDFRONT_CACHE_POLICY,
  [AWS_CLOUDFRONT_CONNECTION_FUNCTION.resource_type]: AWS_CLOUDFRONT_CONNECTION_FUNCTION,
  [AWS_CLOUDFRONT_CONNECTION_GROUP.resource_type]: AWS_CLOUDFRONT_CONNECTION_GROUP,
  [AWS_CLOUDFRONT_DISTRIBUTION.resource_type]: AWS_CLOUDFRONT_DISTRIBUTION,
  [AWS_CLOUDFRONT_DISTRIBUTION_TENANT.resource_type]: AWS_CLOUDFRONT_DISTRIBUTION_TENANT,
  [AWS_CLOUDFRONT_FIELD_LEVEL_ENCRYPTION_PROFILE.resource_type]:
    AWS_CLOUDFRONT_FIELD_LEVEL_ENCRYPTION_PROFILE,
  [AWS_CLOUDFRONT_FUNCTION.resource_type]: AWS_CLOUDFRONT_FUNCTION,
  [AWS_CLOUDFRONT_KEY_GROUP.resource_type]: AWS_CLOUDFRONT_KEY_GROUP,
  [AWS_CLOUDFRONT_KEY_VALUE_STORE.resource_type]: AWS_CLOUDFRONT_KEY_VALUE_STORE,
  [AWS_CLOUDFRONT_MULTITENANT_DISTRIBUTION.resource_type]: AWS_CLOUDFRONT_MULTITENANT_DISTRIBUTION,
  [AWS_CLOUDFRONT_ORIGIN_ACCESS_CONTROL.resource_type]: AWS_CLOUDFRONT_ORIGIN_ACCESS_CONTROL,
  [AWS_CLOUDFRONT_ORIGIN_REQUEST_POLICY.resource_type]: AWS_CLOUDFRONT_ORIGIN_REQUEST_POLICY,
  [AWS_CLOUDFRONT_PUBLIC_KEY.resource_type]: AWS_CLOUDFRONT_PUBLIC_KEY,
  [AWS_CLOUDFRONT_REALTIME_LOG_CONFIG.resource_type]: AWS_CLOUDFRONT_REALTIME_LOG_CONFIG,
  [AWS_CLOUDFRONT_RESPONSE_HEADERS_POLICY.resource_type]: AWS_CLOUDFRONT_RESPONSE_HEADERS_POLICY,
  [AWS_CLOUDFRONT_TRUST_STORE.resource_type]: AWS_CLOUDFRONT_TRUST_STORE,
  [AWS_CLOUDFRONT_VPC_ORIGIN.resource_type]: AWS_CLOUDFRONT_VPC_ORIGIN,
  [AWS_CLOUDWATCH_LOG_GROUP.resource_type]: AWS_CLOUDWATCH_LOG_GROUP,
  [AWS_CLOUDWATCH_METRIC_ALARM.resource_type]: AWS_CLOUDWATCH_METRIC_ALARM,
  [AWS_COGNITO_IDENTITY_POOL.resource_type]: AWS_COGNITO_IDENTITY_POOL,
  [AWS_COGNITO_USER_GROUP.resource_type]: AWS_COGNITO_USER_GROUP,
  [AWS_COGNITO_USER_POOL.resource_type]: AWS_COGNITO_USER_POOL,
  [AWS_COGNITO_USER_POOL_CLIENT.resource_type]: AWS_COGNITO_USER_POOL_CLIENT,
  [AWS_COGNITO_USER_POOL_DOMAIN.resource_type]: AWS_COGNITO_USER_POOL_DOMAIN,
  [AWS_DAX_CLUSTER.resource_type]: AWS_DAX_CLUSTER,
  [AWS_DAX_PARAMETER_GROUP.resource_type]: AWS_DAX_PARAMETER_GROUP,
  [AWS_DAX_SUBNET_GROUP.resource_type]: AWS_DAX_SUBNET_GROUP,
  [AWS_DB_CLUSTER_SNAPSHOT.resource_type]: AWS_DB_CLUSTER_SNAPSHOT,
  [AWS_DB_EVENT_SUBSCRIPTION.resource_type]: AWS_DB_EVENT_SUBSCRIPTION,
  [AWS_DB_INSTANCE.resource_type]: AWS_DB_INSTANCE,
  [AWS_DB_INSTANCE_AUTOMATED_BACKUP.resource_type]: AWS_DB_INSTANCE_AUTOMATED_BACKUP,
  [AWS_DB_OPTION_GROUP.resource_type]: AWS_DB_OPTION_GROUP,
  [AWS_DB_PARAMETER_GROUP.resource_type]: AWS_DB_PARAMETER_GROUP,
  [AWS_DB_PROXY.resource_type]: AWS_DB_PROXY,
  [AWS_DB_PROXY_DEFAULT_TARGET_GROUP.resource_type]: AWS_DB_PROXY_DEFAULT_TARGET_GROUP,
  [AWS_DB_PROXY_ENDPOINT.resource_type]: AWS_DB_PROXY_ENDPOINT,
  [AWS_DB_SECURITY_GROUP.resource_type]: AWS_DB_SECURITY_GROUP,
  [AWS_DB_SNAPSHOT.resource_type]: AWS_DB_SNAPSHOT,
  [AWS_DB_SNAPSHOT_COPY.resource_type]: AWS_DB_SNAPSHOT_COPY,
  [AWS_DB_SNAPSHOT_TENANT_DATABASE.resource_type]: AWS_DB_SNAPSHOT_TENANT_DATABASE,
  [AWS_DB_SUBNET_GROUP.resource_type]: AWS_DB_SUBNET_GROUP,
  [AWS_DSQL_CLUSTER.resource_type]: AWS_DSQL_CLUSTER,
  [AWS_DSQL_STREAM.resource_type]: AWS_DSQL_STREAM,
  [AWS_DYNAMODB_BACKUP.resource_type]: AWS_DYNAMODB_BACKUP,
  [AWS_DYNAMODB_GLOBAL_SECONDARY_INDEX.resource_type]: AWS_DYNAMODB_GLOBAL_SECONDARY_INDEX,
  [AWS_DYNAMODB_GLOBAL_TABLE.resource_type]: AWS_DYNAMODB_GLOBAL_TABLE,
  [AWS_DYNAMODB_LOCAL_SECONDARY_INDEX.resource_type]: AWS_DYNAMODB_LOCAL_SECONDARY_INDEX,
  [AWS_DYNAMODB_TABLE.resource_type]: AWS_DYNAMODB_TABLE,
  [AWS_DYNAMODB_TABLE_REPLICA.resource_type]: AWS_DYNAMODB_TABLE_REPLICA,
  [AWS_ECR_REPOSITORY.resource_type]: AWS_ECR_REPOSITORY,
  [AWS_IAM_GROUP.resource_type]: AWS_IAM_GROUP,
  [AWS_IAM_GROUP_POLICY.resource_type]: AWS_IAM_GROUP_POLICY,
  [AWS_IAM_INSTANCE_PROFILE.resource_type]: AWS_IAM_INSTANCE_PROFILE,
  [AWS_IAM_OPENID_CONNECT_PROVIDER.resource_type]: AWS_IAM_OPENID_CONNECT_PROVIDER,
  [AWS_IAM_POLICY.resource_type]: AWS_IAM_POLICY,
  [AWS_IAM_ROLE.resource_type]: AWS_IAM_ROLE,
  [AWS_IAM_ROLE_POLICY.resource_type]: AWS_IAM_ROLE_POLICY,
  [AWS_IAM_SAML_PROVIDER.resource_type]: AWS_IAM_SAML_PROVIDER,
  [AWS_IAM_SERVER_CERTIFICATE.resource_type]: AWS_IAM_SERVER_CERTIFICATE,
  [AWS_IAM_USER.resource_type]: AWS_IAM_USER,
  [AWS_IAM_USER_POLICY.resource_type]: AWS_IAM_USER_POLICY,
  [AWS_IAM_VIRTUAL_MFA_DEVICE.resource_type]: AWS_IAM_VIRTUAL_MFA_DEVICE,
  [AWS_IDENTITYSTORE_GROUP.resource_type]: AWS_IDENTITYSTORE_GROUP,
  [AWS_IDENTITYSTORE_USER.resource_type]: AWS_IDENTITYSTORE_USER,
  [AWS_KINESIS_FIREHOSE_DELIVERY_STREAM.resource_type]: AWS_KINESIS_FIREHOSE_DELIVERY_STREAM,
  [AWS_KINESIS_STREAM.resource_type]: AWS_KINESIS_STREAM,
  [AWS_KINESISANALYTICSV2_APPLICATION.resource_type]: AWS_KINESISANALYTICSV2_APPLICATION,
  [AWS_KMS_ALIAS.resource_type]: AWS_KMS_ALIAS,
  [AWS_KMS_KEY.resource_type]: AWS_KMS_KEY,
  [AWS_LAMBDA_ALIAS.resource_type]: AWS_LAMBDA_ALIAS,
  [AWS_LAMBDA_CAPACITY_PROVIDER.resource_type]: AWS_LAMBDA_CAPACITY_PROVIDER,
  [AWS_LAMBDA_CODE_SIGNING_CONFIG.resource_type]: AWS_LAMBDA_CODE_SIGNING_CONFIG,
  [AWS_LAMBDA_EVENT_SOURCE_MAPPING.resource_type]: AWS_LAMBDA_EVENT_SOURCE_MAPPING,
  [AWS_LAMBDA_FUNCTION.resource_type]: AWS_LAMBDA_FUNCTION,
  [AWS_LAMBDA_LAYER.resource_type]: AWS_LAMBDA_LAYER,
  [AWS_LAMBDA_LAYER_VERSION.resource_type]: AWS_LAMBDA_LAYER_VERSION,
  [AWS_LAMBDA_LAYER_VERSION_PERMISSION.resource_type]: AWS_LAMBDA_LAYER_VERSION_PERMISSION,
  [AWS_LAMBDA_MICROVM_IMAGE.resource_type]: AWS_LAMBDA_MICROVM_IMAGE,
  [AWS_LAMBDA_NETWORK_CONNECTOR.resource_type]: AWS_LAMBDA_NETWORK_CONNECTOR,
  [AWS_LAMBDA_PERMISSION.resource_type]: AWS_LAMBDA_PERMISSION,
  [AWS_LAMBDA_RUNTIME.resource_type]: AWS_LAMBDA_RUNTIME,
  [AWS_LAMBDA_RUNTIME_ALIAS.resource_type]: AWS_LAMBDA_RUNTIME_ALIAS,
  [AWS_LAMBDA_RUNTIME_VERSION.resource_type]: AWS_LAMBDA_RUNTIME_VERSION,
  [AWS_LAMBDA_WEB_FUNCTION.resource_type]: AWS_LAMBDA_WEB_FUNCTION,
  [AWS_LAMBDA_WEB_FUNCTION_ENDPOINT.resource_type]: AWS_LAMBDA_WEB_FUNCTION_ENDPOINT,
  [AWS_LB.resource_type]: AWS_LB,
  [AWS_RDS_BLUE_GREEN_DEPLOYMENT.resource_type]: AWS_RDS_BLUE_GREEN_DEPLOYMENT,
  [AWS_RDS_BRANCH.resource_type]: AWS_RDS_BRANCH,
  [AWS_RDS_CAPACITY_RESERVATION.resource_type]: AWS_RDS_CAPACITY_RESERVATION,
  [AWS_RDS_CLUSTER.resource_type]: AWS_RDS_CLUSTER,
  [AWS_RDS_CLUSTER_AUTOMATED_BACKUP.resource_type]: AWS_RDS_CLUSTER_AUTOMATED_BACKUP,
  [AWS_RDS_CLUSTER_ENDPOINT.resource_type]: AWS_RDS_CLUSTER_ENDPOINT,
  [AWS_RDS_CLUSTER_GROUP.resource_type]: AWS_RDS_CLUSTER_GROUP,
  [AWS_RDS_CLUSTER_GROUP_AUTOMATED_BACKUP.resource_type]: AWS_RDS_CLUSTER_GROUP_AUTOMATED_BACKUP,
  [AWS_RDS_CLUSTER_GROUP_SNAPSHOT.resource_type]: AWS_RDS_CLUSTER_GROUP_SNAPSHOT,
  [AWS_RDS_CLUSTER_INSTANCE.resource_type]: AWS_RDS_CLUSTER_INSTANCE,
  [AWS_RDS_CLUSTER_PARAMETER_GROUP.resource_type]: AWS_RDS_CLUSTER_PARAMETER_GROUP,
  [AWS_RDS_CLUSTER_SNAPSHOT_COPY.resource_type]: AWS_RDS_CLUSTER_SNAPSHOT_COPY,
  [AWS_RDS_CUSTOM_DB_ENGINE_VERSION.resource_type]: AWS_RDS_CUSTOM_DB_ENGINE_VERSION,
  [AWS_RDS_DATA_GROUP.resource_type]: AWS_RDS_DATA_GROUP,
  [AWS_RDS_DATA_GROUP_ENDPOINT.resource_type]: AWS_RDS_DATA_GROUP_ENDPOINT,
  [AWS_RDS_EXPORT_TASK.resource_type]: AWS_RDS_EXPORT_TASK,
  [AWS_RDS_GLOBAL_CLUSTER.resource_type]: AWS_RDS_GLOBAL_CLUSTER,
  [AWS_RDS_INTEGRATION.resource_type]: AWS_RDS_INTEGRATION,
  [AWS_RDS_MULTI_AZ_CLUSTER.resource_type]: AWS_RDS_MULTI_AZ_CLUSTER,
  [AWS_RDS_RESERVED_INSTANCE.resource_type]: AWS_RDS_RESERVED_INSTANCE,
  [AWS_RDS_SHARD_GROUP.resource_type]: AWS_RDS_SHARD_GROUP,
  [AWS_RDS_TENANT_DATABASE.resource_type]: AWS_RDS_TENANT_DATABASE,
  [AWS_S3_BUCKET.resource_type]: AWS_S3_BUCKET,
  [AWS_SECRETSMANAGER_SECRET.resource_type]: AWS_SECRETSMANAGER_SECRET,
  [AWS_SNS_PLATFORM_APPLICATION.resource_type]: AWS_SNS_PLATFORM_APPLICATION,
  [AWS_SNS_TOPIC.resource_type]: AWS_SNS_TOPIC,
  [AWS_SNS_TOPIC_FIFO.resource_type]: AWS_SNS_TOPIC_FIFO,
  [AWS_SQS_QUEUE.resource_type]: AWS_SQS_QUEUE,
  [AWS_SQS_QUEUE_FIFO.resource_type]: AWS_SQS_QUEUE_FIFO,
  [AWS_SSM_PARAMETER.resource_type]: AWS_SSM_PARAMETER,
  [AWS_SSO_INSTANCE.resource_type]: AWS_SSO_INSTANCE,
  [AWS_SSOADMIN_APPLICATION.resource_type]: AWS_SSOADMIN_APPLICATION,
  [AWS_SSOADMIN_PERMISSION_SET.resource_type]: AWS_SSOADMIN_PERMISSION_SET,
  [AWS_SSOADMIN_TRUSTED_TOKEN_ISSUER.resource_type]: AWS_SSOADMIN_TRUSTED_TOKEN_ISSUER,
  [AZURE_COMPUTE_GALLERY.resource_type]: AZURE_COMPUTE_GALLERY,
  [AZURE_KEY_VAULT.resource_type]: AZURE_KEY_VAULT,
  [AZURE_LINUX_VIRTUAL_MACHINE.resource_type]: AZURE_LINUX_VIRTUAL_MACHINE,
  [AZURE_LOG_ANALYTICS_WORKSPACE.resource_type]: AZURE_LOG_ANALYTICS_WORKSPACE,
  [AZURE_NETWORK_SECURITY_GROUP.resource_type]: AZURE_NETWORK_SECURITY_GROUP,
  [AZURE_POSTGRESQL_FLEXIBLE_SERVER.resource_type]: AZURE_POSTGRESQL_FLEXIBLE_SERVER,
  [AZURE_RESOURCE_GROUP.resource_type]: AZURE_RESOURCE_GROUP,
  [AZURE_SUBNET.resource_type]: AZURE_SUBNET,
  [AZURE_VIRTUAL_NETWORK.resource_type]: AZURE_VIRTUAL_NETWORK,
});

/**
 * Looks up the {@link ResourceDefinition} for a canonical `resourceType`.
 *
 * Returns `undefined` for an unknown resource type rather than throwing: an unknown
 * resource type is an expected, recoverable outcome for a caller (for example, a CLI
 * validating user input), not an exceptional condition, and this repository avoids
 * introducing a custom exception hierarchy for it.
 */
export function getResourceDefinition(resourceType: ResourceType): ResourceDefinition | undefined {
  return resourceDefinitions[resourceType];
}

/**
 * Lists every canonical `ResourceType` known to the catalog, in lexical order.
 *
 * Lexical order is used because the catalog defines no other ordering with domain
 * meaning; it also keeps the result deterministic across catalog growth.
 */
export function listResourceTypes(): ReadonlyArray<ResourceType> {
  return Object.keys(resourceDefinitions).sort();
}

/**
 * Every executable Convention Pack, keyed by its own `id` (enforced by
 * `test/runtime/convention-pack-catalog.test.mjs`'s identity-invariant test, the same
 * pattern as `resourceDefinitions` above). Deliberately a separate map, not merged
 * with `resourceDefinitions` into one generic registry: Resource Definitions and
 * Convention Packs are distinct Specification concepts, keyed by different identifier
 * types (`ResourceType` versus `ConventionPackId`), and combining them would obscure
 * that distinction for no current benefit (see
 * docs/architecture/convention-pack-catalog.md#package-ownership).
 */
const conventionPacks: Readonly<Record<ConventionPackId, ConventionPack>> = deepFreeze({
  [AWS_SSM_PARAMETER_PATH.id]: AWS_SSM_PARAMETER_PATH,
  [AWS_WORKLOAD_COMPACT.id]: AWS_WORKLOAD_COMPACT,
  [AWS_WORKLOAD_DEFAULT.id]: AWS_WORKLOAD_DEFAULT,
  [AWS_WORKLOAD_SCOPED.id]: AWS_WORKLOAD_SCOPED,
  [AZURE_WORKLOAD_COMPACT.id]: AZURE_WORKLOAD_COMPACT,
  [AZURE_WORKLOAD_DEFAULT.id]: AZURE_WORKLOAD_DEFAULT,
  [AZURE_WORKLOAD_UNDERSCORE.id]: AZURE_WORKLOAD_UNDERSCORE,
});

/**
 * Looks up the {@link ConventionPack} for a `conventionPackId`.
 *
 * Returns `undefined` for an unknown id rather than throwing, consistent with
 * {@link getResourceDefinition}: an unknown Convention Pack id is an expected,
 * recoverable outcome for a caller, not an exceptional condition.
 */
export function getConventionPack(conventionPackId: ConventionPackId): ConventionPack | undefined {
  return conventionPacks[conventionPackId];
}

/**
 * Lists every `ConventionPackId` known to the catalog, in lexical order, consistent
 * with {@link listResourceTypes}.
 */
export function listConventionPackIds(): ReadonlyArray<ConventionPackId> {
  return Object.keys(conventionPacks).sort();
}
