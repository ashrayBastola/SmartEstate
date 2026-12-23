import React from 'react';
import { useNavigation } from '@react-navigation/native';
import { Briefcase, Building2, MessageCircle, PlusCircle } from 'lucide-react-native';
import DashboardLayout from '../../components/DashboardLayout';

export default function SellerDashboard() {
  const navigation = useNavigation();

  const items = [
    {
      icon: PlusCircle,
      title: 'Add a property',
      description: 'Create a new property listing with price, location, and photos.',
      onPress: () => navigation.navigate('PropertyForm'),
    },
    {
      icon: Building2,
      title: 'My listings',
      description: 'Edit, delete, upload Cloudinary photos, or update availability.',
      onPress: () => navigation.navigate('MyListings'),
    },
    {
      icon: Briefcase,
      title: 'Seller profile',
      description: 'Manage your seller account type, agency, and license details.',
      onPress: () => navigation.navigate('SellerProfile'),
    },
    {
      icon: MessageCircle,
      title: 'Buyer enquiries',
      description: 'Planned module — scheduled for Sprint 4.',
    },
  ];

  return <DashboardLayout heading="Seller dashboard" items={items} />;
}
