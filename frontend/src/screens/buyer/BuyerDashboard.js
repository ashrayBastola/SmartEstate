import React from 'react';
import { Search, Heart, MessageCircle } from 'lucide-react-native';
import DashboardLayout from '../../components/DashboardLayout';

const items = [
  { icon: Search, title: 'Browse properties' },
  { icon: Heart, title: 'Saved properties' },
  { icon: MessageCircle, title: 'My enquiries' },
];

export default function BuyerDashboard() {
  return <DashboardLayout heading="Buyer dashboard" items={items} />;
}
