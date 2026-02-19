"use client";

import { ReactNode, useRef } from "react";

interface LayoutTwoProps {
  headerTop: ReactNode;
  headerBottom?: ReactNode;
  content?: ReactNode;
}

export default function LayoutTwo({
  headerTop,
  headerBottom,
  content,
}: LayoutTwoProps) {
  // const pathname = usePathname();
  const contentRef = useRef<HTMLElement | null>(null);

  return (
    <div className="relative flex flex-col px-6 pt-4 h-full gap-6 overflow-hidden">
      <div className="flex-shrink-0">{headerTop}</div>
      {headerBottom && (
        <div className="sticky top-0 z-[1] bg-background flex-shrink-0">
          {headerBottom}
        </div>
      )}
      <main ref={contentRef} className="flex flex-col flex-1 overflow-auto">
        {content}
      </main>
    </div>
  );
}
