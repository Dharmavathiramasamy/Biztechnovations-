import React, { useEffect, useState } from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  View,
  Image,
  Alert,
  Platform,
  PermissionsAndroid,NativeModules
} from 'react-native';
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { DrawerContentScrollView} from '@react-navigation/drawer';
import { useNavigation } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import FontStyles from '../Styles/FontStyles';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDrawerStatus } from '@react-navigation/drawer';
import i18n from 'i18next';
import { useTranslation } from 'react-i18next';
import { LANGUAGE_KEY } from '../i18n';
import {resetMobileAuth, resetSendOtp, clearVerifyOtp, clearLoginFields, postcreatevisit,} from '../redux/action';

const CustomDrawerContent = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const [userId, setUserId] = useState(null);
  const [partnerId, setPartnerId] = useState(null);
  const [profileImageUri, setProfileImageUri] = useState(null);
const drawerStatus = useDrawerStatus();
const isDrawerOpen = drawerStatus === 'open';
const { PreferenceModule } = NativeModules;
  // Redux selectors
  const userData = useSelector(
    state => state.postcreatevisitReducer?.data?.userData
  );
  const partnerImageData = useSelector(
    state => state.postcreatevisitReducer?.data?.partnerImage
  );
const { t } = useTranslation();

const changeLanguage = async (lng) => {
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lng);
    await i18n.changeLanguage(lng);
  } catch (error) {
    console.log("Language Change Error", error);
  }
};
  // Load user_id from AsyncStorage
  useEffect(() => {
    const loadUserId = async () => {
      const id = await AsyncStorage.getItem('user_id');
      if (id) {
        setUserId(Number(id));
      } else {
      }
    };
    loadUserId();
  }, []);

  // Fetch user data
  useEffect(() => {
    if (!userId) return;
    dispatch(
      postcreatevisit(
        {
          jsonrpc: '2.0',
          method: 'call',
          params: {
            model: 'res.users',
            method: 'read',
            args: [[userId]],
            kwargs: { fields: ['partner_id', 'name'] },
          },
        },
        'userData'
      )
    );
  }, [userId, dispatch]);

  // Extract partnerId
  useEffect(() => {
    if (!userData?.length) return;
    const partner = userData[0]?.partner_id;
    if (Array.isArray(partner) && partner.length > 0) {
      setPartnerId(partner[0]);
    } else {
    }
  }, [userData]);

  // Fetch partner image
useEffect(() => {
  if (!partnerId || !isDrawerOpen) return;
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
}, [partnerId, isDrawerOpen]);


  // Update profile image uri
useEffect(() => {
  const base64 = partnerImageData?.[0]?.image_1920;

  if (!base64) {
    setProfileImageUri(null);
    return;
  }

  // 🛑 Odoo default SVG avatar
  if (base64.startsWith('PD94bWwg') || base64.startsWith('PHN2Zw')) {
    setProfileImageUri(null);
    return;
  }

  // ✅ Real image
  setProfileImageUri(`data:image/jpeg;base64,${base64}`);
}, [partnerImageData]);


  const username = userData?.[0]?.name || 'User';

  // ----------------- CAMERA / GALLERY HANDLING -----------------
  const options = {
    mediaType: 'photo',
    maxWidth: 500,
    maxHeight: 500,
    quality: 0.8,
    includeBase64: true,
  };

  // Request camera permission for Android
  const requestCameraPermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.CAMERA,
          {
            title: 'Camera Permission',
            message: 'App needs access to your camera to take photos',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          }
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        return false;
      }
    } else {
      return true;
    }
  };

  const handleImageResponse = response => {

  if (response.didCancel) {

    Alert.alert(
      t("cancelled"),
      t("image_selection_cancelled")
    );

  } else if (response.errorCode) {

    Alert.alert(
      t("error"),
      `${t("failed_to_pick_image")}: ${response.errorMessage}`
    );

  } else if (response.assets && response.assets.length > 0) {

    const asset = response.assets[0];

    const base64Image = asset.base64;

    const uri = `data:${asset.type};base64,${base64Image}`;

    setProfileImageUri(uri);

    // Update backend
    if (!partnerId) {

      Alert.alert(
        t("error"),
        t("no_partner_found")
      );

      return;
    }

    const payload = {
      jsonrpc: '2.0',
      method: 'call',
      params: {
        model: 'res.users',
        method: 'write',
        args: [[userId], { image_1920: base64Image }],
        kwargs: {},
      },
    };

    dispatch(
      postcreatevisit(
        payload,
        'partnerImageUpdate'
      )
    );

    Alert.alert(
      t("success"),
      t("profile_updated_successfully")
    );
  }
};


const openCamera = async () => {

  const hasPermission = await requestCameraPermission();

  if (!hasPermission) {

    Alert.alert(
      t("permission_denied"),
      t("camera_permission_required")
    );

    return;
  }

  launchCamera(options, handleImageResponse);
};


const openGallery = () => {
  launchImageLibrary(options, handleImageResponse);
};


const handleEditProfile = () => {

  Alert.alert(
    t("update_profile_picture"),
    t("choose_option"),
    [
      {
        text: t("camera"),
        onPress: () => {
          openCamera();
        }
      },
      {
        text: t("gallery"),
        onPress: () => {
          openGallery();
        }
      },
      {
        text: t("cancel"),
        style: 'cancel'
      },
    ]
  );
};
const handleLogout = async () => {

  setProfileImageUri(null);

  // STOP LOCATION SERVICE
  PreferenceModule.stopLocationService();

  // CLEAR SHARED PREFS
  await PreferenceModule.clearPrefs();

  // CLEAR STORAGE
  await AsyncStorage.multiRemove([
    'session_id',
    'user_id',
    'mobile_number',
    'username',
    'isLoggedIn',
    'serverUrl',
  ]);

  dispatch(resetMobileAuth());
  dispatch(resetSendOtp());
  dispatch(clearVerifyOtp());
  dispatch(clearLoginFields());

  navigation.reset({
    index: 0,
    routes: [{ name: 'Login' }],
  });
};
  // ----------------- RENDER -----------------
  return (
    <View style={styles.container}>
      {/* HEADER */}
      <View style={styles.upperHalf}>
        <View style={styles.imageWrapper}>
          {profileImageUri ? (
            <View style={styles.imageContainer}>
              <Image
                source={{ uri: profileImageUri }}
                style={styles.profileImage}
                              />
            </View>
          ) : (
            <View style={styles.placeholderImage}>
              <Text style={styles.placeholderText}>
                {username.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          {/* Edit Icon */}
          <TouchableOpacity
            style={styles.editIcon}
            onPress={handleEditProfile}
          >
            <Ionicons name="camera-outline" size={20} color="#000000" />
          </TouchableOpacity>
        </View>

        <View style={styles.userDataContainer}>
          <Text
            style={[
              FontStyles.poppinsSemiBold,
              FontStyles.size18,
              FontStyles.conewwhite,
            ]}
          >
            {username}
          </Text>
          {/* <Text style={[FontStyles.poppinsRegular, FontStyles.size12, {color: '#fff', marginTop: 5}]}>
            User ID: {userId || 'N/A'} | Partner ID: {partnerId || 'N/A'}
          </Text> */}
        </View>
      </View>

      {/* DRAWER ITEMS */}
      <DrawerContentScrollView style={styles.lowerHalf}>
        {/* <View style={styles.languageContainer}>

<Text style={styles.languageTitle}>
  {t("Select Language")}
</Text>
<TouchableOpacity
  style={[
    styles.languageButton,
    i18n.language === 'en' && styles.activeLanguage
  ]}
  onPress={() => changeLanguage('en')}
>
  <Text style={styles.languageText}>English</Text>
</TouchableOpacity>
<TouchableOpacity
  style={[
    styles.languageButton,
    i18n.language === 'ta' && styles.activeLanguage
  ]}
  onPress={() => changeLanguage('ta')}
>
  <Text style={styles.languageText}>தமிழ்</Text>
</TouchableOpacity>

 <TouchableOpacity
  style={[
    styles.languageButton,
    i18n.language === 'hi' && styles.activeLanguage
  ]}
  onPress={() => changeLanguage('hi')}
>
    <Text style={styles.languageText}>हिन्दी</Text>
  </TouchableOpacity>

<TouchableOpacity
  style={[
    styles.languageButton,
    i18n.language === 'kn' && styles.activeLanguage
  ]}
  onPress={() => changeLanguage('kn')}
>
    <Text style={styles.languageText}>ಕನ್ನಡ</Text>
  </TouchableOpacity>

<TouchableOpacity
  style={[
    styles.languageButton,
    i18n.language === 'ml' && styles.activeLanguage
  ]}
  onPress={() => changeLanguage('ml')}
>
    <Text style={styles.languageText}>മലയാളം</Text>
  </TouchableOpacity>

</View> */}
{/* <TouchableOpacity onPress={() => navigation.navigate('AboutUs')}>
  <Text style={[styles.drawerItem, FontStyles.poppinsRegular]}>
    {t("about_us")}
  </Text>
</TouchableOpacity> */}

        {/* <TouchableOpacity onPress={() => navigation.navigate('ContactUs')}>
          <Text style={[styles.drawerItem, FontStyles.poppinsRegular]}>
            Contact Us
          </Text>
        </TouchableOpacity> */}

<TouchableOpacity
  style={styles.logoutButton}
  onPress={handleLogout}
>
  <MaterialCommunityIcons
    name="logout-variant"
    size={22}
    color="#fff"
  />

  <Text style={[styles.logoutText, FontStyles.poppinsMedium]}>
    {t("logout")}
  </Text>
</TouchableOpacity>
      </DrawerContentScrollView>
    </View>
  );
};

export default CustomDrawerContent;

// ----------------- STYLES -----------------
const styles = StyleSheet.create({
  container: { flex: 1 },
  upperHalf: {
    height: 300,
    backgroundColor: '#F4C201',
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 20,
  },
  imageWrapper: {
    width: 120,
    height: 120,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  activeLanguage: {
  borderWidth: 2,
  borderColor: '#2196F3',
},
  imageContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#6e6e6d',
    borderRadius: 20,
    padding: 4,
    borderWidth: 1,
    borderColor: '#010000',
    zIndex: 10,
  },
  placeholderImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#6e6e6d',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#000000',
  },
  placeholderText: {
    color: "#191919",
    fontSize: 48,
    fontWeight: 'bold',
  },
  userDataContainer: {
    marginTop: 15,
    alignItems: 'center',
  },
  lowerHalf: {
    backgroundColor: '#ccc',
  },
logoutButton: {
  backgroundColor: "#000000",
  paddingVertical: 15,
  paddingHorizontal: 20,
  borderRadius: 12,
  marginHorizontal: 16,
  marginVertical: 8,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: 8, // RN 0.71+
  elevation: 3,
},

logoutText: {
  color: "#fff",
  fontSize: 16,
  fontWeight: "600",
},
});