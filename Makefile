.DEFAULT_GOAL := help
APP := homelab-panel
GO ?= go
GOENV ?= CGO_ENABLED=0
GO_MAIN := .

WEB_DIR := web
WEB_DIST := $(WEB_DIR)/dist
BIN := $(APP)

COVERAGE_DIR := coverage
BACKEND_COVER := $(COVERAGE_DIR)/backend.out
# 项目自身 Go 包：排除 web/ 目录（含 node_modules 中的第三方 Go 代码，如 flatted/golang）
GO_PACKAGES ?= $(shell go list ./... | grep -v '/web/')
# 历史变量名，等价于 GO_PACKAGES，保留给既有调用方
GO_TEST_PACKAGES = $(GO_PACKAGES)

PLATFORMS := \
	linux/amd64 \
	linux/arm64 \
	darwin/amd64 \
	darwin/arm64 \
	windows/amd64 \
	windows/arm64

# -----------------------------------------------------------------------------
# 版本解析：唯一事实来源是 Git。
#   HEAD 正好位于 vX.Y.Z tag -> X.Y.Z（不带 v）
#   普通开发 commit          -> dev-<commit日期YYYYMMDD>-<commit7>
# 日期取 commit date（非当前机器时间），保证构建结果可重复。
# glob 要求三段数字，历史 v0.1~v0.4 两段 tag 永远不会命中。
# -----------------------------------------------------------------------------
COMMIT_ID := $(shell git rev-parse --short=7 HEAD 2>/dev/null || echo unknown)
COMMIT_DATE := $(shell git show -s --format=%cd --date=format:%Y%m%d HEAD 2>/dev/null || echo unknown)
EXACT_TAG := $(shell git describe --tags --exact-match --match 'v[0-9]*.[0-9]*.[0-9]*' HEAD 2>/dev/null || true)
TAG_VERSION := $(patsubst v%,%,$(EXACT_TAG))

VERSION ?=
ifeq ($(strip $(VERSION)),)
ifneq ($(strip $(EXACT_TAG)),)
PANEL_VERSION := $(TAG_VERSION)
else ifeq ($(COMMIT_ID),unknown)
PANEL_VERSION := dev-unknown-unknown
else
PANEL_VERSION := dev-$(COMMIT_DATE)-$(COMMIT_ID)
endif
else
PANEL_VERSION := $(VERSION)
endif

DIST_DIR := dist
LDFLAGS := -ldflags "-s -w -X main.version=$(PANEL_VERSION)"

.PHONY: setup ci-install ci coverage go-coverage web-coverage
.PHONY: help web build all fmt check test test-backend test-frontend clean serve version dist go-check go-test go-build

help:
	@echo "Usage: make <target>"
	@echo ""
	@echo "Targets:"
	@echo "  help           Show available targets"
	@echo "  setup          Prepare locked Go and frontend dependencies"
	@echo "  ci-install     Install dependencies for CI"
	@echo "  ci             Install, check, test with coverage and build"
	@echo "  coverage       Generate Go and frontend coverage reports"
	@echo "  go-coverage    Alias of test-backend"
	@echo "  web-coverage   Alias of test-frontend"
	@echo "  web-ci-install Install frontend dependencies from the lockfile"
	@echo "  web-check      Run Oxlint, Oxfmt checks, and TypeScript"
	@echo "  web-test       Run frontend tests without coverage"
	@echo "  web, web-build Build React frontend"
	@echo "  go-check       Run go mod verify and go vet"
	@echo "  go-test        Run Go tests"
	@echo "  go-build       Build Go backend binary"
	@echo "  build          Alias of go-build"
	@echo "  all            Build frontend and backend"
	@echo "  version        Print the resolved version"
	@echo "  dist           Cross-build six platforms and package archives"
	@echo "  fmt            Format frontend and backend code"
	@echo "  check          Run static checks"
	@echo "  test           Run frontend and backend tests with coverage"
	@echo "  test-backend   Run backend (Go) tests with coverage report"
	@echo "  test-frontend  Run frontend (Vitest) tests with coverage report"
	@echo "  clean          Remove build, runtime, and test outputs"
	@echo "  serve          Start the service locally"
	@echo ""
	@echo "Version: $(PANEL_VERSION)"

setup: ci-install

ci-install: web-ci-install
	$(GO) mod download

# Only reuse assets after check has built and verified them in this invocation.
ci: ci-install
	$(MAKE) check
	$(MAKE) --assume-old=web test
	$(MAKE) --assume-old=web build

web: web-build
	@test -s "$(WEB_DIST)/index.html"

PNPM ?= pnpm
.PHONY: web-ci-install web-check web-test web-build
web-ci-install:
	$(PNPM) -C $(WEB_DIR) install --frozen-lockfile
web-check:
	$(PNPM) -C $(WEB_DIR) check
web-test:
	$(PNPM) -C $(WEB_DIR) test
web-build:
	$(PNPM) -C $(WEB_DIR) build

# 标准入口（project-standards assets/go/go.mk）：go-check / go-test / go-build。
# 主包内嵌 web/dist，vet、测试和构建都要求先生成前端静态资源；
# go-build 沿用本仓库专用参数（CGO_ENABLED=0、版本注入 ldflags）。
go-check: web
	$(GO) mod verify
	$(GO) vet $(GO_PACKAGES)

go-test: web
	$(GO) test $(GO_PACKAGES)

go-build: web
	$(GOENV) $(GO) build -o $(BIN) $(LDFLAGS) $(GO_MAIN)

build: go-build

all: web build

version:
	@echo "$(PANEL_VERSION)"

## Cross-build six platforms into dist/: archives named
## homelab-panel_<version>_<os>_<arch>.(tar.gz|zip), per-file .sha256
## (filename only, so `sha256sum -c` works in place) and checksums.txt.
## Usage: make dist [VERSION=x.y.z]
dist: web
	@command -v tar >/dev/null 2>&1 || { echo "Error: tar is required"; exit 2; }
	@command -v zip >/dev/null 2>&1 || { echo "Error: zip is required"; exit 2; }
	@rm -rf "$(DIST_DIR)" && mkdir -p "$(DIST_DIR)"
	@set -eu; \
	sha_tool=""; \
	if command -v sha256sum >/dev/null 2>&1; then sha_tool="sha256sum"; \
	elif command -v shasum >/dev/null 2>&1; then sha_tool="shasum -a 256"; fi; \
	[ -n "$$sha_tool" ] || { echo "Error: sha256sum or shasum is required"; exit 2; }; \
	for platform in $(PLATFORMS); do \
		os=$${platform%/*}; arch=$${platform#*/}; ext=""; \
		if [ "$$os" = "windows" ]; then ext=".exe"; fi; \
		raw="$(DIST_DIR)/$(APP)_$${os}_$${arch}$$ext"; \
		echo "[homelab-panel] build $$os/$$arch"; \
		$(GOENV) GOOS="$$os" GOARCH="$$arch" \
			$(GO) build -trimpath -buildvcs=false $(LDFLAGS) -o "$$raw" $(GO_MAIN); \
		name="$(APP)_$(PANEL_VERSION)_$${os}_$${arch}"; \
		stage="$(DIST_DIR)/.stage/$$name"; \
		mkdir -p "$$stage"; \
		cp "$$raw" "$$stage/$(APP)$$ext"; \
		cp LICENSE "$$stage/"; \
		if [ "$$os" = "windows" ]; then \
			archive="$$name.zip"; \
			(cd "$$stage" && zip -qr "$(CURDIR)/$(DIST_DIR)/$$archive" .); \
		else \
			archive="$$name.tar.gz"; \
			tar -C "$$stage" -czf "$(CURDIR)/$(DIST_DIR)/$$archive" .; \
		fi; \
		rm -rf "$$stage" "$$raw"; \
		(cd "$(DIST_DIR)" && $$sha_tool "$$archive" > "$$archive.sha256"); \
		echo "[homelab-panel] package $$os/$$arch -> $(DIST_DIR)/$$archive"; \
	done; \
	rm -rf "$(DIST_DIR)/.stage"; \
	cd "$(DIST_DIR)" && for file in *.tar.gz *.zip; do \
		[ -f "$$file" ] || continue; \
		$$sha_tool "$$file"; \
	done > checksums.txt
	@echo "[homelab-panel] distributions -> $(DIST_DIR)/"

fmt:
	gofmt -w main.go internal
	$(PNPM) -C $(WEB_DIR) lint:fix
	$(PNPM) -C $(WEB_DIR) format

check: web web-check go-check

test: coverage
coverage: go-coverage web-coverage
go-coverage: test-backend
web-coverage: test-frontend

test-backend: web
	@mkdir -p $(COVERAGE_DIR)
	@echo "========== Backend tests (Go) =========="
	$(GO) test -covermode=atomic -coverprofile=$(BACKEND_COVER) $(GO_TEST_PACKAGES)
	@test -s "$(BACKEND_COVER)"
	@echo ""
	@echo "========== Backend coverage (per function) =========="
	@go tool cover -func=$(BACKEND_COVER)
	@echo ""
	@echo "========== Backend total coverage =========="
	@go tool cover -func=$(BACKEND_COVER) | tail -1
	@echo ""

test-frontend:
	@echo "========== Frontend tests (Vitest) =========="
	$(PNPM) -C $(WEB_DIR) test:coverage
	@test -s "$(COVERAGE_DIR)/frontend/lcov.info"
	@mkdir -p "$(WEB_DIR)/coverage"
	@sed 's|^SF:src/|SF:web/src/|' "$(COVERAGE_DIR)/frontend/lcov.info" > "$(WEB_DIR)/coverage/lcov.info"
	@test -s "$(WEB_DIR)/coverage/lcov.info"
	@echo ""
	@echo "Frontend coverage report: $(COVERAGE_DIR)/frontend/index.html"

clean:
	rm -rf $(BIN) $(WEB_DIST) $(WEB_DIR)/coverage release dist logs coverage data/logs

serve: build
	./$(BIN) serve
