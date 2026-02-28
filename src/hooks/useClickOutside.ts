import { useEffect, useRef, type RefObject } from 'react';

/**
 * Calls `handler` when a mousedown event occurs outside `ref`.
 * Attach the returned ref to the root element of your popup/picker.
 */
export function useClickOutside<T extends HTMLElement = HTMLElement>(
  handler: () => void,
  active = true,
): RefObject<T> {
  const ref = useRef<T>(null!);

  useEffect(() => {
    if (!active) return;

    const onMouseDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        handler();
      }
    };

    // Use a slight delay so the click that *opened* the picker
    // doesn't immediately trigger this handler.
    const id = requestAnimationFrame(() => {
      document.addEventListener('mousedown', onMouseDown);
    });

    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [handler, active]);

  return ref;
}
