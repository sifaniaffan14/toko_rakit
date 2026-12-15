import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tokorakit.app',
  appName: 'TokoRakit',
  webDir: 'dist',
  server: {
    androidScheme: 'http'
  }
};

export default config;
