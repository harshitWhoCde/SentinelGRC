import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  fetchHealth,
  fetchControls,
  fetchTargets,
  createTarget,
  deleteTarget,
  runTargetScan,
  fetchScanHistory
} from '../services/api';

export function useDashboard() {
  const [controls, setControls] = useState([]);
  const [targets, setTargets] = useState([]);
  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [scanHistory, setScanHistory] = useState([]);
  const [activeScan, setActiveScan] = useState(null);

  const [apiStatus, setApiStatus] = useState('checking'); // 'operational' | 'degraded' | 'checking'
  const [initialLoading, setInitialLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [submittingTarget, setSubmittingTarget] = useState(false);
  const [scanningTargetIds, setScanningTargetIds] = useState([]);
  const [deletingTargetId, setDeletingTargetId] = useState(null);
  const [error, setError] = useState(null);

  const loadHistoryForTarget = useCallback(async (targetId, preferredScanId = null) => {
    if (!targetId) {
      setScanHistory([]);
      setActiveScan(null);
      return;
    }

    setHistoryLoading(true);
    try {
      const history = await fetchScanHistory(targetId);
      setScanHistory(history);
      if (history.length === 0) {
        setActiveScan(null);
      } else if (preferredScanId) {
        const matched = history.find((item) => item._id === preferredScanId);
        setActiveScan(matched || history[0]);
      } else {
        setActiveScan(history[0]);
      }
    } catch (err) {
      setError(err.message);
      setScanHistory([]);
      setActiveScan(null);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const loadInitialData = useCallback(async () => {
    setInitialLoading(true);
    setError(null);
    try {
      const [healthRes, controlsRes, targetsRes] = await Promise.all([
        fetchHealth().catch(() => null),
        fetchControls(),
        fetchTargets()
      ]);

      setApiStatus(healthRes?.database === 'connected' ? 'operational' : 'degraded');
      setControls(controlsRes);
      setTargets(targetsRes);

      if (targetsRes.length > 0) {
        const firstId = targetsRes[0]._id;
        setSelectedTargetId(firstId);
        await loadHistoryForTarget(firstId);
      } else {
        setSelectedTargetId(null);
        setScanHistory([]);
        setActiveScan(null);
      }
    } catch (err) {
      setApiStatus('degraded');
      setError(err.message);
    } finally {
      setInitialLoading(false);
    }
  }, [loadHistoryForTarget]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const selectTarget = useCallback(
    async (targetId) => {
      if (!targetId || targetId === selectedTargetId) return;
      setError(null);
      setSelectedTargetId(targetId);
      await loadHistoryForTarget(targetId);
    },
    [selectedTargetId, loadHistoryForTarget]
  );

  const addTarget = useCallback(
    async (payload) => {
      setSubmittingTarget(true);
      setError(null);
      try {
        const created = await createTarget(payload);
        const refreshedTargets = await fetchTargets();
        setTargets(refreshedTargets);
        setSelectedTargetId(created._id);
        setScanHistory([]);
        setActiveScan(null);
        return created;
      } catch (err) {
        setError(err.message);
        throw err;
      } finally {
        setSubmittingTarget(false);
      }
    },
    []
  );

  const removeTarget = useCallback(
    async (targetId) => {
      setDeletingTargetId(targetId);
      setError(null);
      try {
        await deleteTarget(targetId);
        const refreshedTargets = await fetchTargets();
        setTargets(refreshedTargets);

        if (selectedTargetId === targetId) {
          if (refreshedTargets.length > 0) {
            const nextId = refreshedTargets[0]._id;
            setSelectedTargetId(nextId);
            await loadHistoryForTarget(nextId);
          } else {
            setSelectedTargetId(null);
            setScanHistory([]);
            setActiveScan(null);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setDeletingTargetId(null);
      }
    },
    [selectedTargetId, loadHistoryForTarget]
  );

  const runScan = useCallback(
    async (targetId) => {
      if (!targetId || scanningTargetIds.includes(targetId)) {
        return null;
      }

      setError(null);
      setScanningTargetIds((prev) => [...prev, targetId]);

      try {
        const result = await runTargetScan(targetId);
        const refreshedTargets = await fetchTargets();
        setTargets(refreshedTargets);

        setSelectedTargetId(targetId);
        await loadHistoryForTarget(targetId, result?.scan?._id);
        return result;
      } catch (err) {
        setError(err.message);
        return null;
      } finally {
        setScanningTargetIds((prev) => prev.filter((id) => id !== targetId));
      }
    },
    [scanningTargetIds, loadHistoryForTarget]
  );

  const inspectHistoricalScan = useCallback((scanRecord) => {
    if (!scanRecord) return;
    setActiveScan(scanRecord);
  }, []);

  const returnToLatestScan = useCallback(() => {
    if (scanHistory.length > 0) {
      setActiveScan(scanHistory[0]);
    }
  }, [scanHistory]);

  const selectedTarget = useMemo(
    () => targets.find((t) => t._id === selectedTargetId) || null,
    [targets, selectedTargetId]
  );

  const isViewingHistorical = useMemo(() => {
    if (!activeScan || scanHistory.length === 0) return false;
    return activeScan._id !== scanHistory[0]._id;
  }, [activeScan, scanHistory]);

  const kpis = useMemo(() => {
    const scannedTargets = targets.filter(
      (t) => typeof t.latestScore === 'number' && !Number.isNaN(t.latestScore)
    );
    const averageScore =
      scannedTargets.length > 0
        ? Math.round(
            scannedTargets.reduce((sum, t) => sum + t.latestScore, 0) / scannedTargets.length
          )
        : null;

    const passedControls = activeScan ? activeScan.passedCount : 0;
    const totalControls = activeScan ? activeScan.totalControls : controls.length;
    const criticalFailed = activeScan
      ? (activeScan.results || []).filter(
          (r) => r.status === 'FAIL' && r.severity === 'High'
        ).length
      : 0;

    return {
      averageScore,
      scannedTargetsCount: scannedTargets.length,
      monitoredTargetsCount: targets.length,
      passedControls,
      totalControls,
      criticalFailed
    };
  }, [targets, activeScan, controls.length]);

  const clearError = useCallback(() => setError(null), []);

  return {
    controls,
    targets,
    selectedTarget,
    selectedTargetId,
    scanHistory,
    activeScan,
    isViewingHistorical,
    kpis,
    apiStatus,
    initialLoading,
    historyLoading,
    submittingTarget,
    scanningTargetIds,
    deletingTargetId,
    error,
    clearError,
    refreshDashboard: loadInitialData,
    selectTarget,
    addTarget,
    removeTarget,
    runScan,
    inspectHistoricalScan,
    returnToLatestScan
  };
}
