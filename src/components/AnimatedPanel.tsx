import { useEffect, useState, type ReactNode } from 'react';

interface AnimatedPanelProps<T extends string> {
  activeKey: T;
  className?: string;
  exitMs?: number;
  render: (displayedKey: T) => ReactNode;
}

/**
 * Renders smoothly transitioning panels with genuine CSS exit and enter animations
 * whenever `activeKey` changes.
 */
export function AnimatedPanel<T extends string>({
  activeKey,
  className = '',
  exitMs = 175,
  render,
}: AnimatedPanelProps<T>) {
  const [displayedKey, setDisplayedKey] = useState<T>(activeKey);
  const [phase, setPhase] = useState<'enter' | 'exit'>('enter');

  useEffect(() => {
    if (activeKey === displayedKey) {
      setPhase('enter');
      return;
    }

    setPhase('exit');
    const timerId = window.setTimeout(() => {
      setDisplayedKey(activeKey);
      setPhase('enter');
    }, exitMs);

    return () => window.clearTimeout(timerId);
  }, [activeKey, displayedKey, exitMs]);

  return (
    <div
      data-transition-phase={phase}
      data-active-panel={displayedKey}
      className={`${phase === 'exit' ? 'nap-panel-exit' : 'nap-panel-enter'} ${className}`.trim()}
    >
      {render(displayedKey)}
    </div>
  );
}
