import axiosInstance from './axiosInstance';

export const getLocations = () =>
  axiosInstance.get('/meta/locations').then((res) => res.data);

export const getCategories = () =>
  axiosInstance.get('/meta/categories').then((res) => res.data);
