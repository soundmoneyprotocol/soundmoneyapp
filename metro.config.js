const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Stub out native-only packages for web
const webStubs = {
  '@stripe/stripe-react-native': path.resolve(__dirname, './web-stubs/stripe-react-native.js'),
};

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && webStubs[moduleName]) {
    return { filePath: webStubs[moduleName], type: 'sourceFile' };
  }
  return context.resolveRequest(context, moduleName, platform);
};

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
