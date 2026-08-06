import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Easing,
  Image,
  Linking,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import ScreenWrapper from "../../components/ScreenWrapper";
import { useTranslation } from "react-i18next";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import Feather from "react-native-vector-icons/Feather";
import Ionicons from "react-native-vector-icons/Ionicons";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";

const C = {
  bg: "#F4F7FC",
  surface: "#FFFFFF",
  surfaceSoft: "#F8FAFF",
  primary: "#7C3AED",
  primaryDark: "#5B21B6",
  primarySoft: "#F2EAFE",
  text: "#0F172A",
  subtext: "#64748B",
  border: "#E2E8F0",
  white: "#FFFFFF",
  dangerSoft: "#FDECEC",
  danger: "#DC2626",
  success: "#16A34A",
};

const TyreRequestScreen = () => {
  const navigation = useNavigation();
  const { t } = useTranslation();

  const [vehicleNumber, setVehicleNumber] = useState("");
  const [driverName, setDriverName] = useState("");
  const [currentLocation, setCurrentLocation] = useState("");
  const [tyrePosition, setTyrePosition] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [tyrePhoto, setTyrePhoto] = useState(null);

  const callPulse = useRef(new Animated.Value(1)).current;
  const callRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(callPulse, { toValue: 1.08, duration: 900, useNativeDriver: true }),
        Animated.timing(callPulse, { toValue: 1, duration: 900, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(callRotate, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(callRotate, { toValue: -1, duration: 90, useNativeDriver: true }),
        Animated.timing(callRotate, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.timing(callRotate, { toValue: 0, duration: 90, useNativeDriver: true }),
        Animated.delay(1200),
      ])
    ).start();
  }, [callPulse, callRotate]);

  const callShake = callRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-16deg", "0deg", "16deg"],
  });

  const imagePickerOptions = {
    mediaType: "photo",
    maxWidth: 900,
    maxHeight: 900,
    quality: 0.8,
    saveToPhotos: false,
  };

  const requestCameraPermission = async () => {
    if (Platform.OS !== "android") return true;

    try {
      const granted = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
        title: t("camera_permission_title"),
        message: t("camera_permission_message"),
        buttonNeutral: t("ask_me_later"),
        buttonNegative: t("cancel"),
        buttonPositive: t("ok"),
      });

      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch (error) {
      return false;
    }
  };

  const handleImageResponse = (response) => {
    if (response?.didCancel) return;

    if (response?.errorCode) {
      Alert.alert(t("upload_failed"), response.errorMessage || t("unable_to_open_camera"));
      return;
    }

    const asset = response?.assets?.[0];
    const imageUri = asset?.uri || asset?.path;

    if (imageUri) {
      setTyrePhoto(imageUri.startsWith("file://") || imageUri.startsWith("content://") ? imageUri : `file://${imageUri}`);
    }
  };

  const openCamera = async () => {
    const hasPermission = await requestCameraPermission();

    if (!hasPermission) {
      Alert.alert(t("permission_denied"), t("camera_permission_required"));
      return;
    }

    launchCamera(imagePickerOptions, handleImageResponse);
  };

  const openGallery = () => {
    launchImageLibrary(imagePickerOptions, handleImageResponse);
  };

  const handleUploadOptions = () => {
    Alert.alert(t("upload_tyre_photo"), t("choose_image_source"), [
      { text: t("camera"), onPress: openCamera },
      { text: t("gallery"), onPress: openGallery },
      { text: t("cancel"), style: "cancel" },
    ]);
  };

  const handleCall = async () => {
    try {
      await Linking.openURL("tel:+919090909090");
    } catch (error) {
      Alert.alert(t("call_failed"), t("unable_to_open_dialer"));
    }
  };

  const handleSubmit = () => {
    if (
      !vehicleNumber.trim() ||
      !driverName.trim() ||
      !currentLocation.trim() ||
      !tyrePosition.trim() ||
      !issueDescription.trim() ||
      !tyrePhoto
    ) {
      Alert.alert(t("required"), t("please_fill_all_fields"));
      return;
    }

    Alert.alert(t("tyre_request_success_title"), t("tyre_request_sent"));
    navigation.goBack();
  };

  return (
    <ScreenWrapper
      backgroundColor={C.bg}
      statusBarColor={C.primaryDark}
      barStyle="light-content"
    >
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Ionicons name="arrow-back" size={22} color={C.white} />
          </TouchableOpacity>

          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>{t("tyre_request_title")}</Text>
            <Text style={styles.headerSub}>{t("tyre_request_subtitle")}</Text>
          </View>

          <TouchableOpacity activeOpacity={0.9} onPress={handleCall}>
            <Animated.View style={[styles.headerCallButton, { transform: [{ scale: callPulse }] }]}>
              <View style={styles.headerCallGlow} />
              <Animated.View style={{ transform: [{ rotate: callShake }] }}>
                <Ionicons name="call" size={22} color={C.success} />
              </Animated.View>
            </Animated.View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <View style={styles.heroIconWrap}>
            <MaterialIcons name="car-tire-alert" size={28} color={C.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.heroTitle}>{t("tyre_request_banner_title")}</Text>
            <Text style={styles.heroText}>{t("tyre_request_banner_subtitle")}</Text>
          </View>
        </View>

        <Text style={styles.label}>{t("tyre_condition_photo")}</Text>
        <TouchableOpacity style={styles.photoCard} onPress={handleUploadOptions} activeOpacity={0.9}>
          {tyrePhoto ? (
            <View style={styles.photoPreviewWrap}>
              <Image source={{ uri: tyrePhoto }} style={styles.photoPreview} />
              <View style={styles.photoOverlay}>
                <Feather name="camera" size={16} color={C.white} />
                <Text style={styles.photoOverlayText}>{t("retake")}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.photoPlaceholder}>
              <View style={styles.photoIconWrap}>
                <Feather name="camera" size={24} color={C.primary} />
              </View>
              <Text style={styles.photoTitle}>{t("upload_tyre_photo")}</Text>
              <Text style={styles.photoSub}>{t("tap_to_upload")}</Text>
            </View>
          )}
        </TouchableOpacity>

        <Text style={styles.label}>{t("vehicle_number")}</Text>
        <TextInput
          style={styles.input}
          value={vehicleNumber}
          onChangeText={setVehicleNumber}
          placeholder={t("enter_vehicle_number")}
          placeholderTextColor={C.subtext}
        />

        <Text style={styles.label}>{t("driver_name")}</Text>
        <TextInput
          style={styles.input}
          value={driverName}
          onChangeText={setDriverName}
          placeholder={t("enter_driver_name")}
          placeholderTextColor={C.subtext}
        />

        <Text style={styles.label}>{t("current_location")}</Text>
        <TextInput
          style={styles.input}
          value={currentLocation}
          onChangeText={setCurrentLocation}
          placeholder={t("enter_current_location")}
          placeholderTextColor={C.subtext}
        />

        <Text style={styles.label}>{t("tyre_position")}</Text>
        <TextInput
          style={styles.input}
          value={tyrePosition}
          onChangeText={setTyrePosition}
          placeholder={t("tyre_position_placeholder")}
          placeholderTextColor={C.subtext}
        />

        <Text style={styles.label}>{t("issue_description")}</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          value={issueDescription}
          onChangeText={setIssueDescription}
          placeholder={t("tyre_issue_placeholder")}
          placeholderTextColor={C.subtext}
          multiline
        />

        <View style={styles.noteCard}>
          <MaterialIcons name="info-outline" size={18} color={C.primary} />
          <Text style={styles.noteText}>{t("tyre_request_note")}</Text>
        </View>

        <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit} activeOpacity={0.9}>
          <Text style={styles.submitText}>{t("submit_tyre_request")}</Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenWrapper>
  );
};

export default TyreRequestScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: C.primaryDark,
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  headerTitle: {
    color: C.white,
    fontSize: 18,
    fontWeight: "800",
  },
  headerSub: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 12,
    marginTop: 2,
  },
  headerCallButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.white,
    overflow: "hidden",
    shadowColor: C.success,
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 4,
  },
  headerCallGlow: {
    position: "absolute",
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "rgba(22,163,74,0.08)",
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  heroCard: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    backgroundColor: C.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginBottom: 14,
  },
  heroIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.primarySoft,
  },
  heroTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: C.text,
  },
  heroText: {
    marginTop: 3,
    fontSize: 12,
    lineHeight: 18,
    color: C.subtext,
  },
  photoCard: {
    marginBottom: 4,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 18,
    overflow: "hidden",
    minHeight: 190,
  },
  photoPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 18,
  },
  photoIconWrap: {
    width: 62,
    height: 62,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.primarySoft,
    marginBottom: 10,
  },
  photoTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: C.text,
  },
  photoSub: {
    marginTop: 4,
    fontSize: 12,
    color: C.subtext,
  },
  photoPreviewWrap: {
    position: "relative",
    minHeight: 190,
  },
  photoPreview: {
    width: "100%",
    height: 190,
  },
  photoOverlay: {
    position: "absolute",
    right: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(15,23,42,0.72)",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  photoOverlayText: {
    color: C.white,
    fontSize: 12,
    fontWeight: "700",
  },
  label: {
    marginTop: 10,
    marginBottom: 6,
    fontSize: 13,
    color: C.text,
    fontWeight: "700",
  },
  input: {
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: C.text,
  },
  multiline: {
    minHeight: 110,
    textAlignVertical: "top",
  },
  noteCard: {
    marginTop: 14,
    backgroundColor: C.surfaceSoft,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  noteText: {
    flex: 1,
    color: C.subtext,
    fontSize: 12,
    lineHeight: 18,
  },
  submitBtn: {
    marginTop: 18,
    backgroundColor: C.primary,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
  },
  submitText: {
    color: C.white,
    fontSize: 15,
    fontWeight: "800",
  },
});
