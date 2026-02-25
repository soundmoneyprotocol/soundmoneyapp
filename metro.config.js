const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Create an alias to stub out rpc-websockets for mobile
// This prevents the Node.js-only package from being bundled
config.resolver.alias = {
  'rpc-websockets': path.resolve(__dirname, './metro-stubs/rpc-websockets.js'),
};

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
