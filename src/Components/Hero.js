import { lazy, Suspense, useCallback, useRef } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import styles from "../CSS-Files/Hero.module.css";
import { RESUME_URL } from "../portfolioLinks";

// Three.js is large, so the sword loads after the page itself is readable.
const HeroMotionScene = lazy(() => import("./HeroMotionScene"));

const TITLE_WORDS = ["CODE", "IS", "ALIVE."];

// Callouts use the 3D scene's framing: 0,0 is its centre and 1000 its height.
// Labels stay put while the markers follow the sword, in the order it reports.
const CALLOUTS = [
  { part: "Kissaki", skill: "Frontend", elbow: [250, -340] },
  { part: "Shinogi", skill: "Backend", elbow: [250, -60] },
  { part: "Tsuba", skill: "Intelligence", elbow: [210, 220] },
];
const CALLOUT_END = 470;
const MARKER_RADIUS = 13;

const TitleFace = ({ className, faceRef }) => (
  <span ref={faceRef} className={`${styles.face} ${className}`} aria-hidden="true">
    {TITLE_WORDS.map((word) => (
      <span className={styles.line} key={word}>
        <span className={styles.word} data-anime-word>{word}</span>
        {word === "IS" && (
          <svg className={styles.pulse} viewBox="0 0 200 60" fill="none">
            <path className={styles.pulseTrack} d="M0 32H62l9-10 9 10h9l9-28 13 52 10-24h12l8-8 8 8h51" />
            <path
              className={styles.pulseSignal}
              pathLength="100"
              d="M0 32H62l9-10 9 10h9l9-28 13 52 10-24h12l8-8 8 8h51"
            />
          </svg>
        )}
      </span>
    ))}
  </span>
);

const Hero = () => {
  const upperRef = useRef(null);
  const lowerRef = useRef(null);
  const seamRef = useRef(null);
  const ringsRef = useRef(null);
  const calloutsRef = useRef(null);

  const handleTrack = useCallback((points) => {
    const callouts = calloutsRef.current;
    if (!callouts) return;
    points.forEach(([x, y], index) => {
      const [marker, leader] = callouts.children[index].children;
      const [elbowX, elbowY] = CALLOUTS[index].elbow;
      const reach = MARKER_RADIUS / Math.hypot(elbowX - x, elbowY - y);
      const startX = x + (elbowX - x) * reach;
      const startY = y + (elbowY - y) * reach;
      marker.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      leader.setAttribute(
        "d",
        `M${startX.toFixed(1)} ${startY.toFixed(1)}L${elbowX} ${elbowY}H${CALLOUT_END}`,
      );
    });
    callouts.dataset.tracking = "true";
  }, []);

  const handleStrike = useCallback((moment) => {
    if (moment === "windUp") {
      // The blade leaves its markers, so they fade out until it settles again.
      calloutsRef.current?.animate(
        [{ opacity: 1 }, { opacity: 0, offset: 0.08 }, { opacity: 0, offset: 0.76 }, { opacity: 1 }],
        { duration: 2700 },
      );
      return;
    }
    // The instant of the cut: the headline parts along the same stroke.
    const options = { duration: 1500, easing: "cubic-bezier(0.16, 1, 0.3, 1)" };
    upperRef.current?.animate(
      [{ translate: "0 0" }, { translate: "0.16em -0.13em", offset: 0.16 }, {}],
      options,
    );
    lowerRef.current?.animate(
      [{ translate: "0 0" }, { translate: "-0.16em 0.13em", offset: 0.16 }, {}],
      options,
    );
    seamRef.current?.animate(
      [
        { opacity: 1, clipPath: "inset(-20% 120% -20% -20%)" },
        { opacity: 1, clipPath: "inset(-20% -20% -20% -20%)", offset: 0.14 },
        { opacity: 0, clipPath: "inset(-20% -20% -20% -20%)" },
      ],
      { duration: 1100, easing: "ease-out" },
    );
    ringsRef.current?.animate(
      [{ scale: 1 }, { scale: 1.05, offset: 0.12 }, { scale: 1 }],
      options,
    );
  }, []);

  return (
    <section id="hero" className={styles.hero}>
      <div className={styles.visual} aria-hidden="true">
        <div className={styles.rings} ref={ringsRef}>
          <svg className={styles.ringOuter} viewBox="-500 -500 1000 1000" fill="none">
            <circle className={styles.ticks} r="452" pathLength="360" />
            <circle className={styles.ticksMajor} r="446" pathLength="360" />
            <circle className={styles.arc} r="478" pathLength="360" />
          </svg>
          <svg className={styles.ringInner} viewBox="-500 -500 1000 1000" fill="none">
            <circle className={styles.hairline} r="356" />
            <circle className={styles.arcInner} r="356" pathLength="360" />
            <circle className={styles.node} cx="356" r="7" />
          </svg>
        </div>
        <Suspense fallback={null}>
          <HeroMotionScene onStrike={handleStrike} onTrack={handleTrack} />
        </Suspense>
        <svg ref={calloutsRef} className={styles.callouts} viewBox="-500 -500 1000 1000" fill="none">
          {CALLOUTS.map(({ part, skill, elbow }) => (
            <g key={part}>
              <g>
                <circle className={styles.marker} r={MARKER_RADIUS} />
                <circle className={styles.markerCore} r="4" />
              </g>
              <path className={styles.leader} />
              <text className={styles.skill} x={CALLOUT_END} y={elbow[1] - 14}>{skill}</text>
              <text className={styles.part} x={CALLOUT_END} y={elbow[1] + 30}>{part}</text>
            </g>
          ))}
        </svg>
        <span className={styles.hint}>Tap the blade to cut</span>
      </div>

      <div className={styles.copy}>
        <p className={styles.role} data-anime-intro>
          <span className={styles.dot} />
          Software engineer / creative technologist
        </p>

        <h1
          className={styles.title}
          aria-label="Code is alive."
          data-anime-intro
          data-anime-type
        >
          <TitleFace className={styles.upper} faceRef={upperRef} />
          <TitleFace className={styles.lower} faceRef={lowerRef} />
          <svg ref={seamRef} className={styles.seam} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-10 95.6L110 4.4" />
          </svg>
        </h1>

        <p className={styles.intro} data-anime-intro>
          I&apos;m Dany Binu — software engineer, designer, and digital
          explorer. I build across frontend, backend, and AI — with a
          soft spot for interfaces that feel like they escaped the screen.
        </p>

        <div className={styles.actions} data-anime-intro>
          <a
            className={styles.resumeButton}
            data-anime-resume
            href={RESUME_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            View résumé <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <a className={styles.talkLink} href="#contact">Let&apos;s talk</a>
        </div>
      </div>

      <div className={styles.strip} data-anime-intro>
        <div className={styles.cell}>
          <span className={styles.cellLabel}>Running on</span>
          <span className={styles.cellItems}>
            <span>React</span><span>Node</span><span>Three.js</span><span>AI</span>
          </span>
        </div>
        <div className={styles.cell}>
          <span className={styles.cellLabel}>Experience</span>
          <span className={styles.cellItems}>
            <span>LSEG</span><span>orchestro.ai</span><span>Numato Labs</span>
          </span>
        </div>
        <a className={styles.scrollCue} href="#stack">
          Drop into the stack
          <ArrowDown size={16} aria-hidden="true" data-anime-nudge />
        </a>
      </div>
    </section>
  );
};

export default Hero;
