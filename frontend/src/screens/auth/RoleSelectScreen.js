import React from 'react';
import { Home, Search } from 'lucide-react-native';
import Screen from '../../components/Screen';
import SelectCard from '../../components/SelectCard';

export default function RoleSelectScreen({ navigation }) {
  const choose = (role) => navigation.navigate('Register', { role });
  return (
    <Screen title="How will you use SmartEstate?" subtitle="Choose one to create your account.">
      <SelectCard icon={Search} title="Continue as Buyer" description="Find a property to buy or rent" onPress={() => choose('BUYER')} />
      <SelectCard icon={Home} title="Continue as Seller" description="List your properties" onPress={() => choose('SELLER')} />
    </Screen>
  );
}
