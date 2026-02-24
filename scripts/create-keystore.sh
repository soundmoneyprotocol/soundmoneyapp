#!/bin/bash

###############################################################################
# SoundMoney Android Keystore Generation Script
# Generates a secure RSA 2048-bit signing key for APK signing
#
# Usage:
#   ./create-keystore.sh
#   ./create-keystore.sh [output-path] [alias] [validity-days]
#   ./create-keystore.sh ./soundmoney.keystore soundmoney 10950
#
# Important:
#   - Store the keystore file and password securely
#   - Do NOT commit keystore files to git
#   - Losing keystore means you cannot update the app
#   - Separate keystores required for different stores (Play Store vs dApp Store)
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
KEYSTORE_PATH="${1:-.}"
KEYSTORE_FILENAME="${2:-soundmoney}.keystore"
KEY_ALIAS="${3:-soundmoney}"
VALIDITY_DAYS="${4:-10950}"  # 30 years (exceeds 10 year minimum)
KEYSTORE_FILE="${KEYSTORE_PATH}/${KEYSTORE_FILENAME}"

# Information
APP_NAME="SoundMoney"
PACKAGE_NAME="com.soundmoneyprotocol.soundmoney"
PUBLISHER="SoundMoney Protocol"

echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  ${APP_NAME} Android Keystore Generator${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

# Check if keytool is available
if ! command -v keytool &> /dev/null; then
    echo -e "${RED}✗ keytool not found${NC}"
    echo "  keytool is included with Java Development Kit (JDK)"
    echo "  Install JDK or ensure JAVA_HOME is set correctly"
    exit 1
fi

echo -e "${YELLOW}Keystore Configuration:${NC}"
echo "  App Name:           ${APP_NAME}"
echo "  Package Name:       ${PACKAGE_NAME}"
echo "  Publisher:          ${PUBLISHER}"
echo "  Keystore Path:      ${KEYSTORE_FILE}"
echo "  Key Alias:          ${KEY_ALIAS}"
echo "  Validity Period:    ${VALIDITY_DAYS} days (~$(( VALIDITY_DAYS / 365 )) years)"
echo "  RSA Key Size:       2048-bit"
echo ""

# Warn about keystore security
echo -e "${YELLOW}⚠️  IMPORTANT SECURITY NOTES:${NC}"
echo "  1. Store the keystore file securely (NOT in git)"
echo "  2. Never share the password"
echo "  3. Losing the keystore means you CANNOT update the app"
echo "  4. Use DIFFERENT keystores for different stores:"
echo "     - dApp Store keystore"
echo "     - Google Play Store keystore"
echo "  5. Back up the keystore in a secure location"
echo ""

# Check if keystore already exists
if [ -f "${KEYSTORE_FILE}" ]; then
    echo -e "${RED}✗ Keystore already exists: ${KEYSTORE_FILE}${NC}"
    echo "  Use a different filename or delete the existing file"
    echo ""
    read -p "Do you want to overwrite? (y/N) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "Aborting."
        exit 1
    fi
fi

# Create keystore directory
mkdir -p "${KEYSTORE_PATH}"

echo -e "${YELLOW}Step 1: Generate RSA 2048-bit Signing Key${NC}"
echo "  Follow the prompts to create your signing key"
echo "  Keep the password secure!"
echo ""

keytool -genkey -v \
    -keystore "${KEYSTORE_FILE}" \
    -keyalg RSA \
    -keysize 2048 \
    -validity "${VALIDITY_DAYS}" \
    -alias "${KEY_ALIAS}" \
    -dname "CN=SoundMoney Protocol,OU=Engineering,O=SoundMoney,L=Internet,ST=Decentralized,C=US"

echo ""
echo -e "${GREEN}✓ Keystore created successfully!${NC}"
echo ""

echo -e "${YELLOW}Step 2: Verify Keystore${NC}"
keytool -list -v -keystore "${KEYSTORE_FILE}" -alias "${KEY_ALIAS}"

echo ""
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Keystore Setup Complete!${NC}"
echo -e "${BLUE}═══════════════════════════════════════════════════════════${NC}"
echo ""

echo -e "${YELLOW}Next Steps:${NC}"
echo "  1. Store keystore securely:"
echo "     - Do NOT commit to git"
echo "     - Add to .gitignore"
echo "     - Back up in secure location"
echo ""
echo "  2. Configure EAS Build with keystore:"
echo "     - Run: eas credentials"
echo "     - Upload keystore for Android"
echo "     - Store password securely"
echo ""
echo "  3. Build signed APK:"
echo "     - Run: ./scripts/build-signed-apk.sh dapp-store"
echo "     - Upload to Solana Mobile dApp Store"
echo ""

# Create .gitignore entry for keystore
if [ ! -f "${KEYSTORE_PATH}/.gitignore" ]; then
    echo "*.keystore" > "${KEYSTORE_PATH}/.gitignore"
    echo -e "${GREEN}✓ Added *.keystore to .gitignore${NC}"
fi

echo ""
echo -e "${YELLOW}Keystore Information:${NC}"
ls -lh "${KEYSTORE_FILE}"
echo ""
echo -e "${YELLOW}To view keystore details later:${NC}"
echo "  keytool -list -v -keystore ${KEYSTORE_FILE} -alias ${KEY_ALIAS}"
echo ""

echo -e "${GREEN}✓ Done! Your keystore is ready for use.${NC}"
