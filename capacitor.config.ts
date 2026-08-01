import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.vokaloop.app',
  appName: 'VokaLoop',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    allowNavigation: ['vokaloop://*'],
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#ffffff',
      showSpinner: false,
      androidScaleType: 'CENTER_CROP',
    },
    StatusBar: {
      style: 'dark',
      backgroundColor: '#ffffff',
      overlaysWebView: false,
    },
    Browser: {},
  },
};

export default config;