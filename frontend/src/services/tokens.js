import * as SecureStore from 'expo-secure-store';

export const getToken = (key) => SecureStore.getItemAsync(key);
export const saveTokens = ({ access, refresh }) =>
  Promise.all([SecureStore.setItemAsync('access', access), SecureStore.setItemAsync('refresh', refresh)]);
export const clearTokens = () =>
  Promise.all([SecureStore.deleteItemAsync('access'), SecureStore.deleteItemAsync('refresh')]);
