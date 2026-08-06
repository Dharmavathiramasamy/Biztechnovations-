import BackgroundFetch from 'react-native-background-fetch';
import { startCallPolling } from './CallTracker';

export const initBackgroundCallTracking = () => {
  BackgroundFetch.configure(
    {
      minimumFetchInterval: 1, // every 1 min
      stopOnTerminate: false,
      startOnBoot: true,
      enableHeadless: true,
      requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY,
    },

    async taskId => {
      console.log("🔥 Background task triggered:", taskId);

      // 👇 THIS is the magic
      startCallPolling();

      BackgroundFetch.finish(taskId);
    },

    err => {
      console.log("❌ BackgroundFetch failed:", err);
    }
  );
};
