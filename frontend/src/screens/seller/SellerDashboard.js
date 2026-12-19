import React from 'react';
import { PlusCircle, Building2, MessageCircle } from 'lucide-react-native';
import DashboardLayout from '../../components/DashboardLayout';

const items = [
  { icon: PlusCircle, title: 'Add a property' },
  { icon: Building2, title: 'My listings' },
  { icon: MessageCircle, title: 'Buyer enquiries' },
];

export default function SellerDashboard() {
  return <DashboardLayout heading="Seller dashboard" items={items} />;
}
