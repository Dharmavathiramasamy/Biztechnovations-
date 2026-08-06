import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';

export default function DisplayScreen() {
  const [records, setRecords] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const response = await fetch('https://testserver.biztechnovations.com/web/dataset/call_kw', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: "2.0",
            method: "call",
            params: {
              model: "customer.visit",
              method: "search_read",
              args: [[]],
              kwargs: {
                fields: [
                  "name",
                  "partner_id",
                  "state",
                  "brand",
                  "visit_purpose",
                  "product_category",
                  "required_qty",
                  "remarks"
                ],
                limit: 20,
              },
            },
          }),
        });

        const data = await response.json();
        if (data.result) {
          setRecords(data.result);
        }
      } catch (error) {
        console.error(error);
      }
    };

    fetchData();
  }, []);

  const renderCard = ({ item }) => {
    // Different background based on state
    let cardStyle = styles.cardDefault;
    if (item.state === 'visted') cardStyle = styles.cardVisited;
    else if (item.state === 'lost') cardStyle = styles.cardLost;
    else if (item.state === 'enquiry') cardStyle = styles.cardEnquiry;

    return (
      <View style={[styles.card, cardStyle]}>
        <Text style={styles.cardTitle}>{item.name} — {item.partner_id[1]}</Text>
        <Text style={styles.cardSubtitle}>Brand: {item.brand[1]} | Category: {item.product_category[1]}</Text>
        <Text style={styles.cardInfo}>Purpose: {item.visit_purpose}</Text>
        <Text style={styles.cardInfo}>State: {item.state}</Text>
        <Text style={styles.cardInfo}>Required Qty: {item.required_qty}</Text>
        <Text style={styles.cardRemarks}>Remarks: {item.remarks}</Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Customer Visits </Text>
      <FlatList
        data={records}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderCard}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f0f4f7' },
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, color: '#222' },
  card: {
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 3,
  },
  cardDefault: { backgroundColor: '#fff' },
  cardVisited: { backgroundColor: '#d4edda' }, // light green
  cardLost: { backgroundColor: '#f8d7da' },   // light red
  cardEnquiry: { backgroundColor: '#d1ecf1' }, // light blue
  cardTitle: { fontSize: 18, fontWeight: '700', marginBottom: 5, color: '#333' ,fontStyle: 'italic'},
  cardSubtitle: { fontSize: 13, fontWeight: '500', marginBottom: 5, color: '#555' },
  cardInfo: { fontSize: 13, marginBottom: 3, color: '#666' },
  cardRemarks: { fontSize: 13, fontStyle: 'italic', marginTop: 5, color: '#4a90e2', },
});
