import { Platform } from 'react-native';
import Geolocation from 'react-native-geolocation-service';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';

let watchId = null;

export const requestLocationPermission = async () => {
  const permission =
    Platform.OS === 'android'
      ? PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION
      : PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;

  const result = await request(permission);
  return result === RESULTS.GRANTED;
};

export const isLocationEnabled = async () => {
  const permission =
    Platform.OS === 'android'
      ? PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION
      : PERMISSIONS.IOS.LOCATION_WHEN_IN_USE;

  const result = await check(permission);
  return result === RESULTS.GRANTED;
};

export const startLocationTracking = (callback) => {
  stopLocationTracking(); 
  watchId = setInterval(() => {
    Geolocation.getCurrentPosition(
      pos => {
        const coords = pos.coords;
        console.log("Latlatitude:", coords.latitude);
        console.log("long:", coords.longitude);

        if (typeof callback === "function") {
          callback(coords);
        }
      },
      err => console.log("Location error:", err),
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 5000,
        forceLocationManager: true,
      }
    );
  }, 60000);
};

export const stopLocationTracking = () => {
  if (watchId) clearInterval(watchId);
  watchId = null;
};
