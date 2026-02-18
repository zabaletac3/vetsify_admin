import { useLayoutEffect, useRef, useState, useCallback } from "react";
import { gsap } from "gsap";

interface UseGsapModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function useGsapModal({ isOpen, onClose }: UseGsapModalProps) {
  const [isAnimating, setIsAnimating] = useState(false);
  const overlayRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);
  const animationRef = useRef<gsap.core.Timeline | null>(null);
  const isAnimatingRef = useRef(false);

  const setAnimatingState = useCallback((value: boolean) => {
    isAnimatingRef.current = value;
    setIsAnimating(value);
  }, []);

  useLayoutEffect(() => {
    if (isOpen && !isAnimatingRef.current && !hasAnimated.current) {
      hasAnimated.current = true;

      gsap.set(overlayRef.current, { opacity: 0 });
      gsap.set(panelRef.current, {
        x: "100%",
        opacity: 0,
        scale: 0.95,
      });
      gsap.set(contentRef.current, { y: 20, opacity: 0 });

      animationRef.current = gsap.timeline({
        onComplete: () => setAnimatingState(false),
      });

      animationRef.current
        .to(overlayRef.current, {
          opacity: 1,
          duration: 0.3,
          ease: "power2.out",
        })
        .to(
          panelRef.current,
          {
            x: 0,
            opacity: 1,
            scale: 1,
            duration: 0.4,
            ease: "back.out(1.7)",
          },
          "-=0.2",
        )
        .to(
          contentRef.current,
          {
            y: 0,
            opacity: 1,
            duration: 0.3,
            ease: "power2.out",
          },
          "-=0.1",
        );

      queueMicrotask(() => setAnimatingState(true));
    }
  }, [isOpen, setAnimatingState]);

  useLayoutEffect(() => {
    if (!isOpen) {
      hasAnimated.current = false;
      isAnimatingRef.current = false;
    }
  }, [isOpen]);

  const handleClose = useCallback(() => {
    if (isAnimatingRef.current) return;

    setAnimatingState(true);

    const tl = gsap.timeline({
      onComplete: () => {
        onClose();
        setAnimatingState(false);
        hasAnimated.current = false;
      },
    });

    tl.to(contentRef.current, {
      y: 20,
      opacity: 0,
      duration: 0.2,
      ease: "power2.in",
    })
      .to(
        panelRef.current,
        {
          x: "100%",
          opacity: 0,
          scale: 0.95,
          duration: 0.3,
          ease: "back.in(1.7)",
        },
        "-=0.1",
      )
      .to(
        overlayRef.current,
        {
          opacity: 0,
          duration: 0.2,
          ease: "power2.in",
        },
        "-=0.1",
      );
  }, [onClose, setAnimatingState]);

  return {
    isAnimating,
    overlayRef,
    panelRef,
    contentRef,
    handleClose,
  };
}
