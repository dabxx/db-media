import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import styles from "../../CSS-Files/SlashIntro.module.css";
import { introGate } from "./introGate";
import { LOGO, LOGO_B_TRANSFORM, LOGO_D_PATH } from "./logoShape";

// The logo plays on the first load only; later visits to the homepage within
// the same session arrive with it already cut open.
let introPlayed = false;
export const shouldPlayIntro = () => !introPlayed && !window.location.hash;

const FADE_MS = 500;
const UPWARD_KEYS = ["ArrowUp", "PageUp", "Home"];

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Covers the homepage with the DB logo until it is cut open, and seals it again
 * when the visitor scrolls back up to the very top.
 */
const SlashIntro = ({ onReveal, pageRef }) => {
  // closed -> opening -> open -> closing -> closed
  const [phase, setPhase] = useState(() => (shouldPlayIntro() ? "closed" : "open"));
  // "poster" is the flat logo: shown while 3D loads, and kept if it cannot.
  const [mode, setMode] = useState("poster");
  const [covered, setCovered] = useState(phase === "closed");
  const mountRef = useRef(null);
  const buttonRef = useRef(null);
  const sceneRef = useRef(null);
  const loadingRef = useRef(false);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const onRevealRef = useRef(onReveal);
  onRevealRef.current = onReveal;

  const cover = useCallback((next) => {
    setCovered(next);
    if (!next) {
      introPlayed = true;
      onRevealRef.current?.();
    }
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let unmounted = false;
    loadingRef.current = true;
    if (phaseRef.current === "closed") introGate.startLoading();
    import("./createIntroScene")
      .then(({ createIntroScene }) =>
        createIntroScene(mountRef.current, {
          onCover: cover,
          onFinish: (open) => setPhase(open ? "open" : "closed"),
        }),
      )
      .then((scene) => {
        if (unmounted) {
          scene.dispose();
          return;
        }
        sceneRef.current = scene;
        setMode("scene");
        // Pick up whatever the visitor did while this was loading.
        const current = phaseRef.current;
        scene.rest(current === "open" || current === "closing");
        if (current === "opening") scene.play(true);
        if (current === "closing") scene.play(false);
      })
      .catch((error) => {
        console.warn("The 3D intro is unavailable; using the flat logo.", error);
      })
      .finally(() => {
        if (unmounted) return;
        loadingRef.current = false;
        introGate.finishLoading();
        if (!sceneRef.current) setMode("flat");
      });
    return () => {
      unmounted = true;
      introGate.finishLoading();
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [cover]);

  // Drive the scene, or a plain fade when there is none.
  useEffect(() => {
    if (phase !== "opening" && phase !== "closing") return undefined;
    const opening = phase === "opening";
    if (sceneRef.current) {
      sceneRef.current.play(opening);
      return undefined;
    }
    if (loadingRef.current) return undefined;
    cover(!opening);
    const timer = window.setTimeout(() => setPhase(opening ? "open" : "closed"), FADE_MS);
    return () => window.clearTimeout(timer);
  }, [phase, mode, cover]);

  // While the page is hidden it cannot scroll, take focus or spend GPU time.
  // This flips during the cut's impact, which hides the scrollbar appearing.
  useLayoutEffect(() => {
    const page = pageRef.current;
    const root = document.documentElement;
    introGate.set(covered);
    root.style.overflow = covered ? "hidden" : "";
    if (page) page.inert = covered;
    if (covered) window.scrollTo(0, 0);
    return () => {
      introGate.set(false);
      root.style.overflow = "";
      if (page) page.inert = false;
    };
  }, [covered, pageRef]);

  useEffect(() => {
    const root = document.documentElement;
    const { scrollRestoration } = window.history;
    window.history.scrollRestoration = "manual";
    // Pulling down at the top seals the page; it should not also refresh it.
    root.style.overscrollBehaviorY = "none";
    return () => {
      window.history.scrollRestoration = scrollRestoration;
      root.style.overscrollBehaviorY = "";
    };
  }, []);

  useEffect(() => {
    if (phase === "closed") buttonRef.current?.focus({ preventScroll: true });
  }, [phase]);

  // Hold the page still while the halves are moving over it.
  useEffect(() => {
    if (phase !== "opening" && phase !== "closing") return undefined;
    const block = (event) => event.cancelable && event.preventDefault();
    window.addEventListener("wheel", block, { passive: false });
    window.addEventListener("touchmove", block, { passive: false });
    return () => {
      window.removeEventListener("wheel", block);
      window.removeEventListener("touchmove", block);
    };
  }, [phase]);

  // Scrolling up to the top closes the page. Links that jump to the top do not,
  // so "Home" still shows the homepage.
  useEffect(() => {
    if (phase !== "open") return undefined;
    let headingUp = false;
    let touchY = 0;
    const atTop = () => window.scrollY <= 0;
    const closeAtTop = () => {
      if (headingUp && atTop()) setPhase("closing");
    };
    const onWheel = (event) => {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      headingUp = event.deltaY < 0;
      closeAtTop();
    };
    const onTouchStart = (event) => {
      touchY = event.touches[0].clientY;
      headingUp = false;
    };
    const onTouchMove = (event) => {
      if (event.touches.length > 1) return;
      const travelled = event.touches[0].clientY - touchY;
      if (Math.abs(travelled) < 24) return;
      headingUp = travelled > 0;
      closeAtTop();
    };
    const onKeyDown = (event) => {
      if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
      if (!UPWARD_KEYS.includes(event.key)) {
        headingUp = false;
        return;
      }
      headingUp = true;
      closeAtTop();
    };
    const onClick = () => { headingUp = false; };
    const passive = { passive: true };
    window.addEventListener("wheel", onWheel, passive);
    window.addEventListener("touchstart", onTouchStart, passive);
    window.addEventListener("touchmove", onTouchMove, passive);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("click", onClick, true);
    window.addEventListener("scroll", closeAtTop, passive);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("scroll", closeAtTop);
    };
  }, [phase]);

  return (
    <div className={styles.intro} data-phase={phase} data-mode={mode} data-covered={covered}>
      <div className={styles.poster} aria-hidden="true">
        <svg viewBox={`${LOGO.centreX - LOGO.width / 2} 23 ${LOGO.width} ${LOGO.height}`}>
          <path d={LOGO_D_PATH} fill="#e0202f" />
          <path d={LOGO_D_PATH} fill="#f3f0ed" transform={LOGO_B_TRANSFORM} />
        </svg>
      </div>
      <div ref={mountRef} className={styles.stage} aria-hidden="true" />
      {phase !== "open" && (
        <button
          ref={buttonRef}
          type="button"
          className={styles.trigger}
          aria-label="DB Media. Enter the site"
          onClick={() => setPhase((current) => (current === "closed" ? "opening" : current))}
        >
          <span className={styles.hint} aria-hidden="true">Click to cut</span>
        </button>
      )}
    </div>
  );
};

export default SlashIntro;
