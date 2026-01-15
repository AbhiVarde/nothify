import { useEffect, useState, useRef } from "react";

export default function AILinearLoader({ steps, active, onDone }) {
  const [visibleLines, setVisibleLines] = useState([]);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [currentIndex, setCurrentIndex] = useState(0);
  const codeContainerRef = useRef(null);
  const lineHeight = 28;

  useEffect(() => {
    if (!active) {
      setVisibleLines([]);
      setScrollPosition(0);
      setCurrentIndex(0);
      return;
    }

    if (currentIndex === 0) {
      setVisibleLines([{ text: steps[0], number: 1 }]);
      setCurrentIndex(1);
    }
  }, [active, steps, currentIndex]);

  useEffect(() => {
    if (!active || currentIndex >= steps.length) return;

    const timer = setTimeout(() => {
      setVisibleLines((prev) => [
        ...prev,
        { text: steps[currentIndex], number: currentIndex + 1 },
      ]);

      if (currentIndex >= 4) {
        setScrollPosition((prev) => prev + lineHeight);
      }

      setCurrentIndex((prev) => prev + 1);

      if (currentIndex === steps.length - 1) {
        setTimeout(() => {
          if (onDone) onDone();
        }, 500);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [active, currentIndex, steps, onDone, lineHeight]);

  useEffect(() => {
    if (codeContainerRef.current) {
      codeContainerRef.current.scrollTop = scrollPosition;
    }
  }, [scrollPosition]);

  if (!active && visibleLines.length === 0) return null;

  return (
    <div className="w-full">
      <div className="relative">
        <div
          ref={codeContainerRef}
          className="font-mono text-xs overflow-hidden w-full h-35 relative rounded-lg bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 scroll-smooth"
        >
          <div>
            {visibleLines.map((line) => (
              <div
                key={`${line.number}-${line.text}`}
                className="flex h-7 items-center px-3 animate-fade-in-up"
              >
                <div className="text-neutral-400 dark:text-neutral-600 pr-3 select-none w-6 text-right">
                  {line.number}.&nbsp;
                </div>
                <div
                  className={`flex-1 ${
                    line.text.startsWith("✓")
                      ? "text-green-600 font-medium"
                      : line.text.startsWith("✗")
                      ? "text-red-600 font-medium"
                      : "text-neutral-700"
                  }`}
                >
                  {line.text}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute top-0 left-0 right-0 h-8 pointer-events-none rounded-t-lg bg-linear-to-b from-neutral-50 to-transparent dark:bg-linear-to-b dark:from-neutral-950 dark:to-transparent" />
      </div>
    </div>
  );
}
