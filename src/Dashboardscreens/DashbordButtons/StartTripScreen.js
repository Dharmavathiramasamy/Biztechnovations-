import React, { useState, useRef, useEffect } from "react";
import {
  Alert,
  Animated,
  Linking,
  Modal,
  Platform,
  PermissionsAndroid,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import DateTimePicker from "@react-native-community/datetimepicker";
import { launchCamera, launchImageLibrary } from "react-native-image-picker";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { useDispatch, useSelector } from "react-redux";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import Feather from "react-native-vector-icons/Feather";
import Ionicons from "react-native-vector-icons/Ionicons";
import { postcreatevisit } from "../../redux/action";
import { createActiveTrip, saveActiveTrip } from "../commonutils/TripStorage";

const C = {
  bg: "#F4F7FC",
  surface: "#FFFFFF",
  surfaceSoft: "#F8FAFF",
  primary: "#0F4ACF",
  primaryDark: "#0A2F87",
  primarySoft: "#E7EEFF",
  success: "#16A34A",
  successSoft: "#DCFCE7",
  warning: "#D97706",
  warningSoft: "#FEF3C7",
  text: "#0F172A",
  subtext: "#64748B",
  muted: "#94A3B8",
  border: "#E2E8F0",
  white: "#FFFFFF",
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

const InfoCard = ({ icon, label, value, iconBg, iconColor, onPress }) => (
  <TouchableOpacity style={styles.infoCard} activeOpacity={0.85} onPress={onPress}>
    <View style={[styles.infoCardIcon, { backgroundColor: iconBg }]}>
      <MaterialIcons name={icon} size={18} color={iconColor} />
    </View>
    <View style={styles.infoTextWrap}>
      <Text style={styles.infoCardLabel}>{label}</Text>
      <Text style={styles.infoCardValue} numberOfLines={2}>{value}</Text>
    </View>
    <Feather name="chevron-right" size={18} color={C.muted} />
  </TouchableOpacity>
);
const StartTripScreen = () => {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const [odometerImage, setOdometerImage] = useState(null);
  const [departureTime, setDepartureTime] = useState(new Date());
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [vehicleNumber, setVehicleNumber] = useState("");
  const [searchedVehicleNumber, setSearchedVehicleNumber] = useState("");
  const [tripResults, setTripResults] = useState([]);
  const [isTripSearching, setIsTripSearching] = useState(false);
  const [isStartingTrip, setIsStartingTrip] = useState(false);
  const [startTripRequestKey, setStartTripRequestKey] = useState(null);
  const defaultSourceLocation = t("default_source_location");
  const defaultDestinationLocation = t("default_destination_location");
  const [sourceLocation, setSourceLocation] = useState(defaultSourceLocation);
  const [destinationLocation, setDestinationLocation] = useState(defaultDestinationLocation);
  const [sourceDraft, setSourceDraft] = useState(defaultSourceLocation);
  const [destinationDraft, setDestinationDraft] = useState(defaultDestinationLocation);
  const [showRouteModal, setShowRouteModal] = useState(false);
  const previousDefaultsRef = useRef({
    source: defaultSourceLocation,
    destination: defaultDestinationLocation,
  });

  const a0 = useRef(new Animated.Value(0)).current;
  const a1 = useRef(new Animated.Value(0)).current;
  const a2 = useRef(new Animated.Value(0)).current;
  const a3 = useRef(new Animated.Value(0)).current;
  const a4 = useRef(new Animated.Value(0)).current;

  const startScale = useRef(new Animated.Value(1)).current;
  const tripListData = useSelector((state) => state.postcreatevisitReducer?.data?.currentTripList);
  const tripListError = useSelector((state) => state.postcreatevisitReducer?.error?.currentTripList);
  const tripListLoading = useSelector((state) => state.postcreatevisitReducer?.loading?.currentTripList);
  const startTripData = useSelector((state) =>
    startTripRequestKey ? state.postcreatevisitReducer?.data?.[startTripRequestKey] : undefined
  );
  const startTripError = useSelector((state) =>
    startTripRequestKey ? state.postcreatevisitReducer?.error?.[startTripRequestKey] : undefined
  );
  const startTripLoading = useSelector((state) =>
    startTripRequestKey ? state.postcreatevisitReducer?.loading?.[startTripRequestKey] : false
  );

  useEffect(() => {
    Animated.stagger(
      90,
      [a0, a1, a2, a3, a4].map((a) =>
        Animated.spring(a, { toValue: 1, tension: 60, friction: 10, useNativeDriver: true })
      )
    ).start();
  }, [a0, a1, a2, a3, a4]);

  useEffect(() => {
    const previousDefaults = previousDefaultsRef.current;

    if (sourceLocation === previousDefaults.source) {
      setSourceLocation(defaultSourceLocation);
    }

    if (sourceDraft === previousDefaults.source) {
      setSourceDraft(defaultSourceLocation);
    }

    if (destinationLocation === previousDefaults.destination) {
      setDestinationLocation(defaultDestinationLocation);
    }

    if (destinationDraft === previousDefaults.destination) {
      setDestinationDraft(defaultDestinationLocation);
    }

    previousDefaultsRef.current = {
      source: defaultSourceLocation,
      destination: defaultDestinationLocation,
    };
  }, [defaultDestinationLocation, defaultSourceLocation, destinationDraft, destinationLocation, sourceDraft, sourceLocation]);

  const animated = (anim) => ({
    opacity: anim,
    transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
  });

  const formatTime = (date) => date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const formatTripDate = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return date.toLocaleString();
  };

  const getMany2OneLabel = (value) => {
    if (Array.isArray(value)) return value[1] || value[0] || "";
    if (value && typeof value === "object") return value.display_name || value.name || "";
    return value ? String(value) : "";
  };

  const getTripRouteLabel = (trip) => {
    const loadingLocation = getMany2OneLabel(trip?.loading_location_id);
    const unloadingLocation = getMany2OneLabel(trip?.unloading_location_id);

    if (loadingLocation || unloadingLocation) {
      return `${loadingLocation || "-"} -> ${unloadingLocation || "-"}`;
    }

    return `${sourceLocation} -> ${destinationLocation}`;
  };

  const buildTripSearchPayload = (vehicleId) => ({
    jsonrpc: "2.0",
    method: "call",
    params: {
      model: "trip",
      method: "search_read",
      args: [],
      kwargs: {
        domain: [
          ["trip_status", "=", "trip_created"],
          ["vehicle_id", "=", vehicleId],
        ],
        fields: [
          "display_name",
          "trip_status",
          "vehicle_id",
          "driver_id",
          "create_date",
          "loading_location_id",
          "unloading_location_id"
        ],
      },
    },
    id: Date.now(),
  });

  const buildStartTripPayload = (tripId, userId) => ({
    jsonrpc: "2.0",
    method: "call",
    params: {
      model: "trip",
      method: "action_trip_started",
      args: [[tripId]],
      kwargs: {
        context: {
          lang: "en_US",
          tz: "Asia/Calcutta",
          uid: userId,
        },
      },
    },
    id: Date.now(),
    
  });

  const normalizeVehicleNumber = (value) => value.trim().replace(/\s+/g, "").toUpperCase();

  const imagePickerOptions = {
    mediaType: "photo",
    maxWidth: 500,
    maxHeight: 500,
    quality: 0.8,
    saveToPhotos: true,
  };

  const openRouteInGoogleMaps = async () => {
    const primaryTrip = activeTripRows?.[0];
    const targetSource =
      getMany2OneLabel(primaryTrip?.loading_location_id) ||
      sourceDraft.trim() ||
      sourceLocation;
    const targetDestination =
      getMany2OneLabel(primaryTrip?.unloading_location_id) ||
      destinationDraft.trim() ||
      destinationLocation;
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(targetSource)}&destination=${encodeURIComponent(targetDestination)}&travelmode=driving`;

    try {
      await Linking.openURL(mapsUrl);
    } catch (error) {
      Alert.alert(t("map_error"), t("unable_to_open_google_maps"));
    }
  };

  const handleOpenRouteModal = () => {
    const primaryTrip = activeTripRows?.[0];
    setSourceDraft(getMany2OneLabel(primaryTrip?.loading_location_id) || sourceLocation);
    setDestinationDraft(getMany2OneLabel(primaryTrip?.unloading_location_id) || destinationLocation);
    setShowRouteModal(true);
  };

  const handleSaveRoute = () => {
    const cleanedSource = sourceDraft.trim();
    const cleaned = destinationDraft.trim();
    if (!cleanedSource || !cleaned) {
      Alert.alert(t("required"), t("please_enter_route_location"));
      return;
    }
    setSourceLocation(cleanedSource);
    setDestinationLocation(cleaned);
    setShowRouteModal(false);
  };

  useEffect(() => {
    const cleanedVehicleNumber = normalizeVehicleNumber(vehicleNumber);

    if (!cleanedVehicleNumber) {
      setSearchedVehicleNumber("");
      setTripResults([]);
      setIsTripSearching(false);
      return;
    }

    const timer = setTimeout(() => {
      setSearchedVehicleNumber(cleanedVehicleNumber);
      setTripResults([]);
      setIsTripSearching(true);
      dispatch(
        postcreatevisit(
          buildTripSearchPayload(cleanedVehicleNumber),
          "currentTripList"
        )
      );
    }, 500);

    return () => clearTimeout(timer);
  }, [dispatch, vehicleNumber]);

  useEffect(() => {
    if (!isTripSearching || !searchedVehicleNumber) return;

    if (tripListLoading) {
      return;
    }

    if (Array.isArray(tripListData)) {
      setTripResults(tripListData);
      setIsTripSearching(false);
      return;
    }

    if (tripListError) {
      setTripResults([]);
      setIsTripSearching(false);
      Alert.alert("Trip Search Failed", tripListError?.message || String(tripListError));
    }
  }, [isTripSearching, searchedVehicleNumber, tripListData, tripListError, tripListLoading]);

  const activeTripRows = tripResults;

  useEffect(() => {
    if (!isStartingTrip || !startTripRequestKey) return;
    if (startTripLoading) return;

    if (startTripError) {
      setIsStartingTrip(false);
      setStartTripRequestKey(null);
      Alert.alert("Trip Start Failed", startTripError?.message || String(startTripError));
      return;
    }

    if (startTripData == null) {
      return;
    }

    if (startTripData !== undefined) {
      const selectedTrip = activeTripRows?.[0];
      const tripSource = getMany2OneLabel(selectedTrip?.loading_location_id) || sourceLocation;
      const tripDestination = getMany2OneLabel(selectedTrip?.unloading_location_id) || destinationLocation;

      const activeTrip = createActiveTrip({
        sourceLocation: tripSource,
        destinationLocation: tripDestination,
        departureTime,
        backendTripId: selectedTrip.id,
        driverId: Array.isArray(selectedTrip?.driver_id) ? selectedTrip.driver_id[0] : selectedTrip?.driver_id?.id ?? selectedTrip?.driver_id ?? null,
        driverName: getMany2OneLabel(selectedTrip?.driver_id),
        vehicleId: Array.isArray(selectedTrip?.vehicle_id) ? selectedTrip.vehicle_id[0] : selectedTrip?.vehicle_id?.id ?? selectedTrip?.vehicle_id ?? null,
        vehicleNumber: searchedVehicleNumber || vehicleNumber || getMany2OneLabel(selectedTrip?.vehicle_id),
      });

      saveActiveTrip(activeTrip)
        .then(() => {
          setIsStartingTrip(false);
          setStartTripRequestKey(null);
          navigation?.goBack();
        })
        .catch((error) => {
          setIsStartingTrip(false);
          setStartTripRequestKey(null);
          Alert.alert("Trip Started", error?.message || "Trip started, but local save failed.");
        });
    }
  }, [
    isStartingTrip,
    startTripRequestKey,
    startTripLoading,
    startTripError,
    startTripData,
    activeTripRows,
    departureTime,
    destinationLocation,
    navigation,
    sourceLocation,
  ]);

  const onChangeTime = (event, selectedDate) => {
    if (Platform.OS === "android") {
      setShowTimePicker(false);
    }
    if (event.type === "dismissed") return;
    if (selectedDate) {
      setDepartureTime(selectedDate);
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

const handleImageResponse = (response, sourceLabel) => {
  console.log("IMAGE RESPONSE:", JSON.stringify(response, null, 2));

  if (response.didCancel) return;

  if (response.errorCode) {
    console.log("ERROR:", response.errorCode);
    console.log("MESSAGE:", response.errorMessage);
    return;
  }

  const asset = response.assets?.[0];

  console.log("ASSET:", asset);

  if (asset?.uri) {
    setOdometerImage(asset.uri);
  }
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

  const handleStartTrip = async () => {
    Animated.sequence([
      Animated.timing(startScale, { toValue: 0.96, duration: 90, useNativeDriver: true }),
      Animated.spring(startScale, { toValue: 1, useNativeDriver: true }),
    ]).start();

    if (isStartingTrip) {
      return;
    }

    const selectedTrip = activeTripRows?.[0];

    if (!selectedTrip?.id) {
      Alert.alert("Trip not found", "Please search a vehicle number and load the current trip first.");
      return;
    }

    try {
      setIsStartingTrip(true);
      const requestKey = `startTripAction_${Date.now()}`;
      setStartTripRequestKey(requestKey);
      const userId = Number((await AsyncStorage.getItem("user_id")) || 0);
      const payload = buildStartTripPayload(selectedTrip.id, userId);
      console.log("START BUTTON PAYLOAD");
      console.log(JSON.stringify(payload, null, 2));
      dispatch(postcreatevisit(payload, requestKey));
    } catch (error) {
      setIsStartingTrip(false);
      setStartTripRequestKey(null);
      Alert.alert("Trip Start Failed", error?.message || "Unable to start the trip.");
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar translucent={false}/>

      <Animated.View style={[styles.header, animated(a0)]}>
        <View style={styles.headerCircleOne} />
        <View style={styles.headerCircleTwo} />

        <View style={styles.headerTopRow}>
          <TouchableOpacity style={styles.headerIconBtn} onPress={() => navigation.goBack()} activeOpacity={0.75}>
            <Ionicons name="arrow-back" size={21} color={C.white} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>{t("start_trip")}</Text>

          <TouchableOpacity style={styles.headerIconBtn} activeOpacity={0.75}>
            <Feather name="more-horizontal" size={20} color={C.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.heroRow}>
          <View style={styles.heroBadge}>
            <MaterialIcons name="local-shipping" size={18} color={C.primaryDark} />
            <Text style={styles.heroBadgeText}>{t("start_trip_ready")}</Text>
          </View>
          <Text style={styles.heroSubtitle}>{t("start_trip_subtitle")}</Text>
        </View>
      </Animated.View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={animated(a1)}>
          <View style={styles.vehicleSearchCard}>
            <Text style={styles.vehicleSearchLabel}>{t("vehicle_number")}</Text>
            <View style={styles.vehicleSearchInputWrap}>
              <MaterialIcons name="local-shipping" size={18} color={C.muted} />
              <TextInput
                value={vehicleNumber}
                onChangeText={(text) => {
                  setVehicleNumber(text);
                  setTripResults([]);
                  setIsTripSearching(false);
                  setSearchedVehicleNumber("");
                }}
                placeholder={t("enter_vehicle_number")}
                placeholderTextColor={C.muted}
                style={styles.vehicleSearchInput}
                autoCapitalize="characters"
                autoCorrect={false}
                returnKeyType="search"
              />
              {isTripSearching ? (
                <MaterialIcons name="hourglass-top" size={18} color={C.primary} />
              ) : (
                <Feather name="search" size={18} color={C.muted} />
              )}
            </View>
            <Text style={styles.vehicleSearchHint}>
              {isTripSearching
                ? "Searching current trips..."
                : searchedVehicleNumber
                ? `Showing created trips for ${searchedVehicleNumber}`
                : "Enter a vehicle number to load current trips"}
            </Text>
          </View>
        </Animated.View>

        {activeTripRows.length > 0 && (
          <Animated.View style={animated(a2)}>
            <View style={styles.tripListWrap}>
              <Text style={styles.tripListTitle}>Current Trip List</Text>
              {activeTripRows.map((trip, index) => {
                const driverValue = Array.isArray(trip?.driver_id)
                  ? trip.driver_id[1] || trip.driver_id[0]
                  : trip?.driver_id || "-";
                const routeValue = getTripRouteLabel(trip);

                return (
                  <View key={`${trip?.display_name || "trip"}-${index}`} style={styles.tripRowCard}>
                    <View style={styles.tripRowTop}>
                      <Text style={styles.tripRowTitle} numberOfLines={1}>
                        {trip?.display_name || "Trip"}
                      </Text>
                      <View style={styles.tripStatusPill}>
                        <Text style={styles.tripStatusText}>{trip?.trip_status || "-"}</Text>
                      </View>
                    </View>
                    <Text style={styles.tripMetaText}>Route: {routeValue}</Text>
                    <Text style={styles.tripMetaText}>Vehicle: {trip?.vehicle_id || searchedVehicleNumber || "-"}</Text>
                    <Text style={styles.tripMetaText}>Driver: {driverValue}</Text>
                    <Text style={styles.tripMetaText}>Created: {formatTripDate(trip?.create_date)}</Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        )}

        <Animated.View style={animated(a2)}>
          <InfoCard
            icon="place"
            label={t("route")}
            value={getTripRouteLabel(activeTripRows?.[0])}
            iconBg={C.successSoft}
            iconColor={C.success}
            onPress={handleOpenRouteModal}
          />

          <InfoCard
            icon="schedule"
            label={t("departure")}
            value={formatTime(departureTime)}
            iconBg={C.warningSoft}
            iconColor={C.warning}
            onPress={() => setShowTimePicker(true)}
          />
        </Animated.View>

        <Animated.View style={animated(a3)}>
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
                      <Feather name="camera" size={30} color={C.subtext} />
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
        </Animated.View>

        <Animated.View style={[{ transform: [{ scale: startScale }] }, animated(a4)]}>
          <TouchableOpacity activeOpacity={0.9} onPress={handleStartTrip}>
            <View style={[styles.startBtn, odometerImage && styles.startBtnActive]}>
              <MaterialIcons name="play-circle-filled" size={30} color={C.white} />
              <View style={styles.startBtnText}>
                <Text style={styles.startBtnTitle}>{t("start_trip")}</Text>
                <Text style={styles.startBtnSub}>
                  {odometerImage ? t("all_set_begin_journey") : t("tap_after_uploading_odometer")}
                </Text>
              </View>
              <MaterialIcons name="arrow-forward-ios" size={16} color="rgba(255,255,255,0.85)" />
            </View>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>

      {showTimePicker && (
        <DateTimePicker
          value={departureTime}
          mode="time"
          is24Hour={false}
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onChangeTime}
        />
      )}

      <Modal transparent visible={showRouteModal} animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setShowRouteModal(false)} />
        <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t("route_destination")}</Text>

          <Text style={styles.modalLabel}>{t("source")}</Text>
          <TextInput
            value={sourceDraft}
            onChangeText={setSourceDraft}
            placeholder={t("enter_source_location")}
            placeholderTextColor={C.muted}
            style={styles.input}
          />

          <Text style={styles.modalLabel}>{t("destination")}</Text>
          <TextInput
            value={destinationDraft}
            onChangeText={setDestinationDraft}
            placeholder={t("enter_destination")}
            placeholderTextColor={C.muted}
            style={styles.input}
          />

          <TouchableOpacity style={styles.mapBtn} onPress={openRouteInGoogleMaps}>
            <Text style={styles.mapBtnText}>{t("open_in_google_maps")}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveRoute}>
            <Text style={styles.saveBtnText}>{t("save_destination")}</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default StartTripScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    backgroundColor: C.primaryDark,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 20,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: "hidden",
    shadowColor: "#0B265F",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 8,
  },
  headerCircleOne: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -80,
    right: -32,
    backgroundColor: "rgba(80,140,255,0.32)",
  },
  headerCircleTwo: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    bottom: -52,
    left: -30,
    backgroundColor: "rgba(156,193,255,0.26)",
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: C.white,
    fontSize: 22,
    fontWeight: "800",
  },
  heroRow: {
    marginTop: 14,
  },
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCEAFF",
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 7,
    gap: 6,
  },
  heroBadgeText: {
    color: C.primaryDark,
    fontSize: 12,
    fontWeight: "700",
  },
  heroSubtitle: {
    marginTop: 10,
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    lineHeight: 19,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 34,
    gap: 12,
  },
  vehicleSearchCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
  },
  vehicleSearchLabel: {
    fontSize: 11,
    color: C.subtext,
    marginBottom: 8,
    fontWeight: "700",
  },
  vehicleSearchInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    paddingHorizontal: 12,
    backgroundColor: C.surfaceSoft,
    minHeight: 46,
  },
  vehicleSearchInput: {
    flex: 1,
    color: C.text,
    fontSize: 14,
    fontWeight: "700",
    paddingVertical: 0,
  },
  vehicleSearchHint: {
    marginTop: 8,
    fontSize: 11,
    color: C.muted,
  },
  tripListWrap: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 12,
    gap: 10,
  },
  tripListTitle: {
    fontSize: 13,
    color: C.primaryDark,
    fontWeight: "800",
  },
  tripRowCard: {
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    padding: 12,
    backgroundColor: C.surfaceSoft,
  },
  tripRowTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: 8,
  },
  tripRowTitle: {
    flex: 1,
    color: C.text,
    fontSize: 14,
    fontWeight: "800",
  },
  tripStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: C.primarySoft,
  },
  tripStatusText: {
    fontSize: 11,
    fontWeight: "800",
    color: C.primaryDark,
  },
  tripMetaText: {
    fontSize: 12,
    color: C.subtext,
    lineHeight: 18,
  },
  infoCard: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    marginBottom: 10,
  },
  infoCardIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  infoTextWrap: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
  },
  infoCardLabel: {
    fontSize: 11,
    color: C.subtext,
    marginBottom: 2,
  },
  infoCardValue: {
    fontSize: 14,
    color: C.text,
    fontWeight: "700",
  },
  imageCard: {
    height: 250,
    borderRadius: 22,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  imagePreview: {
    width: "100%",
    height: "100%",
    resizeMode: "cover",
  },
  imageOverlayBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "rgba(248,251,255,0.95)",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.successSoft,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  verifiedText: {
    fontSize: 12,
    fontWeight: "700",
    color: C.success,
  },
  retakeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.primarySoft,
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  retakeText: {
    fontSize: 12,
    fontWeight: "700",
    color: C.primary,
  },
  placeholderInner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  uploadTouchArea: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.surfaceSoft,
  },
  orbitWrap: {
    width: 110,
    height: 110,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  pulseRingWrap: {
    position: "absolute",
    width: 110,
    height: 110,
    alignItems: "center",
    justifyContent: "center",
  },
  ringSegment: {
    position: "absolute",
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(15,74,207,0.25)",
    top: 0,
    left: "50%",
    marginLeft: -3,
  },
  cameraCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: C.white,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.border,
    zIndex: 1,
  },
  orbitDot: {
    position: "absolute",
    bottom: 12,
    right: 12,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.primary,
    opacity: 0.8,
    zIndex: 2,
  },
  phTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: C.text,
  },
  phSub: {
    fontSize: 13,
    color: C.subtext,
  },
  tapChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.primarySoft,
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 6,
    marginTop: 3,
  },
  tapChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: C.primary,
  },
  startBtn: {
    backgroundColor: C.primary,
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 9,
  },
  startBtnActive: {
    backgroundColor: C.success,
    shadowColor: C.success,
  },
  startBtnText: {
    flex: 1,
  },
  startBtnTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: C.white,
  },
  startBtnSub: {
    marginTop: 2,
    fontSize: 12,
    lineHeight: 17,
    color: "rgba(255,255,255,0.85)",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.36)",
  },
  modalCard: {
    position: "absolute",
    left: 16,
    right: 16,
    top: "22%",
    backgroundColor: C.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: C.text,
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 13,
    color: C.subtext,
    marginBottom: 5,
  },
  readOnlyField: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceSoft,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  readOnlyText: {
    color: C.text,
    fontWeight: "700",
  },
  input: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceSoft,
    color: C.text,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  mapBtn: {
    borderRadius: 12,
    backgroundColor: C.successSoft,
    paddingVertical: 12,
    alignItems: "center",
    marginBottom: 8,
  },
  mapBtnDisabled: {
    opacity: 0.7,
  },
  mapBtnText: {
    color: C.success,
    fontWeight: "800",
  },
  fuelPopupText: {
    color: C.subtext,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 10,
  },
  fuelHintCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.border,
    backgroundColor: C.surfaceSoft,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 10,
  },
  fuelHintText: {
    flex: 1,
    color: C.text,
    fontWeight: "700",
  },
  saveBtn: {
    borderRadius: 12,
    backgroundColor: C.primary,
    paddingVertical: 12,
    alignItems: "center",
  },
  saveBtnText: {
    color: C.white,
    fontWeight: "800",
  },
});
