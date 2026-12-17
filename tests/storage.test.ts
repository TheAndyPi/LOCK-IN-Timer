import { beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_CONFIG, THEME_PRESETS } from '../constants';
import { AppMode } from '../types';
import { clearAllData, loadPersistedState, sanitizeConfig } from '../utils/storage';

// Minimal in-memory localStorage mock for Node test environment
class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear() {
    this.store.clear();
  }
  getItem(key: string) {
    return this.store.has(key) ? this.store.get(key)! : null;
  }
  key(index: number) {
    return Array.from(this.store.keys())[index] ?? null;
  }
  removeItem(key: string) {
    this.store.delete(key);
  }
  setItem(key: string, value: string) {
    this.store.set(key, String(value));
  }
}

describe('storage resilience & migration', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: new MemoryStorage(),
      configurable: true,
      writable: true,
    });
    clearAllData();
  });

  it('returns safe defaults on empty storage', () => {
    const state = loadPersistedState();
    expect(state.profile).toBeNull();
    expect(state.config).toEqual(DEFAULT_CONFIG);
    expect(state.theme).toEqual(THEME_PRESETS.VOID);
    expect(state.history).toEqual([]);
    expect(state.attentionHistory).toEqual([]);
    expect(state.hadDirtyFocusExit).toBe(false);
  });

  it('survives corrupted JSON and wrong data types without crashing', () => {
    localStorage.setItem('lock_in_profile', '{broken json');
    localStorage.setItem('lock_in_config', JSON.stringify({ focusDuration: -999, modeStyle: 'INVALID' }));
    localStorage.setItem('lock_in_theme', JSON.stringify({ colors: null }));
    localStorage.setItem('lock_in_history', JSON.stringify({ notAnArray: true }));
    localStorage.setItem('lock_in_attention', '"bad"');
    localStorage.setItem('lock_in_session', JSON.stringify({ mode: AppMode.FOCUS, timeLeft: NaN }));

    const state = loadPersistedState();
    expect(state.profile).toBeNull();
    expect(state.config.focusDuration).toBe(1);
    expect(state.config.modeStyle).toBe('HAPPY');
    expect(state.theme).toEqual(THEME_PRESETS.VOID);
    expect(state.history).toEqual([]);
    expect(state.attentionHistory).toEqual([]);
    expect(state.sessionState).toBeNull();
  });

  it('migrates legacy lock_in_data and lock_in_heartbeat cleanly', () => {
    localStorage.setItem(
      'lock_in_data',
      JSON.stringify({
        profile: { name: 'Alex', major: 'CS' },
        config: { focusDuration: 45, modeStyle: 'EVIL' },
        history: [{ timestamp: 1, duration: 1500, type: 'FOCUS', completed: true }],
        statsPinned: true,
      })
    );
    localStorage.setItem('lock_in_heartbeat', JSON.stringify({ mode: 'FOCUS', timestamp: Date.now() }));

    const state = loadPersistedState();
    expect(state.profile?.name).toBe('Alex');
    expect(state.profile?.enemy).toBe('');
    expect(state.config.focusDuration).toBe(45);
    expect(state.config.modeStyle).toBe('EVIL');
    expect(state.history).toHaveLength(1);
    expect(state.statsPinned).toBe(true);
    expect(state.hadDirtyFocusExit).toBe(true);
    expect(localStorage.getItem('lock_in_data')).toBeNull();
    expect(localStorage.getItem('lock_in_heartbeat')).toBeNull();
  });

  it('clamps out-of-range numeric settings safely', () => {
    const clean = sanitizeConfig({
      focusDuration: 9999,
      shortBreakDuration: 0,
      maxPauses: -5,
      pauseDuration: Number.NaN,
      sirenVolume: 150,
    });
    expect(clean.focusDuration).toBe(180);
    expect(clean.shortBreakDuration).toBe(1);
    expect(clean.maxPauses).toBe(0);
    expect(clean.pauseDuration).toBe(DEFAULT_CONFIG.pauseDuration);
    expect(clean.sirenVolume).toBe(100);
    expect(sanitizeConfig({ sirenVolume: -10 }).sirenVolume).toBe(0);
  });
});
