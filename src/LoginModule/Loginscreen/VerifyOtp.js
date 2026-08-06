import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  NativeModules,
  Platform,
  Modal,
  Pressable,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import {
  postVerifyOtp,
  resetMobileAuth,
  resetSendOtp,
  clearLoginFields,
  clearVerifyOtp
} from '../../redux/action';
import AsyncStorage from '@react-native-async-storage/async-storage';
import CookieManager from '@react-native-cookies/cookies';
import { storeSession } from '../../services/Apicall';
import DeviceInfo from 'react-native-device-info';
import messaging from '@react-native-firebase/messaging';
import FontStyles from '../../Styles/FontStyles';
import ScreenWrapper from '../../components/ScreenWrapper';
import { RH, RW } from '../../Styles/responsiveFont';

const VerifyOtpScreen = ({ navigation, route }) => {
  const dispatch = useDispatch();
  const { phone, otpMessage } = route.params || {};
  const {
    postVerifyOtpLoading,
    postVerifyOtpData,
    postVerifyOtpError,
    postVerifyOtpErrorInvalid
  } = useSelector(state => state.postVerifyOtpReducer);

  const [otp, setOtp] = useState('');
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [isOtpModalVisible, setIsOtpModalVisible] = useState(Boolean(otpMessage));
  const receivedOtp = otpMessage?.match(/\b\d{6}\b/)?.[0] || '';

  useEffect(() => {
    if (receivedOtp) {
      setOtp(receivedOtp);
      setIsOtpModalVisible(true);
    }
  }, [receivedOtp]);

  const handleUseReceivedOtp = () => {
    if (receivedOtp) {
      setOtp(receivedOtp);
    }
    setIsOtpModalVisible(false);
  };

  const startNativeLocationService = async () => {
    if (Platform.OS !== 'android') return;

    const { PreferenceModule } = NativeModules;
    if (!PreferenceModule?.setPrefs || !PreferenceModule?.startLocationService) {
      return;
    }

    const [userId, sessionId, mobileNumber, serverUrl, storedFcmToken] =
      await Promise.all([
        AsyncStorage.getItem('user_id'),
        AsyncStorage.getItem('session_id'),
        AsyncStorage.getItem('mobile_number'),
        AsyncStorage.getItem('serverUrl'),
        AsyncStorage.getItem('fcmToken'),
      ]);

    const imei = await DeviceInfo.getUniqueId();
    const fcmToken = storedFcmToken || (await messaging().getToken().catch(() => ''));

    await PreferenceModule.setPrefs({
      user_id: userId || '',
      username: phone || '',
      mobile_number: mobileNumber || phone || '',
      imei: imei || '',
      country_code: '',
      session_id: sessionId || '',
      fcmToken: fcmToken || '',
      server_url: serverUrl || '',
    });

    PreferenceModule.startLocationService();
  };

  useEffect(() => {
    if (!postVerifyOtpLoading && postVerifyOtpData?.success && postVerifyOtpData?.session_id) {
      const handleSession = async () => {
        await AsyncStorage.setItem("isLoggedIn", "true");
        await startNativeLocationService();
        Alert.alert('Welcome!', '', [
          { text: 'OK', onPress: () => navigation.replace('WelcomeScreen') },
        ]);
      };
      handleSession();
    }

    if (!postVerifyOtpLoading && (postVerifyOtpError || postVerifyOtpErrorInvalid)) {
      const attempts = otpAttempts + 1;
      setOtpAttempts(attempts);

      if (attempts >= 3) {
        Alert.alert(
          'Failed',
          'Maximum OTP attempts reached. Please login again.',
          [{ text: 'OK', onPress: () => navigation.replace('Login') }]
        );
      } else {
        Alert.alert('Invalid OTP', 'Please try again.');
        setOtp('');
      }
    }
  }, [
    postVerifyOtpLoading,
    postVerifyOtpData,
    postVerifyOtpError,
    postVerifyOtpErrorInvalid
  ]);

  const handleVerifyOtp = () => {
    if (otp.length !== 6) {
      Alert.alert('Validation', 'Please enter a 6-digit OTP');
      return;
    }
    dispatch(postVerifyOtp({ mobile: phone, otp })); 
    console.log("postVerifyOtp", postVerifyOtp)
  };

  const handleBackToLogin = () => {
    dispatch(resetMobileAuth());
    dispatch(resetSendOtp());
    dispatch(clearLoginFields());
    dispatch(clearVerifyOtp());
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  return (
    <ScreenWrapper backgroundColor="#FFFFFF" keyboardAvoiding>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.container}>
          <Text style={[styles.title,FontStyles.size22,FontStyles.poppinsBold]}>Verify OTP</Text>
          <Text style={[styles.info,FontStyles.size16,FontStyles.codarkgray,FontStyles.poppinsRegular]}>Enter the 6-digit OTP</Text>

          <TextInput
            style={[styles.otpInput,FontStyles.poppinsRegular,FontStyles.size18]}
            keyboardType="numeric"
            maxLength={6}
            value={otp}
            onChangeText={setOtp}
            placeholder="Enter OTP"
          />

          <TouchableOpacity style={[styles.verifyButton,FontStyles.bgred]} onPress={handleVerifyOtp}>
            <Text style={[styles.verifyButtonText,FontStyles.cowhite,FontStyles.size16,FontStyles.poppinsRegular]}>
              {postVerifyOtpLoading ? 'Verifying...' : 'Verify OTP'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.backButton} onPress={handleBackToLogin}>
            <Text style={[styles.backButtonText,FontStyles.cored,FontStyles.size16,FontStyles.poppinsSemiBold]}>Back to Login</Text>
          </TouchableOpacity>

          <Text style={[styles.attemptsText,FontStyles.size14,FontStyles.bglightgray,FontStyles.poppinsRegular]}>Attempts left: {3 - otpAttempts}</Text>
        </View>
      </ScrollView>

      <Modal
        transparent
        visible={isOtpModalVisible}
        animationType="slide"
        onRequestClose={() => setIsOtpModalVisible(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => setIsOtpModalVisible(false)}
        />
        <View style={styles.otpSheet}>
          <View style={styles.sheetHandle} />
          <Text style={[styles.sheetTitle, FontStyles.poppinsBold]}>
            OTP Received
          </Text>
          <Text style={[styles.sheetInfo, FontStyles.poppinsRegular]}>
            {receivedOtp ? 'Your OTP' : otpMessage}
          </Text>

          {receivedOtp ? (
            <TouchableOpacity
              style={styles.otpCodeBox}
              activeOpacity={0.85}
              onPress={handleUseReceivedOtp}
            >
            <Text style={[styles.otpCodeText, FontStyles.poppinsBold]}>
                {receivedOtp}
            </Text>

            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            style={[styles.useOtpButton, FontStyles.bgred]}
            onPress={handleUseReceivedOtp}
          >
           <Text style={[styles.useOtpButtonText, FontStyles.cowhite, FontStyles.poppinsSemiBold]}>
              Use OTP
            </Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

export default VerifyOtpScreen;

const styles = StyleSheet.create({
  scrollContent: { flexGrow: 1 },
  container: {
    flex: 1,
    paddingHorizontal: RW(20),
    paddingVertical: RH(24),
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: { marginBottom: RH(20) },
  info: {  marginBottom: RH(20), textAlign: 'center' },
  otpInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: RW(15),
    minHeight: RH(50),
    width: '86%',
    maxWidth: 420,
    textAlign: 'center',
    marginBottom: RH(20),
  },
  verifyButton: {
    paddingVertical: RH(14),
    borderRadius: 50,
    width: '86%',
    maxWidth: 420,
    marginBottom: RH(15),
  },
  verifyButtonText: { textAlign: 'center',},
  backButton: {
    borderWidth: 1,
    borderColor: '#e22727ff',
    paddingVertical: RH(14),
    borderRadius: 50,
    width: '86%',
    maxWidth: 420,
    marginBottom: RH(10),
  },
  backButtonText: {textAlign: 'center', },
  attemptsText: { marginTop: RH(10) },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  otpSheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: RW(22),
    paddingTop: RH(12),
    paddingBottom: RH(28),
    alignItems: 'center',
    elevation: 14,
  },
  sheetHandle: {
    width: 48,
    height: 5,
    borderRadius: 5,
    backgroundColor: '#d5d5d5',
    marginBottom: RH(16),
  },
  sheetTitle: {
    fontSize: 20,
    color: '#000',
    marginBottom: RH(8),
  },
  sheetInfo: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: RH(16),
  },
  otpCodeBox: {
    width: '86%',
    maxWidth: 360,
    borderWidth: 1,
    borderColor: '#e22727ff',
    borderRadius: 14,
    paddingVertical: RH(12),
    alignItems: 'center',
    marginBottom: RH(16),
    backgroundColor: '#fff5f5',
  },
  otpCodeText: {
    fontSize: 26,
    color: '#e22727ff',
    letterSpacing: 6,
  },
  useOtpButton: {
    width: '86%',
    maxWidth: 360,
    borderRadius: 50,
    paddingVertical: RH(14),
  },
  useOtpButtonText: {
    fontSize: 16,
    textAlign: 'center',
  },
});
