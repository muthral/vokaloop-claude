import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vokaloop.app',
  appName: 'VokaLoop',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    hostname: 'vokaloop.netlify.app',
  },
  plugins: {
    StatusBar: {
      style: 'dark',
      backgroundColor: '#ffffff',
    },
  },
};

export default config;