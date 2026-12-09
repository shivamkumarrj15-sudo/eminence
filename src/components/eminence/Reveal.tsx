import { useEffect, useRef, useState } from 'react';
import type { FC, ReactNode } from 'react';

type RevealAnimation = 'fade-up' | 'fade-left' | 'fade-right' | 'zoom-in';

interface RevealProps {
  children: ReactNode;
  animation?: RevealAnimation;
  delayMs?: number;
  className?: string;
}

/**
 * Bidirectional scroll-reveal wrapper powered by IntersectionObserver.
 * Animates smoothly both when scrolling DOWN into view and scrolling UP (reverse) back into view.
 */
export const Reveal: FC<RevealProps> = ({
  children,
  animation = 'fade-up',
  delayMs = 0,
  className = '',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [hiddenDirection, setHiddenDirection] = useState<'below' | 'above'>('below');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        } else {
          // Track whether element exited above viewport or below viewport
          // so scrolling back into view animates gracefully from that direction.
          setHiddenDirection(entry.boundingClientRect.top < 0 ? 'above' : 'below');
          setIsVisible(false);
        }
      },
      {
        threshold: 0.01,
        rootMargin: '40px 0px 40px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const getHiddenTransform = () => {
    switch (animation) {
      case 'fade-left':
        return 'opacity-20 -translate-x-6 scale-[0.98]';
      case 'fade-right':
        return 'opacity-20 translate-x-6 scale-[0.98]';
      case 'zoom-in':
        return hiddenDirection === 'above'
          ? 'opacity-20 -translate-y-4 scale-95'
          : 'opacity-20 translate-y-4 scale-95';
      default:
        return hiddenDirection === 'above'
          ? 'opacity-20 -translate-y-6'
          : 'opacity-20 translate-y-6';
    }
  };

  return (
    <div
      ref={ref}
      style={{ transitionDelay: isVisible ? `${delayMs}ms` : '0ms' }}
      className={`transition-all duration-700 ease-out ${
        isVisible
          ? 'opacity-100 translate-y-0 translate-x-0 scale-100'
          : `will-change-transform ${getHiddenTransform()}`
      } ${className}`}
    >
      {children}
    </div>
  );
};
