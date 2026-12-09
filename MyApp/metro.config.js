const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

// The app's own code gets 'react-native' through src/app/react-native.tsx,
// which caps how far text grows with the phone's font size setting.
const RN_SHIM = path.resolve(__dirname, 'src/app/react-native.tsx');
const APP_SRC = path.resolve(__dirname, 'src') + path.sep;
const APP_ROOT_FILE = path.resolve(__dirname, 'App.tsx');

function usesShim(origin) {
  return origin !== RN_SHIM && (origin.startsWith(APP_SRC) || origin === APP_ROOT_FILE);
}

/**
 * Metro configuration
 * https://reactnative.dev/docs/metro
 *
 * @type {import('@react-native/metro-config').MetroConfig}
 */
const config = {
  resolver: {
    resolveRequest: (context, moduleName, platform) => {
      if (moduleName === 'react-native' && usesShim(context.originModulePath)) {
        return { type: 'sourceFile', filePath: RN_SHIM };
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
