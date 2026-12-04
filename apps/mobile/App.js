'use strict';
var __importDefault =
  (this && this.__importDefault) ||
  function (mod) {
    return mod && mod.__esModule ? mod : { default: mod };
  };
Object.defineProperty(exports, '__esModule', { value: true });
exports.default = App;
const react_1 = __importDefault(require('react'));
const expo_status_bar_1 = require('expo-status-bar');
const react_native_1 = require('react-native');
const ErrorBoundary_js_1 = require('./src/components/ErrorBoundary.js');
const AppNavigator_js_1 = require('./src/navigation/AppNavigator.js');
function App() {
  return (
    <ErrorBoundary_js_1.ErrorBoundary>
      <react_native_1.SafeAreaView style={styles.container}>
        <expo_status_bar_1.StatusBar style="auto" />
        <AppNavigator_js_1.AppNavigator />
      </react_native_1.SafeAreaView>
    </ErrorBoundary_js_1.ErrorBoundary>
  );
}
const styles = react_native_1.StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
//# sourceMappingURL=App.js.map
