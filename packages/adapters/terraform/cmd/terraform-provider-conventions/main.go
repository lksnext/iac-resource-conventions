// The conventions Terraform provider. See ../../README.md.
package main

import (
	"context"
	"log"

	"github.com/hashicorp/terraform-plugin-framework/providerserver"

	"github.com/lksnext/iac-resource-conventions/packages/adapters/terraform/internal/provider"
)

// Set at build time with -ldflags "-X main.version=...".
var version = "dev"

func main() {
	err := providerserver.Serve(context.Background(), provider.New(version), providerserver.ServeOpts{
		Address: "registry.terraform.io/lksnext/conventions",
	})
	if err != nil {
		log.Fatal(err)
	}
}
