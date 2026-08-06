import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createDrawerNavigator } from '@react-navigation/drawer';
import Screens from '../Dashboardscreens/Tabscreens/Screens';
import Customers from '../Dashboardscreens/Tabscreens/TripHistory';
import Reports from '../Dashboardscreens/Tabscreens/Support';
import { View, StyleSheet, TextInput, Modal, Pressable, Image, Easing, Text, TouchableOpacity, NativeModules, Platform, Animated, View as RNView, useWindowDimensions } from 'react-native';
import CustomDrawerContent from './CustomDrawerContent';
import { useNavigation,useFocusEffect  } from '@react-navigation/native';
import FontAwesome6 from 'react-native-vector-icons/FontAwesome6';
import Entypo from 'react-native-vector-icons/Entypo';
import Foundation from 'react-native-vector-icons/Foundation';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import messaging from '@react-native-firebase/messaging';
import notifee from '@notifee/react-native';
import { useDispatch, useSelector } from 'react-redux';
import { addNotification, postcreatevisit } from "../redux/action";
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import Geolocation from 'react-native-geolocation-service';
import FontStyles from '../Styles/FontStyles';
import i18n from 'i18next';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_KEY } from '../i18n';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import { PermissionsAndroid } from 'react-native';


const Tab = createBottomTabNavigator();
const Drawer = createDrawerNavigator();
const NOTIFICATION_STORAGE_KEY = '@push_notifications';

const TabNavigation = () => {
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [isPanelVisible, setIsPanelVisible] = useState(false);
  const [isLanguagePopupVisible, setIsLanguagePopupVisible] = useState(false);
  const [pushNotifications, setPushNotifications] = useState([]);
  const [username, setUsername] = useState('');
  const [fcmToken, setFcmToken] = useState('');
  const slideAnim = useRef(new Animated.Value(250)).current;
 const watchId = useRef(null);
  const [batteryLevel, setBatteryLevel] = useState(0);
const [isCharging, setIsCharging] = useState(false);
  const { width: windowWidth } = useWindowDimensions();
  const drawerWidth = Math.min(Math.max(windowWidth * 0.68, 260), 420);
  const navigation = useNavigation();
  const dispatch = useDispatch();
  const { t } = useTranslation();
const { postcreatevisitData } = useSelector(
  state => state.postcreatevisitReducer
);

  const usernameData = useSelector(
    state => state.postcreatevisitReducer?.data?.userData
  );

  const partnerImageData = useSelector(
  state => state.postcreatevisitReducer?.data?.partnerImage
);

const userData = useSelector(
  state => state.postcreatevisitReducer?.data?.userData
);

const partnerId = userData?.[0]?.partner_id?.[0];

const getNotificationId = remoteMessage => {
  if (remoteMessage?.messageId) {
    return remoteMessage.messageId;
  }

  const title =
    remoteMessage?.notification?.title ||
    remoteMessage?.data?.title ||
    "New Notification";
  const body =
    remoteMessage?.notification?.body ||
    remoteMessage?.data?.body ||
    "";
  const sentTime = remoteMessage?.sentTime || "";
  const dataSignature = JSON.stringify(remoteMessage?.data || {});

  return `fallback:${sentTime}:${title}:${body}:${dataSignature}`;
};

const buildNotificationPayload = remoteMessage => ({
  id: getNotificationId(remoteMessage),
  title:
    remoteMessage?.notification?.title ||
    remoteMessage?.data?.title ||
    "New Notification",
  body:
    remoteMessage?.notification?.body ||
    remoteMessage?.data?.body ||
    "",
  createdAt: new Date().toISOString(),
});

const persistNotifications = useCallback(async (list) => {
  try {
    await AsyncStorage.setItem(
      NOTIFICATION_STORAGE_KEY,
      JSON.stringify(list)
    );
  } catch (error) {
    console.warn("Failed to persist notifications", error);
  }
}, []);

const upsertNotification = useCallback((notification) => {
  setPushNotifications(prev => {
    const deduped = prev.filter(item => item.id !== notification.id);
    const next = [notification, ...deduped];
    persistNotifications(next);
    return next;
  });
}, [persistNotifications]);

const getBatteryIcon = () => {
  if (batteryLevel >= 90) return "battery";
  if (batteryLevel >= 80) return "battery-80";
  if (batteryLevel >= 70) return "battery-70";
  if (batteryLevel >= 60) return "battery-60";
  if (batteryLevel >= 50) return "battery-50";
  if (batteryLevel >= 40) return "battery-40";
  if (batteryLevel >= 30) return "battery-30";
  if (batteryLevel >= 20) return "battery-20";

  return "battery-alert";
};

const base64 = partnerImageData?.[0]?.image_1920;



const profileImageUri =
  base64 && !base64.startsWith('PD94bWwg') && !base64.startsWith('PHN2Zw')
    ? `data:image/jpeg;base64,${base64}`
    : null;

  useEffect(() => {
  const getBattery = async () => {
    const level = await DeviceInfo.getBatteryLevel(); // 0 to 1
    const charging = await DeviceInfo.isBatteryCharging();

    setBatteryLevel(Math.round(level * 100));
    setIsCharging(charging);
  };

  getBattery();

  const interval = setInterval(getBattery, 30000); // update every 30 sec
  return () => clearInterval(interval);
}, []); 
useEffect(() => {
  if (usernameData?.length > 0) {
    const name = usernameData[0].name;

    // 1ï¸âƒ£ Update UI
    setUsername(name);

    // 2ï¸âƒ£ Save for JS usage
    AsyncStorage.setItem('username', name);

    // 3ï¸âƒ£ Send to Kotlin âœ…
    if (Platform.OS === 'android' && NativeModules.PreferenceModule) {
      NativeModules.PreferenceModule.setPrefs({
        username: name,
      });
    }

    console.log('Username synced to native:', name);
  }
}, [usernameData]);


useEffect(() => {
    const fetchFcmToken = async () => {
      try {
        const token = await messaging().getToken();
        setFcmToken(token);
        await AsyncStorage.setItem('fcmToken', token);
      } catch (err) {
      }
    };
    const fetchIMEI = async () => {
      try {
        const imei = await DeviceInfo.getUniqueId();
      } catch (err) {
      }
    };
    fetchFcmToken();
    fetchIMEI();
  }, []);

 useFocusEffect(
  React.useCallback(() => {
    if (!partnerId) return;
    dispatch(
      postcreatevisit(
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            model: 'res.partner',
            method: 'read',
            args: [[partnerId]],
            kwargs: { fields: ['image_1920'] },
          },
        },
        'partnerImage'
      )
    );
  }, [partnerId])
);


  const firstLetter = username
  ? username.charAt(0).toUpperCase()
  : '';

  const PANEL_WIDTH = 250;
  let deviceImei = '';
 
  useEffect(() => {
  const fetchIMEI = async () => {
    deviceImei = await DeviceInfo.getUniqueId();
  };
  fetchIMEI();
}, []);

  const now = new Date();
  const hours = now.getHours();
  const currentLang = i18n.language?.slice(0, 2) || 'en';
  const greetingByLanguage = {
   en: {
  morning: 'Good Morning',
  afternoon: 'Good Afternoon',
  evening: 'Good Evening',
},

ta: {
  morning: 'காலை வணக்கம்',
  afternoon: 'மதிய வணக்கம்',
  evening: 'மாலை வணக்கம்',
},

hi: {
  morning: 'सुप्रभात',
  afternoon: 'शुभ दोपहर',
  evening: 'शुभ संध्या',
},

kn: {
  morning: 'ಶುಭೋದಯ',
  afternoon: 'ಶುಭ ಮಧ್ಯಾಹ್ನ',
  evening: 'ಶುಭ ಸಂಜೆ',
},

ml: {
  morning: 'സുപ്രഭാതം',
  afternoon: 'ശുഭ ഉച്ചകാൽ',
  evening: 'ശുഭ സായാഹ്നം',
},
  };
  const greetingText =
    hours < 12
      ? (greetingByLanguage[currentLang] || greetingByLanguage.en).morning
      : hours < 17
      ? (greetingByLanguage[currentLang] || greetingByLanguage.en).afternoon
      : (greetingByLanguage[currentLang] || greetingByLanguage.en).evening;
  const formattedDate = now.toLocaleDateString('en-GB');

  useEffect(() => {
    const hydrateNotifications = async () => {
      try {
        const raw = await AsyncStorage.getItem(NOTIFICATION_STORAGE_KEY);
        const stored = raw ? JSON.parse(raw) : [];
        if (Array.isArray(stored)) {
          setPushNotifications(stored);
        }
      } catch (error) {
        console.warn("Failed to load notifications", error);
      }
    };

    hydrateNotifications();
  }, []);

  /** Load AsyncStorage values */
  useEffect(() => {
    messaging().getToken().then(token => {
      setFcmToken(token);
    });
  }, []);
 
  /** Background location tracking */
console.log("LOCATION TRACKING STARTED");
const checkPermission = async () => {
  const granted = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
  );

  console.log("Permission Granted:", granted);
};

useEffect(() => {
  checkPermission();
}, []);
const startLocationTracking = () => {
  console.log("LOCATION INTERVAL STARTED");

  stopLocationTracking();

  watchId.current = setInterval(() => {
    console.log("⏰ Timer Triggered");

    Geolocation.getCurrentPosition(
      async (pos) => {
        console.log("📍 LOCATION SUCCESS");
        console.log("Latitude:", pos.coords.latitude);
        console.log("Longitude:", pos.coords.longitude);        
       console.log("batterlevelll", batteryLevel)
        await sendLocationToServer(pos.coords);

        console.log("✅ sendLocationToServer called");
      },
      (err) => {
        console.log("Code:", err.code);
  console.log("Message:", err.message);
  console.log("Full Error:", JSON.stringify(err));
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 5000,
        forceLocationManager:true,
      }
    );
  }, 60000);
};

const stopLocationTracking = () => {
  if (watchId.current) {
    clearInterval(watchId.current);
    watchId.current = null;
  }
};
  const sendLocationToServer = async (coords) => {
    const user_id = await AsyncStorage.getItem('user_id');
    const simNumber = await AsyncStorage.getItem("mobile_number");
    const token = fcmToken || (await AsyncStorage.getItem('fcmToken')) || '';
    const imei = deviceImei || (await DeviceInfo.getUniqueId()) || '';
    const body = {
      jsonrpc: '2.0',
      method: 'call',
      params: {
        model: 'user.location.tracking',
        method: 'create',
        args: [{
          user_id: Number(user_id),
          latitude: String(coords.latitude),
          longitude: String(coords.longitude),
          battery_percentage: batteryLevel, 
          track_datetime: new Date().toISOString().slice(0, 19).replace('T', ' '),
          mobile_fcm_device_token: token || '',
          mobile_number: simNumber || '',
          mobile_imenumber: imei || "",      
         }],
        kwargs: {},
        context: {},
      },
      id: Date.now(),
    };
    console.log("LOCATION API BODY", JSON.stringify(body, null, 2));
    dispatch(postcreatevisit(body));
    console.log("LOCATION API DISPATCHED");
  };

   // Fetch username from API
const fetchUsername = async () => {
  const user_id = await AsyncStorage.getItem('user_id');

  const body = {
    jsonrpc: "2.0",
    method: "call",
    params: {
      model: "res.users",
      method: "search_read",
      args: [[["id", "=", Number(user_id)]]],
      kwargs: { fields: ["name"] },
    },
    id: Date.now(),
  };
  dispatch(postcreatevisit(body, "fetchUsername"));
};

useEffect(() => {
  fetchUsername();
}, []);

useEffect(() => {
  const timer = setInterval(() => {
    startLocationTracking();
  }, 600000);

  return () => clearInterval(timer);
}, []);

useEffect(() => {
  startLocationTracking();

  return () => {
    stopLocationTracking();
  };
}, []);

  const tabIcons = {
    Screens: { lib: Foundation, active: 'home', inactive: 'home', size: 29 },
    Customers: { lib: FontAwesome6, active: 'truck-fast', inactive: 'truck-fast', size: 24 },
    Modal: { lib: Entypo, active: 'plus', inactive: 'plus', size: 10 },
    // Orders: { lib: FontAwesome6, active: 'folder-minus', inactive: 'folder-minus', size: 23 },
    Reports: { lib: FontAwesome6, active: 'headset', inactive: 'headset', size: 26 },
  };



  useEffect(() => {
    if (isPanelVisible) {
      slideAnim.setValue(PANEL_WIDTH);
      setTimeout(() => {
        setIsModalVisible(true);

        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 400,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }).start();
      }, 0);

    } else {
      Animated.timing(slideAnim, {
        toValue: PANEL_WIDTH,
        duration: 400,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }).start(() => {
        setIsModalVisible(false);
      });
    }
  }, [isPanelVisible]);

useEffect(() => {
  const unsubscribe = messaging().onMessage(async remoteMessage => {
    const newNotification = buildNotificationPayload(remoteMessage);
    dispatch(addNotification(newNotification));
    upsertNotification(newNotification);

    await notifee.displayNotification({
      id: newNotification.id,
      title: newNotification.title,
      body: newNotification.body,
      android: {
        channelId: 'default',
        pressAction: { id: 'default' },
      },
    });
  });

  return unsubscribe;
}, [dispatch, upsertNotification]);

useEffect(() => {
  const unsubscribeOpen = messaging().onNotificationOpenedApp(remoteMessage => {
    if (!remoteMessage) return;
    const openedNotification = buildNotificationPayload(remoteMessage);
    dispatch(addNotification(openedNotification));
    upsertNotification(openedNotification);
  });

  messaging().getInitialNotification().then(remoteMessage => {
    if (!remoteMessage) return;
    const initialNotification = buildNotificationPayload(remoteMessage);
    dispatch(addNotification(initialNotification));
    upsertNotification(initialNotification);
  });

  return unsubscribeOpen;
}, [dispatch, upsertNotification]);
const handleNotificationClick = (item) => {
  setIsPanelVisible(false);

  if (item.title.includes("Reports")) {
    navigation.navigate("Reports");
  }
  else if (item.title.includes("Reports")) {
    navigation.navigate("Reports");
  }
  else {
    navigation.navigate("Reports");
  }

 setPushNotifications(prev => {
  const next = prev.filter(notif => notif.id !== item.id);
  persistNotifications(next);
  return next;
});
};

const changeLanguage = async (lng) => {
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lng);
    await i18n.changeLanguage(lng);
    setIsLanguagePopupVisible(false);
  } catch (error) {
    console.log("Language Change Error", error);
  }
};

const languageOptions = [
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'Tamil' },
  { code: 'hi', label: 'Hindi' },
  { code: 'kn', label: 'Kannada' },
  { code: 'ml', label: 'Malayalam' },
];

const selectedLanguageLabel =
  languageOptions.find(item => i18n.language?.startsWith(item.code))?.label || 'English';
const batteryFillColor = isCharging ? '#009938' : batteryLevel <= 20 ? '#ef4444' : '#2196F3';
const batteryFillWidth = Math.round((batteryLevel / 100) * 28);
  return (
       <SafeAreaView style={styles.safeArea}>
          <StatusBar
            barStyle="light-content"
            translucent={false}
          />
    <>
      <Drawer.Navigator
        drawerContent={props => <CustomDrawerContent {...props} />}
         drawerPosition="right"
        screenOptions={{
          drawerStyle: {
            backgroundColor: "#FFFFFF", width: drawerWidth, height: "92%", marginTop: 12, borderTopRightRadius: 15,
            borderBottomRightRadius: 15, borderTopLeftRadius: 15, borderBottomLeftRadius: 15,
            overflow: 'hidden',
          },
      
          headerTintColor: '#ffffff',
        }}
      >
<Drawer.Screen
  name=" "
  options={({ navigation }) => ({
    headerShown: true,
    header: () => (
      <View style={styles.customHeader}>
        <View style={styles.headerTopBanner}>
          <View style={styles.headerCurve} />
          <View style={styles.headerContent}>
            <View style={styles.headerLeftSection}>
              <Text
                style={[
                  FontStyles.coblack,
                  FontStyles.size18,
                  FontStyles.poppinsExtraBold,
                  FontStyles.weight600,
                  { fontSize: 21 },
                ]}
              >
                {username || 'No Username'}
              </Text>

              <Text
                style={[
                  FontStyles.coblack,
                  FontStyles.size12,
                  FontStyles.poppinsBold,
                  styles.greetingText,
                ]}
              >
                {greetingText}
              </Text>

              <Text
                style={[
                  FontStyles.coblack,
                  FontStyles.size9,
                  FontStyles.poppinsMedium,
                  styles.dateText,
                ]}
              >
                {formattedDate}
              </Text>

              <View style={styles.batteryRow}>
                <View style={styles.batteryIconShell}>
                  <View style={styles.batteryIconBody}>
                    <View
                      style={[
                        styles.batteryLevelFill,
                        { width: batteryFillWidth, backgroundColor: batteryFillColor },
                      ]}
                    />
                  </View>
                  <View style={styles.batteryTerminal} />
                </View>

                {isCharging && (
                  <MaterialCommunityIcons
                    name="lightning-bolt"
                    size={22}
                    color="#fff"
                    style={styles.chargingIcon}
                  />
                )}

                <Text style={styles.batteryPercentText}>
                  {batteryLevel}%
                </Text>
              </View>
            </View>

            <View style={styles.headerRightSection}>
              <View style={styles.headerRightTopRow}>
                <TouchableOpacity
                  style={styles.notificationButton}
                  onPress={() => setIsPanelVisible(true)}
                >
                  <MaterialIcons
                    name="notifications-none"
                    size={28}
                    color="#050505"
                  />

                  {pushNotifications.length > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>
                        {pushNotifications.length}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>

                <TouchableOpacity onPress={() => navigation.toggleDrawer()}>
                  {profileImageUri ? (
                    <Image
                      source={{ uri: profileImageUri }}
                      style={styles.profileImage}
                    />
                  ) : (
                    <View style={styles.circleAvatar}>
                      <Text style={styles.avatarLetter}>
                        {firstLetter}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                style={styles.languageTrigger}
                onPress={() => setIsLanguagePopupVisible(true)}
              >
                <Text style={styles.languageTriggerText}>{selectedLanguageLabel}</Text>
                <Entypo name="chevron-down" size={16} color="#ffffff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    ),
  })}
>
         {() => (
            <>
              <Tab.Navigator
                screenOptions={({ route }) => ({
                  tabBarIcon: ({ focused, color, size }) => {
                    const IconLib = tabIcons[route.name].lib;
                    const iconName = focused
                      ? tabIcons[route.name].active              
                      : tabIcons[route.name].inactive;
                    const iconSize = tabIcons[route.name].size;            
                    return <IconLib name={iconName} size={iconSize} color={color} />;
                  },
                  tabBarActiveTintColor: '#F4C201',
                  tabBarInactiveTintColor: '#747171',
                  tabBarStyle: {
                    backgroundColor: '#FFFFFF',
                    borderTopWidth: 0,
                    elevation: 0,
                    shadowOpacity: 0,
                    width: "100%",
                    alignSelf: "center",
                    borderRadius: 10,
                    marginTop: 0,
                  },
                  tabBarLabelStyle: {
                      ...FontStyles.codarkgray,
  ...FontStyles.poppinsMedium,
  ...FontStyles.size10,
                   },
                })}
              >
                <Tab.Screen
                  name="Screens"
                  component={Screens}
                  options={{ headerShown: false, tabBarLabel: '' }}
                />
                {/* <Tab.Screen
                  name="Customers"
                  component={Customers}
                  options={{ headerShown: false, tabBarLabel: 'Trip History' }}
                /> */}
                 {/* <Tab.Screen
                  name="Orders"
                  component={Orders}
                  options={{ headerShown: false, tabBarLabel: 'Orders' }}
                /> */}
                {/* <Tab.Screen
                  name="Reports"
                  component={Reports}
                  options={{ headerShown: false, tabBarLabel: 'Support' }}
                /> */}
              </Tab.Navigator>
            </>
          )}
        </Drawer.Screen>
      </Drawer.Navigator>
      <Modal transparent visible={isModalVisible} animationType="none">
        <Pressable style={styles.overlay} onPress={() => setIsPanelVisible(false)} />
        <Animated.View
          style={[
            styles.notificationPanel,
            { transform: [{ translateX: slideAnim }] },
          ]}
        >
          <Text style={[styles.panelTitle,FontStyles.coblack,FontStyles.size16,FontStyles.poppinsMedium,]}>Notifications</Text>

       {pushNotifications.length === 0 ? (
  <Text style={[FontStyles.codarkgray,FontStyles.poppinsMedium,{ textAlign: "center", marginTop: 10 }]}>
    No notifications yet
  </Text>
) :pushNotifications.map(item => (
  <TouchableOpacity
    key={item.id}
    style={styles.notificationItem}
    onPress={() => handleNotificationClick(item)}
  >
    <Text style={[FontStyles.codarkgray,FontStyles.poppinsMedium,FontStyles.size14]}>ðŸ”” {item.title}</Text>

    {item.body ? (
              <Text style={[FontStyles.codarkgray,FontStyles.size12,{ marginTop: 2 }]}>

        {item.body}
      </Text>
    ) : null}
  </TouchableOpacity>
)
)}

          <TouchableOpacity
            style={styles.closePanelBtn}
            onPress={() => setIsPanelVisible(false)}
          >
            <Text style={[FontStyles.cowhite,FontStyles.poppinsBold]}>Close</Text>
          </TouchableOpacity>
        </Animated.View>
      </Modal>
      <Modal transparent visible={isLanguagePopupVisible} animationType="fade">
        <Pressable
          style={styles.overlay}
          onPress={() => setIsLanguagePopupVisible(false)}
        />
        <View style={styles.languagePopup}>
          <Text style={styles.languagePopupTitle}>{t("Select Language")}</Text>
          {languageOptions.map(item => (
            <TouchableOpacity
              key={item.code}
              style={[
                styles.languageDropdownItem,
                i18n.language === item.code && styles.languageDropdownItemActive,
              ]}
              onPress={() => changeLanguage(item.code)}
            >
              <Text style={styles.languageDropdownItemText}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </Modal>

    </>
    </SafeAreaView>
  );
};

export default TabNavigation;
const styles = StyleSheet.create({
  safeArea: {
    flex: 1,

  },
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    width: '80%',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    paddingVertical: 25,
    paddingHorizontal: 20,
    alignItems: 'center',
    elevation: 5,
  },
  circleAvatar: {
    width: 40,
    height: 40,
    borderRadius: 40 / 2,
    backgroundColor: '#0b0b0a',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 0,
  },
  avatarLetter: {
    color: '#ffffff',
     lineHeight: 40,
     fontWeight:700,
  textAlign: 'center',
  },
  
  greeting: {
    marginLeft:5
  },
  greetingValue: {
    marginVertical:2,
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  notificationPanel: {
    position: "absolute",
    top: 55,
    right: 10,
    width: 250,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 15,
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 5,
  },
  panelTitle: {
    marginBottom: 15,
  },
  notificationItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },
  closePanelBtn: {
    marginTop: 20,
    backgroundColor: "#2196F3",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '70%',
    marginBottom: 15,
  },
  customHeader: {
  backgroundColor: '#f6f8fc',
  justifyContent: 'flex-start',
  paddingTop: 0,
  paddingBottom: 0,
  borderBottomLeftRadius: 16,
  borderBottomRightRadius: 16,
  overflow: 'hidden',
},
headerTopBanner: {
  backgroundColor: '#F4C201',
  borderBottomLeftRadius: 18,
  borderBottomRightRadius: 18,
  paddingTop: 10,
  paddingBottom: 12,
  overflow: 'visible',
},

headerContent: {
  flexDirection: 'row',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  paddingLeft: 16,
  paddingRight: 20,
  paddingBottom: 8,
},
headerLeftSection: {
  flex: 1,
  minWidth: 0,
  paddingRight: 6,
  alignItems: 'flex-start',
  justifyContent: 'center',
  maxWidth: '68%',
},
greetingText: {
  fontSize: 15,
  lineHeight: 20,
  textAlign: 'left',
},
dateText: {
  fontSize: 12,
  lineHeight: 20,
  textAlign: 'left',
},
headerRightSection: {
  minWidth: 132,
  alignItems: 'flex-end',
  gap: 6,
  justifyContent: 'flex-start',
  marginRight: 2,
},
headerRightTopRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: 10,
},
languageTrigger: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#000000',
  borderRadius: 13,
  paddingVertical: 5,
  paddingHorizontal: 10,
  gap: 4,
  marginTop: 8,
},
languageTriggerText: {
  color: '#ffffff',
  fontSize: 13,
  fontWeight: '600',
},
batteryRow: {
  flexDirection: 'row',
  alignItems: 'center',
  marginTop: 8,
  flexWrap: 'nowrap',
},
batteryIconShell: {
  flexDirection: 'row',
  alignItems: 'center',
},
batteryIconBody: {
  width: 40,
  height: 25,
  borderWidth: 2,
  borderColor: '#fff',
  borderRadius: 5,
  backgroundColor: '#fff',
  justifyContent: 'center',
  paddingHorizontal: 2,
},
batteryLevelFill: {
  height: 19,
  borderRadius: 2,
},
batteryTerminal: {
  width: 3,
  height: 8,
  borderRadius: 2,
  backgroundColor: '#fff',
  marginLeft: 2,
},
chargingIcon: {
  marginLeft: 5,
},
batteryPercentText: {
  color: '#070707',
  fontSize: 17,
  marginLeft: 4,
  ...FontStyles.weight600,
},
languagePopup: {
  position: 'absolute',
  top: 86,
  right: 20,
  width: 150,
  backgroundColor: '#fff',
  borderRadius: 10,
  borderWidth: 1,
  borderColor: '#cfd8dc',
  paddingVertical: 6,
  elevation: 12,
  shadowColor: '#000',
  shadowOpacity: 0.12,
  shadowOffset: { width: 0, height: 4 },
  shadowRadius: 6,
  zIndex: 999,
},
languagePopupTitle: {
  color: '#1f4e78',
  fontSize: 11,
  marginBottom: 4,
  paddingHorizontal: 10,
},
languageTitle: {
  color: '#fff',
  fontSize: 11,
  marginBottom: 6,
},
languageDropdownItem: {
  paddingVertical: 8,
  paddingHorizontal: 10,
},
languageDropdownItemActive: {
  backgroundColor: '#e8f1fb',
},
languageDropdownItemText: {
  color: '#1f4e78',
  fontSize: 12,
},

/* ðŸ”¥ BIG CURVE DESIGN */
headerCurve: {
  position: 'absolute',
  width: 350,
  height: 350,
  backgroundColor: '#ffffff20',
  borderRadius: 175,
  top: -220,
  right: -150,
},

profileImage: {
  width: 40,
  height: 40,
  borderRadius: 20,
},
  card: {
    flex: 1,
    backgroundColor: '#f3ecff',
    borderRadius: 12,
    paddingVertical: 20,
    marginHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#d7c6e7ff',
    elevation: 2,
  },
  cardText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#7630be',
    textAlign: 'center',
  },
  closeButton: {
    backgroundColor: '#7630be',
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 8,
    marginTop: 10,
  },
  closeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },
  headerRightWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
    gap: 10,
  },
  notificationButton: {
    position: 'relative',
    padding: 5,
    marginTop: 0,
  },
  badge: {
    position: 'absolute',
    right: 2,
    top: 2,
    backgroundColor: 'red',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
});
