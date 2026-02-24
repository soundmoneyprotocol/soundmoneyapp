#!/bin/bash

###############################################################################
# SoundMoney Android APK Build and Signing Script
# Builds and signs APK for Solana Mobile dApp Store submission
#
# Usage:
#   ./build-signed-apk.sh [build-type] [keystore-path] [keystore-password] [key-alias]
#   ./build-signed-apk.sh dapp-store ./soundmoney.keystore "password" "soundmoney"
#   ./build-signed-apk.sh preview
#
# Build Types:
#   - dapp-store: For Solana Mobile dApp Store (APK)
#   - saga-store: For Saga Store (APK)
#   - production: For Google Play Store (AAB)
#   - preview: For testing (APK)
#
###############################################################################

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Default values
BUILD_TYPE="${1:-dapp-store}"
KEYSTORE_PATH="${2:-.}"
KEYSTORE_PASSWORD="${3:-}"
KEY_ALIAS="${4:-soundmoney}"
APP_NAME="SoundMoney"
PACKAGE_NAME="com.soundmoneyprotocol.soundmoney"
VERSION=$(grep '"version"' app.json | head -1 | sed 's/.*"version": "\(.*\)".*/\1/')
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BUILD_OUTPUT_DIR="./build/apk/${BUILD_TYPE}/${TIMESTAMP}"

echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  ${APP_NAME} Android APK Build & Sign${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}Build Configuration:${NC}"
echo "  Build Type:      ${BUILD_TYPE}"
echo "  Package Name:    ${PACKAGE_NAME}"
echo "  App Version:     ${VERSION}"
echo "  Output Dir:      ${BUILD_OUTPUT_DIR}"
echo "  Keystore Path:   ${KEYSTORE_PATH}"
echo ""

# Validate build type
case ${BUILD_TYPE} in
  dapp-store|saga-store|production|preview)
    echo -e "${GREEN}✓ Valid build type: ${BUILD_TYPE}${NC}"
    ;;
  *)
    echo -e "${RED}✗ Invalid build type: ${BUILD_TYPE}${NC}"
    echo "  Valid types: dapp-store, saga-store, production, preview"
    exit 1
    ;;
esac

# Check if Node.js and Expo CLI are installed
if ! command -v expo &> /dev/null; then
    echo -e "${RED}✗ Expo CLI not found. Install with: npm install -g expo-cli${NC}"
    exit 1
fi

# Check if EAS CLI is installed
if ! command -v eas &> /dev/null; then
    echo -e "${RED}✗ EAS CLI not found. Install with: npm install -g eas-cli${NC}"
    exit 1
fi

echo -e "${YELLOW}Step 1: Install Dependencies${NC}"
npm ci --silent
echo -e "${GREEN}✓ Dependencies installed${NC}"
echo ""

# Create output directory
mkdir -p "${BUILD_OUTPUT_DIR}"

if [ "${BUILD_TYPE}" == "production" ]; then
    # Production build for Google Play Store (AAB)
    echo -e "${YELLOW}Step 2: Building for Google Play Store (AAB)${NC}"
    eas build --platform android --profile production --wait

elif [ "${BUILD_TYPE}" == "dapp-store" ] || [ "${BUILD_TYPE}" == "saga-store" ]; then
    # Dapp Store or Saga Store build
    echo -e "${YELLOW}Step 2: Building for ${BUILD_TYPE} (APK)${NC}"
    eas build --platform android --profile "${BUILD_TYPE}" --wait --output "${BUILD_OUTPUT_DIR}"

    # Verify signing
    if command -v apksigner &> /dev/null; then
        echo -e "${YELLOW}Step 3: Verifying APK Signature${NC}"
        APK_FILE=$(find "${BUILD_OUTPUT_DIR}" -name "*.apk" | head -1)
        if [ -n "${APK_FILE}" ]; then
            echo -e "${BLUE}APK Path: ${APK_FILE}${NC}"
            apksigner verify --print-certs "${APK_FILE}"
            echo -e "${GREEN}✓ APK signature verified${NC}"
        else
            echo -e "${YELLOW}⚠ No APK file found to verify${NC}"
        fi
    else
        echo -e "${YELLOW}⚠ apksigner not found. Skipping signature verification.${NC}"
        echo "  Install Android SDK Build Tools to use apksigner"
    fi

elif [ "${BUILD_TYPE}" == "preview" ]; then
    # Preview build for local testing
    echo -e "${YELLOW}Step 2: Building for Testing (APK)${NC}"
    eas build --platform android --profile preview --wait --output "${BUILD_OUTPUT_DIR}"

    APK_FILE=$(find "${BUILD_OUTPUT_DIR}" -name "*.apk" | head -1)
    if [ -n "${APK_FILE}" ]; then
        echo -e "${BLUE}APK ready for testing: ${APK_FILE}${NC}"

        # Optional: Install on connected device
        if command -v adb &> /dev/null && adb devices | grep -q "device$"; then
            echo ""
            echo -e "${YELLOW}Step 3: Installing on Connected Device${NC}"
            adb install -r "${APK_FILE}"
            echo -e "${GREEN}✓ APK installed on device${NC}"
        fi
    fi
fi

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Build Complete!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}Build Output:${NC}"
ls -lh "${BUILD_OUTPUT_DIR}"
echo ""

case ${BUILD_TYPE} in
  dapp-store)
    echo -e "${YELLOW}Next Steps:${NC}"
    echo "  1. Upload APK to Solana Mobile dApp Store"
    echo "  2. URL: https://publish.solanamobile.com/dashboard"
    echo "  3. Package: ${PACKAGE_NAME}"
    echo "  4. Version: ${VERSION}"
    echo ""
    ;;
  saga-store)
    echo -e "${YELLOW}Next Steps:${NC}"
    echo "  1. Upload APK to Saga Store"
    echo "  2. URL: https://store.saga.so"
    echo "  3. Package: ${PACKAGE_NAME}"
    echo "  4. Version: ${VERSION}"
    echo ""
    ;;
  production)
    echo -e "${YELLOW}Next Steps:${NC}"
    echo "  1. Upload AAB to Google Play Console"
    echo "  2. URL: https://play.google.com/console"
    echo "  3. Package: ${PACKAGE_NAME}"
    echo "  4. Version: ${VERSION}"
    echo ""
    ;;
  preview)
    echo -e "${YELLOW}Next Steps:${NC}"
    echo "  1. Test the APK on a device or emulator"
    echo "  2. Check the Solana Mobile Saga device compatibility"
    echo "  3. Verify wallet integration and transaction signing"
    echo ""
    ;;
esac

echo -e "${YELLOW}Build Artifacts:${NC}"
echo "  Location: ${BUILD_OUTPUT_DIR}"
echo "  Archive:  ${BUILD_OUTPUT_DIR}/${APP_NAME}-${BUILD_TYPE}-${VERSION}-${TIMESTAMP}.tar.gz"
echo ""

# Create archive
tar -czf "${BUILD_OUTPUT_DIR}/${APP_NAME}-${BUILD_TYPE}-${VERSION}-${TIMESTAMP}.tar.gz" \
    -C "${BUILD_OUTPUT_DIR}" \
    --exclude='*.tar.gz' \
    . 2>/dev/null || true

echo -e "${GREEN}✓ Script complete!${NC}"
