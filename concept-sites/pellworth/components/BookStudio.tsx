"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Bloom } from "@/concept-sites/pellworth/components/Bloom";
import { roomAt } from "@/concept-sites/pellworth/lib/bloom/stage";

interface BookFlowerContextValue {
  setGoal: (g: number) => void;
}

const BookFlowerContext = createContext<BookFlowerContextValue>({
  setGoal: () => {},
});

export function useBookFlower() {
  return useContext(BookFlowerContext);
}

export function BookStudio({
  convexUrl,
  children,
}: {
  convexUrl: string;
  children: React.ReactNode;
}) {
  const goalRef = useRef(-0.97);
  const asideRef = useRef<HTMLElement | null>(null);
  const [isDesktop, setIsDesktop] = useState(false);

  const client = useMemo(
    () => (convexUrl ? new ConvexReactClient(convexUrl) : null),
    [convexUrl]
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const setGoal = useCallback((g: number) => {
    goalRef.current = g;
  }, []);

  const getTarget = useCallback(() => goalRef.current, []);

  const onFrame = useCallback((g: number) => {
    const aside = asideRef.current;
    if (aside) {
      aside.style.backgroundColor = roomAt(g);
    }
  }, []);

  const getFlash = useCallback(() => 0, []);

  const contextValue = useMemo(() => ({ setGoal }), [setGoal]);

  return (
    <BookFlowerContext.Provider value={contextValue}>
      <div className="flex flex-col lg:flex-row flex-1">
        <div className="w-full lg:w-[58%] pw-gutter py-10">
          {client ? (
            <ConvexProvider client={client}>{children}</ConvexProvider>
          ) : (
            <div className="py-12">
              <h1 className="pw-page-heading m-0 text-ink">
                We couldn&apos;t load the times. Try again.
              </h1>
              <div className="mt-8">
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="pw-btn"
                >
                  Try again
                </button>
              </div>
            </div>
          )}
        </div>

        {isDesktop && (
          <aside
            ref={asideRef}
            aria-hidden="true"
            className="hidden lg:block lg:w-[42%] lg:sticky lg:top-0 lg:h-screen bg-[#060707] relative overflow-hidden"
          >
            <Bloom getTarget={getTarget} onFrame={onFrame} getFlash={getFlash} />
          </aside>
        )}
      </div>
    </BookFlowerContext.Provider>
  );
}
