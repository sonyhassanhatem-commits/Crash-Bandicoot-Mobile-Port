import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.bandicootisland96.game',
  appName: 'Bandicoot Island 96',
  webDir: 'dist',
  backgroundColor: '#090604',
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
