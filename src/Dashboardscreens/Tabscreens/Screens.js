import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Alert,
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Linking,
  Modal,
} from "react-native";
import ScreenWrapper from "../../components/ScreenWrapper";
import Icon from "react-native-vector-icons/MaterialCommunityIcons";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import i18n from "i18next";
import { useTranslation } from "react-i18next";
import { LANGUAGE_KEY } from "../../i18n";
import { useNavigation } from "@react-navigation/native";
import Geolocation from "react-native-geolocation-service";
import { requestLocationPermission } from "../../LoginModule/commonutils/LocationService";
import { closeActiveTrip, loadActiveTrip, saveActiveTrip } from "../commonutils/TripStorage";
import { ApiMethod, endPoint, setBaseUrl } from "../../services/Apicall";


const C = {
  bg: "#F2F6FF",
  white: "#FFFFFF",
  text: "#0F172A",
  sub: "#3e3d3d",
  border: "#E2E8F0",
  primary: "#0B3A99",
  green:"#16A34A",
  primarySoft: "#E8EEFF",
  success: "#16A34A",
  danger: "#DC2626",
  warning: "#D97706",
  teal: "#0F766E",
};
const CARD_META = {
  start_trip: { icon: "play-circle-outline", color: "#16A34A", bg: "#EAFBF1", route: "StartTripScreen" },
  advance_request: { icon: "currency-inr",color: "#516A6B", bg: "#E8E6D8", route: "AdvanceRequestScreen"},
  trip_advance: { icon: "truck-fast-outline", color: "#7C3AED", bg: "#F3E8FF", route: "AdvanceRequestScreen" },
  maintenance_advance: { icon: "tools", color: "#0F766E", bg: "#EAFBF7", route: "AdvanceRequestScreen" },
  diesel_fill: { icon: "fuel", color: "#BD9B16", bg: "#F2F9CF", route: "DieselFillScreen" },
  driver_request: { icon: "account-arrow-right-outline", color: "#1D4ED8", bg: "#E0ECFF", route: "DriverRequestScreen" },
  breakdown: { icon: "truck-remove-outline", color: "#EA580C", bg: "#F8E0DE", route: "BreakdownScreen" },
  tyre_request: { icon: "tire", color: "#170d29", bg: "#F2EAFE", route: "TyreRequestScreen" },
  maintenance: { icon: "tools", color: "#0F766E", bg: "#EAFBF7", route: "MaintenanceScreen" },
  fasttag_recharge: { icon: "boom-gate-arrow-up", color: "#306b19", bg: "#e8f7e2", route: "FasttagRechargeScreen" },
};

const CARD_IMAGES = {
  advance_request: require("../../assets/cash.png"),
  trip_advance: require("../../assets/tripad.png"),
  maintenance_advance: require("../../assets/maintad.png"),
  diesel_fill: require("../../assets/diesel.jpg"),
  driver_request: require("../../assets/leave.png"),
  breakdown: require("../../assets/breakdown.jpg"),
  tyre_request: require("../../assets/tyre.jpg"),
  maintenance: require("../../assets/main.png"),
  fasttag_recharge: require("../../assets/Fastag.png"),
};

const REQUEST_TYPE_LOOKUP = {
  advance_request: {
    searchName: "Operation Expense",
    matches: ["operation expense"],
  },
  trip_advance: {
    searchName: "Trip Advance",
    matches: ["trip advance"],
  },
  maintenance_advance: {
    searchName: "Maintenance Advance",
    matches: ["maintenance advance"],
  },
  diesel_fill: {
    searchName: "Diesel Expense",
    matches: ["diesel expense"],
  },
  fasttag_recharge: {
    searchName: "Toll Expense",
    matches: ["toll expense"],
  },
  driver_request: {
    searchName: "Leave Request",
    matches: ["leave request"],
  },
  breakdown: {
    searchName: "Maintenance Expense",
    matches: ["maintenance expense"],
  },
  maintenance: {
    searchName: "Maintenance Expense",
    matches: ["maintenance expense"],
  },
  tyre_request: {
    searchName: "Tyre Request",
    matches: ["tyre request"],
  },
};

const SPEED_LIMIT_KMPH = 80;
const SLOW_SPEED_KMPH = 20;
const TEST_SERVER_URL = "https://testsvtl.biztechnovations.com";

const normalizeServerUrl = (value) => {
  const cleanValue = String(value || "").trim();
  if (!cleanValue) return TEST_SERVER_URL;
  return /^https?:\/\//i.test(cleanValue) ? cleanValue : `https://${cleanValue}`;
};

const buildOdooContext = (uid = 330) => ({
  lang: "en_US",
  tz: "Asia/Calcutta",
  uid,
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
        item?.name?.trim?.() || item?.name || item?.display_name?.trim?.() || item?.display_name || "";
      return name ? { id, name, label: name } : null;
    })
    .filter(Boolean);
};

const normalizeRequestTypeOptions = (response) => {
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
      if (typeof item === "string") {
        const cleanName = item.trim();
        return cleanName ? { id: null, name: cleanName, label: cleanName } : null;
      }
      const id = item?.id ?? null;
      const name = item?.name?.trim?.() || item?.name || "";
      const remarks = item?.remarks?.trim?.() || item?.remarks || "";
      const label =
        name && remarks && name !== remarks ? `${name} - ${remarks}` : name || remarks || item?.display_name || "";
      return label ? { id, name, label } : null;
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
    for (const key of ["id", "res_id", "resId", "record_id", "recordId"]) {
      const found = findRecordIdDeep(value[key]);
      if (found != null) return found;
    }
    for (const nestedValue of Object.values(value)) {
      const found = findRecordIdDeep(nestedValue);
      if (found != null) return found;
    }
  }
  return null;
};

const extractRecordId = (response) => {
  const result = response?.data?.result ?? response?.result ?? response?.data ?? response;
  return findRecordIdDeep(result);
};

const toRadians = (value) => (value * Math.PI) / 180;

const getDistanceMeters = (from, to) => {
  const earthRadiusMeters = 6371000;
  const latDelta = toRadians(to.latitude - from.latitude);
  const lonDelta = toRadians(to.longitude - from.longitude);
  const startLat = toRadians(from.latitude);
  const endLat = toRadians(to.latitude);

  const a =
    Math.sin(latDelta / 2) * Math.sin(latDelta / 2) +
    Math.cos(startLat) *
      Math.cos(endLat) *
      Math.sin(lonDelta / 2) *
      Math.sin(lonDelta / 2);

  return earthRadiusMeters * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const formatSpeed = (speed) => `${Math.round(speed)} km/h`;

const formatTripLabel = (value) => {
  if (Array.isArray(value)) return value[1] || value[0] || "";
  if (value && typeof value === "object") return value.display_name || value.name || "";
  return value ? String(value) : "";
};

const getSpeedAlert = (speed, t) => {
  if (speed > SPEED_LIMIT_KMPH) {
    return {
      icon: "alert-octagon",
      title: t("speed_too_fast_title"),
      message: t("speed_too_fast_message"),
      color: C.danger,
      bg: "#FEE2E2",
    };
  }

  if (speed === 0) {
    return {
      icon: "pause-circle",
      title: t("speed_stopped_title"),
      message: t("speed_stopped_message"),
      color: C.warning,
      bg: "#FEF3C7",
    };
  }

  if (speed > 0 && speed < SLOW_SPEED_KMPH) {
    return {
      icon: "alert",
      title: t("speed_slow_title"),
      message: t("speed_slow_message"),
      color: C.warning,
      bg: "#FEF3C7",
    };
  }

  return {
    icon: "check-circle",
    title: t("speed_good_title"),
    message: t("speed_good_message"),
    color: C.success,
    bg: "#DCFCE7",
  };
};

const ActionCard = ({ cardKey,icon, title, color, bg, onPress, animStyle, delayIndex, disabled }) => {
  const pulse = useRef(new Animated.Value(1)).current;
  const imageSource = CARD_IMAGES[cardKey];

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.delay(delayIndex * 140),
        Animated.timing(pulse, { toValue: 1.05, duration: 650, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.delay(1800),
      ])
    ).start();
  }, [pulse, delayIndex]);

  return (
    <Animated.View style={[styles.cardWrap, animStyle, disabled && styles.cardWrapDisabled]}>
      <TouchableOpacity
          style={[
    styles.card,
    cardKey === "advance_request" && {
      backgroundColor: "#cdbcab",
      borderColor: "#e9f7e6",
    },
    cardKey === "trip_advance" && {
      backgroundColor: "#C4B5FD",
    },
    cardKey === "maintenance_advance" && {
      backgroundColor: "#7DD3FC",
    },
            cardKey === "driver_request" && {
      backgroundColor: "#65b9f8", },
        cardKey === "diesel_fill" && {
      backgroundColor: "#D0BE24", },
        cardKey === "breakdown" && {
      backgroundColor: "#D6776B", },
     cardKey === "maintenance" && {
      backgroundColor: "#50ACA6", },
      cardKey === "fasttag_recharge" && {
      backgroundColor: "#FAC8A5", },
            cardKey === "tyre_request" && {
      backgroundColor: "#E0D49B", },
    disabled && styles.cardDisabled,
  ]}
        onPress={disabled ? undefined : onPress}
        activeOpacity={0.9}
        disabled={disabled}
      >
<Animated.View
  style={[
    imageSource ? styles.cardImageWrap : styles.iconWrap,
    {
      backgroundColor: imageSource ? "transparent" : bg,
      transform: [{ scale: pulse }],
    },
  ]}
>
  {imageSource ? (
    <Image
      source={imageSource}
      style={styles.cardImage}
      resizeMode="contain"
    />
  ) : (
    <Icon name={icon} size={28} color={color} />
  )}
</Animated.View>
        <Text style={styles.cardText} numberOfLines={2}>{title}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const FeaturedStartCard = ({ badge, title, subtitle, actionLabel, onPress, animStyle }) => (
  <Animated.View style={[styles.featuredCardWrap, animStyle]}>
    <TouchableOpacity style={styles.featuredCard} activeOpacity={0.92} onPress={onPress}>
      <View style={styles.featuredCardAccent} />
      <View style={styles.featuredCardContent}>
        <View style={styles.featuredCardBadge}>
          <Icon name="play-circle-outline" size={18} color={C.primary} />
          <Text style={styles.featuredCardBadgeText}>{badge}</Text>
        </View>

        <Text style={styles.featuredCardTitle}>{title}</Text>
        <Text style={styles.featuredCardSubtitle}>{subtitle}</Text>

        <View style={styles.featuredCardFooter}>
          <View style={styles.featuredCardPill}>
            <Icon name="upload" size={13} color={C.primary} />
            <Text style={styles.featuredCardPillText}>{actionLabel}</Text>
          </View>
          <MaterialIcons name="arrow-forward-ios" size={16} color={C.border} />
        </View>
      </View>

      <View style={styles.featuredCardOrb} />
    </TouchableOpacity>
  </Animated.View>
);

const HelplineCard = ({ icon, title, subtitle, color, onPress, }) => (
  <TouchableOpacity style={styles.helplineCard} activeOpacity={0.9} onPress={onPress}>
    <View style={[styles.helplineIcon, { backgroundColor: `${color}20` }]}>
      <Icon name={icon} size={22} color={color} />
    </View>
    <View style={{ marginLeft: 10, flex: 1 }}>
      <Text style={styles.hlTitle}>{title}</Text>
      <Text style={styles.hlSub}>{subtitle}</Text>
    </View>
    <MaterialIcons name="call" size={19} color={color} />
  </TouchableOpacity>
);

const ProcessButton = ({ label, selected, onPress, disabled }) => (
  <TouchableOpacity
    activeOpacity={0.85}
    onPress={onPress}
    disabled={disabled}
    hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
    style={[styles.processBtn, selected && styles.processBtnSelected, disabled && styles.processBtnDisabled]}
  >
    <Text style={[styles.processBtnText, selected && styles.processBtnTextSelected]}>{label}</Text>
  </TouchableOpacity>
);

const ProcessSection = ({ title, value, onChange, disabledSteps = [], busy }) => (
  <View style={styles.processSection}>
    <Text style={styles.processSectionTitle}>{title}</Text>
    <View style={styles.processBtnRow}>
      {["reached", "in", "out"].map((item) => (
        <ProcessButton
          key={`${title}-${item}`}
          label={item.toUpperCase()}
          selected={value === item}
          disabled={busy || disabledSteps.includes(item)}
          onPress={() => onChange(item)}
        />
      ))}
    </View>
  </View>
);

const Screens = () => {
  const { t } = useTranslation();
  const navigation = useNavigation();
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [speedStatus, setSpeedStatus] = useState(t("speed_status_starting_gps"));
  const [speedAccuracy, setSpeedAccuracy] = useState(null);
  const [lastSpeedUpdate, setLastSpeedUpdate] = useState("--");
  const [currentTrip, setCurrentTrip] = useState(null);
  const [activeProcess, setActiveProcess] = useState("loading");
  const [loadingStage, setLoadingStage] = useState("reached");
  const [unloadingStage, setUnloadingStage] = useState("reached");
  const [loadingProcessId, setLoadingProcessId] = useState(null);
  const [unloadingProcessId, setUnloadingProcessId] = useState(null);
  const [isProcessBusy, setIsProcessBusy] = useState(false);
  const [loadingCompletedSteps, setLoadingCompletedSteps] = useState([]);
  const [unloadingCompletedSteps, setUnloadingCompletedSteps] = useState([]);
  const [selectedRequestCard, setSelectedRequestCard] = useState(null);
  const [isRequestSubmitting, setIsRequestSubmitting] = useState(false);

  const heroFade = useRef(new Animated.Value(0)).current;
  const heroY = useRef(new Animated.Value(16)).current;
  const cardsAnim = useRef(Array.from({ length: 10 }, () => new Animated.Value(0))).current;
  const heroFloat = useRef(new Animated.Value(0)).current;
  const mapPulse = useRef(new Animated.Value(1)).current;
  const tripAlertPulse = useRef(new Animated.Value(0)).current;
  const tripAlertLoopRef = useRef(null);
  const speedWatchId = useRef(null);
  const lastPositionRef = useRef(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(heroFade, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(heroY, { toValue: 0, duration: 650, useNativeDriver: true }),
    ]).start();

    Animated.stagger(
      65,
      cardsAnim.map((a) =>
        Animated.timing(a, { toValue: 1, duration: 420, useNativeDriver: true })
      )
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(heroFloat, { toValue: -4, duration: 2200, useNativeDriver: true }),
        Animated.timing(heroFloat, { toValue: 0, duration: 2200, useNativeDriver: true }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(mapPulse, { toValue: 1.06, duration: 1000, useNativeDriver: true }),
        Animated.timing(mapPulse, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();
  }, [heroFade, heroY, cardsAnim, heroFloat, mapPulse]);

  const tripSpeedMode = currentTrip?.status !== "In Progress"
    ? "idle"
    : currentSpeed > 50
    ? "overspeed"
    : currentSpeed < 30
    ? "slow"
    : "normal";

  useEffect(() => {
    if (tripAlertLoopRef.current) {
      tripAlertLoopRef.current.stop();
      tripAlertLoopRef.current = null;
    }

    tripAlertPulse.stopAnimation();
    tripAlertPulse.setValue(0);

    if (tripSpeedMode === "slow" || tripSpeedMode === "overspeed") {
      tripAlertLoopRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(tripAlertPulse, { toValue: 1, duration: 700, useNativeDriver: true }),
          Animated.timing(tripAlertPulse, { toValue: 0, duration: 700, useNativeDriver: true }),
        ])
      );
      tripAlertLoopRef.current.start();
    }

    return () => {
      if (tripAlertLoopRef.current) {
        tripAlertLoopRef.current.stop();
        tripAlertLoopRef.current = null;
      }
    };
  }, [tripSpeedMode, tripAlertPulse]);

  useEffect(() => {
    let isMounted = true;

    const syncActiveTrip = async () => {
      try {
        const savedTrip = await loadActiveTrip();
        if (isMounted) {
          setCurrentTrip(savedTrip);
          setActiveProcess(savedTrip?.processFlow || "loading");
          setLoadingStage(savedTrip?.loadingStage || "reached");
          setUnloadingStage(savedTrip?.unloadingStage || "reached");
          setLoadingCompletedSteps(
            resolveCompletedSteps(
              savedTrip?.loadingCompletedSteps,
              savedTrip?.loadingStage,
              getLoadingStepsForStage
            )
          );
          setUnloadingCompletedSteps(
            resolveCompletedSteps(
              savedTrip?.unloadingCompletedSteps,
              savedTrip?.unloadingStage,
              getUnloadingStepsForStage
            )
          );
          setLoadingProcessId(savedTrip?.loadingProcessId || null);
          setUnloadingProcessId(savedTrip?.unloadingProcessId || null);
        }
      } catch (error) {
        console.log("Load Active Trip Error", error);
      }
    };

    syncActiveTrip();
    const unsubscribe = navigation.addListener("focus", syncActiveTrip);

    return () => {
      isMounted = false;
      if (typeof unsubscribe === "function") unsubscribe();
    };
  }, [navigation]);

  useEffect(() => {
    let isMounted = true;

    const syncProcessFromBackend = async () => {
      if (!currentTrip?.backendTripId) return;

      try {
        const backendTripId = currentTrip.backendTripId;
        const [loadingId, unloadingId] = await Promise.all([
          loadingProcessId || fetchProcessId("loading.process", backendTripId),
          unloadingProcessId || fetchProcessId("unloading.process", backendTripId),
        ]);

        if (!isMounted) return;

        const nextProcessFlow = currentTrip.processFlow || (unloadingId ? "unloading" : "loading");
        const nextLoadingStage = currentTrip.loadingStage || "reached";
        const nextUnloadingStage = currentTrip.unloadingStage || "reached";

        setLoadingProcessId(loadingId || null);
        setUnloadingProcessId(unloadingId || null);
        setActiveProcess(nextProcessFlow);
        setLoadingStage(nextLoadingStage);
        setUnloadingStage(nextUnloadingStage);
        setLoadingCompletedSteps(
          resolveCompletedSteps(
            currentTrip.loadingCompletedSteps,
            nextLoadingStage,
            getLoadingStepsForStage
          )
        );
        setUnloadingCompletedSteps(
          resolveCompletedSteps(
            currentTrip.unloadingCompletedSteps,
            nextUnloadingStage,
            getUnloadingStepsForStage
          )
        );

        if (
          loadingId !== currentTrip.loadingProcessId ||
          unloadingId !== currentTrip.unloadingProcessId ||
          nextProcessFlow !== currentTrip.processFlow
        ) {
          await saveActiveTrip({
            ...currentTrip,
            loadingProcessId: loadingId || null,
            unloadingProcessId: unloadingId || null,
            processFlow: nextProcessFlow,
            loadingStage: nextLoadingStage,
            unloadingStage: nextUnloadingStage,
            loadingCompletedSteps:
              resolveCompletedSteps(
                currentTrip.loadingCompletedSteps,
                nextLoadingStage,
                getLoadingStepsForStage
              ),
            unloadingCompletedSteps:
              resolveCompletedSteps(
                currentTrip.unloadingCompletedSteps,
                nextUnloadingStage,
                getUnloadingStepsForStage
              ),
          });
        }
      } catch (error) {
        console.log("Sync Process From Backend Error", error);
      }
    };

    syncProcessFromBackend();

    return () => {
      isMounted = false;
    };
  }, [currentTrip]);

  useEffect(() => {
    let isMounted = true;

    const updateSpeedFromPosition = (position) => {
      const { coords, timestamp } = position;
      const measuredSpeed =
        typeof coords.speed === "number" && coords.speed >= 0
          ? coords.speed * 3.6
          : null;
      let nextSpeed = measuredSpeed;

      if (nextSpeed === null && lastPositionRef.current) {
        const previous = lastPositionRef.current;
        const seconds = Math.max((timestamp - previous.timestamp) / 1000, 1);
        const meters = getDistanceMeters(previous.coords, coords);
        nextSpeed = (meters / seconds) * 3.6;
      }

      lastPositionRef.current = { coords, timestamp };

      if (!isMounted || nextSpeed === null || Number.isNaN(nextSpeed)) return;

      const cleanSpeed = Math.max(0, nextSpeed);
      setCurrentSpeed(cleanSpeed);
      setSpeedAccuracy(typeof coords.accuracy === "number" ? Math.round(coords.accuracy) : null);
      setLastSpeedUpdate(
        new Date(timestamp || Date.now()).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      );
      if (cleanSpeed > SPEED_LIMIT_KMPH) {
        setSpeedStatus(t("speed_status_over_limit"));
      } else if (cleanSpeed === 0) {
        setSpeedStatus(t("speed_status_gps_locked"));
      } else if (cleanSpeed < SLOW_SPEED_KMPH) {
        setSpeedStatus(t("speed_status_slow"));
      } else {
        setSpeedStatus(t("speed_status_live_monitoring"));
      }
    };

    const startSpeedMonitoring = async () => {
      const hasPermission = await requestLocationPermission();

      if (!isMounted) return;

      if (!hasPermission) {
        setSpeedStatus(t("speed_status_location_needed"));
        return;
      }

      setSpeedStatus(t("speed_status_waiting_gps"));
      speedWatchId.current = Geolocation.watchPosition(
        updateSpeedFromPosition,
        (error) => {
          if (!isMounted) return;
          setSpeedStatus(error?.message || t("speed_status_unable_gps"));
        },
        {
          enableHighAccuracy: true,
          distanceFilter: 5,
          interval: 5000,
          fastestInterval: 2000,
          showLocationDialog: true,
          forceRequestLocation: true,
          forceLocationManager: true,
        }
      );
    };

    startSpeedMonitoring();

    return () => {
      isMounted = false;
      if (speedWatchId.current !== null) {
        Geolocation.clearWatch(speedWatchId.current);
        speedWatchId.current = null;
      }
    };
  }, [t]);

  const languages = useMemo(
    () => [
      { code: "en", label: "English" },
      { code: "ta", label: "Tamil" },
      { code: "hi", label: "Hindi" },
      { code: "kn", label: "Kannada" },
      { code: "ml", label: "Malayalam" },
    ],
    []
  );

  const selectedLanguage =
    languages.find((item) => item.code === i18n.language)?.label || "English";

  const handleLanguageChange = async (code) => {
    try {
      await AsyncStorage.setItem(LANGUAGE_KEY, code);
      await i18n.changeLanguage(code);
      setIsLanguageOpen(false);
    } catch (error) {
      console.log("Language Change Error", error);
    }
  };

  const openTripInMaps = async () => {
    const source = currentTrip?.sourceLocation || t("default_source_location");
    const destination = currentTrip?.destinationLocation || t("default_destination_location");
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(source)}&destination=${encodeURIComponent(destination)}&travelmode=driving`;

    try {
      await Linking.openURL(mapsUrl);
    } catch (error) {
      console.log("Map Open Error", error);
    }
  };

  const openTripDetails = () => {
    navigation.navigate("TripSettlementScreen");
  };

  const isOverSpeed = currentSpeed > SPEED_LIMIT_KMPH;
  const speedTone = isOverSpeed ? C.danger : C.success;
  const speedProgress = `${Math.min((currentSpeed / SPEED_LIMIT_KMPH) * 100, 100)}%`;
  const speedAlert = getSpeedAlert(currentSpeed, t);
  const tripTintColor =
tripSpeedMode === "overspeed" ? "rgba(255, 235, 59, 1)" : "rgba(255, 235, 59, 1)";  const tripAlertLabel =
    tripSpeedMode === "overspeed"
      ? t("speed_status_over_limit")
      : tripSpeedMode === "slow"
      ? t("speed_status_slow")
      : speedStatus;
  const tripSource = currentTrip?.sourceLocation || t("default_source_location");
  const tripDestination = currentTrip?.destinationLocation || t("default_destination_location");
  const tripIdText = currentTrip?.tripId || t("no_active_trip");
  const tripStatusText = currentTrip?.status === "Closed" ? t("closed") : t("in_progress");
  const hasActiveTrip = Boolean(currentTrip?.tripId);
  const activeProcessTitle =
    activeProcess === "loading"
      ? t("loading_process", { defaultValue: "Loading Process" })
      : t("unloading_process", { defaultValue: "Unloading Process" });
  const getServerUrl = async () => {
    const serverUrl = normalizeServerUrl(await AsyncStorage.getItem("serverUrl"));
    setBaseUrl(serverUrl);
    return serverUrl;
  };

  const getOdooUid = async () => {
    const userId = await AsyncStorage.getItem("user_id");
    const uid = Number(userId);
    return Number.isFinite(uid) && uid > 0 ? uid : 330;
  };

  const getOdooContext = async () => buildOdooContext(await getOdooUid());

  const getLoadingStepsForStage = (stage) => {
    if (stage === "reached") return ["reached"];
    if (stage === "in") return ["reached", "in"];
    if (stage === "out") return ["reached", "in", "out"];
    return [];
  };

  const getUnloadingStepsForStage = (stage) => {
    if (stage === "reached") return ["reached"];
    if (stage === "in") return ["reached", "in"];
    if (stage === "out") return ["reached", "in", "out"];
    return [];
  };

  const resolveCompletedSteps = (completedSteps, stage, getStepsForStage) =>
    Array.isArray(completedSteps) ? completedSteps : getStepsForStage(stage);

  const persistTripProgress = async (patch = {}) => {
    if (!currentTrip) return;

    const nextTrip = { ...currentTrip, ...patch };
    setCurrentTrip(nextTrip);

    try {
      await saveActiveTrip(nextTrip);
    } catch (error) {
      console.log("Persist Trip Progress Error", error);
    }
  };

  const getResultRows = (response) => {
    const result = response?.data?.result ?? response?.data ?? [];
    return Array.isArray(result) ? result : [];
  };

  const getBackendErrorText = (response, error, fallbackMessage) => {
    const errorData =
      response?.data?.error?.data ||
      error?.detail ||
      error?.response?.data?.error?.data ||
      error?.response?.data?.error ||
      response?.data?.error ||
      null;

    const message =
      errorData?.message ||
      error?.response?.data?.error?.message ||
      response?.data?.error?.message ||
      error?.message ||
      fallbackMessage;
    return message;
  };

  const isAlreadySetMessage = (message) =>
    typeof message === "string" &&
    (message.toLowerCase().includes("already set") ||
      message.toLowerCase().includes("already") ||
      message.toLowerCase().includes("loading times are already set"));

  const callProcessAction = async ({
    processModel,
    cachedProcessId,
    setCachedProcessId,
    fetchProcessId,
    methodName,
    successMessage,
    failureMessage,
    tripNotFoundMessage,
    processNotFoundMessage,
    onSuccess,
  }) => {
    const backendTripId = currentTrip?.backendTripId;
    if (!backendTripId) {
      Alert.alert("Trip not found", tripNotFoundMessage);
      return false;
    }

    setIsProcessBusy(true);

    try {
      const processId =
        cachedProcessId ||
        (currentTrip?.backendTripId ? await fetchProcessId(currentTrip.backendTripId) : null);
      if (!processId) {
        Alert.alert("Process not found", processNotFoundMessage);
        return false;
      }

      if (!cachedProcessId && typeof setCachedProcessId === "function") {
        setCachedProcessId(processId);
      }

      const serverUrl = await getServerUrl();
      const payload = {
        serverUrl,
        jsonrpc: "2.0",
        method: "call",
        params: {
          model: processModel,
          method: methodName,
          args: [[processId]],
          kwargs: {},
        },
        id: Date.now(),
      };

      const response = await ApiMethod.POST(endPoint.postbutton, payload);
      const hasBackendError = Boolean(response?.data?.error);
      const isSuccess = response?.status >= 200 && response?.status < 300 && !hasBackendError;

      if (!isSuccess) {
        console.log("Backend action response:", JSON.stringify(response?.data, null, 2));
        const backendMessage = getBackendErrorText(response, null, failureMessage);
        if (methodName === "action_loading_out" && isAlreadySetMessage(backendMessage)) {
          if (typeof onSuccess === "function") {
            onSuccess();
          }
          Alert.alert("Success", "Loading is already completed. Moving to unloading.");
          return true;
        }
        Alert.alert("Action Failed", backendMessage);
        return false;
      }

      if (typeof onSuccess === "function") {
        onSuccess();
      }

      console.log("Backend action response:", JSON.stringify(response?.data, null, 2));
      Alert.alert("Success", successMessage);
      return true;
    } catch (error) {
      const backendResponse = error?.response?.data;
      console.log("Backend action error:", JSON.stringify(backendResponse || error, null, 2));
      Alert.alert(
        "Action Failed",
        getBackendErrorText(
          backendResponse ? { data: backendResponse } : null,
          error,
          failureMessage
        )
      );
      return false;
    } finally {
      setIsProcessBusy(false);
    }
  };

  const fetchProcessId = async (processModel, tripBackendId) => {
    const serverUrl = await getServerUrl();
    if (!serverUrl || !tripBackendId) return null;

    const payload = {
      serverUrl,
      jsonrpc: "2.0",
      method: "call",
      params: {
        model: processModel,
        method: "search_read",
        args: [],
        kwargs: {
          domain: [["trip_id", "=", tripBackendId]],
          fields: ["id", "trip_id"],
          limit: 1,
        },
      },
      id: Date.now(),
    };

    const response = await ApiMethod.POST(endPoint.postcreatevisit, payload);
    const rows = getResultRows(response);
    return rows?.[0]?.id ?? null;
  };

  const triggerLoadingReached = async () => {
    const ok = await callProcessAction({
      processModel: "loading.process",
      cachedProcessId: loadingProcessId,
      setCachedProcessId: setLoadingProcessId,
      fetchProcessId: (tripBackendId) => fetchProcessId("loading.process", tripBackendId),
      methodName: "action_loading_reached_time",
      successMessage: "Loading reached time updated.",
      failureMessage: "Loading reached action did not complete.",
      tripNotFoundMessage: "Missing backend trip id for loading process.",
      processNotFoundMessage: "Unable to find loading.process for this trip.",
      onSuccess: () => {
        setLoadingStage("reached");
        setLoadingCompletedSteps((prev) => (prev.includes("reached") ? prev : [...prev, "reached"]));
        persistTripProgress({
          loadingProcessId: loadingProcessId || null,
          processFlow: "loading",
          loadingStage: "reached",
          loadingCompletedSteps: getLoadingStepsForStage("reached"),
        });
      },
    });

    return ok;
  };

  const triggerLoadingIn = async () => {
    const ok = await callProcessAction({
      processModel: "loading.process",
      cachedProcessId: loadingProcessId,
      setCachedProcessId: setLoadingProcessId,
      fetchProcessId: (tripBackendId) => fetchProcessId("loading.process", tripBackendId),
      methodName: "action_loading_in",
      successMessage: "Loading in time updated.",
      failureMessage: "Loading in action did not complete.",
      tripNotFoundMessage: "Missing backend trip id for loading process.",
      processNotFoundMessage: "Unable to find loading.process for this trip.",
      onSuccess: () => {
        setLoadingStage("in");
        setLoadingCompletedSteps((prev) => (prev.includes("in") ? prev : [...prev, "in"]));
        persistTripProgress({
          loadingProcessId: loadingProcessId || null,
          processFlow: "loading",
          loadingStage: "in",
          loadingCompletedSteps: getLoadingStepsForStage("in"),
        });
      },
    });

    return ok;
  };
  const triggerLoadingOut = async () => {
    const ok = await callProcessAction({
      processModel: "loading.process",
      cachedProcessId: loadingProcessId,
      setCachedProcessId: setLoadingProcessId,
      fetchProcessId: (tripBackendId) => fetchProcessId("loading.process", tripBackendId),
      methodName: "action_loading_out",
      successMessage: "Loading out time updated.",
      failureMessage: "Loading out action did not complete.",
      tripNotFoundMessage: "Missing backend trip id for loading process.",
      processNotFoundMessage: "Unable to find loading.process for this trip.",
      onSuccess: () => {
        setLoadingStage("out");
        setLoadingCompletedSteps((prev) => (prev.includes("out") ? prev : [...prev, "out"]));
        setActiveProcess("unloading");
        setUnloadingStage("reached");
        persistTripProgress({
          loadingProcessId: loadingProcessId || null,
          unloadingProcessId: unloadingProcessId || null,
          processFlow: "unloading",
          loadingStage: "out",
          loadingCompletedSteps: getLoadingStepsForStage("out"),
          unloadingStage: "reached",
          unloadingCompletedSteps: [],
        });
      },
    });

    return ok;
  };

  const triggerUnloadingReached = async () =>
    callProcessAction({
      processModel: "unloading.process",
      cachedProcessId: unloadingProcessId,
      setCachedProcessId: setUnloadingProcessId,
      fetchProcessId: (tripBackendId) => fetchProcessId("unloading.process", tripBackendId),
      methodName: "action_unloading_reached_time",
      successMessage: "Unloading reached time updated.",
      failureMessage: "Unloading reached action did not complete.",
      tripNotFoundMessage: "Missing backend trip id for unloading process.",
      processNotFoundMessage: "Unable to find unloading.process for this trip.",
      onSuccess: () => {
        setUnloadingStage("reached");
        setUnloadingCompletedSteps((prev) =>
          prev.includes("reached") ? prev : [...prev, "reached"]
        );
        persistTripProgress({
          unloadingProcessId: unloadingProcessId || null,
          processFlow: "unloading",
          unloadingStage: "reached",
          unloadingCompletedSteps: getUnloadingStepsForStage("reached"),
        });
      },
    });

  const triggerUnloadingIn = async () =>
    callProcessAction({
      processModel: "unloading.process",
      cachedProcessId: unloadingProcessId,
      setCachedProcessId: setUnloadingProcessId,
      fetchProcessId: (tripBackendId) => fetchProcessId("unloading.process", tripBackendId),
      methodName: "action_unloading_in",
      successMessage: "Unloading in time updated.",
      failureMessage: "Unloading in action did not complete.",
      tripNotFoundMessage: "Missing backend trip id for unloading process.",
      processNotFoundMessage: "Unable to find unloading.process for this trip.",
      onSuccess: () => {
        setUnloadingStage("in");
        setUnloadingCompletedSteps((prev) => (prev.includes("in") ? prev : [...prev, "in"]));
        persistTripProgress({
          unloadingProcessId: unloadingProcessId || null,
          processFlow: "unloading",
          unloadingStage: "in",
          unloadingCompletedSteps: getUnloadingStepsForStage("in"),
        });
      },
    });

  const triggerUnloadingOut = async () =>
    callProcessAction({
      processModel: "unloading.process",
      cachedProcessId: unloadingProcessId,
      setCachedProcessId: setUnloadingProcessId,
      fetchProcessId: (tripBackendId) => fetchProcessId("unloading.process", tripBackendId),
      methodName: "action_unloading_out",
      successMessage: "Unloading out time updated.",
      failureMessage: "Unloading out action did not complete.",
      tripNotFoundMessage: "Missing backend trip id for unloading process.",
      processNotFoundMessage: "Unable to find unloading.process for this trip.",
      onSuccess: async () => {
        setUnloadingStage("out");
        setUnloadingCompletedSteps((prev) => (prev.includes("out") ? prev : [...prev, "out"]));
        await closeActiveTrip({
          unloadingProcessId: unloadingProcessId || null,
          processFlow: "unloading",
          unloadingStage: "out",
          unloadingCompletedSteps: getUnloadingStepsForStage("out"),
          closedBy: "unloading_out",
        });

        setCurrentTrip(null);
        setActiveProcess("loading");
        setLoadingStage("reached");
        setUnloadingStage("reached");
        setLoadingProcessId(null);
        setUnloadingProcessId(null);
        setLoadingCompletedSteps([]);
        setUnloadingCompletedSteps([]);
      },
    });

  const handleActiveProcessChange = async (nextValue) => {
    if (activeProcess === "loading") {
      if (nextValue === "reached") {
        await triggerLoadingReached();
      } else if (nextValue === "in") {
        await triggerLoadingIn();
      } else if (nextValue === "out") {
        await triggerLoadingOut();
      }
      return;
    }

    if (nextValue === "reached") {
      await triggerUnloadingReached();
    } else if (nextValue === "in") {
      await triggerUnloadingIn();
    } else if (nextValue === "out") {
      await triggerUnloadingOut();
    }
  };
  const dashboardCards = hasActiveTrip
    ? [
        { key: "trip_advance" },
        { key: "maintenance_advance" },
        { key: "driver_request" },
        { key: "diesel_fill" },
        { key: "breakdown" },
        { key: "maintenance" },
        { key: "fasttag_recharge" },
        { key: "tyre_request" },
      ]  
    : [
        { key: "trip_advance" },
        { key: "maintenance_advance" },
        { key: "driver_request" },
        { key: "diesel_fill" },
        { key: "breakdown" },
   
        { key: "maintenance" },
     
        { key: "fasttag_recharge" },
        { key: "tyre_request" },
      ];

  const getDashboardCardTitle = (key) => {
    if (key === "odometer_upload") return t("upload_odometer_image");

    return t(key, {
      defaultValue:
        key === "start_trip"
          ? "Start Trip"
          : key === "trip_advance"
            ? "Trip Advance"
          : key === "maintenance_advance"
            ? "Maintenance Advance"
          : key === "driver_request"
            ? "Driver Leave Request"
          : key === "tyre_request"
            ? "Tyre Request"
            : key,
    });
  };

  const fetchDriverPartnerIdByName = async (name) => {
    const cleanName = String(name || "").trim();
    if (!cleanName) return null;

    const serverUrl = await getServerUrl();
    const context = await getOdooContext();
    const payload = {
      serverUrl,
      id: Date.now(),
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
          context,
        },
      },
    };

    const response = await ApiMethod.POST(endPoint.postcreatevisit, payload);
    const partners = normalizeNameSearchOptions(response);
    const exactMatch = partners.find((item) => item.name?.trim() === cleanName);
    return exactMatch?.id ?? partners?.[0]?.id ?? null;
  };

  const fetchDriverPartnerFromCurrentUser = async () => {
    const uid = await getOdooUid();
    const serverUrl = await getServerUrl();
    const payload = {
      serverUrl,
      id: Date.now(),
      jsonrpc: "2.0",
      method: "call",
      params: {
        model: "res.users",
        method: "search_read",
        args: [[["id", "=", uid]]],
        kwargs: {
          fields: ["name", "partner_id"],
          limit: 1,
          context: buildOdooContext(uid),
        },
      },
    };

    const response = await ApiMethod.POST(endPoint.postcreatevisit, payload);
    const result = response?.data?.result ?? response?.data ?? [];
    const user = Array.isArray(result) ? result[0] : null;
    const partner = user?.partner_id;
    const partnerId = Array.isArray(partner) ? partner[0] : partner?.id ?? partner ?? null;
    const partnerName = Array.isArray(partner) ? partner[1] : partner?.display_name ?? partner?.name ?? user?.name ?? "";

    return partnerId ? { id: partnerId, name: partnerName || user?.name || "" } : null;
  };

  const fetchRequestTypeForCard = async (requestKey, requestTitle) => {
    const serverUrl = await getServerUrl();
    const context = await getOdooContext();
    const lookup = REQUEST_TYPE_LOOKUP[requestKey] || {};
    const searchName =
      lookup.searchName ||
      String(requestTitle || requestKey || "")
        .replace(/_/g, " ")
        .trim();
    const payload = {
      serverUrl,
      id: Date.now(),
      jsonrpc: "2.0",
      method: "call",
      params: {
          model: "expense.master",
          method: "name_search",
          args: [],
          kwargs: {
          name: searchName,
          operator: "ilike",
          args: [],
          limit: 8,
          context,
        },
      },
    };

    const response = await ApiMethod.POST(endPoint.postcreatevisit, payload);
    const options = normalizeRequestTypeOptions(response);
    const matches = lookup.matches || [searchName.toLowerCase()];
    return matches.reduce(
      (selected, term) =>
        selected || options.find((item) => item.name?.toLowerCase().includes(term)),
      null
    ) ?? options[0] ?? null;
  };

  const getBackendErrorMessage = (error, fallbackMessage) => {
    const data = error?.response?.data || error?.data || error?.detail;
    return (
      data?.error?.data?.message ||
      data?.error?.message ||
      data?.message ||
      error?.message ||
      fallbackMessage
    );
  };

  const submitRequestFromPopup = async () => {
    setIsRequestSubmitting(true);

    try {
      const requestKey = selectedRequestCard?.key;
      const requestName = selectedRequestCard?.title || "Request";
      const activeTrip = currentTrip || (await loadActiveTrip());
      const username = (await AsyncStorage.getItem("username")) || "";
      const userDriver = await fetchDriverPartnerFromCurrentUser();
      const driverName = username.trim() || userDriver?.name || activeTrip?.driverName || "";
      const resolvedDriverId = userDriver?.id || (await fetchDriverPartnerIdByName(driverName));
      const driverId = resolvedDriverId || activeTrip?.driverId || false;
      const vehicleId = activeTrip?.vehicleId || false;
      const requestType = await fetchRequestTypeForCard(requestKey, requestName);

      if (!driverName || !driverId) {
        Alert.alert(
          t("required", { defaultValue: "Required" }),
          t("driver_request_missing_ids_message")
        );
        return;
      }

      if (!requestType?.id) {
        Alert.alert(
          t("required", { defaultValue: "Required" }),
          t("driver_request_select_type_message")
        );
        return;
      }

      const serverUrl = await getServerUrl();
      const context = await getOdooContext();
      const savePayload = {
        serverUrl,
        id: Date.now(),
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
              vehicle_id: vehicleId || false,
              request_type: requestType.id,
              odo_metter: false,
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
            context,
          },
        },
      };

      const saveResponse = await ApiMethod.POST(endPoint.postcreatevisit, savePayload);
      const savedRecordId = extractRecordId(saveResponse);
      if (!savedRecordId) {
        throw new Error(t("driver_request_saved_request_id_missing"));
      }

      const submitPayload = {
        serverUrl,
        id: Date.now(),
        jsonrpc: "2.0",
        method: "call",
        params: {
          args: [[savedRecordId]],
          kwargs: {
            context: {
              params: {
                resId: "new",
                action: 1213,
                actionStack: [{ action: 1213 }, { resId: "new", action: 1213 }],
              },
              ...context,
            },
          },
          method: "action_submit_request",
          model: "driver.request",
        },
      };

      await ApiMethod.POST(endPoint.postbutton, submitPayload);
      closeRequestConfirmation();
      Alert.alert(
        t("success", { defaultValue: "Success" }),
        t("request_success_message", {
          requestName,
          defaultValue: `${requestName} submitted successfully.`,
        })
      );
    } catch (error) {
      console.log("Dashboard popup request error:", error?.response?.data || error);
      Alert.alert(
        t("error", { defaultValue: "Error" }),
        getBackendErrorMessage(error, t("request_failed", { defaultValue: "Unable to create request." }))
      );
    } finally {
      setIsRequestSubmitting(false);
    }
  };

  const showRequestConfirmation = (requestName, requestMeta, requestKey) => {
    setSelectedRequestCard({
      key: requestKey,
      title: requestName,
      icon: requestMeta?.icon || "clipboard-check-outline",
      color: requestMeta?.color || C.primary,
      bg: requestMeta?.bg || C.primarySoft,
    });
  };

  const closeRequestConfirmation = () => {
    setSelectedRequestCard(null);
  };

  const confirmRequest = async () => {
    await submitRequestFromPopup();
  };

  const tripDepartureText = currentTrip?.departureTime
    ? `Departure: ${new Date(currentTrip.departureTime).toLocaleDateString([], {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })} | ${new Date(currentTrip.departureTime).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })}`
    : "No active trip";

  return (
       <ScreenWrapper>
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* {hasActiveTrip ? (
          <Animated.View
            style={[
              styles.tripCard,
              { opacity: heroFade, transform: [{ translateY: heroY }, { translateY: heroFloat }] },
            ]}
          >
            {tripSpeedMode === "slow" || tripSpeedMode === "overspeed" ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.tripAlertOverlay,
                  {
                    backgroundColor: tripTintColor,
                    opacity: tripAlertPulse.interpolate({
                      inputRange: [0, 1],
                      outputRange: tripSpeedMode === "overspeed" ? [0.2, 0.85] : [0.18, 0.7],
                    }),
                  },
                ]}
              />
            ) : null}
            <View style={styles.tripGlowOne} />
            <View style={styles.tripGlowTwo} />

    <View style={styles.tripHeaderContainer}>
  <Text style={styles.tripTitle}>{t("current_trip")}</Text>
  
</View>

<View style={styles.tripTopRow}>
  <View style={styles.tripTopActions}>
    <View style={styles.tripIdBadge}>
      <Text style={styles.tripIdText}>{tripIdText}</Text>
    </View>

    <View style={[styles.tripStatusBadge, styles.tripStatusOpen]}>
      <Text style={[styles.tripStatusText, styles.tripStatusOpenText]}>
        {tripStatusText}
      </Text>
    </View>

    <TouchableOpacity
      style={styles.tripEditBtn}
      onPress={openTripDetails}
      activeOpacity={0.85}
    >
      <Icon name="pencil-outline" size={18} color="#FFFFFF" />
    </TouchableOpacity>
  </View>
</View>

            <View style={styles.tripProgressRow}>
              <View style={styles.tripEndpointWrap}>
                <Image source={require("../../assets/truck.png")} style={styles.tripEndpointImage} resizeMode="cover" />
                <Text style={styles.tripEndpointCaption}>{t("trip_start")}</Text>
              </View>

              <View style={styles.tripProgressTrack}>
                <View style={styles.tripProgressFill} />
              </View>

              <View style={styles.tripEndpointWrap}>
                <Image source={require("../../assets/location.png")} style={styles.tripEndpointImage} resizeMode="cover" />
                <Text style={styles.tripEndpointCaption}>{t("trip_end")}</Text>
              </View>
            </View>

            <Text style={styles.tripRoute}>{`${tripSource} - ${tripDestination}`}</Text>

            <View style={styles.processCard}>
              <View style={styles.processCardHeader}>
                <Text style={styles.processCardTitle}>{activeProcessTitle}</Text>
                <View style={styles.processStatusPill}>
                  <Text style={styles.processStatusPillText}>
                    {activeProcess === "loading" ? "STEP 1" : "STEP 2"}
                  </Text>
                </View>
              </View>
              {activeProcess === "loading" ? (
                <ProcessSection
                  title={t("loading", { defaultValue: "Loading" })}
                  value={loadingStage}
                  onChange={handleActiveProcessChange}
                  disabledSteps={loadingCompletedSteps}
                  busy={isProcessBusy}
                />
              ) : (
                <View style={styles.processSectionSpacer}>
                  <ProcessSection
                    title={t("unloading", { defaultValue: "Unloading" })}
                    value={unloadingStage}
                    onChange={handleActiveProcessChange}
                    disabledSteps={unloadingCompletedSteps}
                    busy={isProcessBusy}
                  />
                </View>
              )}
            </View>

            <View style={styles.speedMonitorCard}>
              <View style={styles.speedHeaderRow}>
                <View style={styles.speedTitleRow}>
                  <View style={[styles.speedIconWrap, { backgroundColor: `${speedTone}22` }]}>
                    <Icon name="speedometer" size={22} color={speedTone} />
                  </View>
                  <View>
                    <Text style={styles.speedLabel}>Lorry Speed</Text>
                    <Text style={[styles.speedStatus, { color: speedTone }]}>{speedStatus}</Text>
                  </View>
                </View>
                <Text style={styles.speedValue}>{formatSpeed(currentSpeed)}</Text>
              </View>

              <View style={styles.speedTrack}>
                <View style={[styles.speedFill, { width: speedProgress, backgroundColor: speedTone }]} />
              </View>

              <View style={styles.speedMetaRow}>
                <Text style={styles.speedMetaText}>Limit {SPEED_LIMIT_KMPH} km/h</Text>
                <Text style={styles.speedMetaText}>
                  {speedAccuracy ? `GPS ${speedAccuracy}m` : "GPS --"} | {lastSpeedUpdate}
                </Text>
              </View>

              <View style={[styles.speedAlertBox, { backgroundColor: speedAlert.bg }]}>
                <Icon name={speedAlert.icon} size={18} color={speedAlert.color} />
                <View style={styles.speedAlertTextWrap}>
                  <Text style={[styles.speedAlertTitle, { color: speedAlert.color }]}>
                    {speedAlert.title}
                  </Text>
                  <Text style={styles.speedAlertMessage}>{speedAlert.message}</Text>
                </View>
              </View>
            </View>

            <Animated.View style={[styles.tripMapButton, { transform: [{ scale: mapPulse }] }]}>
              <TouchableOpacity onPress={openTripInMaps} activeOpacity={0.85}>
                <View style={styles.tripMapButtonInner}>
                  <Image source={require("../../assets/gmap.png")} style={styles.tripMapButtonImage} resizeMode="cover" />
                  <View style={styles.tripMapButtonTextWrap}>
                    <Text style={styles.tripMapButtonTitle}>{t("view_on_map")}</Text>
                    <Text style={styles.tripMapButtonSub}>{tripDepartureText}</Text>
                  </View>
                  <MaterialIcons name="arrow-forward-ios" size={15} color={C.sub} />
                </View>
              </TouchableOpacity>
            </Animated.View>

            <View style={styles.tripBottomRow}>
              <MaterialIcons name="access-time" size={16} color="#ffffff" />
              <Text style={styles.tripDateText}>{tripDepartureText}</Text>
            </View>
          </Animated.View>
        ) : null}

        {!hasActiveTrip ? (
          <FeaturedStartCard
            badge={t("start_trip_ready")}
            title={t("start_trip")}
            subtitle={t("start_trip_subtitle")}
            actionLabel={t("upload_odometer_image")}
            onPress={() => navigation.navigate("StartTripScreen")}
            animStyle={[
              { opacity: heroFade, transform: [{ translateY: heroY }, { translateY: heroFloat }] },
            ]}
          />
        ) : null} */}

        <View style={styles.grid}>
          {dashboardCards.map((card, idx) => {
            const key = card.key;
            const meta = CARD_META[key];
            const a = cardsAnim[idx];
            return (
              <ActionCard
                key={key}
                cardKey={key}
                icon={meta.icon}
                title={getDashboardCardTitle(key)}
                color={meta.color}
                bg={meta.bg}
                    onPress={() => {
                  showRequestConfirmation(getDashboardCardTitle(key), meta, key);
                }}
                disabled={key === "start_trip" ? hasActiveTrip : false}
                delayIndex={idx}
                animStyle={{
                  opacity: a,
                  transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
                }}
              />
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>{t("emergency_helpline")}</Text>

        {/* <HelplineCard
          icon="car-emergency"
          title={t("rto_manager")}
          subtitle={t("helpline_support")}
          color="#F4C201"
          onPress={() => Linking.openURL("tel:+919090909090")}
        /> */}

        <HelplineCard
          icon="police-badge"
          title={t("police")}
          subtitle={t("emergency_contact")}
          color="#F4C201"
          onPress={() => Linking.openURL("tel:100")}
        />
        <HelplineCard
          icon="ambulance"
          title={t("ambulance")}
          subtitle={t("emergency_contact")}
          color="#F4C201"
          onPress={() => Linking.openURL("tel:108")}
        />
                <HelplineCard
          icon="briefcase"
          title={t("management")}
          subtitle={t("emergency_contact")}
          color="#F4C201"
          onPress={() => Linking.openURL("tel:108")}
        />
        
{/* 
        <TouchableOpacity
          style={styles.languageSelector}
          onPress={() => setIsLanguageOpen((prev) => !prev)}
          activeOpacity={0.9}
        >
          <View style={styles.langLeft}>
            <MaterialIcons name="language" size={18} color={C.primary} />
            <Text style={styles.languageSelectedText}>{selectedLanguage}</Text>
          </View>
          <MaterialIcons
            name={isLanguageOpen ? "keyboard-arrow-up" : "keyboard-arrow-down"}
            size={22}
            color={C.sub}
          />
        </TouchableOpacity> */}

        {isLanguageOpen ? (
          <View style={styles.languageDropdown}>
            {languages.map((item) => {
              const isActive = item.code === i18n.language;
              return (
                <TouchableOpacity
                  key={item.code}
                  style={[styles.languageOption, isActive && styles.languageOptionActive]}
                  onPress={() => handleLanguageChange(item.code)}
                >
                  <Text style={[styles.languageOptionText, isActive && styles.languageOptionTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}

      </ScrollView>

      <Modal
        visible={Boolean(selectedRequestCard)}
        transparent
        animationType="fade"
        onRequestClose={closeRequestConfirmation}
      >
        <View style={styles.requestModalOverlay}>
          <View style={styles.requestModalCard}>
            <View style={styles.requestModalTopBar} />
            <View
              style={[
                styles.requestModalIconWrap,
                { backgroundColor: selectedRequestCard?.bg || C.primarySoft },
              ]}
            >
              <Icon
                name={selectedRequestCard?.icon || "clipboard-check-outline"}
                size={34}
                color={selectedRequestCard?.color || C.primary}
              />
            </View>

            <Text style={styles.requestModalTitle}>
              {t("request_confirm_title", { defaultValue: "Confirm Request" })}
            </Text>
            <Text style={styles.requestModalMessage}>
              {t("request_confirm_message", {
                requestName: selectedRequestCard?.title,
                defaultValue: `Do you want to request ${selectedRequestCard?.title}?`,
              })}
            </Text>

            <View style={styles.requestModalActions}>
              <TouchableOpacity
                style={[styles.requestModalCancelBtn, isRequestSubmitting && styles.processBtnDisabled]}
                activeOpacity={0.86}
                onPress={closeRequestConfirmation}
                disabled={isRequestSubmitting}
              >
                <Text style={styles.requestModalCancelText}>
                  {t("request_confirm_no", { defaultValue: "No" })}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.requestModalConfirmBtn, isRequestSubmitting && styles.processBtnDisabled]}
                activeOpacity={0.9}
                onPress={confirmRequest}
                disabled={isRequestSubmitting}
              >
                <Icon name="check-circle-outline" size={18} color={C.white} />
                <Text style={styles.requestModalConfirmText}>
                  {isRequestSubmitting
                    ? t("loading", { defaultValue: "Loading..." })
                    : t("request_confirm_yes", { defaultValue: "Yes" })}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
     </ScreenWrapper>
  );
};

export default Screens;

const styles = StyleSheet.create({

  container: {
    flex: 1,
    padding: 14,
  },
    tripCard: {
    backgroundColor: C.green,
    marginTop: 10,
    marginBottom: 10,
    borderRadius: 22,
    padding: 16,
    overflow: "hidden",
    shadowColor: C.greenn,
    shadowOpacity: 0.28,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 16,
    elevation: 8,
    position: "relative",
  },
  tripAlertOverlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 0,
  },
  tripGlowOne: {
    position: "absolute",
    width: 170,
    height: 170,
    borderRadius: 85,
    top: -80,
    right: -26,
    backgroundColor: "rgba(96,165,250,0.3)",
  },
  tripGlowTwo: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    bottom: -45,
    left: -24,
    backgroundColor: "rgba(191,219,254,0.2)",
  },
 tripHeaderContainer: {
  width: "100%",
  alignItems: "center",
  marginBottom: 12,
},

tripTitle: {
  fontSize: 20,
  fontWeight: "800",
  color: "#FFFFFF",
  textAlign: "center",
},

tripTopRow: {
  flexDirection: "row",
  justifyContent: "center",
  alignItems: "center",
},

tripTopActions: {
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  flexWrap: "wrap",
},
  tripIdBadge: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    flexShrink: 0,
  },
  tripIdText: {
    color: "#15803D",
    fontSize: 12,
    fontWeight: "800",
  },
  tripStatusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  tripStatusOpen: {
    backgroundColor: "#DBEAFE",
  },
  tripStatusClosed: {
    backgroundColor: "#E5E7EB",
  },
  tripStatusText: {
    fontSize: 12,
    fontWeight: "800",
  },
  tripStatusOpenText: {
    color: "#1D4ED8",
  },
  tripStatusClosedText: {
    color: "#374151",
  },
  tripStatusBadgeEmpty: {
    backgroundColor: "#E5E7EB",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  tripStatusEmptyText: {
    color: "#374151",
    fontSize: 12,
    fontWeight: "800",
  },
  tripEditBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F59E0B",
    shadowColor: "#92400E",
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  tripRoute: {
    fontSize: 24,
    fontWeight: "900",
    color: "#ffffff",
    marginTop: 16,
    paddingRight: 0,
  },
  processCard: {
    marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  processCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  processCardTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  processStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
  },
  processStatusPillText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  processSection: {
    marginBottom: 10,
  },
  processSectionSpacer: {
    marginTop: 6,
  },
  processSectionTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#E2E8F0",
    marginBottom: 8,
  },
  processBtnRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  processBtn: {
    minWidth: 72,
    minHeight: 42,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  processBtnDisabled: {
    opacity: 0.55,
  },
  processBtnSelected: {
    backgroundColor: "#FFFFFF",
    borderColor: "#FFFFFF",
  },
  processBtnText: {
    fontSize: 11,
    fontWeight: "900",
    color: "#E2E8F0",
    letterSpacing: 0.5,
  },
  processBtnTextSelected: {
    color: C.primaryDark,
  },
  speedMonitorCard: {
    marginTop: 14,
    marginRight: 0,
    backgroundColor: "rgba(255,255,255,0.94)",
    borderRadius: 16,
    padding: 12,
  },
  speedHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  speedTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    minWidth: 0,
  },
  speedIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  speedLabel: {
    fontSize: 13,
    fontWeight: "900",
    color: C.text,
  },
  speedStatus: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "800",
  },
  speedValue: {
    fontSize: 22,
    fontWeight: "900",
    color: C.text,
    flexShrink: 0,
  },
  speedTrack: {
    height: 8,
    borderRadius: 8,
    marginTop: 12,
    backgroundColor: "#E2E8F0",
    overflow: "hidden",
  },
  speedFill: {
    height: "100%",
    borderRadius: 8,
  },
  speedMetaRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  speedMetaText: {
    fontSize: 10,
    fontWeight: "700",
    color: C.sub,
  },
  speedAlertBox: {
    marginTop: 10,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
  },
  speedAlertTextWrap: {
    marginLeft: 8,
    flex: 1,
    minWidth: 0,
  },
  speedAlertTitle: {
    fontSize: 12,
    fontWeight: "900",
  },
  speedAlertMessage: {
    marginTop: 1,
    fontSize: 10,
    fontWeight: "700",
    color: C.sub,
  },
  tripBottomRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    paddingRight: 0,
  },
  noTripCard: {
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 16,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 220,
  },
  noTripIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: C.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  noTripTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: C.text,
  },
  noTripSub: {
    marginTop: 8,
    color: C.sub,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  noTripActionBtn: {
    marginTop: 14,
    backgroundColor: C.primary,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  noTripActionText: {
    color: C.white,
    fontSize: 12,
    fontWeight: "800",
  },
  tripMapButton: {
    marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.94)",
    borderRadius: 16,
    padding: 10,
  },
  tripMapButtonImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "#fff",
    marginRight: 10,
  },
  tripMapButtonInner: {
    flexDirection: "row",
    alignItems: "center",
  },
  tripDateText: {
    marginLeft: 6,
    fontSize: 13,
    color: "#ffffff",
    fontWeight: "600",
  },
  tripMapButtonTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  tripMapButtonTitle: {
    fontSize: 14,
    fontWeight: "900",
    color: C.text,
  },
  tripMapButtonSub: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "700",
    color: C.sub,
    lineHeight: 16,
  },
  tripProgressRow: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  tripProgressTrack: {
    flex: 1,
    height: 10,
    minWidth: 10,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.28)",
    marginHorizontal: 8,
    marginTop: 18,
    overflow: "hidden",
  },
  tripProgressFill: {
    width: "45%",
    height: "100%",
    backgroundColor: "#7DD3FC",
    borderRadius: 10,
  },
  tripEndpointImage: {
    width: 50,
    height: 50,
    borderRadius: 20,
  },
  tripEndpointWrap: {
    width: 70,
    alignItems: "center",
  },
  tripEndpointCaption: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "700",
    color: "#E2E8F0",
    textAlign: "center",
    width: "100%",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  featuredCardWrap: {
    marginTop: 10,
    marginBottom: 12,
  },
  featuredCard: {
    minHeight: 160,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#14870a",
    borderWidth: 1,
    borderColor: "#D8E4FF",
    padding: 16,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  featuredCardAccent: {
    position: "absolute",
    left: -42,
    top: -42,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(209, 202, 223, 0.32)",
  },
  featuredCardContent: {
    flex: 1,
    justifyContent: "space-between",
    zIndex: 1,
  },
  featuredCardBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#EEF4FF",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  featuredCardBadgeText: {
    fontSize: 12,
    fontWeight: "800",
    color: C.primary,
  },
  featuredCardTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: C.white,
    lineHeight: 28,
    marginBottom: 6,
  },
  featuredCardSubtitle: {
    fontSize: 13,
    fontWeight: "600",
    color: C.sub,
    lineHeight: 19,
    marginBottom: 14,
    paddingRight: 20,
  },
  featuredCardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  featuredCardPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: C.primarySoft,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  featuredCardPillText: {
    fontSize: 12,
    fontWeight: "800",
    color: C.primary,
  },
  featuredCardOrb: {
    position: "absolute",
    right: -18,
    bottom: -18,
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "rgba(156,193,255,0.26)",
  },
  cardWrap: {
    width: "48%",
    marginBottom: 12,
  },
  cardWrapDisabled: {
    opacity: 0.95,
  },
  card: {
    backgroundColor: C.white,
    minHeight: 122,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  cardDisabled: {
    opacity: 0.45,
  },
  iconWrap: {
    width: 62,
    height: 62,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    overflow: "hidden",
  },
  cardImageWrap: {
    width: 112,
    height: 76,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  cardText: {
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    color: C.text,
    lineHeight: 17,
  },
  sectionTitle: {
    marginTop: 6,
    marginBottom: 10,
    fontSize: 16,
    fontWeight: "800",
    color: C.text,
  },
  helplineCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: C.white,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 10,
  },
  helplineIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  hlTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: C.text,
  },
  hlSub: {
    fontSize: 12,
    color: C.sub,
    marginTop: 2,
  },
  languageSelector: {
    marginTop: 6,
    backgroundColor: C.white,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: C.border,
  },
  langLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  languageSelectedText: {
    fontSize: 14,
    color: C.text,
    fontWeight: "700",
  },
  languageDropdown: {
    marginTop: 6,
    backgroundColor: C.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.border,
    overflow: "hidden",
  },
  languageOption: {
    paddingVertical: 11,
    paddingHorizontal: 14,
  },
  languageOptionActive: {
    backgroundColor: "#E8F0FF",
  },
  languageOptionText: {
    fontSize: 14,
    color: "#30414A",
  },
  languageOptionTextActive: {
    fontWeight: "800",
    color: C.primary,
  },
  requestModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15,23,42,0.54)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  requestModalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: C.white,
    borderRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: 18,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.22,
    shadowRadius: 26,
    elevation: 14,
    overflow: "hidden",
  },
  requestModalTopBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 6,
    backgroundColor: C.primary,
  },
  requestModalIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "rgba(15,23,42,0.08)",
  },
  requestModalTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: C.text,
    textAlign: "center",
  },
  requestModalMessage: {
    marginTop: 8,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "600",
    color: C.sub,
    textAlign: "center",
  },
  requestModalActions: {
    width: "100%",
    flexDirection: "row",
    gap: 12,
    marginTop: 22,
  },
  requestModalCancelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F1F5F9",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  requestModalConfirmBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 7,
    backgroundColor: C.primary,
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 5,
  },
  requestModalCancelText: {
    fontSize: 14,
    fontWeight: "900",
    color: C.text,
  },
  requestModalConfirmText: {
    fontSize: 14,
    fontWeight: "900",
    color: C.white,
  },
});
