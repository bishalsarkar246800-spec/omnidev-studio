#!/usr/bin/env bash
set -euo pipefail

# One-command macOS Apple Silicon DMG + OTA ZIP release publisher for OmniDev Studio.
# Usage:
#   npm run release:mac -- 1.2.1
#   npm run release:mac            # uses current package.json version

NEW_VERSION="${1:-}"

if [[ -n "$NEW_VERSION" ]]; then
  NEW_VERSION="${NEW_VERSION#v}"
  npm version "$NEW_VERSION" --no-git-tag-version
  VERSION="$NEW_VERSION"
else
  VERSION="$(node -p "require('./package.json').version")"
fi

TAG="v${VERSION}"
ZIP_PATH="dist/OmniDev-Studio-${VERSION}-arm64-mac.zip"
PATCH_PATH="dist/OmniDev-Studio-${VERSION}-patch.zip"
DMG_PATH="dist/OmniDev-Studio-${VERSION}-arm64.dmg"

echo "==> Building OmniDev Studio ${TAG} (macOS arm64)..."
npm run build
./node_modules/.bin/electron-builder --mac dir --arm64 -c.electronDist=node_modules/electron/dist

echo "==> Packaging Fast-Patch ZIP (${PATCH_PATH}) & Full OTA ZIP (${ZIP_PATH})..."
rm -f "$ZIP_PATH" "$PATCH_PATH" "$DMG_PATH"
ditto -c -k --sequesterRsrc "dist/mac-arm64/OmniDev Studio.app/Contents/Resources/app.asar" "$PATCH_PATH"
ditto -c -k --sequesterRsrc --keepParent "dist/mac-arm64/OmniDev Studio.app" "$ZIP_PATH"

echo "==> Packaging macOS DMG (${DMG_PATH})..."
rm -rf dist/dmg-staging
mkdir -p dist/dmg-staging
cp -R "dist/mac-arm64/OmniDev Studio.app" dist/dmg-staging/
ln -s /Applications dist/dmg-staging/Applications
hdiutil create -volname "OmniDev Studio ${VERSION}" -srcfolder dist/dmg-staging -ov -format UDZO "$DMG_PATH"
rm -rf dist/dmg-staging

if [[ -n "$NEW_VERSION" ]]; then
  git add package.json package-lock.json 2>/dev/null || git add package.json
  git commit -m "chore(release): bump version to ${TAG}"
fi

if ! git rev-parse "$TAG" >/dev/null 2>&1; then
  git tag "$TAG"
fi

echo "==> Pushing main and tag ${TAG}..."
git push origin main "$TAG"

echo "==> Publishing GitHub Release ${TAG}..."
gh release create "$TAG" "$DMG_PATH" "$ZIP_PATH" "$PATCH_PATH" \
  --title "OmniDev Studio ${TAG} (macOS Apple Silicon)" \
  --generate-notes \
  --latest

echo "==> Done! Existing DMG users will receive ${TAG} directly inside OmniDev Studio."
