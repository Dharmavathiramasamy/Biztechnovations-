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
import ScreenWrapper from "../../components/ScreenWrapper";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import { useTranslation } from "react-i18next";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import Feather from "react-native-vector-icons/Feather";
import Ionicons from "react-native-vector-icons/Ionicons";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";

const C = {
  bg: "#F4F7FC",
  white: "#FFFFFF",
  text: "#0F172A",
  sub: "#64748B",
  border: "#E2E8F0",
  primary: "#1E40AF",
  primaryDark: "#0A2C7A",
  primarySoft: "#E8EEFF",
  danger: "#DC2626",
  success: "#16A34A",
  successSoft: "#DCFCE7",
};

const PulseRing = () => {
  const rotate = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(rotate, {
        toValue: 1,
        duration: 6000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.08, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, [pulse, rotate]);

  const spin = rotate.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });

  return (
    <Animated.View style={[styles.pulseRingWrap, { transform: [{ rotate: spin }, { scale: pulse }] }]}>
      {Array.from({ length: 12 }).map((_, i) => (
        <View key={i} style={[styles.ringSegment, { transform: [{ rotate: `${i * 30}deg` }] }]} />
      ))}
    </Animated.View>
  );
};

const BreakdownScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const [odometerImage, setOdometerImage] = useState(null);
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [driverName, setDriverName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [location, setLocation] = useState("");
  const [issueType, setIssueType] = useState("");
  const [description, setDescription] = useState("");

  const callPulse = useRef(new Animated.Value(1)).current;
  const callRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(callPulse, { toValue: 1.12, duration: 800, useNativeDriver: true }),
        Animated.timing(callPulse, { toValue: 1, duration: 800, useNativeDriver: true }),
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
    outputRange: ["-18deg", "0deg", "18deg"],
  });

  const handleCall = async () => {
    try {
      await Linking.openURL("tel:+919090909090");
    } catch (error) {
      console.log("Unable to open dialer", error);
    }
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

  const imagePickerOptions = {
    mediaType: "photo",
    maxWidth: 500,
    maxHeight: 500,
    quality: 0.8,
    saveToPhotos: true,
  };

  const handleImageResponse = (response, sourceLabel) => {
    if (response.didCancel) return;
    if (response.errorCode) {
      Alert.alert(
        sourceLabel === "Camera" ? t("camera_error") : t("gallery_error"),
        response.errorMessage ||
          (sourceLabel === "Camera" ? t("unable_to_open_camera") : t("unable_to_open_gallery"))
      );
      return;
    }
    const asset = response.assets?.[0];
    if (asset?.uri) setOdometerImage(asset.uri);
  };

  const openCamera = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert(t("permission_denied"), t("camera_permission_required"));
      return;
    }
    launchCamera(imagePickerOptions, (response) => handleImageResponse(response, "Camera"));
  };

  const openGallery = () => {
    launchImageLibrary(imagePickerOptions, (response) => handleImageResponse(response, "Gallery"));
  };

  const handleUploadOptions = () => {
    Alert.alert(t("upload_odometer_image"), t("choose_image_source"), [
      { text: t("camera"), onPress: openCamera },
      { text: t("gallery"), onPress: openGallery },
      { text: t("cancel"), style: "cancel" },
    ]);
  };

  return (
    <ScreenWrapper
      backgroundColor={C.bg}
      statusBarColor="#fff"
      barStyle="dark-content"
    >
      <View style={styles.header}>
        <View style={styles.headerBubbleOne} />
        <View style={styles.headerBubbleTwo} />

        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.headerIcon} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={22} color={C.white} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>{t("breakdown_request_title")}</Text>

          <TouchableOpacity activeOpacity={0.9} onPress={handleCall}>
            <View style={styles.callButton}>
              <View style={styles.callGlow} />
              <Animated.View style={{ transform: [{ scale: callPulse }, { rotate: callShake }] }}>
                <Ionicons name="call" size={22} color={C.success} />
              </Animated.View>
            </View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.topCard}>
          <View style={styles.iconCircle}>
            <Ionicons name="construct-sharp" size={30} color={C.primary} />
          </View>
          <Text style={styles.cardTitle}>{t("breakdown_vehicle_support")}</Text>
          <Text style={styles.cardSubtitle}>{t("breakdown_subtitle")}</Text>
        </View>

        <View style={styles.imageCard}>
          {odometerImage ? (
            <View style={StyleSheet.absoluteFill}>
              <Image source={{ uri: odometerImage }} style={styles.imagePreview} />
              <View style={styles.imageOverlayBar}>
                <View style={styles.verifiedBadge}>
                  <MaterialIcons name="check-circle" size={14} color={C.success} />
                  <Text style={styles.verifiedText}>{t("verified")}</Text>
                </View>
                <TouchableOpacity style={styles.retakeBtn} onPress={handleUploadOptions} activeOpacity={0.8}>
                  <Feather name="refresh-cw" size={12} color={C.primary} />
                  <Text style={styles.retakeText}>{t("retake")}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity style={styles.uploadTouchArea} activeOpacity={0.9} onPress={handleUploadOptions}>
              <View style={styles.placeholderInner}>
                <View style={styles.orbitWrap}>
                  <PulseRing />
                  <View style={styles.cameraCircle}>
                    <Feather name="camera" size={30} color={C.sub} />
                  </View>
                  <View style={styles.orbitDot} />
                </View>
                <Text style={styles.phTitle}>{t("odometer_image")}</Text>
                <Text style={styles.phSub}>{t("no_image_uploaded")}</Text>
                <View style={styles.tapChip}>
                  <Feather name="upload" size={12} color={C.primary} />
                  <Text style={styles.tapChipText}>{t("tap_to_upload")}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.label}>{t("vehicle_number")}</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="car-sport-outline" size={20} color={C.primary} />
            <TextInput
              placeholder={t("enter_vehicle_number")}
              placeholderTextColor={C.sub}
              value={vehicleNumber}
              onChangeText={setVehicleNumber}
              style={styles.input}
            />
          </View>

          <Text style={styles.label}>{t("driver_name")}</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="person-outline" size={20} color={C.primary} />
            <TextInput
              placeholder={t("enter_driver_name")}
              placeholderTextColor={C.sub}
              value={driverName}
              onChangeText={setDriverName}
              style={styles.input}
            />
          </View>

          <Text style={styles.label}>{t("mobile_number")}</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="call-outline" size={20} color={C.primary} />
            <TextInput
              placeholder={t("enter_mobile_number")}
              placeholderTextColor={C.sub}
              keyboardType="phone-pad"
              value={mobileNumber}
              onChangeText={setMobileNumber}
              style={styles.input}
            />
          </View>

          <Text style={styles.label}>{t("current_location")}</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="location-outline" size={20} color={C.primary} />
            <TextInput
              placeholder={t("enter_current_location")}
              placeholderTextColor={C.sub}
              value={location}
              onChangeText={setLocation}
              style={styles.input}
            />
          </View>

          <Text style={styles.label}>{t("breakdown_type")}</Text>
          <View style={styles.inputContainer}>
            <MaterialCommunityIcons name="tools" size={20} color={C.primary} />
            <TextInput
              placeholder={t("breakdown_type_placeholder")}
              placeholderTextColor={C.sub}
              value={issueType}
              onChangeText={setIssueType}
              style={styles.input}
            />
          </View>

          <Text style={styles.label}>{t("issue_description")}</Text>
          <View style={styles.textAreaContainer}>
            <TextInput
              placeholder={t("explain_issue")}
              placeholderTextColor={C.sub}
              multiline
              numberOfLines={5}
              textAlignVertical="top"
              value={description}
              onChangeText={setDescription}
              style={styles.textArea}
            />
          </View>
        </View>

        <TouchableOpacity style={styles.emergencyCard} onPress={handleCall} activeOpacity={0.9}>
          <View style={styles.emergencyLeft}>
            <View style={styles.emergencyIcon}>
              <Ionicons name="call" size={24} color={C.success} />
            </View>
            <View>
              <Text style={styles.emergencyTitle}>{t("call_maintenance_team")}</Text>
              <Text style={styles.emergencySubTitle}>{t("immediate_support")}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={24} color={C.primary} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.submitButton} activeOpacity={0.9}>
          <Ionicons name="warning-outline" size={22} color={C.white} />
          <Text style={styles.submitText}>{t("submit_breakdown_request")}</Text>
        </TouchableOpacity>
      </ScrollView>
    </ScreenWrapper>
  );
};

export default BreakdownScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 18,
    backgroundColor: C.primaryDark,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: "hidden",
  },
  headerBubbleOne: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    top: -50,
    right: -20,
    backgroundColor: "rgba(120,170,255,0.25)",
  },
  headerBubbleTwo: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    bottom: -45,
    left: -25,
    backgroundColor: "rgba(191,219,254,0.2)",
  },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { color: C.white, fontSize: 18, fontWeight: "800", textAlign: "center", flex: 1, marginHorizontal: 8 },
  callButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#D9FFE7",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  callGlow: {
    position: "absolute",
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderRadius: 18,
    backgroundColor: "#C0F6D6",
  },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 28 },
  topCard: {
    backgroundColor: C.white,
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: C.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  cardTitle: { fontSize: 18, fontWeight: "800", color: C.text, marginBottom: 6 },
  cardSubtitle: { fontSize: 13, color: C.sub, textAlign: "center", lineHeight: 20 },
  imageCard: {
    height: 230,
    borderRadius: 18,
    backgroundColor: C.white,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
  },
  imagePreview: { width: "100%", height: "100%", resizeMode: "cover" },
  imageOverlayBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: "rgba(255,255,255,0.92)",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: C.successSoft,
    borderRadius: 15,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  verifiedText: { color: C.success, fontSize: 12, fontWeight: "700" },
  retakeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.primarySoft,
    borderRadius: 15,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  retakeText: { color: C.primary, fontSize: 12, fontWeight: "700" },
  uploadTouchArea: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F8FAFF" },
  placeholderInner: { alignItems: "center", justifyContent: "center", gap: 8 },
  orbitWrap: { width: 100, height: 100, alignItems: "center", justifyContent: "center" },
  pulseRingWrap: { position: "absolute", width: 100, height: 100, alignItems: "center", justifyContent: "center" },
  ringSegment: { position: "absolute", width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(30,64,175,0.26)", top: 0, left: "50%", marginLeft: -3 },
  cameraCircle: { width: 72, height: 72, borderRadius: 36, backgroundColor: C.white, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: C.border },
  orbitDot: { position: "absolute", bottom: 10, right: 10, width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary },
  phTitle: { fontSize: 17, fontWeight: "700", color: C.text },
  phSub: { fontSize: 12, color: C.sub },
  tapChip: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: C.primarySoft, borderRadius: 16, paddingHorizontal: 10, paddingVertical: 5 },
  tapChipText: { color: C.primary, fontSize: 12, fontWeight: "700" },
  formContainer: {
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    marginBottom: 14,
  },
  label: { fontSize: 13, fontWeight: "700", color: C.text, marginBottom: 6, marginTop: 8 },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    height: 50,
    paddingHorizontal: 12,
    backgroundColor: "#FBFDFF",
  },
  input: { flex: 1, fontSize: 14, color: C.text },
  textAreaContainer: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    minHeight: 110,
    padding: 10,
    backgroundColor: "#FBFDFF",
  },
  textArea: { minHeight: 90, fontSize: 14, color: C.text },
  emergencyCard: {
    backgroundColor: C.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  emergencyLeft: { flexDirection: "row", alignItems: "center" },
  emergencyIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: "#EAF9EF", alignItems: "center", justifyContent: "center", marginRight: 10 },
  emergencyTitle: { fontSize: 15, fontWeight: "800", color: C.text },
  emergencySubTitle: { fontSize: 12, color: C.sub, marginTop: 2 },
  submitButton: {
    height: 56,
    borderRadius: 14,
    backgroundColor: C.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  submitText: { color: C.white, fontSize: 15, fontWeight: "800" },
});
