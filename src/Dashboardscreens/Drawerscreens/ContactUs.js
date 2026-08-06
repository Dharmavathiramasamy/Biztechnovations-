import React from 'react';
import { View, Text } from 'react-native';
import FontStyles from '../../Styles/FontStyles';

const ContactUs = () => {
  return (
    <View>
      <Text style={[FontStyles.cowhite, FontStyles.poppinsMedium,FontStyles.coblack]}>
        Welcome to my ContactUs!
      </Text>
    </View>
  );
}

export default ContactUs;