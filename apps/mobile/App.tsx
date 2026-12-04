import React, { useState } from 'react';
import { View, StyleSheet, Image } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { AuthProvider } from './src/state/auth.context';
import { AppNavigator } from './src/navigation/AppNavigator';
import { IntroSplash } from './src/components/IntroSplash';

/* eslint-disable @typescript-eslint/no-require-imports */
const BRAND_MARK = require('./assets/branding/campusnav-mark.png');
/* eslint-enable @typescript-eslint/no-require-imports */

// Pre-resolve static asset source immediately upon module import so Fresco / native bitmap cache is warmed
const resolvedSource = Image.resolveAssetSource(BRAND_MARK);
if (resolvedSource?.uri) {
  Image.prefetch(resolvedSource.uri).catch(() => {});
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <AuthProvider>
          <StatusBar style="light" />
          <View style={styles.rootContainer}>
            <AppNavigator />
            {showSplash && <IntroSplash onFinish={() => setShowSplash(false)} />}
          </View>
        </AuthProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
  },
});
