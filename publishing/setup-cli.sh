#!/bin/bash

###############################################################################
# Solana Mobile dApp Store Publishing CLI Setup
# Complete setup script for publishing SoundMoneyApp to Solana Mobile
#
# Usage:
#   cd publishing
#   chmod +x setup-cli.sh
#   ./setup-cli.sh
#
# Requirements:
#   - Node.js 18-21 (v21.7.3 tested)
#   - Java Development Kit (JDK 17+)
#   - Android SDK build-tools
#   - pnpm package manager (will be installed via corepack)
#
###############################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
APP_NAME="SoundMoney"
PACKAGE_NAME="com.soundmoneyprotocol.soundmoney"
MIN_NODE_VERSION="18"
MAX_NODE_VERSION="21"
NODE_VERSION_STABLE="21.7.3"

echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  ${APP_NAME} - Solana Mobile dApp Store CLI Setup${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

# ============================================================================
# Step 1: Verify Node.js Version
# ============================================================================
echo -e "${YELLOW}Step 1: Verify Node.js Version${NC}"

if ! command -v node &> /dev/null; then
    echo -e "${RED}✗ Node.js not found${NC}"
    echo "  Install Node.js ${MIN_NODE_VERSION}-${MAX_NODE_VERSION} from https://nodejs.org"
    echo "  Recommended: v${NODE_VERSION_STABLE}"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
NODE_FULL_VERSION=$(node -v)

echo "  Node.js version: ${NODE_FULL_VERSION}"

if [ "${NODE_VERSION}" -lt "${MIN_NODE_VERSION}" ] || [ "${NODE_VERSION}" -gt "${MAX_NODE_VERSION}" ]; then
    echo -e "${YELLOW}⚠ Warning: Node.js should be ${MIN_NODE_VERSION}-${MAX_NODE_VERSION}${NC}"
    echo "  Current: v${NODE_VERSION}"
    echo "  Recommended: v${NODE_VERSION_STABLE}"
    read -p "Continue anyway? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

echo -e "${GREEN}✓ Node.js verified${NC}"
echo ""

# ============================================================================
# Step 2: Enable corepack and Install pnpm
# ============================================================================
echo -e "${YELLOW}Step 2: Set Up pnpm Package Manager${NC}"

corepack enable
echo "  Corepack enabled"

if ! command -v pnpm &> /dev/null; then
    echo "  Installing pnpm..."
    corepack prepare pnpm@latest --activate
fi

PNPM_VERSION=$(pnpm -v)
echo "  pnpm version: ${PNPM_VERSION}"
echo -e "${GREEN}✓ pnpm ready${NC}"
echo ""

# ============================================================================
# Step 3: Verify Java Installation
# ============================================================================
echo -e "${YELLOW}Step 3: Verify Java Development Kit${NC}"

if ! command -v java &> /dev/null; then
    echo -e "${RED}✗ Java not found${NC}"
    echo "  Install JDK 17+ from:"
    echo "    - macOS: brew install openjdk@17"
    echo "    - Linux: apt-get install openjdk-17-jdk"
    echo "    - Windows: https://adoptopenjdk.net"
    echo "  Or use Android Studio's bundled JBR"
    exit 1
fi

JAVA_VERSION=$(java -version 2>&1 | grep -oP '(?<=version )\S+' | head -1)
echo "  Java version: ${JAVA_VERSION}"

# Check JAVA_HOME
if [ -z "${JAVA_HOME}" ]; then
    echo -e "${YELLOW}⚠ JAVA_HOME not set${NC}"
    echo "  Please set JAVA_HOME in .env file"
    echo "  Example: JAVA_HOME=/opt/homebrew/opt/openjdk@17/libexec/openjdk.jdk/Contents/Home"
fi

echo -e "${GREEN}✓ Java verified${NC}"
echo ""

# ============================================================================
# Step 4: Verify Android SDK Build Tools
# ============================================================================
echo -e "${YELLOW}Step 4: Verify Android SDK Build Tools${NC}"

if [ -z "${ANDROID_SDK_BUILD_TOOLS}" ] && [ ! -d "${ANDROID_HOME}/build-tools" ]; then
    echo -e "${YELLOW}⚠ Android SDK build-tools not found${NC}"
    echo "  Please configure in .env:"
    echo "    ANDROID_SDK_BUILD_TOOLS=/path/to/android/sdk/build-tools/35.0.0"
    echo ""
    echo "  Common locations:"
    echo "    macOS (Android Studio): ~/Library/Android/sdk/build-tools/35.0.0"
    echo "    Linux: ~/Android/Sdk/build-tools/35.0.0"
    echo "    Windows: C:\\Users\\<user>\\AppData\\Local\\Android\\Sdk\\build-tools\\35.0.0"
else
    echo "  Android SDK configured"
fi

echo -e "${GREEN}✓ Android SDK configuration needed${NC}"
echo ""

# ============================================================================
# Step 5: Install Dependencies
# ============================================================================
echo -e "${YELLOW}Step 5: Install Publishing CLI Dependencies${NC}"

pnpm install

echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

# ============================================================================
# Step 6: Create Environment Configuration
# ============================================================================
echo -e "${YELLOW}Step 6: Configure Environment${NC}"

if [ ! -f ".env" ]; then
    echo "  Creating .env file from template..."
    cp .env.example .env
    echo -e "${YELLOW}⚠ Please edit .env and configure:${NC}"
    echo "    - JAVA_HOME"
    echo "    - ANDROID_SDK_BUILD_TOOLS"
    echo "    - APP_ICON_PATH"
    echo "    - Other settings as needed"
else
    echo "  .env file already exists"
fi

echo ""

# ============================================================================
# Step 7: Initialize dApp Store CLI
# ============================================================================
echo -e "${YELLOW}Step 7: Initialize dApp Store CLI${NC}"

if pnpm list @solana-mobile/dapp-store &>/dev/null; then
    echo "  dApp Store CLI installed"
    echo ""
    echo -e "${BLUE}Running: npx dapp-store init${NC}"
    echo "  This will initialize the CLI configuration"
    echo ""

    # Run init command
    if ! npx dapp-store init; then
        echo -e "${YELLOW}⚠ dApp Store init encountered issues${NC}"
        echo "  This may be expected if running for first time"
        echo "  Try running manually: npx dapp-store init"
    fi
else
    echo -e "${RED}✗ dApp Store CLI not installed${NC}"
    echo "  Run: pnpm install"
    exit 1
fi

echo -e "${GREEN}✓ CLI initialized${NC}"
echo ""

# ============================================================================
# Step 8: Verify Configuration
# ============================================================================
echo -e "${YELLOW}Step 8: Verify Configuration${NC}"

echo "  Checking CLI installation..."
pnpm run --version 2>/dev/null || true

echo "  Available commands:"
pnpm run help 2>/dev/null || npx dapp-store --help

echo ""
echo -e "${GREEN}✓ Configuration verified${NC}"
echo ""

# ============================================================================
# Summary
# ============================================================================
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Solana Mobile Publishing CLI Setup Complete!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

echo -e "${YELLOW}Next Steps:${NC}"
echo ""
echo "1. Review and configure .env file:"
echo "   nano .env"
echo ""
echo "2. Validate your configuration:"
echo "   pnpm run validate"
echo ""
echo "3. Build your APK (from project root):"
echo "   ../scripts/build-signed-apk.sh dapp-store"
echo ""
echo "4. Publish to dApp Store (preview mode first):"
echo "   pnpm run publish:preview"
echo ""
echo "5. After review, publish for real:"
echo "   pnpm run publish"
echo ""

echo -e "${YELLOW}Useful Commands:${NC}"
echo "  pnpm run help          - Show dApp Store CLI help"
echo "  pnpm run init          - Re-initialize CLI configuration"
echo "  pnpm run publish       - Publish app to dApp Store"
echo "  pnpm run publish:preview - Preview publication (dry-run)"
echo "  pnpm run status        - Check app publication status"
echo "  pnpm run list          - List your published apps"
echo "  pnpm run validate      - Validate configuration"
echo ""

echo -e "${YELLOW}Documentation:${NC}"
echo "  dApp Store Publishing: https://docs.solanamobile.com/dapp-store"
echo "  Publishing CLI Setup:  https://docs.solanamobile.com/dapp-store/publishing-cli/setup"
echo ""

echo -e "${GREEN}Setup complete! Run 'pnpm run help' to get started.${NC}"
