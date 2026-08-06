import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  Keyboard,
  PermissionsAndroid,
  NativeModules,
  Alert, ScrollView,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { postauthendication,postSendOtp, postmobileauth,resetSendOtp } from '../../redux/action';
import Geolocation from 'react-native-geolocation-service';
import { check, request, PERMISSIONS, RESULTS } from 'react-native-permissions';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { getAnalytics, logEvent } from '@react-native-firebase/analytics';
import { getApp } from '@react-native-firebase/app';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setBaseUrl } from '../../services/Apicall';
import FontStyles from '../../Styles/FontStyles';
import DeviceInfo from 'react-native-device-info';
import ScreenWrapper from '../../components/ScreenWrapper';
import { RH, RW, responsiveValue } from '../../Styles/responsiveFont';

const Login = ({ navigation }) => {
  const dispatch = useDispatch();

  const { postauthendicationLoading, postauthendicationData, postauthendicationError, postauthendicationErrorInvalid } = useSelector(state => state.postauthendicationReducer);
const { postSendOtpLoading, postSendOtpMessage, postSendOtpError } = useSelector(state => state.postSendOtpReducer);
  const { postmobileauthLoading, postmobileauthData, postmobileauthError } = useSelector(state => state.postmobileauthReducer);
  const fcmToken = useSelector(state => state.fcm.token);

  const [phone, setPhone] = useState(postauthendicationData?.username || '');
  const [mobileNumber, setMobileNumber] = useState('Balaji');
  const [password, setPassword] = useState('12345678');
  const [showPassword, setShowPassword] = useState(false);
  const [location, setLocation] = useState(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [serverUrl, setServerUrl] = useState('testsvtl.biztechnovations.com');
  const [dbName, setDbName] = useState('svtl_db');
  const [showServerSettings, setShowServerSettings] = useState(false);
  const [useOtpLogin, setUseOtpLogin] = useState(true)
  
  const app = getApp();
  const analytics = getAnalytics(app);
  logEvent(analytics, 'screen_view', {
    screen_name: 'Login',
  });

  useEffect(() => {
    if (postauthendicationLoading) return;

    const uid = postauthendicationData?.uid;
    const partner_display_name = postauthendicationData?.partner_display_name;
    const errorMsg = postauthendicationError || postauthendicationErrorInvalid;

    if (uid) {
      Alert.alert('Login successful!');
      navigation.navigate('WelcomeScreen');
    } else if (errorMsg) {
      Alert.alert('Login Failed', errorMsg);
      setPassword('');
    }
  }, [postauthendicationLoading, postauthendicationData, postauthendicationError, postauthendicationErrorInvalid]);

  useEffect(() => {
    if (mobileNumber && !phone) setPhone(mobileNumber);
  }, [mobileNumber]);

  useEffect(() => {
    const requestAllPermissions = async () => {
      try {
        const locationResult = await request(PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION);
        const simGranted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.READ_PHONE_NUMBERS,
          PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
        ]);

        const hasSimPermission =
          simGranted['android.permission.READ_PHONE_NUMBERS'] === PermissionsAndroid.RESULTS.GRANTED &&
          simGranted['android.permission.READ_PHONE_STATE'] === PermissionsAndroid.RESULTS.GRANTED;

        if (locationResult === RESULTS.GRANTED) setPermissionGranted(true);

        if (hasSimPermission) await getSimNumbers();
      } catch (err) {
        console.error('Permission flow error:', err);
      }
    };

    requestAllPermissions();
  }, []);

  const fetchLocation = () => {
    Geolocation.getCurrentPosition(
      pos => {
        console.log("Lat:", pos.coords.latitude);
        console.log("Long:", pos.coords.longitude);
        setLocation(pos.coords);
      },
      err => {
        console.warn("❌ Location error:", err.message);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 5000,
        forceRequestLocation: true,
        showLocationDialog: true,
        forceLocationManager: true,
      }
    );
  };

  useEffect(() => {
    if (permissionGranted) {
      fetchLocation();
    }
  }, [permissionGranted]);


  const getSimNumbers = async () => {
  try {
    const { SimInfo } = NativeModules;
    const numbers = await SimInfo.getSimNumbers();
    const sims = JSON.parse(numbers);

    const firstSim = sims.find(sim => sim.number && sim.number.length >= 10);

    let number = "";

    if (firstSim) {
      number = firstSim.number
        .replace(/^(\+91|91|0)/, '')
        .replace(/\D/g, '');
    }

    // ✅ Save ALWAYS (important)
    await AsyncStorage.setItem('mobile_number', number);

    // ✅ update state
    setMobileNumber(number);
    setPhone(number);

    console.log("📱 Stored SIM:", number);

  } catch (e) {
    console.error("SIM fetch error:", e);
    await AsyncStorage.setItem('mobile_number', "");
  }
};

  const handleLogin = () => {
    if (!serverUrl) {
      Alert.alert("Validation", "Please enter Server URL");
      return;
    }
    if (!dbName) {
      Alert.alert("Validation", "Please enter Database Name");
      return;
    }
    if (!phone || !password) {
      Alert.alert("Validation", "Username and password are required");
      return;
    }

    // Ensure the URL has a protocol
    let sanitizedUrl = serverUrl;
    if (!/^https?:\/\//i.test(serverUrl)) {
      sanitizedUrl = "https://" + serverUrl;
    }

    setBaseUrl(sanitizedUrl);
    setServerUrl(sanitizedUrl);

    const loginPayload = {
      serverUrl: sanitizedUrl,
      jsonrpc: '2.0',
      params: {
        db: dbName,
          login: phone.trim(),
        password: password.trim(),
        latitude: location?.latitude || 0,
        longitude: location?.longitude || 0,
      },
    };

    dispatch(postauthendication(loginPayload));
    console.log("lat", postauthendication)
        console.log("loginPayload", loginPayload)
  };

  const isLoginEnabled = phone && password;

  const sanitizeUrl = (url) => {
  if (!/^https?:\/\//i.test(url)) return "https://" + url;
  return url;
};
const handleSendOtpFlow = async () => {
  if (!phone) {
    Alert.alert("Required", "Enter phone number");
    return;
  }
 const sanitizedUrl = sanitizeUrl(serverUrl);
  setBaseUrl(sanitizedUrl);
  setServerUrl(sanitizedUrl);
  await AsyncStorage.setItem('serverUrl', sanitizedUrl);
  console.log("⏳ Checking mobile registration...");
 dispatch(postmobileauth({ mobile: phone.toString() }));
  console.log("postmobileauth.",postmobileauth);
};

useEffect(() => {
  if (postmobileauthLoading) return;
  if (!postmobileauthData && !postmobileauthError) return;

  const status = postmobileauthData?.status || postmobileauthError?.status;
  const message = postmobileauthData?.message || postmobileauthError?.message;

  if (status === "success") {
    dispatch(postSendOtp({ mobile: phone.toString() }));
  }
  if (status === "error") {
    console.log("❗ Should show alert:", message);
    Alert.alert("Mobile Not Registered", message || "Please check your number");
  }
}, [postmobileauthLoading, postmobileauthData, postmobileauthError]);

useEffect(() => {
  if (postSendOtpLoading) return;
  if (!postSendOtpMessage && !postSendOtpError) return;

  if (postSendOtpMessage) {
    navigation.navigate("VerifyOtp", { phone, otpMessage: postSendOtpMessage });
  }

  if (postSendOtpError) {
    Alert.alert("OTP Failed", postSendOtpError);
  }

  dispatch(resetSendOtp());
}, [postSendOtpLoading, postSendOtpMessage,postSendOtpError]);


  useEffect(() => {
    console.log("Loading:", postauthendicationLoading);
  console.log("Response:", postauthendicationData);
  console.log("Error:", postauthendicationError);
  console.log("Invalid Error:", postauthendicationErrorInvalid);
    if (postauthendicationLoading) return;
    const uid = postauthendicationData?.uid;
    const errorMsg = postauthendicationError || postauthendicationErrorInvalid;
    const partner_display_name = postauthendicationData?.partner_display_name;

    if (uid) {
      Alert.alert('Login successful!');
      AsyncStorage.setItem('user_id', String(uid));
      AsyncStorage.setItem('username', phone);
      AsyncStorage.setItem('serverUrl', serverUrl);
      AsyncStorage.setItem('username', partner_display_name);
      AsyncStorage.setItem('emp_name', phone);
      AsyncStorage.setItem('emp_code', String(uid));
      AsyncStorage.setItem('emp_number', mobileNumber);
      if (NativeModules?.EmployeeInfo?.setEmployeeInfo) {
        NativeModules.EmployeeInfo.setEmployeeInfo(phone, String(uid), mobileNumber);
      }

      const persistNativePrefs = async () => {
        try {
          const imei = await DeviceInfo.getUniqueId();
          const sessionId = (await AsyncStorage.getItem('session_id')) || '';
          const storedServerUrl = await AsyncStorage.getItem('serverUrl');
          const { PreferenceModule } = NativeModules;
          if (PreferenceModule?.setPrefs) {
            await PreferenceModule.setPrefs({
              user_id: String(uid),
              username: partner_display_name || phone || '',
              mobile_number: mobileNumber || '',
              imei: imei || '',
              country_code: '',
              session_id: sessionId,
              fcmToken: fcmToken || '',
              server_url: storedServerUrl || serverUrl,
            });
          }
          if (PreferenceModule?.startLocationService) {
            PreferenceModule.startLocationService();
          }
        } catch (e) {
          console.error('PreferenceModule setPrefs failed:', e);
        }
      };
      persistNativePrefs();
      setBaseUrl(serverUrl);
    }
    else if (errorMsg) {
      Alert.alert('Login Failed', errorMsg);
      setPassword('');
    }
  }, [
    postauthendicationLoading,
    postauthendicationData,
    postauthendicationError,
    postauthendicationErrorInvalid
  ]);
 return (
  <ScreenWrapper backgroundColor="#FFFFFF" keyboardAvoiding>
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
            <View style={[styles.container,FontStyles.bgfullwhite]}>
            <View style={styles.topRow}>
          <View>
                <Text style={[FontStyles.size24,FontStyles.poppinsBold]}>Login Account </Text>
                <Text style={[styles.welcomeText,FontStyles.size14,FontStyles.codarkgray,FontStyles.poppinsMedium]}>Hello, Welcome</Text>
              </View>
              <View style={[styles.avatarContainer,FontStyles.bgfullwhite]}>
                <Image source={require('../../assets/dm.png')} style={styles.avatar} />
              </View>
            </View>

            <Image source={require('../../assets/driver.png')} style={styles.centerImage} />
            {/* <TouchableOpacity
              onPress={() => setShowServerSettings(!showServerSettings)}
              style={{ alignSelf: 'flex-end', marginBottom: 10 }}
            >
              <MaterialCommunityIcons
                name="arrow-down-bold-circle"
                size={28}
                color="#444"
              />
            </TouchableOpacity> */}
            {/* {showServerSettings && (
              <>
                <Text style={[styles.label,FontStyles.poppinsMedium]}>Server URL</Text>
                <TextInput
                  style={[styles.input,FontStyles.coblack,FontStyles.size15,FontStyles.poppinsRegular]}
                  placeholder="https://yourserver.com"
                  value={serverUrl}
                  onChangeText={setServerUrl}
                />

               <Text style={[styles.label,FontStyles.poppinsMedium,]}>Database Name</Text>
                <TextInput
                  style={[styles.input,FontStyles.poppinsRegular,FontStyles.size15]}
                  placeholder="Enter database name"
                  value={dbName}
                  onChangeText={setDbName}
                />
              </>
            )} */}


            <Text style={[styles.label,FontStyles.poppinsMedium,FontStyles.size15]}>📲 Phone no</Text>
            <View style={[styles.phoneInputContainer,FontStyles.bgfullwhite,]}>
              <View style={styles.flagContainer}>
                <Image source={require('../../assets/india.png')} style={styles.flag} />
              </View>

              <View style={[styles.separator,FontStyles.bgfullwhite]} />

              <TextInput
                style={[styles.phoneInput,FontStyles.size15,FontStyles.coblack,FontStyles.poppinsRegular]}
                keyboardType="default"
                placeholder="Enter username"
                placeholderTextColor="#999"
                value={phone}
                onChangeText={setPhone}
              />
            </View>

           {!useOtpLogin && (
  <>
    <Text style={[styles.pinlabel,FontStyles.size14,FontStyles.poppinsMedium]}>Password</Text>

    <View style={[styles.phoneInputContainer, { height: 45, marginBottom: 20 }]}>
      <TextInput
        style={[FontStyles.size15,FontStyles.coblack,FontStyles.poppinsRegular,{ flex: 1}]}
        secureTextEntry={!showPassword}
        placeholder="Enter password"
        placeholderTextColor="#999"
        value={password}
        onChangeText={setPassword}
      />
      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
        <MaterialCommunityIcons
          name={showPassword ? 'eye' : 'eye-off'}
          size={20}
          color="#999"
        />
      </TouchableOpacity>
    </View>
    <TouchableOpacity
      onPress={handleLogin}
      style={[
        styles.loginButton,
        { backgroundColor: isLoginEnabled ? '#e22727ff' : '#ccc' },
      ]}
      disabled={!isLoginEnabled}
    >
      <Text style={[styles.loginButtonText,FontStyles.size16,FontStyles.poppinsSemiBold,FontStyles.cowhite]}>Submit</Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={() => setUseOtpLogin(true)} style={{ marginTop: 14 }}>
      <Text style={[FontStyles.poppinsRegular,FontStyles.cored,FontStyles.size15,{ textAlign: "center"}]}>
        Login using OTP
      </Text>
    </TouchableOpacity>
  </>
)}
    {useOtpLogin && (
        <>
          <TouchableOpacity
            onPress={handleSendOtpFlow}
            style={[
        styles.loginButton,FontStyles.bgred,
        {marginTop:"5%" },
      ]}
          >
            <Text style={[FontStyles.size17,FontStyles.cowhite,FontStyles.poppinsSemiBold,{ textAlign: "center" }]}>Send OTP ➡️</Text>
          </TouchableOpacity>

          {/* <TouchableOpacity onPress={() => setUseOtpLogin(false)} style={{ marginTop: 18 }}>
            <Text style={{ color: "red", textAlign: "center" }}>
              Login with Password
            </Text>
          </TouchableOpacity> */}
        </>
      )}
       </View>
        </ScrollView>
    </TouchableWithoutFeedback>
    </ScreenWrapper>
  );
};
export default Login;

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  container: {
    flexGrow: 1,
    paddingHorizontal: RW(20),
    paddingVertical: RH(18),
    backgroundColor: '#FFFFFF',
    justifyContent: 'flex-start',
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: responsiveValue(RH(20), RH(34), RH(42)),
    marginTop: responsiveValue(RH(8), RH(22), RH(28)),
  },
  welcomeText: {marginTop: 4 },
  avatarContainer: { backgroundColor: '#eee', borderRadius: 30, overflow: 'hidden' },
  avatar: { width: RW(40), height: RW(40) },
  centerImage: {
  width: responsiveValue(RW(320), RW(360), RW(400)),
  height: responsiveValue(RW(280), RW(360), RW(400)),
  alignSelf: 'center',
  marginVertical: responsiveValue(RH(14), RH(24), RH(32)),
  marginTop: responsiveValue(RH(10), RH(34), RH(44)),
  resizeMode: 'contain',
},
  label: { marginTop: RH(1), marginBottom: RH(6), paddingHorizontal: RW(10) },
  phoneInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 50,
    paddingHorizontal: RW(15),
    minHeight: RH(45),
    backgroundColor: '#fff',
  },
  flagContainer: { width: RW(30), height: RW(30), borderRadius: RW(15), overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  flag: { width: RW(30), height: RW(30), resizeMode: 'cover' },
  separator: { width: 1, height: '80%', backgroundColor: '#ccc', marginHorizontal: 10 },
  phoneInput: { flex: 1 },
  pinlabel: { marginTop: RH(16), paddingHorizontal: RW(10) },
  loginButton: { paddingVertical: RH(14), borderRadius: 50, marginBottom: RH(10) },
  loginButtonText: {  textAlign: 'center',  },
  input: {
    borderWidth: 1,
    borderRadius: 30,
    paddingHorizontal: RW(15),
    minHeight: RH(45),
    marginBottom: RH(15),
  },
});
