import axiosInstance from './axiosInstance';

export const createWorkerRequest = (data) =>
  axiosInstance.post('/worker-requests', data).then((res) => res.data);

export const getMyWorkerRequests = () =>
  axiosInstance.get('/worker-requests/mine').then((res) => res.data);
