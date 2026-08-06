import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ScreenWrapper = ({
  children,
  backgroundColor = '#fff',
  statusBarColor,
  barStyle = 'dark-content',
  edges = ['top', 'right', 'bottom', 'left'],
  keyboardAvoiding = false,
  contentStyle,
}) => {
  const Wrapper = keyboardAvoiding ? KeyboardAvoidingView : View;
  const statusColor = statusBarColor || backgroundColor;

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.container, { backgroundColor: statusColor }]}
    >
      <StatusBar
        translucent={false}
        backgroundColor={statusColor}
        barStyle={barStyle}
      />
      <Wrapper
        style={[styles.container, { backgroundColor }, contentStyle]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {children}
      </Wrapper>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default ScreenWrapper;
