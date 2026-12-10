### Defensive settings for make:
#     https://tech.davis-hansson.com/p/make/
SHELL:=bash
.ONESHELL:
.SHELLFLAGS:=-eu -o pipefail -O inherit_errexit -c
.SILENT:
.DELETE_ON_ERROR:
MAKEFLAGS+=--warn-undefined-variables
MAKEFLAGS+=--no-builtin-rules

CURRENT_DIR:=$(shell dirname $(realpath $(lastword $(MAKEFILE_LIST))))
GIT_FOLDER=$(CURRENT_DIR)/.git

# Settings of the repository, from repository.toml
REPOPLONE ?= uvx --prerelease=allow repoplone
REPOSITORY_SETTINGS := $(shell $(REPOPLONE) settings dump)
# $(call setting,<jq filter>): one value of the settings
setting = $(shell echo '$(REPOSITORY_SETTINGS)' | jq -r '$(1)')
# $(call component,<component name>,<key>): one value of a component
component = $(call setting,.components[] | select(.name == "$(1)") | .$(2))

PROJECT_NAME := $(call setting,.name)

IMAGE_NAME_PREFIX := $(call setting,.container_images_prefix)
VOLTO_IMAGE_NAME := $(call component,volto,image_name)
AURORA_IMAGE_NAME := $(call component,aurora,image_name)

# Environment variables to be exported
export PLONE_VERSION := $(call component,backend,base_package_version)
export VOLTO_VERSION := $(call component,volto,volto_version)
export AURORA_VERSION := $(call component,aurora,base_package_version)

# We like colors
# From: https://coderwall.com/p/izxssa/colored-makefile-for-golang-projects
RED=`tput setaf 1`
GREEN=`tput setaf 2`
RESET=`tput sgr0`
YELLOW=`tput setaf 3`

.PHONY: all
all: install

# Add the following 'help' target to your Makefile
# And add help text after each target name starting with '\#\#'
.PHONY: help
help: ## This help message
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-30s\033[0m %s\n", $$1, $$2}'

.PHONY: debug-settings
debug-settings:  ## Debug settings
	@echo "Debug settings"
	@echo "PROJECT_NAME: $(PROJECT_NAME)"
	@echo "PLONE_VERSION: $(PLONE_VERSION)"
	@echo "VOLTO_VERSION: $(VOLTO_VERSION)"
	@echo "AURORA_VERSION: $(AURORA_VERSION)"
	@echo "IMAGE_NAME_PREFIX: $(IMAGE_NAME_PREFIX)"
	@echo "VOLTO_IMAGE_NAME: $(VOLTO_IMAGE_NAME)"
	@echo "AURORA_IMAGE_NAME: $(AURORA_IMAGE_NAME)"

###########################################
# Volto frontend (port 3000)
###########################################
.PHONY: volto-install
volto-install:  ## Install the Volto frontend
	$(MAKE) -C "./volto/" install

.PHONY: volto-build
volto-build:  ## Build the Volto frontend
	$(MAKE) -C "./volto/" build

.PHONY: volto-start
volto-start:  ## Start the Volto frontend on port 3000
	$(MAKE) -C "./volto/" start

.PHONY: volto-test
volto-test:  ## Test the Volto add-on and image-editor-core
	@echo "Test Volto"
	$(MAKE) -C "./volto/" ci-test

###########################################
# Aurora frontend (port 3100)
###########################################
.PHONY: aurora-install
aurora-install:  ## Install the Aurora frontend
	$(MAKE) -C "./aurora/" install

.PHONY: aurora-build
aurora-build:  ## Build the Aurora frontend
	$(MAKE) -C "./aurora/" build

.PHONY: aurora-start
aurora-start:  ## Start the Aurora frontend on port 3100
	$(MAKE) -C "./aurora/" start

.PHONY: aurora-test
aurora-test:  ## Test the Aurora add-on
	@echo "Test Aurora"
	$(MAKE) -C "./aurora/" ci-test

###########################################
# Backend: collective.imageeditor
###########################################
.PHONY: backend-install
backend-install:  ## Create virtualenv and install Plone with collective.imageeditor
	$(MAKE) -C "./backend/" install

.PHONY: backend-create-site
backend-create-site: ## Create a Plone site with collective.imageeditor
	$(MAKE) -C "./backend/" create-site

.PHONY: backend-start
backend-start: ## Start Plone Backend on port 8080
	$(MAKE) -C "./backend/" start

.PHONY: backend-test
backend-test:  ## Test backend codebase
	@echo "Test backend"
	$(MAKE) -C "./backend/" test

###########################################
# Environment
###########################################
.PHONY: install
install:  ## Install the backend and the frontends
	@echo "Install Backend & Frontends"
	$(MAKE) backend-install
	$(MAKE) volto-install
	$(MAKE) aurora-install

.PHONY: clean
clean:  ## Clean installation
	@echo "Clean installation"
	$(MAKE) -C "./backend/" clean
	$(MAKE) -C "./volto/" clean

###########################################
# QA
###########################################
.PHONY: format
format:  ## Format codebase
	@echo "Format the codebase"
	$(MAKE) -C "./backend/" format
	$(MAKE) -C "./volto/" format
	$(MAKE) -C "./aurora/" format

.PHONY: lint
lint:  ## Lint codebase
	@echo "Lint the codebase"
	$(MAKE) -C "./backend/" lint
	$(MAKE) -C "./volto/" lint
	$(MAKE) -C "./aurora/" lint

.PHONY: check
check:  format lint ## Lint and Format codebase

###########################################
# i18n
###########################################
.PHONY: i18n
i18n:  ## Update locales
	@echo "Update locales"
	$(MAKE) -C "./volto/" i18n
	$(MAKE) -C "./aurora/" i18n

###########################################
# Testing
###########################################
.PHONY: test
test:  backend-test volto-test aurora-test ## Test codebase

###########################################
# Container images
###########################################
.PHONY: build-images
build-images:  ## Build the container images of the frontends
	@echo "Build"
	$(MAKE) -C "./volto/" build-image
	$(MAKE) -C "./aurora/" build-image

###########################################
# Acceptance
###########################################
.PHONY: acceptance-backend-start
# Both frontends run their acceptance tests against the same acceptance
# backend, on port 55001.
acceptance-backend-start: ## Start the acceptance backend on port 55001
	@echo "Start acceptance backend"
	$(MAKE) -C "./volto/" acceptance-backend-start

.PHONY: acceptance-volto-dev-start
acceptance-volto-dev-start: ## Start the Volto frontend for acceptance tests
	@echo "Start acceptance Volto frontend"
	$(MAKE) -C "./volto/" acceptance-frontend-dev-start

.PHONY: acceptance-volto-test
acceptance-volto-test: ## Start the Volto acceptance tests (Playwright) in interactive mode
	@echo "Start Volto acceptance tests in interactive mode"
	$(MAKE) -C "./volto/" acceptance-test

.PHONY: acceptance-aurora-dev-start
acceptance-aurora-dev-start: ## Start the Aurora frontend for acceptance tests
	@echo "Start acceptance Aurora frontend"
	$(MAKE) -C "./aurora/" acceptance-frontend-dev-start

.PHONY: acceptance-aurora-test
acceptance-aurora-test: ## Start the Aurora acceptance tests (Playwright) in interactive mode
	@echo "Start Aurora acceptance tests in interactive mode"
	$(MAKE) -C "./aurora/" acceptance-test

############################################
# Storybook
############################################
# The Aurora app's Storybook shows the Volto app's as a reference: one
# Storybook for the core and both add-ons. Each builds with its own app's
# Storybook, bundler and React. See "Working on this Storybook" in its guides.
STORYBOOK_BUILD_DIR := $(CURRENT_DIR)/.storybook-build
VOLTO_STORYBOOK_PORT := 6006

.PHONY: storybook-start
storybook-start: ## Start the Storybooks of both apps, and open the Aurora app's, on port 6106, which shows the Volto app's
	@echo "$(GREEN)==> Start the Volto app's Storybook, then the Aurora app's$(RESET)"
	trap 'kill $$(jobs -p) 2> /dev/null || true' EXIT
	$(MAKE) -C "./volto/" storybook-start STORYBOOK_ARGS="--ci --no-open" > /dev/null &
	# The Aurora app's Storybook checks its reference when it starts.
	echo "Waiting for the Volto app's Storybook on port $(VOLTO_STORYBOOK_PORT)"
	timeout 900 bash -c 'until curl -sf http://localhost:$(VOLTO_STORYBOOK_PORT)/index.json > /dev/null; do sleep 3; done'
	VOLTO_STORYBOOK_URL=http://localhost:$(VOLTO_STORYBOOK_PORT) $(MAKE) -C "./aurora/" storybook-start

.PHONY: storybook-build
storybook-build: ## Build the Storybooks of both apps, composed, in .storybook-build
	@echo "$(GREEN)==> Build the Storybooks of both apps$(RESET)"
	rm -rf $(STORYBOOK_BUILD_DIR)
	VOLTO_STORYBOOK_URL=./volto $(MAKE) -C "./aurora/" storybook-build STORYBOOK_BUILD_DIR=$(STORYBOOK_BUILD_DIR)
	$(MAKE) -C "./volto/" storybook-build STORYBOOK_BUILD_DIR=$(STORYBOOK_BUILD_DIR)/volto

.PHONY: storybook-test
storybook-test: ## Test every story of both Storybooks, built in .storybook-build (render, play function, accessibility)
	$(MAKE) -C "./aurora/" storybook-test STORYBOOK_BUILD_DIR=$(STORYBOOK_BUILD_DIR)
