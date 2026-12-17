// DataContext - Centralized State Management with Cloud Sync
import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { fetchData, saveData } from '@shared/services/cloudSync.js';
import { fallbackData } from '@shared/data/fallback.js';
import { fetchPublicData, mapRawToCmsShape } from '../services/cmsService';

const DataContext = createContext(null);

function buildInitialData(source = fallbackData) {
  return {
    home: source['rokaba:home'] || null,
    news: source['rokaba:news'] || [],
    articles: source['rokaba:articles'] || [],
    events: source['rokaba:events'] || [],
    schools: source['rokaba:schools'] || [],
    gallery: source['rokaba:gallery'] || [],
    questions: source['rokaba:questions'] || [],
    library: source['rokaba:library'] || [],
    team: source['rokaba:team'] || [],
    programs: source['rokaba:programs'] || [],
    settings: source['rokaba:settings'] || null,
    users: source['rokaba:users'] || [],
    auditLogs: source['rokaba:audit_logs'] || [],
  };
}

export function DataProvider({ children }) {
  const [data, setData] = useState(() => buildInitialData(fallbackData));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastSync, setLastSync] = useState(null);

  // Load all data on mount
  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const allData = await fetchPublicData();
      setData({
        home: allData['rokaba:home'] || fallbackData['rokaba:home'],
        news: allData['rokaba:news'] || fallbackData['rokaba:news'] || [],
        articles: allData['rokaba:articles'] || fallbackData['rokaba:articles'] || [],
        events: allData['rokaba:events'] || fallbackData['rokaba:events'] || [],
        schools: allData['rokaba:schools'] || fallbackData['rokaba:schools'] || [],
        gallery: allData['rokaba:gallery'] || fallbackData['rokaba:gallery'] || [],
        questions: allData['rokaba:questions'] || fallbackData['rokaba:questions'] || [],
        library: allData['rokaba:library'] || fallbackData['rokaba:library'] || [],
        team: allData['rokaba:team'] || fallbackData['rokaba:team'] || [],
        programs: allData['rokaba:programs'] || fallbackData['rokaba:programs'] || [],
        settings: allData['rokaba:settings'] || fallbackData['rokaba:settings'] || null,
        users: allData['rokaba:users'] || [],
        auditLogs: allData['rokaba:audit_logs'] || [],
      });
      setLastSync(new Date());
    } catch (err) {
      setError(err.message);
      console.error('[DataContext] Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
    const handleRevalidate = () => {
      loadAllData();
    };
    window.addEventListener('focus', handleRevalidate);
    window.addEventListener('storage', handleRevalidate);
    let bc;
    try {
      bc = new BroadcastChannel('rokaba_realtime_sync');
      bc.onmessage = (event) => {
        const { key, value } = event.data || {};
        if (typeof key === 'string' && key.startsWith('rokaba:')) {
          const shortKey = key.replace('rokaba:', '');
          setData((prev) => ({ ...prev, [shortKey]: value }));
          setLastSync(new Date());
        }
      };
    } catch { /* ignore */ }
    return () => {
      window.removeEventListener('focus', handleRevalidate);
      window.removeEventListener('storage', handleRevalidate);
      if (bc) bc.close();
    };
  }, [loadAllData]);

  // Refresh a specific key
  const refreshKey = useCallback(async (key) => {
    const value = await fetchData(`rokaba:${key}`);
    setData((prev) => ({ ...prev, [key]: value }));
    setLastSync(new Date());
    return value;
  }, []);

  // Update data (for admin or synced interactions)
  const updateData = useCallback(async (key, value) => {
    const result = await saveData(`rokaba:${key}`, value);
    if (result.success) {
      setData((prev) => ({ ...prev, [key]: value }));
      setLastSync(new Date());
    }
    return result;
  }, []);

  const cms = useMemo(() => mapRawToCmsShape(data), [data]);

  const value = {
    ...data,
    cms,
    loading,
    error,
    lastSync,
    refreshKey,
    updateData,
    loadAllData,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}

export default DataContext;
