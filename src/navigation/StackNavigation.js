import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
export const navigationRef = React.createRef();
import Login from '../LoginModule/Loginscreen/Login';
import Loading from '../LoginModule/Loadingscreens/Loading';
import WelcomeScreen from '../LoginModule/Welcomescreen/WelcomeScreen';
import VerifyOtp from '../LoginModule/Loginscreen/VerifyOtp';
import TabNavigation from './TabNavigation';
import DrawerNavigation from './DrawerNavigation';
import TripHistory from '../Dashboardscreens/Tabscreens/TripHistory' ;
import Support from '../Dashboardscreens/Tabscreens/Support';
import AboutUs from '../Dashboardscreens/Drawerscreens/AboutUs';
import Screens from '../Dashboardscreens/Tabscreens/Screens';
import StartTripScreen from '../Dashboardscreens/DashbordButtons/StartTripScreen';
import TripSettlementScreen from '../Dashboardscreens/DashbordButtons/TripSettlementScreen';
import AdvanceRequestScreen from '../Dashboardscreens/DashbordButtons/AdvanceRequestScreen';
import DriverRequestScreen from '../Dashboardscreens/DashbordButtons/DriverRequestScreen';
import DieselFillScreen from '../Dashboardscreens/DashbordButtons/DieselFillScreen';
import BreakdownScreen from '../Dashboardscreens/DashbordButtons/BreakdownScreen';
import MaintenanceScreen from '../Dashboardscreens/DashbordButtons/MaintenanceScreen';
import EmergencyScreen from '../Dashboardscreens/DashbordButtons/EmergencyScreen';
import FasttagRechargeScreen from '../Dashboardscreens/DashbordButtons/FasttagRechargeScreen';
import TyreRequestScreen from '../Dashboardscreens/DashbordButtons/TyreRequestScreen';
const Stack = createNativeStackNavigator();

const StackNavigation = () => {

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator initialRouteName="Loading">
        <Stack.Screen options={{ headerShown: false }} name="Login" component={Login} />
        <Stack.Screen options={{ headerShown: false }} name="Loading" component={Loading} />
        <Stack.Screen options={{ headerShown: false }} name="VerifyOtp" component={VerifyOtp} />
        <Stack.Screen options={{ headerShown: false }} name="WelcomeScreen" component={WelcomeScreen} />
        <Stack.Screen options={{ headerShown: false }} name="DrawerNavigation" component={DrawerNavigation} />
        <Stack.Screen options={{ headerShown: false }} name="TabNavigation" component={TabNavigation} />
        <Stack.Screen options={{ headerShown: false }} name="TripHistory" component={TripHistory} />
        <Stack.Screen options={{ headerShown: false }} name="AboutUs" component={AboutUs} />
        <Stack.Screen options={{ headerShown: false }} name="Support" component={Support} />
        <Stack.Screen options={{ headerShown: false }} name="Screens" component={Screens} />
        <Stack.Screen options={{ headerShown: false }} name="StartTripScreen" component={StartTripScreen} />
        <Stack.Screen options={{ headerShown: false }} name="TripSettlementScreen" component={TripSettlementScreen} />
        <Stack.Screen options={{ headerShown: false }} name="AdvanceRequestScreen" component={AdvanceRequestScreen} />
        <Stack.Screen options={{ headerShown: false }} name="DriverRequestScreen" component={DriverRequestScreen} />
        <Stack.Screen options={{ headerShown: false }} name="DieselFillScreen" component={DieselFillScreen} />
        <Stack.Screen options={{ headerShown: false }} name="BreakdownScreen" component={BreakdownScreen} />
        <Stack.Screen options={{ headerShown: false }} name="MaintenanceScreen" component={MaintenanceScreen} />
        <Stack.Screen options={{ headerShown: false }} name="EmergencyScreen" component={EmergencyScreen} />
        <Stack.Screen options={{ headerShown: false }} name="FasttagRechargeScreen" component={FasttagRechargeScreen} />
        <Stack.Screen options={{ headerShown: false }} name="TyreRequestScreen" component={TyreRequestScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default StackNavigation;
