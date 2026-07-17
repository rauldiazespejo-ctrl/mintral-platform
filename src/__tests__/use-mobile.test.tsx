// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useIsMobile } from '../hooks/use-mobile';

afterEach(cleanup);

describe('useIsMobile', () => {
  it('tracks viewport changes around the mobile breakpoint', () => {
    let listener: (() => void) | undefined;
    Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: 500 });
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      media: '(max-width: 767px)',
      onchange: null,
      addEventListener: (_event: string, callback: () => void) => { listener = callback; },
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })));
    const { result, unmount } = renderHook(() => useIsMobile());
    expect(result.current).toBe(true);
    act(() => { window.innerWidth = 1200; listener?.(); });
    expect(result.current).toBe(false);
    unmount();
    vi.unstubAllGlobals();
  });
});
