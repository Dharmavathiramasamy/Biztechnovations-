import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import Ionicons from "react-native-vector-icons/Ionicons";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { loadActiveTrip } from "../commonutils/TripStorage";

const C = {
  bg: "#F4F7FC",
  white: "#FFFFFF",
  text: "#0F172A",
  subtext: "#64748B",
  border: "#DCE3EF",
  primary: "#0F4ACF",
  primaryDark: "#0A2F87",
  primarySoft: "#E7EEFF",
  success: "#16A34A",
  warning: "#D97706",
};

const DetailRow = ({ icon, label, value }) => (
  <View style={styles.detailRow}>
    <View style={styles.detailLeft}>
      <View style={styles.detailIconWrap}>
        <MaterialCommunityIcons name={icon} size={18} color={C.primary} />
      </View>
      <Text style={styles.detailLabel}>{label}</Text>
    </View>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

const TripSettlementScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const [trip, setTrip] = useState(null);
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -4, duration: 1800, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1800, useNativeDriver: true }),
      ])
    ).start();
  }, [floatAnim]);

  useEffect(() => {
    let isMounted = true;

    const loadTrip = async () => {
      try {
        const savedTrip = await loadActiveTrip();
        if (isMounted) setTrip(savedTrip);
      } catch (error) {
        console.log("Settlement Load Error", error);
      }
    };

    loadTrip();
    return () => {
      isMounted = false;
    };
  }, []);

  const settlement = trip?.settlement || {};
  const formatMoney = (value) => {
    if (value === null || value === undefined || value === "") return "--";
    const numeric = Number(value);
    return Number.isNaN(numeric) ? `${value}` : `₹${numeric.toLocaleString("en-IN")}`;
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar translucent={false} />

      <View style={styles.header}>
        <View style={styles.headerGlowOne} />
        <View style={styles.headerGlowTwo} />

        <View style={styles.headerTopRow}>
          <TouchableOpacity activeOpacity={0.85} onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={C.white} />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>{t("payment_details", { defaultValue: "Payment Details" })}</Text>

          {/* <View style={styles.headerChip}>
            <MaterialCommunityIcons name="shield-check-outline" size={16} color={C.success} />
            <Text style={styles.headerChipText}>{t("company_side", { defaultValue: "Company Side" })}</Text>
          </View> */}
        </View>

        <Animated.View style={[styles.heroCard, { transform: [{ translateY: floatAnim }] }]}>
          {/* <View style={styles.heroBadge}>
            <MaterialCommunityIcons name="file-document-outline" size={18} color={C.primaryDark} />
            <Text style={styles.heroBadgeText}>{t("read_only_view", { defaultValue: "READ ONLY" })}</Text>
          </View> */}
          <Text style={styles.heroTitle}>{trip?.tripId || t("no_active_trip")}</Text>
          <Text style={styles.heroSubtitle}>
            {t("payment_details_subtitle", {
              defaultValue: "Payment details and mileage incentive are maintained by the company side.",
            })}
          </Text>
        </Animated.View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* <View style={styles.noticeCard}>
          <MaterialCommunityIcons name="information-outline" size={18} color={C.warning} />
          <Text style={styles.noticeText}>
            {t("company_payment_note", {
              defaultValue: "This section is maintained by the company side and shown as read only.",
            })}
          </Text>
        </View> */}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("settlement_details")}</Text>
          <DetailRow icon="cash-multiple" label={t("mileage_incentive")} value={formatMoney(settlement.mileageIncentive)} />
          <DetailRow icon="account-cash-outline" label={t("salary")} value={formatMoney(settlement.salary)} />
          <DetailRow icon="cash-minus" label={t("advance_deductions")} value={formatMoney(settlement.advanceDeductions)} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("trip_summary", { defaultValue: "Trip Summary" })}</Text>
          <DetailRow
            icon="map-marker-path"
            label={t("route")}
            value={
              trip ? `${trip.sourceLocation} → ${trip.destinationLocation}` : t("no_active_trip_message")
            }
          />
          <DetailRow icon="clock-outline" label={t("status")} value={trip?.status || t("in_progress")} />
          <DetailRow icon="calendar-month-outline" label={t("trip_id")} value={trip?.tripId || "--"} />
        </View>

        <View style={styles.messageCard}>
          <View style={styles.messageHeader}>
            <MaterialCommunityIcons name="message-text-outline" size={18} color={C.primary} />
            <Text style={styles.cardTitle}>{t("settlement_message_box")}</Text>
          </View>
          <Text style={styles.messageText}>
            {settlement.settlementMessage ||
              t("monthly_settlement_note", {
                defaultValue: "Incentives, salary, and advance deductions will be updated every month.",
              })}
          </Text>
        </View>

        <View style={styles.footerChip}>
          <Ionicons name="lock-closed-outline" size={16} color={C.primary} />
          <Text style={styles.footerChipText}>
            {t("details_only_note", { defaultValue: "Details only, no edits here" })}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default TripSettlementScreen;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    backgroundColor: C.primaryDark,
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 18,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: "hidden",
  },
  headerGlowOne: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
    top: -72,
    right: -30,
    backgroundColor: "rgba(80,140,255,0.28)",
  },
  headerGlowTwo: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    left: -28,
    bottom: -42,
    backgroundColor: "rgba(191,219,254,0.18)",
  },
  headerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
  },
  headerTitle: {
    color: C.white,
    fontSize: 22,
    fontWeight: "800",
    flex: 1,
    textAlign: "center",
  },
  headerChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
  },
  headerChipText: {
    color: C.white,
    fontSize: 11,
    fontWeight: "700",
  },
  heroCard: {
    marginTop: 14,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderRadius: 22,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  heroBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#DCEAFF",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    gap: 6,
  },
  heroBadgeText: {
    color: C.primaryDark,
    fontSize: 12,
    fontWeight: "800",
  },
  heroTitle: {
    marginTop: 10,
    color: C.white,
    fontSize: 22,
    fontWeight: "900",
    textAlign:"center"
  },
  heroSubtitle: {
    marginTop: 6,
    color: "rgba(255,255,255,0.86)",
    fontSize: 13,
    lineHeight: 18,
     textAlign:"center"
  },
  content: {
    padding: 14,
  },
  noticeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FFF7E6",
    borderWidth: 1,
    borderColor: "#F8E2B5",
    borderRadius: 16,
    padding: 12,
    marginBottom: 14,
  },
  noticeText: {
    flex: 1,
    color: "#92400E",
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 17,
  },
  card: {
    backgroundColor: C.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
  },
  cardTitle: {
    color: C.text,
    fontSize: 16,
    fontWeight: "900",
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EEF2F7",
  },
  detailLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  detailIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: C.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: {
    color: C.subtext,
    fontSize: 13,
    fontWeight: "700",
    flex: 1,
  },
  detailValue: {
    color: C.text,
    fontSize: 13,
    fontWeight: "800",
    textAlign: "right",
    flexShrink: 0,
  },
  messageCard: {
    backgroundColor: C.white,
    borderRadius: 22,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 14,
  },
  messageHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  messageText: {
    color: C.subtext,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: "600",
  },
  footerChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    backgroundColor: C.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
  },
  footerChipText: {
    color: C.primary,
    fontSize: 12,
    fontWeight: "800",
  },
});
