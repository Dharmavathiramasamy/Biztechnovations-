import React, { useEffect } from 'react';
import { View, StyleSheet,Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DeviceInfo from 'react-native-device-info';
import messaging from '@react-native-firebase/messaging';
import { useNavigation } from '@react-navigation/native';

const WelcomeScreen = () => {
   const navigation = useNavigation();
  useEffect(() => {
    const fetchFcmToken = async () => {
      try {
        const token = await messaging().getToken();
        await AsyncStorage.setItem('fcmToken', token);
        console.log('FCM Token:', token);
      } catch (err) {
        console.log('Error fetching FCM token:', err);
      }
    };

    // Fetch IMEI
    const fetchIMEI = async () => {
      try {
        const imei = await DeviceInfo.getUniqueId();
        console.log('Device IMEI:', imei);
      } catch (err) {
        console.log('Error fetching IMEI:', err);
      }
    };

    fetchFcmToken();
    fetchIMEI();
  }, []);

useEffect(() => {
  messaging()
    .getToken()
    .then(token => AsyncStorage.setItem('fcmToken', token))
    .catch(err => {
      console.log("FCM Token error:", err);
    });
}, []);

useEffect(() => {
  const timer = setTimeout(() => {
    navigation.replace('TabNavigation'); 
  }, 3000); // 3 seconds

  return () => clearTimeout(timer);
}, [navigation]);

  return (
    <View style={styles.container}>
  <Image
    source={require('../../assets/svtllogo.jpg')}
    style={styles.icon}
  />
      </View>
  );
};

export default WelcomeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  text: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  row: {
  flexDirection: 'row',
  alignItems: 'center',
},
icon: {
  width: 150,
  height: 150,
  marginRight: 10,
  resizeMode: 'contain',
},

});
