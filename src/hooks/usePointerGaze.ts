import { useEffect, useRef } from 'react';

/**
 * An eye that follows the pointer over the whole field and goes back to the middle when it leaves. `look` gets the gaze
 * as -1..1 each way, eased, and only while it moves; it should write to the DOM itself.
 */
export function usePointerGaze(ref: React.RefObject<Element | null>, look: (x: number, y: number) => void) {
  const lookRef = useRef(look);
  lookRef.current = look;
  useEffect(() => {
    let to = { x: 0, y: 0 };
    let now = { x: 0, y: 0 };
    let frame = 0;
    const step = () => {
      now = { x: now.x + (to.x - now.x) * 0.18, y: now.y + (to.y - now.y) * 0.18 };
      const isThere = Math.abs(to.x - now.x) < 0.005 && Math.abs(to.y - now.y) < 0.005;
      if (isThere) now = to;
      lookRef.current(now.x, now.y);
      frame = isThere ? 0 : requestAnimationFrame(step);
    };
    const turn = (x: number, y: number) => {
      to = { x, y };
      if (!frame) frame = requestAnimationFrame(step);
    };
    const onMove = (e: PointerEvent) => {
      const box = ref.current?.getBoundingClientRect();
      if (!box) return;
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const far = Math.hypot(dx, dy) / Math.max(1, box.width / 2);
      // Keen near the dish, a lazier eye across the field
      const pull = far <= 1.2 ? Math.sin(Math.min(far / 0.9, 1) * (Math.PI / 2)) : Math.max(0.56, 0.92 - Math.min(far - 1.2, 6) * 0.055);
      const angle = Math.atan2(dy, dx);
      turn(Math.cos(angle) * pull, Math.sin(angle) * pull);
    };
    const onLeave = () => turn(0, 0);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      document.removeEventListener('mouseleave', onLeave);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}
