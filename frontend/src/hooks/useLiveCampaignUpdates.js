import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchCampaignLedger,
  fetchCampaignMilestones,
} from '../services/transparencyApi.js';

export const DEFAULT_POLL_INTERVAL_MS = 15000;

/**
 * Framework-agnostic polling engine for deterministic Vitest testing (T11).
 * Implements:
 * - Interval polling (15s default)
 * - Page Visibility API guard (skips while document.hidden === true, refreshes when visible)
 * - Anti-race-condition guard (isFetching lock prevents overlapping fetches)
 * - Clean stop() releasing interval and visibility listener
 */
export function createLivePollingController({
  fetcher,
  intervalMs = DEFAULT_POLL_INTERVAL_MS,
  doc = typeof document !== 'undefined' ? document : null,
  onData,
  onError,
  onSyncStateChange,
}) {
  let isFetching = false;
  let stopped = false;
  let timerId = null;

  async function runFetch(reason = 'poll') {
    if (stopped || isFetching) return false;
    if (reason === 'poll' && doc?.hidden) return false;

    isFetching = true;
    onSyncStateChange?.(true);
    try {
      const result = await fetcher();
      if (!stopped) {
        onData?.(result, new Date());
      }
      return true;
    } catch (err) {
      if (!stopped) {
        onError?.(err);
      }
      return false;
    } finally {
      isFetching = false;
      if (!stopped) {
        onSyncStateChange?.(false);
      }
    }
  }

  function handleVisibilityChange() {
    if (!doc?.hidden) {
      runFetch('visibility');
    }
  }

  function start() {
    runFetch('initial');
    timerId = setInterval(() => {
      runFetch('poll');
    }, intervalMs);
    if (doc?.addEventListener) {
      doc.addEventListener('visibilitychange', handleVisibilityChange);
    }
  }

  function stop() {
    stopped = true;
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
    if (doc?.removeEventListener) {
      doc.removeEventListener('visibilitychange', handleVisibilityChange);
    }
  }

  return {
    start,
    stop,
    refreshNow: () => runFetch('manual'),
  };
}

/**
 * Custom hook useLiveCampaignUpdates (PRD Bagian 4.3 & Skenario Uji T11).
 */
export function useLiveCampaignUpdates(campaignIdOrSlug, { intervalMs = DEFAULT_POLL_INTERVAL_MS } = {}) {
  const [ledger, setLedger] = useState({
    summary: { total_masuk: 0, total_keluar: 0, saldo_tersisa: 0 },
    entries: [],
  });
  const [milestonesData, setMilestonesData] = useState({
    campaign_status: null,
    closure_note: null,
    milestones: [],
  });
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [hasNewUpdate, setHasNewUpdate] = useState(false);

  const prevSignatureRef = useRef(null);
  const controllerRef = useRef(null);

  useEffect(() => {
    if (!campaignIdOrSlug) return undefined;
    prevSignatureRef.current = null;
    setHasNewUpdate(false);

    const controller = createLivePollingController({
      intervalMs,
      fetcher: async () => {
        const [ledgerRes, milestoneRes] = await Promise.all([
          fetchCampaignLedger(campaignIdOrSlug, 'ALL'),
          fetchCampaignMilestones(campaignIdOrSlug),
        ]);
        return { ledgerRes, milestoneRes };
      },
      onData: ({ ledgerRes, milestoneRes }, syncedAt) => {
        const nextSignature = `${ledgerRes.entries.length}:${ledgerRes.entries[0]?.id || ''}|${milestoneRes.milestones.length}:${milestoneRes.milestones[0]?.id || ''}`;
        if (prevSignatureRef.current !== null && prevSignatureRef.current !== nextSignature) {
          setHasNewUpdate(true);
        }
        prevSignatureRef.current = nextSignature;

        setLedger(ledgerRes);
        setMilestonesData(milestoneRes);
        setLastSyncedAt(syncedAt);
      },
      onSyncStateChange: setIsSyncing,
    });

    controllerRef.current = controller;
    controller.start();

    return () => {
      controller.stop();
      controllerRef.current = null;
    };
  }, [campaignIdOrSlug, intervalMs]);

  const refreshNow = useCallback(() => {
    setHasNewUpdate(false);
    return controllerRef.current?.refreshNow();
  }, []);

  const dismissUpdate = useCallback(() => {
    setHasNewUpdate(false);
  }, []);

  return {
    ledger,
    milestonesData,
    lastSyncedAt,
    isSyncing,
    hasNewUpdate,
    refreshNow,
    dismissUpdate,
  };
}
