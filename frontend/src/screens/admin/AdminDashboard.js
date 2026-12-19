import React from 'react';
import { Users, ClipboardCheck, BarChart3 } from 'lucide-react-native';
import DashboardLayout from '../../components/DashboardLayout';

const items = [
  { icon: Users, title: 'Manage users' },
  { icon: ClipboardCheck, title: 'Review listings' },
  { icon: BarChart3, title: 'Reports' },
];

export default function AdminDashboard() {
  return <DashboardLayout heading="Admin dashboard" items={items} />;
}
