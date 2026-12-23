import api from './api';

export const fetchCategories = async () => {
  const { data } = await api.get('/properties/categories/?page_size=50');
  return data.results || data;
};

export const fetchMyListings = async (page = 1) => {
  const { data } = await api.get(`/properties/listings/?page=${page}`);
  return data.results || data;
};

export const fetchListing = async (slug) => (await api.get(`/properties/listings/${slug}/`)).data;

export const createListing = async (body) => (await api.post('/properties/listings/', body)).data;

export const updateListing = async (slug, body) => (await api.patch(`/properties/listings/${slug}/`, body)).data;

export const deleteListing = async (slug) => {
  await api.delete(`/properties/listings/${slug}/`);
};

export const updateAvailability = async (slug, availability_status) =>
  (await api.patch(`/properties/listings/${slug}/availability/`, { availability_status })).data;

export const uploadListingImage = async (slug, { uri, name, type, caption = '', is_primary = false }) => {
  const form = new FormData();
  form.append('image', {
    uri,
    name: name || `property-${Date.now()}.jpg`,
    type: type || 'image/jpeg',
  });
  form.append('caption', caption);
  form.append('is_primary', String(Boolean(is_primary)));

  const { data } = await api.post(`/properties/listings/${slug}/images/`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return data;
};

export const deleteListingImage = async (slug, imageId) => {
  await api.delete(`/properties/listings/${slug}/images/${imageId}/`);
};

export const fetchSellerProfile = async () => (await api.get('/properties/seller-profile/')).data;

export const updateSellerProfile = async (body) => (await api.patch('/properties/seller-profile/', body)).data;
