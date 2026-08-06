import React from "react";
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Ionicons from "react-native-vector-icons/Ionicons";
import MaterialCommunityIcons from "react-native-vector-icons/MaterialCommunityIcons";
import { useTranslation } from "react-i18next";

const EmergencyCard = ({ title, subtitle, number, icon, color, light, onPress }) => {
  return (
    <TouchableOpacity style={styles.card} activeOpacity={0.9} onPress={onPress}>
      <View style={[styles.cardIconWrap, { backgroundColor: light }]}>
        <Ionicons name={icon} size={28} color={color} />
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.cardTitle}>{title}</Text>
        <Text style={styles.cardSubtitle}>{subtitle}</Text>
        <Text style={[styles.cardNumber, { color }]}>{number}</Text>
      </View>

      <View style={[styles.callChip, { backgroundColor: color }]}> 
        <MaterialCommunityIcons name="phone" size={20} color="#fff" />
      </View>
    </TouchableOpacity>
  );
};

const Support = ({ navigation }) => {
  const { t } = useTranslation();
  const emergencyContacts = [
    {
      id: "ambulance",
      title: t("emergency_call_ambulance"),
      subtitle: t("emergency_medical_response"),
      number: "108",
      icon: "medical",
      color: "#dc2626",
      light: "#fee2e2",
    },
    {
      id: "police",
      title: t("emergency_call_police"),
      subtitle: t("emergency_police_support"),
      number: "100",
      icon: "shield-checkmark",
      color: "#1d4ed8",
      light: "#dbeafe",
    },
    {
      id: "management",
      title: t("emergency_call_management"),
      subtitle: t("emergency_management_support"),
      number: "+919090909090",
      icon: "briefcase",
      color: "#0f766e",
      light: "#ccfbf1",
    },
    {
      id: "fire",
      title: t("emergency_call_fire"),
      subtitle: t("emergency_fire_support"),
      number: "101",
      icon: "flame",
      color: "#ea580c",
      light: "#ffedd5",
    },
  ];
  const makeCall = async (number) => {
    try {
      await Linking.openURL(`tel:${number}`);
    } catch (error) {
      Alert.alert(t("emergency_call_failed_title"), t("emergency_call_failed_message"));
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar translucent={false} />

      <View style={styles.header}>
        <View style={styles.shapeOne} />
        <View style={styles.shapeTwo} />

        <View style={styles.headerRow}>
          {/* <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.85}
            onPress={() => navigation?.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity> */}

          <Text style={styles.headerTitle}>{t("emergency_help_title")}</Text>

          <View style={styles.sirenWrap}>
            <Ionicons name="warning" size={20} color="#fff" />
          </View>
        </View>

        <View style={styles.alertBanner}>
          <Ionicons name="alert-circle" size={18} color="#7f1d1d" />
          <Text style={styles.alertText}>{t("emergency_real_only")}</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionTitle}>{t("emergency_quick_contacts")}</Text>

        {emergencyContacts.map((item) => (
          <EmergencyCard
            key={item.id}
            title={item.title}
            subtitle={item.subtitle}
            number={item.number}
            icon={item.icon}
            color={item.color}
            light={item.light}
            onPress={() => makeCall(item.number)}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
};

export default Support;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    backgroundColor: "#991b1b",
    paddingHorizontal: 18,
    paddingTop: 32,
    paddingBottom: 20,
    marginTop: 10,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    borderTopLeftRadius:28,
    borderTopRightRadius:28,
    overflow: "hidden",
    elevation: 8,
    shadowColor: "#7f1d1d",
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
  },
  shapeOne: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
    top: -80,
    right: -30,
    backgroundColor: "rgba(255,255,255,0.09)",
  },
  shapeTwo: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
    bottom: -72,
    left: -32,
    backgroundColor: "rgba(255,255,255,0.08)",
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
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "800",
  },
  sirenWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  alertBanner: {
    marginTop: 14,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fee2e2",
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  alertText: {
    color: "#7f1d1d",
    fontWeight: "700",
    fontSize: 12,
  },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 12,
  },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  cardIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: {
    flex: 1,
    marginLeft: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a",
  },
  cardSubtitle: {
    fontSize: 12,
    color: "#64748b",
    marginTop: 2,
  },
  cardNumber: {
    marginTop: 6,
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  callChip: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
});
