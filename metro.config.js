const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Fix for rpc-websockets and other Node.js packages that shouldn't be bundled for mobile
config.resolver.blockList = [
  // Prevent Node.js-only packages from being bundled
  /node_modules\/rpc-websockets\/.*/,
];

// Fix for packages with conditional exports
config.resolver.unstable_enablePackageExports = true;

// Optimize transformer options
config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: false,
    inlineRequires: true,
  },
});

module.exports = config;
