import { useEffect, useRef } from "react";
import anime from "animejs";

// While inactive (the intro is covering the page) nothing is animated, so the
// page makes its entrance as the intro is cut open rather than unseen behind it.
const AnimeDirector = ({ routeKey, active = true }) => {
  const waitedRef = useRef(false);

  useEffect(() => {
    if (!active) {
      waitedRef.current = true;
      return undefined;
    }
    const revealedByIntro = waitedRef.current;
    waitedRef.current = false;
    const route = document.querySelector("[data-anime-route]");
    if (!route) return undefined;

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const animations = [];
    const play = (options) => {
      if (!options.targets) return;
      animations.push(anime(options));
    };
    const introElements = Array.from(route.querySelectorAll("[data-anime-intro]"));
    const revealElements = Array.from(route.querySelectorAll("[data-anime-reveal]"));
    const typeElements = Array.from(route.querySelectorAll("[data-anime-type]"));
    const scrollElements = Array.from(route.querySelectorAll("[data-anime-scroll]"));
    const scrollContainers = Array.from(
      route.querySelectorAll("[data-anime-scroll-container]"),
    );

    if (!reducedMotion) {
      if (!revealedByIntro) {
        anime.set(route, { opacity: 0, translateY: 14 });
        play({
          targets: route,
          opacity: [0, 1],
          translateY: [14, 0],
          duration: 720,
          easing: "easeOutExpo",
        });
      }

      if (introElements.length) {
        anime.set(introElements, { opacity: 0, translateY: 28 });
        play({
          targets: introElements,
          opacity: [0, 1],
          translateY: [28, 0],
          delay: anime.stagger(130, { start: 130 }),
          duration: 940,
          easing: "easeOutExpo",
        });
      }
    }

    const reveal = (element) => {
      if (reducedMotion) return;
      play({
        targets: element,
        opacity: [0, 1],
        translateY: [26, 0],
        delay: Number(element.dataset.animeDelay || 0) * 1000,
        duration: 820,
        easing: "easeOutExpo",
        complete: () => {
          element.style.removeProperty("transform");
          element.style.removeProperty("opacity");
        },
      });
    };

    let reveals;
    if (reducedMotion) {
      revealElements.forEach((element) => {
        element.style.removeProperty("opacity");
        element.style.removeProperty("transform");
      });
    } else if (typeof IntersectionObserver !== "undefined") {
      reveals = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            observer.unobserve(entry.target);
            reveal(entry.target);
          });
        },
        { threshold: 0.14 },
      );
    }

    if (!reducedMotion) {
      revealElements.forEach((element) => {
        anime.set(element, { opacity: 0, translateY: 26 });
        if (reveals) reveals.observe(element);
        else reveal(element);
      });
    }

    const animateType = (element) => {
      const words = Array.from(element.querySelectorAll("[data-anime-word]"));
      if (!words.length) return;
      play({
        targets: words,
        opacity: [0, 1],
        translateY: [24, 0],
        rotateX: [-48, 0],
        scale: [0.94, 1],
        delay: anime.stagger(54),
        duration: 900,
        easing: "easeOutElastic(1, 0.72)",
        complete: () => {
          words.forEach((word) => {
            word.style.removeProperty("opacity");
            word.style.removeProperty("transform");
          });
        },
      });
    };

    let typeReveals;
    if (!reducedMotion) {
      typeElements.forEach((element) => {
        const words = Array.from(element.querySelectorAll("[data-anime-word]"));
        anime.set(words, { opacity: 0, translateY: 24, rotateX: -48, scale: 0.94 });
      });
      if (typeof IntersectionObserver !== "undefined") {
        typeReveals = new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              observer.unobserve(entry.target);
              animateType(entry.target);
            });
          },
          { threshold: 0.2 },
        );
        typeElements.forEach((element) => typeReveals.observe(element));
      } else {
        typeElements.forEach(animateType);
      }
    }

    let scrollFrame = null;
    const lastProgress = new Map();
    const updateScrollScenes = () => {
      scrollFrame = null;
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
      const progressElement = route.querySelector("[data-page-progress]");
      if (progressElement) {
        progressElement.style.transform = `scaleX(${Math.max(0, Math.min(1, progress))})`;
      }

      route.querySelectorAll("[data-story-rail]").forEach((container) => {
        const maxScroll = container.scrollWidth - container.clientWidth;
        const storyProgress = maxScroll > 0 ? container.scrollLeft / maxScroll : 0;
        const indicator = route.querySelector("[data-story-progress]");
        if (indicator) indicator.style.transform = `scaleX(${storyProgress})`;
      });

      if (reducedMotion) return;
      const viewportHeight = window.innerHeight || 1;
      // Measure everything before writing, so scrolling never forces a re-layout.
      const measured = scrollElements.map((element) => {
        const bounds = element.getBoundingClientRect();
        let sceneProgress = Math.max(
          0,
          Math.min(1, (viewportHeight - bounds.top) / (viewportHeight + bounds.height)),
        );

        if (element.dataset.animeScroll === "story") {
          const container = element.closest("[data-anime-scroll-container]");
          if (container) {
            const containerBounds = container.getBoundingClientRect();
            sceneProgress = Math.max(
              0,
              Math.min(
                1,
                (containerBounds.right - bounds.left) /
                  (containerBounds.width + bounds.width),
              ),
            );
          }
        }
        return [element, sceneProgress];
      });
      measured.forEach(([element, sceneProgress]) => {
        // Off-screen scenes sit at 0 or 1, so they cost nothing.
        if (lastProgress.get(element) === sceneProgress) return;
        lastProgress.set(element, sceneProgress);
        const centred = 0.5 - sceneProgress;
        if (element.dataset.animeScroll === "story") {
          element.style.transform =
            `rotateX(${54 - sceneProgress * 54}deg) rotateY(${centred * 18}deg) ` +
            `scale(${1.14 - sceneProgress * 0.14})`;
        } else if (element.dataset.animeScroll === "blade") {
          element.style.setProperty("--blade-gleam", `${sceneProgress * 100}%`);
          element.style.transform =
            `rotateX(${24 - sceneProgress * 48}deg) rotateY(${centred * 22}deg) ` +
            `rotateZ(${centred * -34}deg) translateY(${centred * 92}px) ` +
            `scale(${1.04 - Math.abs(centred) * 0.18})`;
        }
      });
    };
    const requestScrollSceneUpdate = () => {
      if (scrollFrame !== null) return;
      scrollFrame = window.requestAnimationFrame(updateScrollScenes);
    };
    window.addEventListener("scroll", requestScrollSceneUpdate, { passive: true });
    window.addEventListener("resize", requestScrollSceneUpdate);
    scrollContainers.forEach((container) =>
      container.addEventListener("scroll", requestScrollSceneUpdate, { passive: true }),
    );
    updateScrollScenes();

    if (!reducedMotion) {
      play({
        targets: route.querySelector('[data-anime-ambient="one"]'),
        translateX: [-24, 42],
        translateY: [-10, 46],
        scale: [0.92, 1.08],
        duration: 17500,
        direction: "alternate",
        easing: "easeInOutSine",
        loop: true,
      });

      play({
        targets: route.querySelector('[data-anime-ambient="two"]'),
        translateX: [34, -26],
        translateY: [30, -42],
        scale: [1.06, 0.9],
        duration: 21000,
        direction: "alternate",
        easing: "easeInOutSine",
        loop: true,
      });

      play({
        targets: route.querySelector("[data-anime-liquid]"),
        translateX: [-20, 54],
        translateY: [0, 96],
        rotate: [-18, 38],
        scale: [0.94, 1.1],
        borderRadius: [
          "63% 37% 70% 30% / 46% 52% 48% 54%",
          "41% 59% 38% 62% / 52% 36% 64% 48%",
          "58% 42% 60% 40% / 39% 61% 39% 61%",
        ],
        duration: 16000,
        direction: "alternate",
        easing: "easeInOutSine",
        loop: true,
      });

      play({
        targets: document.querySelector("[data-anime-logo]"),
        rotate: 360,
        duration: 24000,
        easing: "linear",
        loop: true,
      });

      play({
        targets: route.querySelector("[data-anime-gradient]"),
        backgroundPosition: ["0% center", "100% center"],
        duration: 7200,
        direction: "alternate",
        easing: "easeInOutSine",
        loop: true,
      });

      play({
        targets: route.querySelectorAll("[data-anime-spin]"),
        rotate: 360,
        duration: 28000,
        easing: "linear",
        loop: true,
      });

      play({
        targets: route.querySelectorAll("[data-anime-float]"),
        translateY: [-7, 7],
        delay: anime.stagger(620),
        duration: 4200,
        direction: "alternate",
        easing: "easeInOutSine",
        loop: true,
      });

      play({
        targets: route.querySelectorAll("[data-anime-nudge]"),
        translateY: [-2, 5],
        duration: 1700,
        direction: "alternate",
        easing: "easeInOutSine",
        loop: true,
      });

      play({
        targets: route.querySelectorAll("[data-anime-pulse]"),
        opacity: [0.72, 1],
        boxShadow: [
          "0 0 12px 2px rgba(238, 48, 61, 0.22)",
          "0 0 24px 6px rgba(238, 48, 61, 0.58)",
        ],
        duration: 2300,
        direction: "alternate",
        easing: "easeInOutSine",
        loop: true,
      });
    }

    const hoverBindings = [];
    document.querySelectorAll("[data-anime-hover], [data-anime-icon]").forEach((element) => {
      const isIcon = element.hasAttribute("data-anime-icon");
      const enter = () => {
        if (reducedMotion) return;
        anime.remove(element);
        play({
          targets: element,
          scale: isIcon ? 1.12 : 1.035,
          rotate: isIcon ? 12 : 0,
          translateY: isIcon ? 0 : -2,
          duration: 360,
          easing: "easeOutBack",
        });
      };
      const leave = () => {
        if (reducedMotion) return;
        anime.remove(element);
        play({
          targets: element,
          scale: 1,
          rotate: 0,
          translateY: 0,
          duration: 420,
          easing: "easeOutExpo",
        });
      };
      element.addEventListener("pointerenter", enter);
      element.addEventListener("pointerleave", leave);
      element.addEventListener("focus", enter);
      element.addEventListener("blur", leave);
      hoverBindings.push({ element, enter, leave });
    });

    return () => {
      reveals?.disconnect();
      typeReveals?.disconnect();
      window.removeEventListener("scroll", requestScrollSceneUpdate);
      window.removeEventListener("resize", requestScrollSceneUpdate);
      scrollContainers.forEach((container) =>
        container.removeEventListener("scroll", requestScrollSceneUpdate),
      );
      if (scrollFrame !== null) window.cancelAnimationFrame(scrollFrame);
      hoverBindings.forEach(({ element, enter, leave }) => {
        element.removeEventListener("pointerenter", enter);
        element.removeEventListener("pointerleave", leave);
        element.removeEventListener("focus", enter);
        element.removeEventListener("blur", leave);
      });
      animations.forEach((animation) => animation.pause());
    };
  }, [routeKey, active]);

  return null;
};

export default AnimeDirector;
