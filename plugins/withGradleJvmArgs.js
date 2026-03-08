const { withGradleProperties } = require('@expo/config-plugins');

/**
 * Increase Gradle JVM heap for NDK C++ compilation (reanimated + worklets).
 * Default 2048m is insufficient for arm64-v8a C++ builds on EAS.
 */
const withGradleJvmArgs = (config) => {
  return withGradleProperties(config, (config) => {
    const props = config.modResults;

    // Find and replace or add the jvmargs line
    const idx = props.findIndex(
      (p) => p.type === 'property' && p.key === 'org.gradle.jvmargs'
    );
    const entry = { type: 'property', key: 'org.gradle.jvmargs', value: '-Xmx4096m -XX:MaxMetaspaceSize=512m' };
    if (idx >= 0) {
      props[idx] = entry;
    } else {
      props.push(entry);
    }

    return config;
  });
};

module.exports = withGradleJvmArgs;
