import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.jarviz.app',
  appName: 'Jarviz ai',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
