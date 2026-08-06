import React, { useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Easing,
  Image,
  Linking,
} from "react-native";
import ScreenWrapper from "../../components/ScreenWrapper";
import Ionicons from "react-native-vector-icons/Ionicons";
import MaterialIcons from "react-native-vector-icons/MaterialIcons";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "react-i18next";

const C = {
  bg: "#F3F7FF",
  white: "#FFFFFF",
  primary: "#1D4ED8",
  primaryDark: "#0B3A99",
  text: "#0F172A",
  subText: "#64748B",
  border: "#E2E8F0",
  success: "#16A34A",
  warning: "#D97706",
  danger: "#DC2626",
};

const MaintenanceScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const callPulse = useRef(new Animated.Value(1)).current;
  const callRotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 700,
        easing: Easing.out(Easing.exp),
        useNativeDriver: true,
      }),
    ]).start();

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
        Animated.timing(callRotate, { toValue: 1, duration: 110, useNativeDriver: true }),
        Animated.timing(callRotate, { toValue: -1, duration: 110, useNativeDriver: true }),
        Animated.timing(callRotate, { toValue: 1, duration: 110, useNativeDriver: true }),
        Animated.timing(callRotate, { toValue: 0, duration: 110, useNativeDriver: true }),
        Animated.delay(1200),
      ])
    ).start();
  }, [fadeAnim, slideAnim, callPulse, callRotate]);

  const callShake = callRotate.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-16deg", "0deg", "16deg"],
  });

  return (
    <ScreenWrapper
      backgroundColor={C.bg}
      statusBarColor={C.primaryDark}
      barStyle="light-content"
    >
      <Animated.View
        style={[
          styles.header,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <View style={styles.headerBubbleOne} />
        <View style={styles.headerBubbleTwo} />

        <TouchableOpacity style={styles.headerBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={22} color={C.white} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>{t("maintenance")}</Text>

        <TouchableOpacity style={styles.headerBtn} onPress={() => Linking.openURL("tel:+919090909090")}>
          <View style={styles.callWrapper}>
            <Animated.View style={[styles.callBg, { transform: [{ scale: callPulse }] }]} />
            <Animated.View style={{ transform: [{ rotate: callShake }] }}>
              <Ionicons name="call" size={21} color={C.success} />
            </Animated.View>
          </View>
        </TouchableOpacity>
      </Animated.View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 36 }}>
        <Animated.View
          style={[
            styles.heroCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <Image source={require("../../assets/svtl_logo.png")} style={styles.heroBackground} resizeMode="cover" />
          <View style={styles.overlay} />

          <View style={styles.heroBadge}>
            <MaterialIcons name="build-circle" size={16} color={C.primaryDark} />
            <Text style={styles.heroBadgeText}>{t("maintenance_status")}</Text>
          </View>

          <Text style={styles.heroTitle}>{t("maintenance_vehicle_support")}</Text>
          <Text style={styles.heroSubTitle}>{t("maintenance_subtitle")}</Text>
        </Animated.View>

        <Animated.View
          style={[
            styles.statusCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.statusHeader}>
            <Text style={styles.sectionTitle}>{t("maintenance_status")}</Text>
            <View style={styles.activeBadge}>
              <Text style={styles.activeText}>{t("maintenance_active")}</Text>
            </View>
          </View>

          <View style={styles.statusRow}>
            <View style={styles.statusIconWrap}>
              <MaterialIcons name="build-circle" size={26} color={C.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.statusTitle}>{t("maintenance_engine_service_pending")}</Text>
              <Text style={styles.statusSub}>{t("maintenance_next_service_days")}</Text>
            </View>
          </View>
        </Animated.View>

        <Text style={styles.sectionHeading}>{t("maintenance_quick_actions")}</Text>
        <View style={styles.actionGrid}>
          <TouchableOpacity style={styles.actionCard}>
            <View style={[styles.actionIcon, { backgroundColor: "#E8EFFF" }]}>
              <Ionicons name="construct-outline" size={24} color={C.primary} />
            </View>
            <Text style={styles.actionTitle}>{t("maintenance_request_service")}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard}>
            <View style={[styles.actionIcon, { backgroundColor: "#EAFBF1" }]}>
              <Ionicons name="document-text-outline" size={24} color={C.success} />
            </View>
            <Text style={styles.actionTitle}>{t("maintenance_service_history")}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard}>
            <View style={[styles.actionIcon, { backgroundColor: "#FFF5E6" }]}>
              <Ionicons name="warning-outline" size={24} color={C.warning} />
            </View>
            <Text style={styles.actionTitle}>{t("maintenance_report_issue")}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionCard}>
            <View style={[styles.actionIcon, { backgroundColor: "#FDECEC" }]}>
              <Ionicons name="call-outline" size={24} color={C.danger} />
            </View>
            <Text style={styles.actionTitle}>{t("maintenance_call_support")}</Text>
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[
            styles.vehicleCard,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <View style={styles.vehicleTop}>
            <View style={styles.vehicleBadge}>
              <MaterialCommunityIcons name="truck" size={28} color={C.white} />
            </View>

            <View>
              <Text style={styles.vehicleTitle}>TN 58 AB 4589</Text>
              <Text style={styles.vehicleSub}>{t("maintenance_vehicle_model")}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.infoRow}>
            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>{t("maintenance_last_service")}</Text>
              <Text style={styles.infoValue}>12 May 2026</Text>
            </View>

            <View style={styles.infoBox}>
              <Text style={styles.infoLabel}>{t("maintenance_km_driven")}</Text>
              <Text style={styles.infoValue}>1,24,580 KM</Text>
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </ScreenWrapper>
  );
};

export default MaintenanceScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 18,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: C.primaryDark,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    overflow: "hidden",
  },
  headerBubbleOne: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    top: -55,
    right: -26,
    backgroundColor: "rgba(96,165,250,0.3)",
  },
  headerBubbleTwo: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    bottom: -44,
    left: -24,
    backgroundColor: "rgba(191,219,254,0.2)",
  },
  headerBtn: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: C.white,
  },
  callWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    backgroundColor: "#D9FFE8",
  },
  callBg: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#C0F6D6",
    opacity: 0.85,
  },
  heroCard: {
    marginTop: 14,
    marginHorizontal: 16,
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingVertical: 24,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    minHeight: 240,
    borderWidth: 1,
    borderColor: "#D8E4FF",
  },
  heroBackground: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    top: -40,
    left: 10,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  heroBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#E9F0FF",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 10,
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: C.primaryDark,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: C.primaryDark,
    marginBottom: 10,
    textAlign: "center",
  },
  heroSubTitle: {
    textAlign: "center",
    color: "#334155",
    lineHeight: 21,
    fontSize: 14,
    paddingHorizontal: 8,
  },
  statusCard: {
    marginTop: 16,
    marginHorizontal: 16,
    backgroundColor: C.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
  },
  statusHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: C.text,
  },
  activeBadge: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  activeText: {
    color: C.success,
    fontWeight: "700",
    fontSize: 12,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusIconWrap: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: "#FFF7ED",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: C.text,
  },
  statusSub: {
    marginTop: 4,
    color: C.subText,
    fontSize: 13,
  },
  sectionHeading: {
    marginTop: 22,
    marginHorizontal: 16,
    marginBottom: 12,
    fontSize: 18,
    fontWeight: "800",
    color: C.text,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    paddingHorizontal: 16,
  },
  actionCard: {
    width: "47%",
    backgroundColor: C.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    paddingVertical: 20,
    alignItems: "center",
    marginBottom: 12,
  },
  actionIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: C.text,
    textAlign: "center",
    paddingHorizontal: 6,
  },
  vehicleCard: {
    marginTop: 8,
    marginHorizontal: 16,
    backgroundColor: C.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
  },
  vehicleTop: {
    flexDirection: "row",
    alignItems: "center",
  },
  vehicleBadge: {
    width: 60,
    height: 60,
    borderRadius: 18,
    backgroundColor: C.primary,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
  },
  vehicleTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: C.text,
  },
  vehicleSub: {
    marginTop: 4,
    fontSize: 13,
    color: C.subText,
  },
  divider: {
    height: 1,
    backgroundColor: C.border,
    marginVertical: 16,
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  infoBox: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 13,
    color: C.subText,
    marginBottom: 6,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: "800",
    color: C.text,
  },
});
