import { useEffect, useRef } from "react";
import anime from "animejs";
import styles from "../CSS-Files/ChristmasPage.module.css";
import ChristmasRelic3D from "../Components/ChristmasRelic3D";

const nativityArtwork = {
  image:
    "https://upload.wikimedia.org/wikipedia/commons/6/64/Geertgen_tot_Sint_Jans%2C_The_Nativity_at_Night%2C_c_1490.jpg",
};

const chapters = [
  {
    id: "ministry",
    number: "01",
    eyebrow: "A LIFE OF MERCY",
    title: "Love made visible.",
    description:
      "Jesus welcomed the overlooked, healed the hurting, and taught a radical way to love: meet every person with mercy.",
    quote: "“Love one another as I have loved you.”",
    reference: "JOHN 13:34",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/9/9c/Carl_Bloch_-_The_Sermon_on_the_Mount.jpg",
    imageAlt:
      "Jesus teaching a gathered crowd on a hillside.",
    motif: "dove",
    tone: "light",
  },
  {
    id: "cross",
    number: "02",
    eyebrow: "THE CROSS",
    title: "Love stayed to the end.",
    description:
      "In Jerusalem, Jesus was crucified. Christians remember the cross not as spectacle, but as a sign of forgiveness, courage, and love freely given.",
    quote: "“Father, forgive them.”",
    reference: "LUKE 23:34",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/4/4d/Gustave_Dor%C3%A9_-_Crucifixion_of_Jesus.jpg",
    imageAlt:
      "A black-and-white scene of the crucifixion surrounded by a crowd.",
    motif: "olive",
    tone: "dark",
  },
  {
    id: "hope",
    number: "03",
    eyebrow: "THE PROMISE OF MORNING",
    title: "The story opens into hope.",
    description:
      "The Gospels tell of an empty tomb and a risen Jesus. For Christians, it is the promise that even the darkest night is not the end.",
    quote: "“He is not here; he has risen.”",
    reference: "LUKE 24:6",
    image:
      "https://upload.wikimedia.org/wikipedia/commons/8/83/Benozzo_Gozzoli_-_Women_at_the_Tomb_%28detail%29_-_WGA10210.jpg",
    imageAlt:
      "Women arriving at the empty tomb at dawn.",
    motif: "dawn",
    tone: "light",
    contain: true,
    video: {
      src: "/images/christmas/sunrise-clouds.mp4",
    },
  },
];

function StoryMark({ type }) {
  if (type === "star") {
    return (
      <svg className={styles.motifGraphic} viewBox="0 0 100 100">
        <g className={styles.motifOrbit}>
          <circle cx="50" cy="50" r="43" />
          <ellipse cx="50" cy="50" rx="18" ry="43" transform="rotate(58 50 50)" />
          <path d="M50 5v90M5 50h90M18 18l64 64M82 18 18 82" />
        </g>
        <path
          className={styles.motifCore}
          d="m50 24 6 20 20 6-20 6-6 20-6-20-20-6 20-6Z"
        />
        <circle className={styles.motifCore} cx="50" cy="50" r="3" />
      </svg>
    );
  }

  if (type === "dove") {
    return (
      <svg className={styles.motifGraphic} viewBox="0 0 100 100">
        <g className={styles.motifOrbit}>
          <circle cx="50" cy="50" r="43" />
          <path d="M11 68c14-8 26-9 39-2 12 6 25 5 39-4" />
        </g>
        <path
          className={styles.motifCore}
          d="M13 57c10-15 24-19 38-11 6-9 14-15 25-18-1 13-6 22-14 29 9 0 17 4 25 11-13 6-25 6-36 1-11 8-23 13-38 14 7-10 8-18 0-26Z"
        />
        <path className={styles.motifCore} d="M43 48c11 5 19 13 23 24-11 2-21 8-34 17 5-14 8-27 11-41Z" />
        <path d="m76 40 14-9-5 17M19 54l-9-3 7 11" />
      </svg>
    );
  }

  if (type === "olive") {
    return (
      <svg className={styles.motifGraphic} viewBox="0 0 100 100">
        <g className={styles.motifOrbit}>
          <path d="M13 87C39 70 63 45 88 13" />
        </g>
        <g className={styles.motifCore}>
          <path d="M27 77C17 78 11 72 10 62c10-1 16 4 19 13ZM38 67C28 64 25 56 28 47c9 3 14 9 12 18ZM50 56c-7-8-6-16 0-24 7 6 9 14 4 22ZM63 43c-3-9 1-17 9-22 5 8 4 17-3 23ZM75 29c1-9 7-15 16-17 1 9-4 16-13 20Z" />
          <path d="M29 77c2-10 8-15 18-16-1 9-7 15-17 18ZM41 65c0-10 6-16 15-19 3 9-1 17-10 21ZM54 52c4-9 12-13 21-12-2 9-8 15-18 16ZM67 39c7-7 15-8 23-5-5 8-12 12-21 10Z" />
          <path d="m22 78 6-13m8 3 4-15m7 4 2-17m7 4 6-13m6 3 9-13" />
          <circle cx="34" cy="72" r="2" />
          <circle cx="58" cy="49" r="2" />
          <circle cx="71" cy="35" r="2" />
        </g>
      </svg>
    );
  }

  if (type === "world") {
    return (
      <svg className={styles.motifGraphic} viewBox="0 0 100 100">
        <g className={styles.motifOrbit}>
          <circle cx="50" cy="50" r="42" />
          <ellipse cx="50" cy="50" rx="18" ry="42" />
          <ellipse cx="50" cy="50" rx="35" ry="42" />
          <path d="M12 35a42 42 0 0 0 76 0M8 50h84M12 65a42 42 0 0 1 76 0" />
        </g>
        <circle className={styles.motifCore} cx="50" cy="50" r="3" />
      </svg>
    );
  }

  return (
    <svg className={styles.motifGraphic} viewBox="0 0 100 100">
      <g className={styles.motifOrbit}>
        <path d="M13 85V52a37 37 0 0 1 74 0v33M8 85h84" />
        <path d="M20 85a30 30 0 0 1 60 0M28 85a22 22 0 0 1 44 0" />
      </g>
      <g className={styles.motifCore}>
        <circle cx="50" cy="52" r="12" />
        <path d="M50 13v13M22 24l9 9M78 24l-9 9M10 52h13M77 52h13" />
      </g>
    </svg>
  );
}

function StoryMotif({ type, className = "" }) {
  return (
    <div
      className={`${styles.storyMotif} ${className}`}
      data-story-motif={type}
      aria-hidden="true"
    >
      <StoryMark type={type} />
    </div>
  );
}

function FloatingCross() {
  return (
    <div
      className={styles.floatingCross}
      data-floating-cross
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100">
        <circle className={styles.floatingCrossHalo} cx="50" cy="50" r="43" />
        <ellipse
          className={styles.floatingCrossOrbit}
          cx="50"
          cy="50"
          rx="29"
          ry="43"
          transform="rotate(32 50 50)"
        />
        <path
          className={styles.floatingCrossShape}
          d="M44 9h12v27h31v12H56v43H44V48H13V36h31Z"
        />
        <path
          className={styles.floatingCrossDetail}
          d="M49 13c1 7-1 13 0 19m2 29c-1 9 1 18 0 27M17 40c8 1 14-1 20 0m22 1c7-1 14 1 21 0"
        />
        <ellipse
          className={styles.floatingCrossDetail}
          cx="50"
          cy="70"
          rx="1.7"
          ry="4"
        />
      </svg>
    </div>
  );
}

function StoryChapter({ chapter, reverse }) {
  const toneClass =
    chapter.tone === "light" ? styles.lightSection : styles.darkSection;

  return (
    <section
      id={chapter.id}
      className={`${styles.storySection} ${toneClass}`}
      aria-labelledby={`${chapter.id}-title`}
    >
      <StoryMotif type={chapter.motif} />
      {chapter.id === "cross" && (
        <ChristmasRelic3D
          variant="cross"
          className={styles.chapterRelic}
        />
      )}
      <div
        className={`${styles.storyInner} ${reverse ? styles.reverse : ""}`}
      >
        <figure
          className={`${styles.artwork} ${chapter.contain ? styles.containArtwork : ""}`}
          data-story-image
          data-story-reveal
        >
          <div className={styles.artworkCrop}>
            <img
              className={styles.storyImage}
              src={chapter.image}
              alt={chapter.imageAlt}
              loading="lazy"
              decoding="async"
            />
            <span className={styles.imageIndex} aria-hidden="true">
              {chapter.number}
            </span>
          </div>
        </figure>

        <div className={styles.storyCopy} data-story-reveal>
          <p className={styles.chapterEyebrow}>{chapter.eyebrow}</p>
          <h2 id={`${chapter.id}-title`} className={styles.chapterTitle}>
            {chapter.title}
          </h2>
          <p className={styles.chapterDescription}>{chapter.description}</p>
          <blockquote className={styles.storyQuote}>
            {chapter.quote}
            <cite>{chapter.reference}</cite>
          </blockquote>
        </div>
      </div>
      {chapter.video && (
        <figure
          className={styles.chapterFilm}
          data-story-reveal
          aria-label="Sunrise clouds"
        >
          <div className={styles.chapterFilmFrame} data-film-frame>
            <video
              className={styles.chapterFilmVideo}
              data-story-video
              muted
              loop
              playsInline
              preload="none"
              poster={chapter.image}
              aria-hidden="true"
            >
              <source src={chapter.video.src} type="video/mp4" />
            </video>
            <div className={styles.chapterFilmWash} aria-hidden="true" />
            <p className={styles.chapterFilmHeading} aria-hidden="true">
              MORNING
              <br />
              RETURNS.
            </p>
            <span className={styles.videoStatus} data-video-status aria-live="polite" />
          </div>
        </figure>
      )}
    </section>
  );
}

function ChristmasPage() {
  const pageRef = useRef(null);

  useEffect(() => {
    const page = pageRef.current;
    if (!page) return undefined;

    const motionPreference =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    const reducedMotion = motionPreference?.matches ?? false;
    const videos = Array.from(page.querySelectorAll("[data-story-video]"));
    let scrollFrame = null;
    let videoObserver = null;
    const progressBar = page.querySelector("[data-story-progress]");
    const progressTrack = page.querySelector("[data-story-progress-track]");
    const floatingCross = page.querySelector("[data-floating-cross]");
    const pendingReveals = new Set(
      page.querySelectorAll("[data-story-reveal]"),
    );
    const imageFrames = Array.from(page.querySelectorAll("[data-story-image]"));
    const storyMotifs = Array.from(page.querySelectorAll("[data-story-motif]"));
    const motifAnimations = new Map();
    const activeMotifs = new Set();

    if (!reducedMotion) {
      page.classList.add(styles.motionReady);
      if ("IntersectionObserver" in window) {
        videoObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              const video = entry.target;
              if (entry.isIntersecting) {
                const playback = video.play();
                if (playback && typeof playback.catch === "function") {
                  playback.catch(() => {
                    const frame = video.closest("[data-film-frame]");
                    const status = frame?.querySelector("[data-video-status]");
                    if (status) {
                      status.textContent =
                        "VIDEO UNAVAILABLE · VIEWING STILL FRAME";
                      frame.classList.add(styles.videoUnavailable);
                    }
                  });
                }
              } else {
                video.pause();
              }
            });
          },
          { threshold: 0.12 },
        );
        videos.forEach((video) => videoObserver.observe(video));
      }
    } else {
      videos.forEach((video) => video.pause());
    }

    const revealInViewport = () => {
      if (reducedMotion || pendingReveals.size === 0) return;
      const viewportHeight = window.innerHeight || 1;
      Array.from(pendingReveals).forEach((element) => {
        const bounds = element.getBoundingClientRect();
        if (bounds.top < viewportHeight * 0.92 && bounds.bottom > 0) {
          pendingReveals.delete(element);
          element.classList.add(styles.isRevealed);
        }
      });
    };

    const updateMotifs = () => {
      if (reducedMotion) return;
      const viewportHeight = window.innerHeight || 1;

      storyMotifs.forEach((element) => {
        const bounds = element.getBoundingClientRect();
        const isVisible = bounds.top < viewportHeight && bounds.bottom > 0;
        const existingAnimation = motifAnimations.get(element);

        if (isVisible && !existingAnimation) {
          const type = element.dataset.storyMotif;
          const graphic = element.querySelector("svg");
          if (!graphic) return;

          const animation = anime({
            targets: graphic,
            opacity: [0.65, 1],
            translateY: type === "star" ? [-4, 6] : [-12, 12],
            rotate:
              type === "star" || type === "world"
                ? [0, 360]
                : type === "olive"
                  ? [-2, 2]
                  : [-4, 4],
            scale: type === "dove" ? [0.96, 1.02] : [0.98, 1.03],
            duration: type === "star" || type === "world" ? 28000 : 7200,
            easing: type === "star" || type === "world" ? "linear" : "easeInOutSine",
            direction: "alternate",
            loop: true,
          });
          motifAnimations.set(element, animation);
          activeMotifs.add(element);
        } else if (isVisible && existingAnimation && !activeMotifs.has(element)) {
          existingAnimation.play();
          activeMotifs.add(element);
        } else if (!isVisible && existingAnimation && activeMotifs.has(element)) {
          existingAnimation.pause();
          activeMotifs.delete(element);
        }
      });
    };

    const updateProgress = () => {
      scrollFrame = null;
      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        scrollableHeight > 0
          ? Math.max(0, Math.min(1, window.scrollY / scrollableHeight))
          : 0;
      if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
      if (progressTrack) {
        progressTrack.setAttribute(
          "aria-valuenow",
          String(Math.round(progress * 100)),
        );
      }

      if (!reducedMotion) {
        const viewportHeight = window.innerHeight || 1;
        if (floatingCross) {
          const travel = progress * 2 - 1;
          const driftX =
            Math.sin(progress * Math.PI * 2) *
            Math.min(56, window.innerWidth * 0.06);
          const driftY = travel * Math.min(180, viewportHeight * 0.22);
          const verticalOffset =
            driftY < 0
              ? `calc(-50% - ${Math.abs(driftY)}px)`
              : `calc(-50% + ${driftY}px)`;
          floatingCross.style.transform = `translate3d(${driftX}px, ${verticalOffset}, 0) rotate(${travel * 10}deg)`;
          floatingCross.style.opacity = String(
            0.12 + Math.sin(progress * Math.PI) * 0.08,
          );
        }
        imageFrames.forEach((frame) => {
          const bounds = frame.getBoundingClientRect();
          const offset =
            (viewportHeight / 2 - (bounds.top + bounds.height / 2)) *
            (36 / (viewportHeight + bounds.height));
          const parallax = Math.max(-28, Math.min(28, offset));
          frame.style.setProperty("--story-parallax", `${parallax}px`);
        });
      }

      revealInViewport();
      updateMotifs();
    };

    const requestProgressUpdate = () => {
      if (scrollFrame !== null) return;
      scrollFrame = window.requestAnimationFrame(updateProgress);
    };

    window.addEventListener("scroll", requestProgressUpdate, { passive: true });
    window.addEventListener("resize", requestProgressUpdate);
    updateProgress();

    return () => {
      window.removeEventListener("scroll", requestProgressUpdate);
      window.removeEventListener("resize", requestProgressUpdate);
      videoObserver?.disconnect();
      if (scrollFrame !== null) window.cancelAnimationFrame(scrollFrame);
      motifAnimations.forEach((animation) => animation.pause());
      page.classList.remove(styles.motionReady);
      page.querySelectorAll("[data-story-reveal]").forEach((element) => {
        element.classList.remove(styles.isRevealed);
      });
    };
  }, []);

  return (
    <div ref={pageRef} className={styles.page}>
      <a className={styles.skipLink} href="#story">
        Skip to the story
      </a>

      <div
        className={styles.progressTrack}
        data-story-progress-track
        role="progressbar"
        aria-label="Story reading progress"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="0"
      >
        <div
          className={styles.progressBar}
          data-story-progress
          aria-hidden="true"
        />
      </div>

      <FloatingCross />

      <header className={styles.siteHeader}>
        <a className={styles.brand} href="#top">
          <span className={styles.brandInitial} aria-hidden="true">
            D
          </span>
          <span className={styles.brandCopy}>
            <span>A CHRISTMAS LETTER</span>
            <strong>FOR DANIEL O’ROURKE</strong>
          </span>
        </a>
        <nav className={styles.siteNav} aria-label="Story chapters">
          <a href="#ministry">His life</a>
          <a href="#cross">The cross</a>
          <a href="#hope">Hope</a>
        </nav>
      </header>

      <main id="story">
        <section id="top" className={styles.hero} aria-labelledby="hero-title">
          <div className={styles.heroFilm} aria-hidden="true">
            <video
              data-story-video
              className={styles.heroVideo}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster={nativityArtwork.image}
            >
              <source
                src="/images/christmas/dark-storm-clouds.mp4"
                type="video/mp4"
              />
            </video>
          </div>
          <ChristmasRelic3D
            variant="star"
            className={styles.heroRelic}
          />

          <div className={styles.heroMain}>
            <div className={styles.heroCopy} data-story-reveal>
              <p className={styles.heroEyebrow}>
                A STORY OF JESUS · FOR DANIEL O’ROURKE
              </p>
              <h1 id="hero-title" className={styles.heroTitle}>
                THE LIGHT
                <br />
                CAME <span>NEAR.</span>
              </h1>
              <p className={styles.heroDescription}>
                One birth. One life. A love that still gives the world hope.
              </p>
              <a className={styles.beginLink} href="#ministry">
                <span>FOLLOW THE STORY</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>

            <figure
              className={styles.heroArtwork}
              data-story-image
              data-story-reveal
            >
              <img
                className={styles.heroImage}
                src={nativityArtwork.image}
                alt="Mary and the infant Jesus in a nighttime nativity scene."
                loading="eager"
              />
            </figure>
          </div>

          <div className={styles.heroFooter} aria-hidden="true">
            <span>THE GOSPEL STORY</span>
            <span>01 — 05</span>
          </div>
        </section>

        {chapters.map((chapter, index) => (
          <StoryChapter
            key={chapter.id}
            chapter={chapter}
            reverse={index % 2 === 1}
          />
        ))}

        <section
          id="promise"
          className={styles.promiseSection}
          aria-labelledby="promise-title"
        >
          <StoryMotif type="world" className={styles.promiseMotif} />
          <div className={styles.promiseInner}>
            <div className={styles.promiseLead} data-story-reveal>
              <p className={styles.promiseEyebrow}>THE PROMISE AHEAD</p>
              <h2 id="promise-title" className={styles.promiseTitle}>
                The story
                <br />
                is not over.
              </h2>
            </div>
            <div className={styles.promiseDetails} data-story-reveal>
              <blockquote className={styles.promiseVerse}>
                <p>
                  “For God so loved the world, that he gave his only begotten
                  Son, that whosoever believeth in him should not perish, but
                  have everlasting life.”
                </p>
                <cite>JOHN 3:16 · KING JAMES VERSION</cite>
              </blockquote>
              <p className={styles.promiseExplanation}>
                This verse says that God’s love reaches the whole world. In
                Christian belief, Jesus is the gift of that love; trusting him
                means receiving forgiveness and the promise of life with God.
                It gathers the Christmas story into one message: love given,
                love poured out, and hope beyond death.
              </p>
              <div className={styles.secondComing}>
                <p className={styles.promiseEyebrow}>THE SECOND COMING</p>
                <p className={styles.promiseExplanation}>
                  Christians also look forward to the Second Coming—the
                  promised return of the risen Jesus. It is the hope that God
                  will bring justice, peace, and renewal to completion.
                  Christian traditions differ on the timing and details; the
                  shared hope is that love will have the final word.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section
          id="greeting"
          className={styles.closing}
          aria-labelledby="closing-title"
        >
          <div className={styles.closingGlow} aria-hidden="true" />
          <div className={styles.closingContent} data-story-reveal>
            <p className={styles.closingEyebrow}>WITH LOVE, FOR DANIEL</p>
            <h2 id="closing-title" className={styles.closingTitle}>
              Merry Christmas,
              <br />
              Daniel.
            </h2>
            <p className={styles.closingMessage}>
              May the light of this story stay with you. Wishing you a
              beautiful Christmas and a New Year filled with peace, laughter,
              and hope.
            </p>
            <p className={styles.closingSignoff}>
              MERRY CHRISTMAS <span aria-hidden="true">·</span> HAPPY NEW YEAR
            </p>
            <a className={styles.backToTop} href="#top">
              BACK TO THE BEGINNING <span aria-hidden="true">↑</span>
            </a>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <span>A CHRISTMAS LETTER FOR DANIEL O’ROURKE</span>
        <span>
          DESIGNED AND DEVELOPED BY{" "}
          <a href="/" aria-label="DB Media portfolio home">
            DB MEDIA
          </a>
        </span>
      </footer>
    </div>
  );
}

export default ChristmasPage;
