import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';

const DashboardScreen = () => {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Dashboard</Text>

      {/* Call History Card */}
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('CallHistory')}
      >
        <Text style={styles.cardTitle}>📞 Call History</Text>
        <Text style={styles.cardDesc}>
          View all incoming & outgoing calls
        </Text>
      </TouchableOpacity>

    </View>
  );
};

export default DashboardScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#f4f6fa',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    elevation: 4,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  cardDesc: {
    fontSize: 14,
    color: '#666',
    marginTop: 6,
  },
});
