import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createLivePollingController } from '../src/hooks/useLiveCampaignUpdates.js';

function createFakeDocument(initialHidden = false) {
  const listeners = new Set();
  return {
    hidden: initialHidden,
    addEventListener(event, fn) {
      if (event === 'visibilitychange') listeners.add(fn);
    },
    removeEventListener(event, fn) {
      if (event === 'visibilitychange') listeners.delete(fn);
    },
    setHidden(nextHidden) {
      this.hidden = nextHidden;
      for (const fn of listeners) fn();
    },
    listenerCount() {
      return listeners.size;
    },
  };
}

describe('T11 — Short Polling 15s + Page Visibility API (useLiveCampaignUpdates)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('polls every 15s when tab is active, pauses when hidden, resumes on visibilitychange, and cleans up on stop()', async () => {
    const fakeDoc = createFakeDocument(false);
    const fetcher = vi.fn().mockResolvedValue({ entries: [], milestones: [] });
    const onData = vi.fn();

    const controller = createLivePollingController({
      fetcher,
      intervalMs: 15000,
      doc: fakeDoc,
      onData,
    });

    controller.start();
    await vi.advanceTimersByTimeAsync(0);
    expect(fetcher).toHaveBeenCalledTimes(1); // initial fetch

    // Active tab: +15s triggers poll #2
    await vi.advanceTimersByTimeAsync(15000);
    expect(fetcher).toHaveBeenCalledTimes(2);

    // Tab becomes hidden: +45s (3 intervals) must NOT trigger any poll
    fakeDoc.setHidden(true);
    await vi.advanceTimersByTimeAsync(45000);
    expect(fetcher).toHaveBeenCalledTimes(2);

    // Tab becomes visible again: immediately syncs (#3)
    fakeDoc.setHidden(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetcher).toHaveBeenCalledTimes(3);

    // Cleanup on stop() removes timer and visibility listener
    controller.stop();
    expect(fakeDoc.listenerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(30000);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('prevents overlapping requests when previous fetch is still in flight (isFetching guard)', async () => {
    const fakeDoc = createFakeDocument(false);
    let resolveSlowFetch;
    const fetcher = vi.fn(
      () =>
        new Promise((resolve) => {
          resolveSlowFetch = resolve;
        })
    );

    const controller = createLivePollingController({
      fetcher,
      intervalMs: 15000,
      doc: fakeDoc,
    });

    controller.start();
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Next 2 intervals fire while first fetch is still pending -> must NOT overlap
    await vi.advanceTimersByTimeAsync(30000);
    expect(fetcher).toHaveBeenCalledTimes(1);

    // Resolve slow fetch, then next interval runs cleanly
    resolveSlowFetch({ ok: true });
    await vi.advanceTimersByTimeAsync(15000);
    expect(fetcher).toHaveBeenCalledTimes(2);

    controller.stop();
  });
});
