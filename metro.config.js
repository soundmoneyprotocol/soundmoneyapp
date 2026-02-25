const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// Fix for rpc-websockets and other Node.js packages that shouldn't be bundled for mobile
config.resolver.blockList = [
  // Prevent Node.js-only packages from being bundled
  /node_modules\/rpc-websockets\/.*/,
];

// Fix for packages with conditional exports
config.resolver.unstable_enablePackageExports = true;

// Source extensions - don't try to bundle rpc-websockets
config.resolver.sourceExts = ['ts', 'tsx', 'js', 'jsx', 'json', 'cjs'];

// Optimize transformer options
config.transformer.getTransformOptions = async () => ({
  transform: {
    experimentalImportSupport: false,
    inlineRequires: true,
  },
});

// Apply NativeWind
module.exports = withNativeWind(config, {
  input: './src/global.css',
});
