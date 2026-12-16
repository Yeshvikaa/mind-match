export * from 'react-native-web';
import * as RNW from 'react-native-web';

export const TurboModuleRegistry = {
  get: () => null,
  getEnforcing: () => null,
};

export function codegenNativeCommands() {
  return {};
}

export function AppContainer({ children }) {
  return children;
}

// Default export supports both `import codegenNativeComponent from 'react-native/Libraries/Utilities/codegenNativeComponent'`
// and `import ReactNative from 'react-native'`
const defaultExport = Object.assign(
  () => () => null,
  RNW,
  { TurboModuleRegistry },
);

export default defaultExport;
