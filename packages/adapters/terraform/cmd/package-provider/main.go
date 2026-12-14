// Packages the conventions provider for distribution: one zip per target platform, a
// SHA256SUMS file, and a fragment of the Terraform provider network mirror protocol
// (https://developer.hashicorp.com/terraform/internals/provider-network-mirror-protocol)
// listing each zip with its h1 hash. The h1 hash is computed with the same library
// Terraform uses, so the fragment can be served by a network mirror as the
// <version>.json document.
//
// Usage, from the module root, after `npm run build -w @lksnext/iac-conventions-terraform`:
//
//	go run ./cmd/package-provider -version 0.1.0-alpha.3 [-out dist/release]
//	    [-platforms linux_amd64,darwin_arm64 | -platforms host] [-archive-base-url URL]
package main

import (
	"archive/zip"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"flag"
	"fmt"
	"io"
	"log"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"time"

	"golang.org/x/mod/sumdb/dirhash"
)

const (
	providerType  = "conventions"
	providerMain  = "./cmd/terraform-provider-conventions"
	defaultOutDir = "dist/release"
	// Where the release workflow attaches the zips; the mirror fragment links to them.
	defaultArchiveBaseURL = "https://github.com/lksnext/iac-resource-conventions/releases/download/v%s/"
)

var defaultPlatforms = []string{"linux_amd64", "linux_arm64", "darwin_amd64", "darwin_arm64", "windows_amd64"}

type archive struct {
	URL    string   `json:"url"`
	Hashes []string `json:"hashes"`
}

type mirrorFragment struct {
	Archives map[string]archive `json:"archives"`
}

func main() {
	log.SetFlags(0)
	version := flag.String("version", "", "provider version without the leading v, for example 0.1.0-alpha.3")
	outDir := flag.String("out", defaultOutDir, "output directory")
	platformsFlag := flag.String("platforms", strings.Join(defaultPlatforms, ","), "comma-separated os_arch list, or \"host\"")
	archiveBaseURL := flag.String("archive-base-url", "", "URL prefix of the zips in the mirror fragment; %s is replaced by the version (default: this repository's GitHub Release)")
	flag.Parse()

	if *version == "" || strings.HasPrefix(*version, "v") {
		log.Fatal("-version is required and must not start with v")
	}
	if *archiveBaseURL == "" {
		*archiveBaseURL = defaultArchiveBaseURL
	}
	baseURL := strings.ReplaceAll(*archiveBaseURL, "%s", *version)

	platforms := strings.Split(*platformsFlag, ",")
	if *platformsFlag == "host" {
		platforms = []string{runtime.GOOS + "_" + runtime.GOARCH}
	}

	if err := os.MkdirAll(*outDir, 0o755); err != nil {
		log.Fatal(err)
	}
	buildDir, err := os.MkdirTemp("", "package-provider-")
	if err != nil {
		log.Fatal(err)
	}
	defer os.RemoveAll(buildDir)

	fragment := mirrorFragment{Archives: map[string]archive{}}
	var sums strings.Builder
	for _, platform := range platforms {
		goos, goarch, ok := strings.Cut(platform, "_")
		if !ok {
			log.Fatalf("invalid platform %q: expected os_arch", platform)
		}
		binaryName := fmt.Sprintf("terraform-provider-%s_v%s", providerType, *version)
		if goos == "windows" {
			binaryName += ".exe"
		}
		binaryPath := filepath.Join(buildDir, platform, binaryName)
		if err := build(goos, goarch, *version, binaryPath); err != nil {
			log.Fatalf("%s: %v", platform, err)
		}

		zipName := fmt.Sprintf("terraform-provider-%s_%s_%s.zip", providerType, *version, platform)
		zipPath := filepath.Join(*outDir, zipName)
		if err := writeZip(zipPath, binaryPath, binaryName); err != nil {
			log.Fatalf("%s: %v", platform, err)
		}
		h1, err := dirhash.HashZip(zipPath, dirhash.Hash1)
		if err != nil {
			log.Fatalf("%s: %v", platform, err)
		}
		sum, err := sha256File(zipPath)
		if err != nil {
			log.Fatalf("%s: %v", platform, err)
		}
		fmt.Fprintf(&sums, "%s  %s\n", sum, zipName)
		fragment.Archives[platform] = archive{URL: baseURL + zipName, Hashes: []string{h1}}
		log.Printf("%s  %s  %s", platform, zipName, h1)
	}

	prefix := filepath.Join(*outDir, fmt.Sprintf("terraform-provider-%s_%s_", providerType, *version))
	if err := os.WriteFile(prefix+"SHA256SUMS", []byte(sums.String()), 0o644); err != nil {
		log.Fatal(err)
	}
	fragmentJSON, err := json.MarshalIndent(fragment, "", "  ")
	if err != nil {
		log.Fatal(err)
	}
	if err := os.WriteFile(prefix+"mirror.json", append(fragmentJSON, '\n'), 0o644); err != nil {
		log.Fatal(err)
	}
	log.Printf("wrote %d archives, SHA256SUMS and mirror.json to %s", len(platforms), *outDir)
}

// build compiles the provider for one platform without cgo, so the binary has no
// runtime dependency on the build host's C library.
func build(goos, goarch, version, output string) error {
	if err := os.MkdirAll(filepath.Dir(output), 0o755); err != nil {
		return err
	}
	cmd := exec.Command("go", "build", "-trimpath", "-ldflags", "-s -w -X main.version="+version, "-o", output, providerMain)
	cmd.Env = append(os.Environ(), "GOOS="+goos, "GOARCH="+goarch, "CGO_ENABLED=0")
	cmd.Stdout = os.Stderr
	cmd.Stderr = os.Stderr
	return cmd.Run()
}

// writeZip stores the binary at the root of the zip, as a provider package requires.
// Fixed metadata keeps the zip reproducible for identical binaries.
func writeZip(zipPath, binaryPath, binaryName string) error {
	out, err := os.Create(zipPath)
	if err != nil {
		return err
	}
	defer out.Close()

	w := zip.NewWriter(out)
	header := &zip.FileHeader{Name: binaryName, Method: zip.Deflate, Modified: time.Unix(0, 0).UTC()}
	header.SetMode(0o755)
	entry, err := w.CreateHeader(header)
	if err != nil {
		return err
	}
	in, err := os.Open(binaryPath)
	if err != nil {
		return err
	}
	defer in.Close()
	if _, err := io.Copy(entry, in); err != nil {
		return err
	}
	if err := w.Close(); err != nil {
		return err
	}
	return out.Close()
}

func sha256File(path string) (string, error) {
	f, err := os.Open(path)
	if err != nil {
		return "", err
	}
	defer f.Close()
	h := sha256.New()
	if _, err := io.Copy(h, f); err != nil {
		return "", err
	}
	return hex.EncodeToString(h.Sum(nil)), nil
}
