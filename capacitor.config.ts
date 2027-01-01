import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kolaywebci.masteradmin',
  appName: 'MasterProAdmin',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#f3f6fc',
  },
};

export default config;
