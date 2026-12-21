import type { ResourceDefinition } from "@lksnext/iac-conventions-core";
import { byResourceType } from "../internal/by-resource-type.js";
import { deepFreeze } from "../internal/deep-freeze.js";
import { EC2_NAME_MAX_255, ec2Named, ec2Tagged } from "./ec2-definitions.js";

/**
 * Amazon VPC and EC2 networking resources: VPCs, subnets, routing, gateways, security
 * groups, VPC endpoints, IPAM, Transit Gateway, Route Server, VPN, Verified Access,
 * Local Gateway (Outposts), and network monitoring.
 *
 * Only three accept a native name. Every other resource is identified by an
 * EC2-assigned ID and accepts no name, so the workload packs project the generated name
 * as the `Name` tag. The `*_accepter` entries tag the same attachment or peering
 * connection from the accepting account. The `aws_default_*` entries adopt the VPC
 * resources that AWS creates in every account and Region.
 *
 * Sources (retrieved 2026-12):
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateSecurityGroup.html}
 *   (`GroupName`: "Constraints: Up to 255 characters in length. Cannot start with
 *   `sg-`. Valid characters: a-z, A-Z, 0-9, spaces, and `._-:/()#,@[]+=&;{}!$*`";
 *   "unique within the VPC"). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateManagedPrefixList.html}
 *   (`PrefixListName`: "Constraints: Up to 255 characters in length. The name cannot
 *   start with `com.amazonaws`."). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_CreateCustomerGateway.html}
 *   (`DeviceName`: "A name for the customer gateway device. Length Constraints: Up to
 *   255 characters."). Evidence: Explicit.
 * - {@link https://docs.aws.amazon.com/AWSEC2/latest/APIReference/API_TagSpecification.html}
 *   — the taggable EC2 resource types behind the `Name`-tag entries.
 */
const definitions: ResourceDefinition[] = [
  ec2Named("aws_customer_gateway", "networking", EC2_NAME_MAX_255),
  ec2Named("aws_ec2_managed_prefix_list", "networking", {
    ...EC2_NAME_MAX_255,
    forbidden_prefixes: ["com.amazonaws"],
  }),
  ec2Named(
    "aws_security_group",
    "networking",
    {
      ...EC2_NAME_MAX_255,
      allowed_characters_description:
        "letters, digits, spaces, and ._-:/()#,@[]+=&;{}!$*; must not start with sg-",
      forbidden_prefixes: ["sg-"],
      character_constraints: {
        classes: ["ascii_letters", "ascii_digits"],
        literals: [..." ._-:/()#,@[]+=&;{}!$*"],
      },
    },
    "VPC",
  ),
  ...ec2Tagged("networking", [
    "aws_default_network_acl",
    "aws_default_route_table",
    "aws_default_security_group",
    "aws_default_subnet",
    "aws_default_vpc",
    "aws_default_vpc_dhcp_options",
    "aws_ec2_carrier_gateway",
    "aws_ec2_client_vpn_endpoint",
    "aws_ec2_instance_connect_endpoint",
    "aws_ec2_local_gateway_route_table",
    "aws_ec2_local_gateway_route_table_virtual_interface_group_association",
    "aws_ec2_local_gateway_route_table_vpc_association",
    "aws_ec2_local_gateway_virtual_interface",
    "aws_ec2_local_gateway_virtual_interface_group",
    "aws_ec2_network_insights_access_scope",
    "aws_ec2_network_insights_access_scope_analysis",
    "aws_ec2_network_insights_analysis",
    "aws_ec2_network_insights_path",
    "aws_ec2_networking_flex_cost_allocation_policy",
    "aws_ec2_public_ipv4_pool",
    "aws_ec2_secondary_network",
    "aws_ec2_secondary_subnet",
    "aws_ec2_subnet_cidr_reservation",
    "aws_ec2_traffic_mirror_filter",
    "aws_ec2_traffic_mirror_filter_rule",
    "aws_ec2_traffic_mirror_session",
    "aws_ec2_traffic_mirror_target",
    "aws_ec2_transit_gateway",
    "aws_ec2_transit_gateway_attachment",
    "aws_ec2_transit_gateway_connect",
    "aws_ec2_transit_gateway_connect_peer",
    "aws_ec2_transit_gateway_metering_policy",
    "aws_ec2_transit_gateway_multicast_domain",
    "aws_ec2_transit_gateway_network_function_attachment",
    "aws_ec2_transit_gateway_peering_attachment",
    "aws_ec2_transit_gateway_peering_attachment_accepter",
    "aws_ec2_transit_gateway_policy_table",
    "aws_ec2_transit_gateway_route_table",
    "aws_ec2_transit_gateway_vpc_attachment",
    "aws_ec2_transit_gateway_vpc_attachment_accepter",
    "aws_egress_only_internet_gateway",
    "aws_eip",
    "aws_flow_log",
    "aws_internet_gateway",
    "aws_nat_gateway",
    "aws_network_acl",
    "aws_network_interface",
    "aws_route_table",
    "aws_subnet",
    "aws_verifiedaccess_endpoint",
    "aws_verifiedaccess_group",
    "aws_verifiedaccess_instance",
    "aws_verifiedaccess_trust_provider",
    "aws_vpc",
    "aws_vpc_block_public_access_exclusion",
    "aws_vpc_dhcp_options",
    "aws_vpc_encryption_control",
    "aws_vpc_endpoint",
    "aws_vpc_endpoint_service",
    "aws_vpc_ipam",
    "aws_vpc_ipam_external_resource_verification_token",
    "aws_vpc_ipam_internet_registry_association",
    "aws_vpc_ipam_pool",
    "aws_vpc_ipam_pool_cidr_allocation",
    "aws_vpc_ipam_prefix_list_resolver",
    "aws_vpc_ipam_prefix_list_resolver_target",
    "aws_vpc_ipam_resource_discovery",
    "aws_vpc_ipam_resource_discovery_association",
    "aws_vpc_ipam_scope",
    "aws_vpc_peering_connection",
    "aws_vpc_peering_connection_accepter",
    "aws_vpc_route_server",
    "aws_vpc_route_server_endpoint",
    "aws_vpc_route_server_peer",
    "aws_vpc_security_group_egress_rule",
    "aws_vpc_security_group_ingress_rule",
    "aws_vpn_concentrator",
    "aws_vpn_connection",
    "aws_vpn_gateway",
  ]),
];

export const AWS_VPC_RESOURCES: Readonly<Record<string, ResourceDefinition>> = deepFreeze(
  byResourceType(definitions),
);
