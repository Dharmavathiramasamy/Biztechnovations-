import React from 'react';
import { View, Text } from 'react-native';
import FontStyles from '../../Styles/FontStyles';

const AboutUs = () => {
  return (
    <View>
      <Text style={[FontStyles.cowhite, FontStyles.poppinsMedium,FontStyles.coblack]}>
        Welcome to my Reports!
      </Text>
    </View>
  );
}

export default AboutUs;