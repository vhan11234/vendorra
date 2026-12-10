import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ph.vendorra.marketplace',
  appName: 'Vendorra',
  webDir: 'www',
  android: {
    allowMixedContent: true,
    backgroundColor: '#FAFAF9'
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#EA580C'
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_icon_config_sample',
      iconColor: '#EA580C'
    }
  }
};

export default config;
