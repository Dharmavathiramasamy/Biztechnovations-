
import React, { useEffect } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setBaseUrl } from '../../services/Apicall';
import FontStyles from '../../Styles/FontStyles';


const SplashScreen = ({ navigation }) => {

useEffect(() => {
  const initializeApp = async () => {
    const userId = await AsyncStorage.getItem("user_id");
    const session = await AsyncStorage.getItem("session_id");
    const serverUrl = await AsyncStorage.getItem("serverUrl");
    const isLoggedIn = await AsyncStorage.getItem("isLoggedIn");
console.log("userid",userId)
console.log("session",session)
console.log("serverUrl",serverUrl)
    if (serverUrl) setBaseUrl(serverUrl);

    if ((userId && session) || (userId && isLoggedIn === "true")) {
      navigation.replace("WelcomeScreen");
    } else {
      navigation.replace("Login");// Login
    }
  };
  initializeApp();
}, []);

  return (
    <View style={[styles.container,FontStyles.bgfullwhite]}>
      <Image source={require('../../assets/download.png')} style={styles.image} />
    </View>
  );
};

export default SplashScreen;

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center'},
  image: { width: 200, height: 200, resizeMode: 'contain' },
});
