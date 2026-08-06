import React, { useEffect, useState, } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { StatusBar, Text, TextInput } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import store from './src/redux/store';
import Navigation from './src/navigation/StackNavigation';
import messaging from '@react-native-firebase/messaging';
import notifee, { AndroidImportance } from '@notifee/react-native';
import BackgroundFetch from 'react-native-background-fetch';
import { startLocationTracking, stopLocationTracking, isLocationEnabled } from './src/LoginModule/commonutils/LocationService';
import { setFcmToken } from './src/redux/slices/fcmSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { startCallPolling, stopCallPolling } from './src/LoginModule/Calllistener/CallTracker';
import { initBackgroundCallTracking } from './src/LoginModule/Calllistener/BackgroundTask';
import initI18n from './src/i18n';

const defaultRubikFont = { fontFamily: 'Rubik-Regular' };

[Text, TextInput].forEach(Component => {
  Component.defaultProps = Component.defaultProps || {};
  Component.defaultProps.style = [
    Component.defaultProps.style,
    defaultRubikFont,
  ];
});

const AppWrapper = () => (
  <Provider store={store}>
    <SafeAreaProvider>
      <StatusBar
        translucent={false}
        backgroundColor="#FFFFFF"
        barStyle="dark-content"
      />
      <App />
    </SafeAreaProvider>
  </Provider>
)

const App = () => {
  const dispatch = useDispatch();
  const reduxLoggedIn = useSelector(state => state.postmobileauthReducer.isLoggedIn);

  const [storedLogin, setStoredLogin] = useState(null);
  useEffect(() => {
    initI18n();
  }, []);
  useEffect(() => {
    const checkLogin = async () => {
      const isLogged = await AsyncStorage.getItem("isLoggedIn");
      setStoredLogin(isLogged === "true");

    };
    checkLogin();
    
  }, []);

  useEffect(() => {
  initBackgroundCallTracking();
}, []);
useEffect(() => {
  if (storedLogin === null) return; // wait until AsyncStorage loads

  const userLogged = storedLogin === true || reduxLoggedIn === true;

  console.log("👤 login state:", userLogged);

  if (userLogged) {
    startCallPolling();
  } else {
    stopCallPolling();
  }
}, [storedLogin, reduxLoggedIn]);

  useEffect(() => {
    const userLogged = storedLogin || reduxLoggedIn;
    if (userLogged) {
      console.log("🔵 User logged in — Start Live Tracking");
      startLocationTracking(store);
    } else {
      console.log("🔴 User logged out — Stop Tracking");
      stopLocationTracking();
    }
  }, [storedLogin, reduxLoggedIn]);

  useEffect(() => {
    (async () => {
      await messaging().requestPermission();
      const token = await messaging().getToken();
      if (token) dispatch(setFcmToken(token));
    })();
  }, [dispatch]);

  // 🔥 Background Fetch
 useEffect(() => {
  BackgroundFetch.configure(
    {
      minimumFetchInterval: 1,  // 🔥 1 minute
      stopOnTerminate: false,
      startOnBoot: true,
      enableHeadless: true,
      requiredNetworkType: BackgroundFetch.NETWORK_TYPE_ANY,
    },
    async taskId => {
      console.log("⏳ Background Task Running:", taskId);

      const enabled = await isLocationEnabled();

      if (enabled) {
        // 🔥 Call API in background
        startLocationTracking(store, true); // true = background mode
      } else {
        await notifee.displayNotification({
          title: "GPS Disabled",
          body: "Turn on GPS for live tracking",
          android: { channelId: "default", importance: AndroidImportance.HIGH },
        });
      }

      BackgroundFetch.finish(taskId);
    },
    err => console.log("BackgroundFetch ERROR:", err)
  );
}, []);

useEffect(() => {
  notifee.createChannel({
    id: 'default',
    name: 'Default Channel',
  });
}, []);
  return <Navigation storedLogin={storedLogin} />;
};

export default AppWrapper;

