import React, { useCallback, useState } from "react";
import {
  FlatList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import Feather from "react-native-vector-icons/Feather";
import { loadClosedTrips } from "../commonutils/TripStorage";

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

const TripCard = ({ item }) => {
  const { t } = useTranslation();

  const formatMoney = (value) => {
    if (value === null || value === undefined || value === "") return "--";
    const numeric = Number(value);
    return Number.isNaN(numeric) ? `${value}` : `₹${numeric.toLocaleString("en-IN")}`;
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.tripId}>{item.tripId}</Text>
          <Text style={styles.route}>
            {item.sourceLocation} → {item.destinationLocation}
          </Text>
        </View>
        <View style={styles.closedBadge}>
          <Text style={styles.closedBadgeText}>{t("closed")}</Text>
        </View>
      </View>

      <View style={styles.infoRow}>
        <MaterialCommunityIcons name="cash-multiple" size={18} color={C.primary} />
        <Text style={styles.infoText}>
          {t("mileage_incentive")}: {formatMoney(item?.settlement?.mileageIncentive)}
        </Text>
      </View>
      <View style={styles.infoRow}>
        <MaterialCommunityIcons name="account-cash-outline" size={18} color={C.primary} />
        <Text style={styles.infoText}>
          {t("salary")}: {formatMoney(item?.settlement?.salary)}
        </Text>
      </View>
      <View style={styles.infoRow}>
        <MaterialCommunityIcons name="cash-remove" size={18} color={C.primary} />
        <Text style={styles.infoText}>
          {t("advance_deductions")}: {formatMoney(item?.settlement?.advanceDeductions)}
        </Text>
      </View>

      <View style={styles.metaWrap}>
        <Text style={styles.metaText}>
          {t("closed_on")}{" "}
          {new Date(item.closedAt).toLocaleString([], {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </Text>
      </View>
    </View>
  );
};

const TripHistory = () => {
  const { t } = useTranslation();
  const [closedTrips, setClosedTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const syncHistory = useCallback(async () => {
    setLoading(true);
    try {
      const savedTrips = await loadClosedTrips();
      setClosedTrips(savedTrips);
    } catch (error) {
      console.log("Load Closed Trips Error", error);
      setClosedTrips([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      syncHistory();
    }, [syncHistory])
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar translucent={false} />

      <View style={styles.header}>
        <View style={styles.headerGlowOne} />
        <View style={styles.headerGlowTwo} />

        <Text style={styles.title}>{t("trip_history", { defaultValue: "Trip History" })}</Text>
        <Text style={styles.subtitle}>
          {t("trip_history_subtitle", {
            defaultValue: "Closed trips are stored here with payment and settlement details.",
          })}
        </Text>
      </View>

      <View style={styles.content}>
        {loading ? (
          <View style={styles.emptyState}>
            <Feather name="loader" size={20} color={C.primary} />
            <Text style={styles.emptyText}>
              {t("loading")}
            </Text>
          </View>
        ) : (
          <FlatList
            data={closedTrips}
            keyExtractor={(item) => item.tripId}
            contentContainerStyle={closedTrips.length === 0 ? styles.listEmpty : styles.listContent}
            renderItem={({ item }) => <TripCard item={item} />}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <MaterialCommunityIcons name="clipboard-text-clock-outline" size={28} color={C.primary} />
                <Text style={styles.emptyTitle}>
                  {t("no_trip_history")}
                </Text>
                <Text style={styles.emptyText}>
                  {t("trip_history_empty_subtitle")}
                </Text>
              </View>
            }
          />
        )}
      </View>
    </SafeAreaView>
  );
};

export default TripHistory;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: C.bg,
  },
  header: {
    backgroundColor: C.primaryDark,
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 20,
    marginTop: 10,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    borderTopLeftRadius:28,
    borderTopRightRadius:28,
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
  title: {
    color: C.white,
    fontSize: 24,
    fontWeight: "900",
  },
  subtitle: {
    marginTop: 8,
    color: "rgba(255,255,255,0.82)",
    fontSize: 13,
    lineHeight: 19,
  },
  content: {
    flex: 1,
    padding: 14,
  },
  listContent: {
    paddingBottom: 20,
  },
  listEmpty: {
    flexGrow: 1,
  },
  card: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: C.border,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  tripId: {
    color: C.text,
    fontSize: 16,
    fontWeight: "900",
  },
  route: {
    marginTop: 4,
    color: C.subtext,
    fontSize: 13,
    fontWeight: "600",
  },
  closedBadge: {
    backgroundColor: "#E5E7EB",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  closedBadgeText: {
    color: "#374151",
    fontSize: 11,
    fontWeight: "800",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
  },
  infoText: {
    color: C.text,
    fontSize: 13,
    fontWeight: "700",
    flex: 1,
  },
  metaWrap: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#EEF2F7",
  },
  metaText: {
    color: C.subtext,
    fontSize: 12,
    fontWeight: "600",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  emptyTitle: {
    marginTop: 10,
    color: C.text,
    fontSize: 16,
    fontWeight: "900",
    textAlign: "center",
  },
  emptyText: {
    marginTop: 8,
    color: C.subtext,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
  },
});
