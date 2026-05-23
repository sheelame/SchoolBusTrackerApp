import axios from 'axios';

const API_URL = 'http://10.0.2.2:8080/api/v1/admin'; // replace with your backend URL

export const getAdminStats = async () => {
  const { data } = await axios.get(`${API_URL}/stats`);
  return data;
};

export const getAllUsers = async () => {
  const { data } = await axios.get(`${API_URL}/users`);
  return data;
};

export const getAllStudents = async () => {
  const { data } = await axios.get(`${API_URL}/students`);
  return data;
};