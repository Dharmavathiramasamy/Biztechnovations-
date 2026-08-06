import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Image,
  Linking,
  Modal,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import ScreenWrapper from "../../components/ScreenWrapper";
import { useTranslation } from "react-i18next";
import Feather from "react-native-vector-icons/Feather";
import Ionicons from "react-native-vector-icons/Ionicons";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import { loadActiveTrip } from "../commonutils/TripStorage";
import { ApiMethod, endPoint, setBaseUrl } from "../../services/Apicall";

const cashImage = require("../../assets/cash.png");
const cashHeroImage = require("../../assets/cash1.png");

const C = {
  bg: "#F4F8FF",
  white: "#FFFFFF",
  text: "#0F172A",
  subtext: "#64748B",
  muted: "#94A3B8",
  border: "#DFE7F3",
  blue: "#2563EB",
  deepBlue: "#0B3A99",
  green: "#0FA958",
  danger: "#EF4444",
  primary: "#0F4ACF",
};

const TEST_SERVER_URL = "https://testsvtl.biztechnovations.com";

// ─── FieldCard ────────────────────────────────────────────────────────────────
const FieldCard = ({ label, value, placeholder, rightIcon, onPress, children }) => (
  <TouchableOpacity
    activeOpacity={onPress ? 0.85 : 1}
    onPress={onPress}
    disabled={!onPress}
    style={styles.fieldCard}
  >
    {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
    {children || (
      <View style={styles.fieldRow}>
        <Text
          style={[styles.fieldValue, !value && styles.fieldPlaceholder]}
          numberOfLines={1}
        >
          {value || placeholder}
        </Text>
        {rightIcon ? <View style={styles.fieldRightIcon}>{rightIcon}</View> : null}
      </View>
    )}
  </TouchableOpacity>
);
const OptionModal = ({
  visible,
  title,
  options,
  loading,
  loadingText,
  emptyText,
  onClose,
  onSelect,
}) => (
  <Modal
    transparent
    visible={visible}
    animationType="fade"
    onRequestClose={onClose}
  >
    <Pressable style={styles.modalOverlay} onPress={onClose} />
    <View style={styles.modalCard}>
      <Text style={styles.modalTitle}>{title}</Text>
      <ScrollView showsVerticalScrollIndicator style={{ maxHeight: 350 }}>
        {loading ? (
          <Text style={styles.modalHintText}>{loadingText}</Text>
        ) : options.length === 0 ? (
          <Text style={styles.modalHintText}>{emptyText}</Text>
        ) : (
          options.map((item) => (
            <TouchableOpacity
              key={item.id ?? item.label}
              style={styles.modalOption}
              onPress={() => onSelect(item)}
            >
              <Text style={styles.modalOptionText}>{item.label}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  </Modal>
);

const buildContext = () => ({
  lang: "en_US",
  tz: "Asia/Calcutta",
  uid: 330,
  allowed_company_ids: [1],
});

const normalizeNameSearchOptions = (response) => {
  const rawResult =
    response?.data?.result?.records ??
    response?.data?.result?.data ??
    response?.data?.result ??
    response?.data?.records ??
    response?.data?.data ??
    response?.data ??
    [];
  const result = Array.isArray(rawResult) ? rawResult : rawResult ? [rawResult] : [];
  return result
    .map((item) => {
      if (!item) return null;
      if (Array.isArray(item)) {
        const [id, name] = item;
        const cleanName = name ? String(name).trim() : "";
        return cleanName ? { id, name: cleanName, label: cleanName } : null;
      }
      const id = item?.id ?? null;
      const name =
        item?.name?.trim?.() ||
        item?.name ||
        item?.display_name?.trim?.() ||
        item?.display_name ||
        "";
      return name ? { id, name, label: name } : null;
    })
    .filter(Boolean);
};

const findRecordIdDeep = (value) => {
  if (value == null) return null;
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && /^\d+$/.test(value)) return Number(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findRecordIdDeep(item);
      if (found != null) return found;
    }
    return null;
  }
  if (typeof value === "object") {
    const preferredKeys = ["id", "res_id", "resId", "record_id", "recordId"];
    for (const key of preferredKeys) {
      if (value[key] != null) {
        const found = findRecordIdDeep(value[key]);
        if (found != null) return found;
      }
    }
    for (const nestedValue of Object.values(value)) {
      const found = findRecordIdDeep(nestedValue);
      if (found != null) return found;
    }
  }
  return null;
};

const extractRecordId = (response) => {
  const result =
    response?.data?.result ?? response?.result ?? response?.data ?? response;
  return findRecordIdDeep(result);
};

const getApiErrorMessage = (error, fallbackMessage) => {
  const data = error?.response?.data || error?.data || error?.detail;
  return (
    data?.error?.data?.message ||
    data?.error?.message ||
    data?.message ||
    error?.message ||
    fallbackMessage
  );
};

const fetchDriverPartnerIdByName = async (name) => {
  const cleanName = String(name || "").trim();
  if (!cleanName) return null;
  const payload = {
    id: 72,
    jsonrpc: "2.0",
    method: "call",
    params: {
      model: "res.partner",
      method: "name_search",
      args: [],
      kwargs: {
        name: cleanName,
        operator: "ilike",
        args: [["function", "=", "Driver"]],
        limit: 8,
        context: buildContext(),
      },
    },
  };
  const response = await ApiMethod.POST(endPoint.postcreatevisit, payload);
  const partners = normalizeNameSearchOptions(response);
  const exactMatch = partners.find((item) => item.name?.trim() === cleanName);
  return exactMatch?.id ?? partners?.[0]?.id ?? null;
};

const fetchVehicleIdByNumber = async (vehicleNumber) => {
  const cleanVehicleNumber = String(vehicleNumber || "").trim();
  if (!cleanVehicleNumber) return null;
  const payload = {
    id: 73,
    jsonrpc: "2.0",
    method: "call",
    params: {
      model: "fleet.vehicle",
      method: "name_search",
      args: [],
      kwargs: {
        name: cleanVehicleNumber,
        operator: "ilike",
        args: [],
        limit: 8,
        context: buildContext(),
      },
    },
  };
  const response = await ApiMethod.POST(endPoint.postcreatevisit, payload);
  const vehicles = normalizeNameSearchOptions(response);
  const exactMatch = vehicles.find(
    (item) => item.name?.trim() === cleanVehicleNumber
  );
  return exactMatch?.id ?? vehicles?.[0]?.id ?? null;
};

const fetchRequestOnchange = async ({
  driverId,
  vehicleId,
  requestTypeId,
  odometerBase64,
}) => {
  const payload = {
    id: 95,
    jsonrpc: "2.0",
    method: "call",
    params: {
      model: "driver.request",
      method: "onchange",
      args: [
        [],
        {
          state: "create",
          driver_id: driverId || false,
          vehicle_id: vehicleId || false,
          request_type: requestTypeId || false,
          odo_metter: odometerBase64 || false,
          write_date: false,
          request_time: false,
          request_user: false,
          display_name: false,
        },
        ["driver_id", "vehicle_id"],
        {
          state: {},
          driver_id: { fields: { display_name: {} } },
          vehicle_id: { fields: { display_name: {} } },
          request_type: { fields: { display_name: {} } },
          odo_metter: {},
          write_date: {},
          request_time: {},
          request_user: { fields: { display_name: {} } },
          display_name: {},
        },
      ],
      kwargs: { context: buildContext() },
    },
  };
  return ApiMethod.POST(endPoint.postcreatevisit, payload);
};

// ─── Main Screen ──────────────────────────────────────────────────────────────
const RequestAdvanceScreen = ({ navigation, route }) => {
  const { t } = useTranslation();

  const [driverName, setDriverName] = useState(route?.params?.driverName || "");
  const [vehicleNumber, setVehicleNumber] = useState(
    route?.params?.vehicleNumber || ""
  );
  const [requestType, setRequestType] = useState(null);
  const [driverId, setDriverId] = useState(null);
  const [vehicleId, setVehicleId] = useState(null);
  const [showRequestTypeModal, setShowRequestTypeModal] = useState(false);
  const [requestTypeOptions, setRequestTypeOptions] = useState([]);
  const [requestTypeLoading, setRequestTypeLoading] = useState(false);
  const [odometerImage, setOdometerImage] = useState(null);
  const [odometerBase64, setOdometerBase64] = useState(null);

  const callPulse = useRef(new Animated.Value(1)).current;
  const callRotate = useRef(new Animated.Value(0)).current;

  // ── On mount: set base URL + auto-select Advance request type ──────────────
  useEffect(() => {
    setBaseUrl(TEST_SERVER_URL);
    fetchAndSetAdvanceRequestType();
  }, []);

  const fetchAndSetAdvanceRequestType = async () => {
    try {
      const payload = {
        id: 39,
        jsonrpc: "2.0",
        method: "call",
        params: {
          model: "expense.master",
          method: "name_search",
          args: [],
          kwargs: {
            name: "Operation",
            operator: "ilike",
            args: [],
            limit: 8,
            context: buildContext(),
          },
        },
      };

      const response = await ApiMethod.POST(endPoint.postcreatevisit, payload);
      console.log(
        "Advance expense.master results:",
        JSON.stringify(response?.data, null, 2)
      );

      const options = normalizeRequestTypeOptions(response);
      console.log(
        "Advance type options:",
        JSON.stringify(options, null, 2)
      );

      const advanceOption =
        options.find((item) =>
          item.name?.toLowerCase().includes("advance payment")
        ) ??
        options.find((item) =>
          item.name?.toLowerCase().includes("advance")
        ) ??
        options[0] ??
        null;

      if (advanceOption) {
        setRequestType(advanceOption);
        console.log("Auto-selected request type:", advanceOption);
      } else {
        console.log("No advance request type found in expense.master");
      }
    } catch (error) {
      console.log("Advance type fetch error:", error);
    }
  };

  // ── Animations (exact same as DieselFillScreen) ───────────────────────────
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(callPulse, {
          toValue: 1.08,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(callPulse, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(callRotate, {
          toValue: 1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(callRotate, {
          toValue: -1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(callRotate, {
          toValue: 1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(callRotate, {
          toValue: 0,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.delay(1200),
      ])
    ).start();
  }, [callPulse, callRotate]);

  const callShake = callRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-16deg", "0deg", "16deg"],
  });

  // ── Hydrate driver + vehicle from active trip (exact same as DieselFillScreen) ──
  useEffect(() => {
    const hydrateTripValues = async () => {
      try {
        const activeTrip = await loadActiveTrip();
        console.log("RequestAdvanceScreen activeTrip:", activeTrip);

        if (activeTrip?.driverName) setDriverName(activeTrip.driverName);
        if (activeTrip?.vehicleNumber) setVehicleNumber(activeTrip.vehicleNumber);

        if (activeTrip?.driverName) {
          try {
            const partnerId = await fetchDriverPartnerIdByName(
              activeTrip.driverName
            );
            console.log("Resolved driver partner id:", partnerId);
            setDriverId(partnerId ?? null);
          } catch (lookupError) {
            console.log("Driver partner lookup failed:", lookupError);
            setDriverId(null);
          }
        }

        if (activeTrip?.vehicleNumber) {
          try {
            const vehiclePartnerId = await fetchVehicleIdByNumber(
              activeTrip.vehicleNumber
            );
            console.log("Resolved vehicle id:", vehiclePartnerId);
            setVehicleId(vehiclePartnerId ?? null);
          } catch (lookupError) {
            console.log("Vehicle lookup failed:", lookupError);
            setVehicleId(null);
          }
        }
      } catch (error) {
        console.log("Active trip load error", error);
      }
    };
    hydrateTripValues();
  }, [route?.params?.driverName, route?.params?.vehicleNumber]);

  // ── normalizeRequestTypeOptions (exact same as DieselFillScreen) ───────────
  const normalizeRequestTypeOptions = (response) => {
    const rawResult =
      response?.data?.result?.records ??
      response?.data?.result?.data ??
      response?.data?.result ??
      response?.data?.records ??
      response?.data?.data ??
      response?.data ??
      [];
    const result = Array.isArray(rawResult)
      ? rawResult
      : rawResult
      ? [rawResult]
      : [];
    return result
      .map((item) => {
        if (!item) return null;
        if (Array.isArray(item)) {
          const [id, name] = item;
          const cleanName = name ? String(name).trim() : "";
          return cleanName
            ? { id, name: cleanName, remarks: "", label: cleanName }
            : null;
        }
        if (typeof item === "string") {
          const cleanName = item.trim();
          return cleanName
            ? { id: null, name: cleanName, remarks: "", label: cleanName }
            : null;
        }
        const id = item?.id ?? null;
        const name = item?.name?.trim?.() || item?.name || "";
        const remarks = item?.remarks?.trim?.() || item?.remarks || "";
        const label =
          name && remarks && name !== remarks
            ? `${name} - ${remarks}`
            : name || remarks || item?.display_name || "";
        return label ? { id, name, remarks, label } : null;
      })
      .filter(Boolean);
  };

  // ── fetchRequestTypeOptions (exact same as DieselFillScreen) ──────────────
  const fetchRequestTypeOptions = async () => {
    setRequestTypeLoading(true);
    try {
      const payload = {
        id: 37,
        jsonrpc: "2.0",
        method: "call",
        params: {
          model: "expense.master",
          method: "web_search_read",
          args: [],
          kwargs: {
            specification: { name: {}, remarks: {} },
            domain: [["name", "ilike", "advance"]],
            context: { uid: 330 },
          },
        },
      };
      const response = await ApiMethod.POST(endPoint.postcreatevisit, payload);
      console.log(
        "Request type response:",
        JSON.stringify(response?.data, null, 2)
      );
      const options = normalizeRequestTypeOptions(response);
      console.log(
        "Request type parsed options:",
        JSON.stringify(options, null, 2)
      );
      setRequestTypeOptions(options);
    } catch (error) {
      console.log("Request type load error", error);
      setRequestTypeOptions([]);
    } finally {
      setRequestTypeLoading(false);
    }
  };

  useEffect(() => {
    if (
      showRequestTypeModal &&
      requestTypeOptions.length === 0 &&
      !requestTypeLoading
    ) {
      fetchRequestTypeOptions();
    }
  }, [showRequestTypeModal, requestTypeOptions.length, requestTypeLoading]);

  // ── Image picker (exact same as DieselFillScreen) ─────────────────────────
  const imagePickerOptions = {
    mediaType: "photo",
    maxWidth: 1200,
    maxHeight: 1200,
    quality: 0.8,
    saveToPhotos: false,
    includeBase64: true,
  };

  const requestCameraPermission = async () => {
    if (Platform.OS !== "android") return true;
    try {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.CAMERA,
        {
          title: t("camera_permission_title"),
          message: t("camera_permission_message"),
          buttonNeutral: t("ask_me_later"),
          buttonNegative: t("cancel"),
          buttonPositive: t("ok"),
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    } catch {
      return false;
    }
  };

  const handleImageResponse = (response) => {
    if (response?.didCancel) return;
    if (response?.errorCode) {
      Alert.alert(
        t("upload_failed"),
        response?.errorMessage || t("driver_request_upload_failed_message")
      );
      return;
    }
    const asset = response?.assets?.[0];
    if (!asset) return;
    setOdometerImage(asset.uri);
    setOdometerBase64(asset.base64);
    console.log("BASE64 LENGTH:", asset.base64?.length);
  };

  const openCamera = async () => {
    const hasPermission = await requestCameraPermission();
    if (!hasPermission) {
      Alert.alert(t("permission_denied"), t("camera_permission_required"));
      return;
    }
    launchCamera(imagePickerOptions, handleImageResponse);
  };

  const openGallery = () =>
    launchImageLibrary(imagePickerOptions, handleImageResponse);

  const handleUploadOptions = () => {
    Alert.alert(
      t("upload_odometer_image"),
      t("choose_image_source"),
      [
        { text: t("camera"), onPress: openCamera },
        { text: t("gallery"), onPress: openGallery },
        { text: t("cancel"), style: "cancel" },
      ]
    );
  };

  const odometerLabel = useMemo(() => {
    if (odometerImage) return t("odometer_image_added");
    return t("tap_to_upload");
  }, [odometerImage, t]);

  // ── Call handler ──────────────────────────────────────────────────────────
  const handleCall = async () => {
    try {
      await Linking.openURL("tel:+919090909090");
    } catch {
      Alert.alert(t("call_failed"), t("unable_to_open_dialer"));
    }
  };

  // ── Submit (exact same flow as DieselFillScreen) ──────────────────────────
  const handleSubmit = async () => {
    try {
      console.log("RequestAdvanceScreen submit state:", {
        driverName,
        vehicleNumber,
        driverId,
        vehicleId,
        requestType,
        odometerBase64Length: odometerBase64?.length,
      });

      if (!requestType) {
        Alert.alert(t("required"), t("driver_request_select_type_message"));
        return;
      }
      if (!odometerBase64) {
        Alert.alert(t("required"), t("driver_request_upload_image_message"));
        return;
      }
      if (!driverId || !vehicleId) {
        Alert.alert(t("required"), t("driver_request_missing_ids_message"));
        return;
      }

      // Step 1: web_save
      const savePayload = {
        id: 70,
        jsonrpc: "2.0",
        method: "call",
        params: {
          model: "driver.request",
          method: "web_save",
          args: [
            [],
            {
              state: "create",
              driver_id: driverId,
              vehicle_id: vehicleId,
              request_type: requestType?.id,
              odo_metter: odometerBase64,
            },
          ],
          kwargs: {
            specification: {
              state: {},
              driver_id: { fields: { display_name: {} } },
              vehicle_id: { fields: { display_name: {} } },
              odo_metter: {},
              request_time: {},
              request_type: { fields: { display_name: {} } },
              request_user: { fields: { display_name: {} } },
              write_date: {},
              display_name: {},
            },
            context: buildContext(),
          },
        },
      };

      console.log(
        "Advance Save Payload",
        JSON.stringify(savePayload, null, 2)
      );
      const saveResponse = await ApiMethod.POST(
        endPoint.postcreatevisit,
        savePayload
      );
      console.log(
        "Advance Save Response",
        JSON.stringify(saveResponse?.data, null, 2)
      );

      // Step 2: onchange
      try {
        const onchangeResponse = await fetchRequestOnchange({
          driverId,
          vehicleId,
          requestTypeId: requestType?.id,
          odometerBase64,
        });
        console.log(
          "Advance Onchange Response",
          JSON.stringify(onchangeResponse?.data, null, 2)
        );
      } catch (onchangeError) {
        console.log(
          "Advance Onchange Error",
          onchangeError?.response?.data || onchangeError
        );
      }

      // Step 3: extract saved record ID
      const savedRecordId = extractRecordId(saveResponse);
      if (!savedRecordId) {
        throw new Error(t("driver_request_saved_request_id_missing"));
      }

      // Step 4: action_submit_request
      const submitPayload = {
        id: 71,
        jsonrpc: "2.0",
        method: "call",
        params: {
          args: [[savedRecordId]],
          kwargs: {
            context: {
              params: {
                resId: "new",
                action: 1213,
                actionStack: [
                  { action: 1213 },
                  { resId: "new", action: 1213 },
                ],
              },
              ...buildContext(),
            },
          },
          method: "action_submit_request",
          model: "driver.request",
        },
      };

      console.log(
        "Advance Submit Payload",
        JSON.stringify(submitPayload, null, 2)
      );
      const submitResponse = await ApiMethod.POST(
        endPoint.postbutton,
        submitPayload
      );
      console.log(
        "Advance Submit Response",
        JSON.stringify(submitResponse?.data, null, 2)
      );

      Alert.alert(
        t("success", { defaultValue: "Success" }),
        t("advance_request_created_message")
      );
      navigation?.goBack();
    } catch (error) {
      console.log("Advance Request Error", error?.response?.data || error);
      Alert.alert(
        t("error", { defaultValue: "Error" }),
        getApiErrorMessage(error, t("advance_unable_to_create"))
      );
    }
  };
  return (
    <ScreenWrapper
      backgroundColor={C.bg}
      statusBarColor="#fff"
      barStyle="dark-content"
    >
      <View pointerEvents="none" style={styles.screenBgLayer}>
        <Image
          source={cashImage}
          style={styles.screenBgCash}
          resizeMode="cover"
          blurRadius={2}
        />
        <View style={styles.screenBgOverlay} />
      </View>
      <View style={styles.header}>
        <View style={styles.headerShapeOne} />
        <View style={styles.headerShapeTwo} />
        <View style={styles.headerRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => navigation?.goBack()}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color={C.white} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>{t("advance_request_title")}</Text>

          <TouchableOpacity activeOpacity={0.88} onPress={handleCall}>
            <Animated.View
              style={[
                styles.headerCallButton,
                { transform: [{ scale: callPulse }] },
              ]}
            >
              <View style={styles.headerCallGlow} />
              <Animated.View style={{ transform: [{ rotate: callShake }] }}>
                <Ionicons name="call" size={22} color={C.green} />
              </Animated.View>
            </Animated.View>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        {/* Hero card — original UI preserved */}
        <View style={styles.heroCard}>
          <View style={styles.heroIconCircle}>
            <Image
              source={cashHeroImage}
              style={styles.heroCashImage}
              resizeMode="contain"
            />
          </View>
          <View style={styles.heroTextWrap}>
            <Text style={styles.heroTitle}>{t("advance_hero_title")}</Text>
            <Text style={styles.heroSubtitle}>{t("advance_hero_subtitle")}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>{t("advance_form_title")}</Text>

        {/* Driver Name — read-only from active trip */}
        <Text style={styles.label}>{t("driver_name")}</Text>
        <FieldCard
          value={driverName}
          placeholder={t("driver_not_found")}
        />

        {/* Vehicle Number — read-only from active trip */}
        <Text style={styles.label}>{t("vehicle_number")}</Text>
        <FieldCard
          value={vehicleNumber}
          placeholder={t("vehicle_not_found")}
        />

        {/* Request Type — auto-selected as Advance, user can change */}
        <Text style={styles.label}>{t("request_type")}</Text>
        <FieldCard
          value={requestType?.label || ""}
          placeholder={t("pick_request_type")}
          rightIcon={
            <Feather name="chevron-down" size={22} color={C.subtext} />
          }
          onPress={() => setShowRequestTypeModal(true)}
        />

        {/* Odometer Image */}
        <Text style={styles.label}>{t("odometer_reading")}</Text>
        <TouchableOpacity
          style={styles.imageCard}
          activeOpacity={0.88}
          onPress={handleUploadOptions}
        >
          {odometerImage ? (
            <View style={styles.imagePreviewWrap}>
              <Image
                source={{ uri: odometerImage }}
                style={styles.imagePreview}
              />
              <View style={styles.imageOverlay}>
                <Feather name="camera" size={16} color={C.white} />
                <Text style={styles.imageOverlayText}>{t("retake")}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.imagePlaceholder}>
              <View style={styles.imageIconWrap}>
                <Feather name="camera" size={24} color={C.blue} />
              </View>
              <Text style={styles.imageTitle}>
                {t("upload_odometer_image")}
              </Text>
              <Text style={styles.imageSub}>{odometerLabel}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Note card — original UI preserved */}
        <View style={styles.noteCard}>
          <View style={styles.noteIconWrap}>
            <Ionicons name="information" size={18} color={C.white} />
          </View>
          <View style={styles.noteTextWrap}>
            <Text style={styles.noteTitle}>{t("advance_note_title")}</Text>
            <Text style={styles.noteText}>{t("advance_note_text")}</Text>
          </View>
        </View>

        {/* Submit */}
        <TouchableOpacity
          style={styles.submitButton}
          activeOpacity={0.9}
          onPress={() => {
            console.log("driverId =", driverId);
            console.log("vehicleId =", vehicleId);
            console.log("requestType =", requestType);
            console.log("base64 length =", odometerBase64?.length);
            handleSubmit();
          }}
        >
          <Ionicons name="paper-plane-outline" size={22} color={C.white} />
          <Text style={styles.submitText}>{t("advance_submit_request")}</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Request Type Modal */}
      <OptionModal
        visible={showRequestTypeModal}
        title={t("pick_request_type")}
        options={requestTypeOptions}
        loading={requestTypeLoading}
        loadingText={t("loading")}
        emptyText={t("no_request_types_found")}
        onClose={() => setShowRequestTypeModal(false)}
        onSelect={(value) => {
          setRequestType(value);
          setShowRequestTypeModal(false);
        }}
      />
      </ScreenWrapper>
  );
};

export default RequestAdvanceScreen;

const styles = StyleSheet.create({

  screenBgLayer: {
    ...StyleSheet.absoluteFillObject,
  },
  screenBgCash: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.1,
  },
  screenBgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(244,248,255,0.92)",
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 34,
  },

  // Header
  header: {
    overflow: "hidden",
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    backgroundColor: C.deepBlue,
    shadowColor: "#092C79",
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 8,
  },
  headerShapeOne: {
    position: "absolute",
    top: -50,
    right: -24,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(96,165,250,0.26)",
  },
  headerShapeTwo: {
    position: "absolute",
    bottom: -40,
    left: -30,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "rgba(191,219,254,0.18)",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: 20,
    fontWeight: "800",
    color: C.white,
    marginHorizontal: 10,
  },
  headerCallButton: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#D9FFE8",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#52D788",
    shadowOpacity: 0.42,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 7 },
    elevation: 7,
    overflow: "hidden",
  },
  headerCallGlow: {
    position: "absolute",
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderRadius: 18,
    backgroundColor: "#C0F6D6",
  },

  // Hero
  heroCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#D8E4FF",
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: "#93A8D8",
    shadowOpacity: 0.14,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
    marginBottom: 18,
  },
  heroIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 14,
    backgroundColor: "#EFF4FF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  heroCashImage: { width: 40, height: 40 },
  heroTextWrap: { flex: 1 },
  heroTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: C.text,
    marginBottom: 5,
  },
  heroSubtitle: {
    fontSize: 12,
    lineHeight: 18,
    color: C.subtext,
    fontWeight: "500",
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: C.text,
    marginBottom: 12,
  },

  label: {
    marginBottom: 8,
    fontSize: 13,
    fontWeight: "800",
    color: C.text,
  },

  // Field card
  fieldCard: {
    backgroundColor: C.white,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: C.subtext,
    marginBottom: 8,
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  fieldValue: {
    flex: 1,
    fontSize: 14,
    color: C.text,
    fontWeight: "700",
  },
  fieldPlaceholder: {
    color: C.muted,
    fontWeight: "600",
  },
  fieldRightIcon: { marginLeft: 10 },

  // Image card
  imageCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.white,
    overflow: "hidden",
    marginBottom: 14,
  },
  imagePlaceholder: {
    minHeight: 175,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  imageIconWrap: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#E0ECFF",
    marginBottom: 12,
  },
  imageTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: C.text,
    marginBottom: 4,
  },
  imageSub: { fontSize: 13, color: C.subtext },
  imagePreviewWrap: { position: "relative" },
  imagePreview: { width: "100%", height: 210 },
  imageOverlay: {
    position: "absolute",
    left: 14,
    bottom: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(11,58,153,0.82)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  imageOverlayText: {
    color: C.white,
    fontWeight: "800",
    fontSize: 12,
  },

  // Note card
  noteCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EEF5FF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#D6E7FF",
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginTop: 6,
    marginBottom: 0,
  },
  noteIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: C.blue,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  noteTextWrap: { flex: 1 },
  noteTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#1E68DE",
    marginBottom: 3,
  },
  noteText: {
    fontSize: 12,
    lineHeight: 18,
    color: "#51607A",
    fontWeight: "500",
  },

  // Submit
  submitButton: {
    height: 58,
    borderRadius: 15,
    marginTop: 20,
    backgroundColor: C.deepBlue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    shadowColor: C.deepBlue,
    shadowOpacity: 0.24,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },
  submitText: {
    color: C.white,
    fontSize: 16,
    fontWeight: "800",
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  modalCard: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 84,
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "900",
    color: C.text,
    marginBottom: 12,
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: "#EEF2F7",
  },
  modalOptionText: {
    fontSize: 14,
    fontWeight: "700",
    color: C.text,
  },
  modalHintText: {
    fontSize: 13,
    color: C.subtext,
    fontWeight: "700",
    paddingVertical: 12,
  },
});
