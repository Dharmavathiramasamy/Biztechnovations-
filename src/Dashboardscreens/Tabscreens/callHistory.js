import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  PermissionsAndroid,
  Platform,
  NativeModules,
  DeviceEventEmitter,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  SectionList,
  RefreshControl,
  TextInput,
} from 'react-native';
import CallLogs from 'react-native-call-log';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { green } from 'react-native-reanimated/lib/typescript/Colors';
const FontStyles = {
  size13: { fontSize: 13 },
  size14: { fontSize: 14 },
  size15: { fontSize: 15 },
  size16: { fontSize: 16 },
  size20: { fontSize: 20 },
  size22: { fontSize: 22 },
  conewwhite: { color: '#fff' },
  coblack: { color: '#000' },
  codarkgray: { color: '#666' },
  bgfullwhite: { backgroundColor: '#fff' },
  poppinsBold: { fontWeight: '700' },
  poppinsSemiBold: { fontWeight: '600' },
  poppinsMedium: { fontWeight: '500' },
};

const CallHistory = () => {
//   const [callHistory, setCallHistory] = useState([]);
//   const [loading, setLoading] = useState(false);
//   const [permissionGranted, setPermissionGranted] = useState(false);
//   const [expandedId, setExpandedId] = useState(null);
//   const [simNumber, setSimNumber] = useState('');
//   const [userId, setUserId] = useState('');
//   const [formData, setFormData] = useState({});
//   const [pressedCard, setPressedCard] = useState(null);
//   const [topPressed, setTopPressed] = useState(false);
//   const lastAutoRefreshRef = useRef(0);

//   const normalizeCallType = (rawType) => {
//     if (rawType === null || rawType === undefined) return 'Unknown';

//     if (typeof rawType === 'number') {
//       switch (rawType) {
//         case 1: return 'Incoming';
//         case 2: return 'Outgoing';
//         case 3: return 'Missed';
//         case 4: return 'Voicemail';
//         case 5: return 'Rejected';
//         case 6: return 'Blocked';
//         case 7: return 'Answered Externally';
//         default: return 'Other';
//       }
//     }

//     const t = String(rawType).toLowerCase();
//     if (t.includes('incoming')) return 'Incoming';
//     if (t.includes('outgoing')) return 'Outgoing';
//     if (t.includes('missed')) return 'Missed';
//     if (t.includes('rejected')) return 'Rejected';
//     if (t.includes('block')) return 'Blocked';

//     return 'Other';
//   };

//   const getCallIcon = (type) => {
//     const map = {
//       Incoming: { name: 'call-received', color: '#4CAF50' },
//       Outgoing: { name: 'call-made', color: '#2196F3' },
//       Missed: { name: 'call-missed', color: '#F44336' },
//       Rejected: { name: 'call-missed', color: '#E91E63' },
//       Blocked: { name: 'block-helper', color: '#9E9E9E' },
//       Voicemail: { name: 'voicemail', color: '#673AB7' },
//       'Answered Externally': { name: 'phone-forward', color: '#009688' },
//       Other: { name: 'phone', color: '#607D8B' },
//       Unknown: { name: 'help-circle-outline', color: '#999' },
//     };

//     return map[type] || map.Other;
//   };

//   const requestCallPermission = async () => {
//     if (Platform.OS === 'android') {
//       const granted = await PermissionsAndroid.requestMultiple([
//         PermissionsAndroid.PERMISSIONS.READ_CALL_LOG,
//         PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
//       ]);
//       return granted['android.permission.READ_CALL_LOG'] === 'granted';
//     }
//     return false;
//   };
// const updateFormField = (id, field, value) => {
//   setFormData(prev => ({
//     ...prev,
//     [id]: {
//       ...prev[id],
//       [field]: value,
//     },
//   }));
// };
//   const loadUserData = async () => {
//     const uid = await AsyncStorage.getItem('user_id');
//     const sim = await AsyncStorage.getItem('mobile_number');
//     if (uid) setUserId(uid);
//     if (sim) setSimNumber(sim);
//   };

//   useEffect(() => {
//     loadUserData();
//   }, []);

//   const parseDate = (ts) => {
//     const n = parseInt(ts, 10);
//     if (n > 1000000000000) return new Date(n);
//     if (n > 1000000000) return new Date(n * 1000);
//     return new Date();
//   };

//   const isSameDay = (d1, d2) =>
//     d1.getDate() === d2.getDate() &&
//     d1.getMonth() === d2.getMonth() &&
//     d1.getFullYear() === d2.getFullYear();

//   const getDateLabel = (date) => {
//     const today = new Date();
//     const yesterday = new Date();
//     yesterday.setDate(today.getDate() - 1);

//     if (isSameDay(date, today)) return 'TODAY';
//     if (isSameDay(date, yesterday)) return 'YESTERDAY';

//     return date.toLocaleDateString('en-GB');
//   };

//   const formatDuration = (sec) => {
//     const s = parseInt(sec, 10) || 0;
//     return `${Math.floor(s / 60)
//       .toString()
//       .padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;
//   };

//   const formatDurationDynamic = (sec) => {
//     let s = parseInt(sec, 10) || 0;

//     const hours = Math.floor(s / 3600);
//     s = s % 3600;
//     const minutes = Math.floor(s / 60);
//     const seconds = s % 60;

//     const parts = [];
//     if (hours > 0) parts.push(`${hours}h`);
//     if (minutes > 0) parts.push(`${minutes}m`);
//     if (seconds > 0 || parts.length === 0) parts.push(`${seconds}s`);

//     return parts.join(' ');
//   };

//   const loadCallHistory = async () => {
//     try {
//       setLoading(true);
//       const nativeModule = NativeModules?.AndroidDataModule;

//       if (Platform.OS === 'android' && nativeModule?.getCallHistoryWithLocation) {
//         const [nativeCalls] = await Promise.all([
//           nativeModule.getCallHistoryWithLocation(500),
//         ]);

//         const formatted = (nativeCalls || [])
//           .filter((c) => c?.number)
//           .map((call, index) => {
//             const timestamp = Number(call.startTime || 0);
//             const date = parseDate(timestamp);
//             const duration = parseInt(call.duration || 0, 10);
//             const endTimeMs = Number(call.endTime || 0) || timestamp + duration * 1000;

//             return {
//               id: call.uniqueId || call.localId?.toString() || `${timestamp}_${index}`,
//               name: call.contactName || 'Unknown',
//               number: String(call.number).replace(/[^0-9+]/g, ''),
//               type: normalizeCallType(call.type),
//               dateLabel: getDateLabel(date),
//               timestamp,
//               startTime: date.toLocaleTimeString('en-US', {
//                 hour: 'numeric',
//                 minute: '2-digit',
//                 hour12: true,
//               }),
//               endTime: new Date(endTimeMs).toLocaleTimeString('en-US', {
//                 hour: 'numeric',
//                 minute: '2-digit',
//                 hour12: true,
//               }),
//               duration,
//               latitude: Number(call.latitude || 0),
//               longitude: Number(call.longitude || 0),
//               synced: !!call.synced,
//             };
//           })
//           .sort((a, b) => b.timestamp - a.timestamp);

//         setCallHistory(formatted);
//         setPermissionGranted(true);
//         return;
//       }

//       const hasPermission = await requestCallPermission();
//       if (!hasPermission) {
//         Alert.alert('Permission denied', 'Enable Call Log permission');
//         return;
//       }

//       const calls = await CallLogs.load(500);
//       const formatted = calls
//         .filter((c) => c?.phoneNumber)
//         .map((call, index) => {
//           const date = parseDate(call.timestamp);
//           const duration = parseInt(call.duration || 0, 10);
//           const endTime = new Date(+call.timestamp + duration * 1000);

//           return {
//             id: call.id?.toString() || `${call.timestamp}_${index}`,
//             name: call.name || 'Unknown',
//             number: call.phoneNumber.replace(/[^0-9+]/g, ''),
//             type: normalizeCallType(call.type),
//             dateLabel: getDateLabel(date),
//             timestamp: Number(call.timestamp),
//             startTime: date.toLocaleTimeString('en-US', {
//               hour: 'numeric',
//               minute: '2-digit',
//               hour12: true,
//             }),
//             endTime: endTime.toLocaleTimeString('en-US', {
//               hour: 'numeric',
//               minute: '2-digit',
//               hour12: true,
//             }),
//             duration,
//           };
//         })
//         .sort((a, b) => b.timestamp - a.timestamp);

//       setCallHistory(formatted);
//       setPermissionGranted(true);
//     } catch (e) {
//       console.log(e);
//     } finally {
//       setLoading(false);
//     }
//   };

//   useEffect(() => {
//     loadCallHistory();
//   }, []);

//   useEffect(() => {
//     if (Platform.OS !== 'android') return undefined;

//     const subscription = DeviceEventEmitter.addListener('AndroidDataChanged', (event) => {
//       const type = event?.type;
//       if (type !== 'call_inserted' && type !== 'location_inserted') return;

//       const now = Date.now();
//       if (now - lastAutoRefreshRef.current < 2000) return;
//       lastAutoRefreshRef.current = now;
//       loadCallHistory();
//     });

//     return () => {
//       subscription.remove();
//     };
//   }, []);

// const handleSubmit = async (item) => {
//   const data = formData[item.id] || {};

//   const payload = {
//     user_id: userId,
//     mobile_number: simNumber,
//     customer_number: item.number,
//     note: data.note || '',
//     crm_status: data.crmStatus || '',
//     reminder_date: data.reminderDate || null,
//   };

//   console.log( "Submit",payload);
// };
//   const groupedCalls = () => {
//     const map = {};
//     callHistory.forEach((c) => {
//       if (!map[c.dateLabel]) map[c.dateLabel] = [];
//       map[c.dateLabel].push(c);
//     });

//     const sections = [];

//     if (map.TODAY) {
//       sections.push({ title: 'TODAY', data: map.TODAY });
//       delete map.TODAY;
//     }

//     if (map.YESTERDAY) {
//       sections.push({ title: 'YESTERDAY', data: map.YESTERDAY });
//       delete map.YESTERDAY;
//     }

//     Object.keys(map).forEach((k) => {
//       sections.push({ title: k, data: map[k] });
//     });

//     return sections;
//   };

//   const renderItem = ({ item }) => {
//     const expanded = expandedId === item.id;
//     const icon = getCallIcon(item.type);

//     return (
//       <TouchableOpacity
//   style={[
//     styles.card,
//     pressedCard === item.id && styles.cardPressed
//   ]}
//   activeOpacity={1}
//   onPressIn={() => setPressedCard(item.id)}
//   onPressOut={() => setPressedCard(null)}
//   onPress={() => setExpandedId(expanded ? null : item.id)}
// >
//         <View style={styles.headerRow}>
//           <View style={styles.avatar}>
//             <Text style={[FontStyles.size20, FontStyles.conewwhite, FontStyles.poppinsBold]}>{item.name[0]}</Text>
//           </View>

//           <View style={{ flex: 1 }}>
//             <Text style={[FontStyles.size16, FontStyles.poppinsBold]}>{item.name}</Text>
//             <TouchableOpacity onPress={() => Linking.openURL(`tel:${item.number}`)}>
//               <Text style={styles.number}>{item.number}</Text>
//             </TouchableOpacity>

//             <View style={styles.subRow}>
//               <Text style={[styles.meta, FontStyles.size13, FontStyles.poppinsMedium, FontStyles.codarkgray]}>{item.startTime}</Text>
//             </View>
//           </View>

//           <Text style={[styles.meta, FontStyles.size15, FontStyles.poppinsMedium, FontStyles.codarkgray]}>{formatDurationDynamic(item.duration)}</Text>
//           <MaterialCommunityIcons name={icon.name} size={24} color={icon.color} />
//         </View>

//         {expanded && (
//           <View style={styles.details}>
//             {/* NOTE */}
//     <TextInput
//       placeholder="Enter Note"
//       placeholderTextColor="rgb(184, 184, 185)"
//       value={formData[item.id]?.note || ''}
//       onChangeText={(text) =>
//         updateFormField(item.id, 'note', text)
//       }
//       style={styles.input}
//     />

//     {/* CRM STATUS */}
//     <TextInput
//       placeholder="Enter CRM Status"
//        placeholderTextColor="rgb(184, 184, 185)"
//       value={formData[item.id]?.crmStatus || ''}
//       onChangeText={(text) =>
//         updateFormField(item.id, 'crmStatus', text)
//       }
//       style={styles.input}
//     />

//     {/* REMINDER DATE */}
//     <TouchableOpacity
//       style={styles.input}
//       onPress={() =>
//         updateFormField(item.id, 'showDatePicker', true)
//       }
//     >
//       <Text>
//         {formData[item.id]?.reminderDate
//           ? new Date(formData[item.id].reminderDate).toDateString()
//           : 'Select Reminder Date'}
//       </Text>
//     </TouchableOpacity>

//     {/* DATE PICKER */}
//     {formData[item.id]?.showDatePicker && (
//       <DateTimePicker
//         mode="date"
//         value={
//           formData[item.id]?.reminderDate
//             ? new Date(formData[item.id].reminderDate)
//             : new Date()
//         }
//         onChange={(event, selectedDate) => {
//           updateFormField(item.id, 'showDatePicker', false);
//           if (selectedDate) {
//             updateFormField(item.id, 'reminderDate', selectedDate);
//           }
//         }}
//       />
//     )}

//     {/* SUBMIT BUTTON */}
//     <TouchableOpacity
//       style={styles.submitBtn}
//       onPress={() => handleSubmit(item)}
//     >
//       <Text style={{ color: '#fff' }}>Submit</Text>
//     </TouchableOpacity>

//             <View style={styles.detailRow}>
//               <Text style={[styles.detailLabel, FontStyles.size15, FontStyles.coblack, FontStyles.poppinsBold]}>⏰ Start:</Text>
//               <Text style={[styles.detailValue, FontStyles.size14, FontStyles.poppinsSemiBold]}>{item.startTime}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={[styles.detailLabel, FontStyles.size15, FontStyles.coblack, FontStyles.poppinsBold]}>🏁 End:</Text>
//               <Text style={[styles.detailValue, FontStyles.size14, FontStyles.poppinsSemiBold]}>{item.endTime}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={[styles.detailLabel, FontStyles.size15, FontStyles.coblack, FontStyles.poppinsBold]}>⏱ Duration:</Text>
//               <MaterialCommunityIcons
//                 name={icon.name}
//                 size={16}
//                 color={icon.color}
//                 style={{ marginRight: 4 }}
//               />
//               <Text style={[styles.detailValue, FontStyles.size14, FontStyles.poppinsSemiBold]}>{formatDuration(item.duration)}</Text>
//             </View>
//             <View style={styles.detailRow}>
//               <Text style={[styles.detailLabel, FontStyles.size15, FontStyles.coblack, FontStyles.poppinsBold]}>📌Type:</Text>
//               <MaterialCommunityIcons
//                 name={icon.name}
//                 size={16}
//                 color={icon.color}
//                 style={{ marginRight: 4 }}
//               />
//               <Text style={[styles.detailValue, FontStyles.size14, FontStyles.poppinsSemiBold]}>{item.type}</Text>
            
//             </View>
//           </View>
//         )}
//       </TouchableOpacity>
//     );
//   };

//   if (!permissionGranted && !loading) {
//     return (
//       <View style={styles.center}>
//         <TouchableOpacity style={styles.permissionBtn} onPress={loadCallHistory}>
//           <Text style={styles.permissionText}>Grant Call Permission</Text>
//         </TouchableOpacity>
//       </View>
//     );
//   }

//   return (
//     <View style={[styles.container]}>
//       <TouchableOpacity
//   activeOpacity={1}
//   style={[
//     styles.topCard,
//     topPressed && styles.topCardPressed
//   ]}
//   onPressIn={() => setTopPressed(true)}
//   onPressOut={() => setTopPressed(false)}
// >
//         <Text>Device Number: <Text style={styles.simNumberText}> {simNumber}</Text></Text>
//         <Text>User ID: <Text style={styles.simNumberText}>
//             {userId}
//           </Text>
//         </Text>
//         <Text style={[ styles.tittle , FontStyles.size22, FontStyles.poppinsBold]}>Call History</Text>
//       </TouchableOpacity>
 
//       <SectionList
//         sections={groupedCalls()}
//         keyExtractor={(item) => item.id}
//         renderItem={renderItem}
//         stickySectionHeadersEnabled
//         refreshControl={
//           <RefreshControl
//             refreshing={loading}
//             onRefresh={loadCallHistory}
//             colors={['#2196F3']}
//           />
//         }
//         renderSectionHeader={({ section }) => (
//           <Text style={[styles.sectionHeader, FontStyles.coblack, FontStyles.size16, FontStyles.poppinsBold, FontStyles.bgfullwhite]}>{section.title}</Text>
//         )}
//       />
//     </View>
 // );
};
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  topCard: {
  backgroundColor: '#ffffff',
  margin: 12,
  padding: 16,
  borderRadius: 18,

  // 3D depth
  borderBottomWidth: 8,
  borderColor: '#d6d6d6',

  // Shadow (iOS)
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.25,
  shadowRadius: 4,

  // Android
  elevation: 6,
},
topCardPressed: {
  transform: [{ translateY: 4 }],
  borderBottomWidth: 2,
  shadowOffset: { width: 0, height: 1 },
  elevation: 2,
},
  sectionHeader: { padding: 5, marginLeft: '2%' },
  card: {
  backgroundColor: '#ffffff',
  marginHorizontal: 12,
  marginVertical: 8,
  padding: 16,
  borderRadius: 16,

  // 3D depth
  borderBottomWidth: 8,
  borderColor: '#d6d6d6',

  // Shadow (iOS)
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.3,
  shadowRadius: 4,

  // Elevation (Android)
  elevation: 6,
},
cardPressed: {
  transform: [{ translateY: 4 }],
  borderBottomWidth: 2,
  shadowOffset: { width: 0, height: 1 },
  elevation: 2,
},
  headerRow: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 45,
    height: 45,
    borderRadius: 22,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  tittle:{
    textAlign:'center',
    color: '#2196F3'
  },
  simNumberText:{ color:'#2196F3'},
  number: { color: '#2196F3' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  subRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, flexWrap: 'wrap' },
  meta: { marginRight: '10%' },
  details: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#eee' },
  detailRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  detailLabel: { marginRight: 6 },
  detailValue: {},
  permissionBtn: {
    backgroundColor: '#2196F3',
    padding: 15,
    borderRadius: 25,
  },
  input: {
  borderWidth: 1,
  borderColor: '#ccc',
  borderRadius: 8,
  padding: 10,
  marginTop: 8,
  color:'#131212'
},

submitBtn: {
  backgroundColor: '#2196F3',
  padding: 12,
  borderRadius: 8,
  marginTop: 10,
  alignItems: 'center',
},
  permissionText: { color: '#fff', fontSize: 16 },
});

export default CallHistory;
