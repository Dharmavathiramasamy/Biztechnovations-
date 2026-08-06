import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';

export default function LoginScreen({ navigation }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    if (!login || !password) {
      Alert.alert('Validation Error', 'Please enter both login and password');
      return;
    }

    try {
      const response = await fetch(
        'https://testserver.biztechnovations.com/web/session/authenticate',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            jsonrpc: '2.0',
            params: {
              db: 'bisco_siddhi',
              login: login.trim(),
              password: password,
            },
          }),
        }
      );

      const data = await response.json();
      console.log('Login Response:', data);

      if (data.result) {
        navigation.navigate('Display');
      } else {
        Alert.alert('Login Failed', 'Invalid credentials');
      }
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View style={styles.container}>
        <Text style={styles.companyName}>Biztechnovations</Text>
      <TextInput
        placeholder="User Login"
        value={login}
        onChangeText={setLogin}
        style={styles.input}
      />
      <TextInput
        placeholder="Password"
        value={password}
        onChangeText={setPassword}
      //  secureTextEntry
        style={styles.input}
      />

      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Login</Text>
      </TouchableOpacity>
      </View>
    
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 25,
   //  backgroundColor: '#fff',
   
  },
  companyName: { 
    fontSize: 20,
     fontWeight: 'bold', 
     color: '#333',
      marginBottom: 30,
       textTransform: 'uppercase', 
       letterSpacing: 2,
    textAlign: 'center',
    },
   
  subtitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#010203',
    marginBottom: 30,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
     backgroundColor: '#939EAB',
    // backgroundColor: '#fff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 15,
    fontSize: 16,
  },
  button: {
    backgroundColor: '#6EE6D7',
    paddingVertical: 14,
    borderRadius: 8,
    marginTop: 10,
    
  },
  buttonText: {
    color: '#140f0f',
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
  },
});
