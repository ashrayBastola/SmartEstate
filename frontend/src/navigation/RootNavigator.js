import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { colors } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import AdminDashboard from '../screens/admin/AdminDashboard';
import BuyerDashboard from '../screens/buyer/BuyerDashboard';
import ProfileScreen from '../screens/common/ProfileScreen';
import MyListingsScreen from '../screens/seller/MyListingsScreen';
import PropertyFormScreen from '../screens/seller/PropertyFormScreen';
import PropertyImagesScreen from '../screens/seller/PropertyImagesScreen';
import SellerDashboard from '../screens/seller/SellerDashboard';
import SellerProfileScreen from '../screens/seller/SellerProfileScreen';
import AuthStack from './AuthStack';

const Stack = createNativeStackNavigator();
const dashboards = { BUYER: BuyerDashboard, SELLER: SellerDashboard, ADMIN: AdminDashboard };

export default function RootNavigator() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.teal} />
      </View>
    );
  }
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {user ? (
          <>
            <Stack.Screen name="Dashboard" component={dashboards[user.role]} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="SellerProfile" component={SellerProfileScreen} />
            <Stack.Screen name="MyListings" component={MyListingsScreen} />
            <Stack.Screen name="PropertyForm" component={PropertyFormScreen} />
            <Stack.Screen name="PropertyImages" component={PropertyImagesScreen} />
          </>
        ) : (
          <Stack.Screen name="Auth" component={AuthStack} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
