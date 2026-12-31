import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { TempAlert } from '../models/coldChain';

const ANDROID_CHANNEL_ID = 'cold-chain-alerts';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export async function initializeNotifications(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
        name: 'Cold-Chain Alerts',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 150, 250],
        lightColor: '#EF4444',
        sound: 'default',
      });
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === 'granted') {
      return true;
    }

    const requested = await Notifications.requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

export async function sendTemperatureAlertNotification(
  alert: TempAlert
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  // Only push mobile notifications for important (warning / critical) alerts.
  if (alert.severity === 'info') {
    return false;
  }

  try {
    const prefix = alert.severity === 'critical' ? 'CRITICAL' : 'WARNING';
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${prefix}: ${alert.unitName}`,
        body: `${alert.title} (${alert.tempC.toFixed(1)}°C). ${alert.message}`,
        sound: 'default',
        priority:
          alert.severity === 'critical'
            ? Notifications.AndroidNotificationPriority.MAX
            : Notifications.AndroidNotificationPriority.HIGH,
        data: {
          alertId: alert.id,
          unitId: alert.unitId,
          severity: alert.severity,
        },
        ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
      },
      trigger: null,
    });
    return true;
  } catch {
    return false;
  }
}
