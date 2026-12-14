import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json'
  }
});

function extractErrorMessage(err, fallback) {
  return err?.response?.data?.message || err?.message || fallback;
}

export async function fetchHealth() {
  try {
    const res = await apiClient.get('/health');
    return res.data.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err, 'Unable to reach SentinelGRC API'));
  }
}

export async function fetchControls() {
  try {
    const res = await apiClient.get('/controls');
    return res.data.data || [];
  } catch (err) {
    throw new Error(extractErrorMessage(err, 'Failed to load compliance controls'));
  }
}

export async function fetchTargets() {
  try {
    const res = await apiClient.get('/targets');
    return res.data.data || [];
  } catch (err) {
    throw new Error(extractErrorMessage(err, 'Failed to load targets'));
  }
}

export async function createTarget(payload) {
  try {
    const res = await apiClient.post('/targets', payload);
    return res.data.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err, 'Failed to register target'));
  }
}

export async function deleteTarget(targetId) {
  try {
    const res = await apiClient.delete(`/targets/${targetId}`);
    return res.data.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err, 'Failed to delete target'));
  }
}

export async function runTargetScan(targetId) {
  try {
    const res = await apiClient.post(`/scans/run/${targetId}`);
    return res.data.data;
  } catch (err) {
    throw new Error(extractErrorMessage(err, 'Compliance audit scan failed'));
  }
}

export async function fetchScanHistory(targetId) {
  try {
    const res = await apiClient.get(`/scans/target/${targetId}`);
    return res.data.data || [];
  } catch (err) {
    throw new Error(extractErrorMessage(err, 'Failed to load scan history'));
  }
}

export default apiClient;
