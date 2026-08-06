import { AppRegistry, Platform } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import BackgroundFetch from "react-native-background-fetch";
import { isLocationEnabled } from './src/LoginModule/commonutils/LocationService';
import BackgroundTask from './src/LoginModule/Calllistener/BackgroundTask';

async function createNotificationChannel() {
  if (Platform.OS === "android") {
    await notifee.createChannel({
      id: "default",
      name: "Default Channel",
      importance: AndroidImportance.HIGH,
    });
  }
}
createNotificationChannel();

messaging().setBackgroundMessageHandler(async remoteMessage => {
  console.log("📩 Background FCM:", remoteMessage);
});

const backgroundFetchHeadlessTask = async () => {
  console.log("[BackgroundFetch Headless] Running");

  const gps = await isLocationEnabled();
  if (!gps) {
    await notifee.displayNotification({
      title: "GPS Disabled",
      body: "Please enable GPS for tracking",
      android: { channelId: "default" }
    });
  }

  BackgroundFetch.finish();
};
AppRegistry.registerHeadlessTask(
  'CallBackgroundTask',
  () => BackgroundTask
);
BackgroundFetch.registerHeadlessTask(backgroundFetchHeadlessTask);
AppRegistry.registerComponent(appName, () => App);

