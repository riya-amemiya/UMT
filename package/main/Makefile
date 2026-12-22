.PHONY: build build-clean deploy eslint format \
	lint lint-ci readme test test-debug test-mutation ts-node

BUNX      := bunx
TSC       := $(BUNX) tsc
TSC_ALIAS := $(BUNX) tsc-alias
BIOME     := $(BUNX) biome
ESLINT    := $(BUNX) eslint
STRYKER   := $(BUNX) stryker
VITEST    := $(BUNX) vitest
TYPEDOC   := $(BUNX) typedoc
GH_PAGES  := $(BUNX) gh-pages
TS_NODE   := $(BUNX) ts-node

ESM_DIR     := module

TSCONFIG     := tsconfig.json

build:
	$(TSC)
	$(TSC_ALIAS) -p $(TSCONFIG) --resolve-full-paths

build-clean:
	rm -rf $(ESM_DIR)
	$(MAKE) build

deploy:
	$(TYPEDOC)
	$(GH_PAGES) -d doc

eslint:
	$(ESLINT) src

format:
	$(BIOME) format . --write

lint:
	$(ESLINT) src --fix
	$(BIOME) check . --write
	$(TSC)

lint-ci:
	$(ESLINT) src
	$(BIOME) ci .
	$(TSC)

readme:
	bun run scripts/generateReadmeFunctionList.ts

test:
	$(VITEST) run $(VITEST_ARGS)

test-debug:
	cd test && $(TSC)

test-mutation:
	$(STRYKER) run $(STRYKER_ARGS)

ts-node: build
	$(TS_NODE) --project tmp/tsconfig.json tmp/src/index.ts
