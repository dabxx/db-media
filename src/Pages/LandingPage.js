import { useRef, useState } from "react";
import {
  ArrowDown,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Braces,
  Cpu,
  Github,
  Layers3,
  Linkedin,
  Palette,
  Send,
} from "lucide-react";
import styles from "../CSS-Files/Portfolio.module.css";
import HeroMotionScene from "../Components/HeroMotionScene";

const RESUME_URL =
  "https://drive.google.com/file/d/1cEYUbXjzswF3uvLK8a23DGwDHIigArRl/view?usp=sharing";

const services = [
  {
    number: "01",
    icon: Braces,
    title: "Digital experiences",
    description:
      "Fast, considered web experiences that turn complex ideas into intuitive products.",
    tags: ["React", "Full-stack", "Web"],
  },
  {
    number: "02",
    icon: Cpu,
    title: "AI & automation",
    description:
      "Practical AI integrations and thoughtful automation that give teams more room to think.",
    tags: ["LLMs", "RAG", "Workflows"],
  },
  {
    number: "03",
    icon: Palette,
    title: "Visual direction",
    description:
      "Distinct visual systems and interfaces where every detail has a reason to exist.",
    tags: ["UI/UX", "Identity", "Systems"],
  },
];

const skillGroups = [
  {
    name: "Frontend",
    skills: ["React", "Next.js", "TypeScript", "JavaScript", "CSS", "Tailwind"],
  },
  {
    name: "Backend & data",
    skills: ["Node.js", "Express", "MongoDB", "PostgreSQL", "Python", "Java"],
  },
  {
    name: "AI & machine learning",
    skills: ["LLMs", "RAG", "LangChain", "Embeddings", "Vector search", "OpenAI"],
  },
  {
    name: "Tools & craft",
    skills: ["Anime.js", "Git", "Docker", "AWS", "Figma", "Three.js", "Adobe CC"],
  },
];

const stackMarqueeSkills = [
  "REACT",
  "TYPESCRIPT",
  "NODE.JS",
  "THREE.JS",
  "ANIME.JS",
  "AI",
];
const stackMarqueeText = Array.from(
  { length: 4 },
  () => stackMarqueeSkills.join(" / "),
).join(" / ") + " / ";

const companies = [
  { name: "orchestro.ai" },
  { name: "Numato Labs" },
];

const chapters = [
  {
    number: "I",
    label: "The signal",
    title: "Start with a question.",
    description:
      "Every meaningful experience begins with noticing. I look for the human need beneath the brief, then imagine what an interface could make possible.",
    visual: "signal",
    caption: "OBSERVE / DISCOVER",
  },
  {
    number: "II",
    label: "The shape",
    title: "Give the idea a form.",
    description:
      "A rough sketch becomes a system: clear enough to use, expressive enough to remember, and flexible enough to grow with the people it serves.",
    visual: "layers",
    caption: "DESIGN / PROTOTYPE",
  },
  {
    number: "III",
    label: "The feeling",
    title: "Make technology feel human.",
    description:
      "Motion, feedback, and small moments of delight bring a digital product to life without getting in the way.",
    visual: "portal",
    caption: "BUILD / REFINE",
  },
];

const Reveal = ({ children, className = "", delay = 0 }) => (
  <div
    className={className}
    data-anime-reveal=""
    data-anime-delay={delay}
  >
    {children}
  </div>
);

const AnimatedWords = ({ text, className }) =>
  text.split(/(\s+)/).map((part, index) =>
    part.trim() ? (
      <span
        className={`${styles.typeWord} ${className || ""}`}
        data-anime-word
        key={`${part}-${index}`}
      >
        {part}
      </span>
    ) : (
      part
    ),
  );

const ScrollBlade = ({ className = "" }) => (
  <div
    className={`${styles.scrollBlade} ${className}`}
    data-anime-scroll="blade"
    aria-hidden="true"
  >
    <div className={styles.bladeModel}>
      <span className={styles.bladeAura} />
      <span className={styles.bladeSteel} />
      <span className={styles.bladeGuard} />
      <span className={styles.bladeGrip}><i /><i /><i /></span>
      <span className={styles.bladePommel} />
    </div>
  </div>
);

const LandingPage = () => {
  const storyRailRef = useRef(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
  });
  const [formStatus, setFormStatus] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsSubmitting(true);
    setFormStatus("");

    try {
      const response = await fetch("https://formspree.io/f/mqalnqqn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, _replyto: formData.email }),
      });

      if (!response.ok) {
        setFormStatus("error");
        return;
      }

      setFormStatus("success");
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch {
      setFormStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollStory = (direction) => {
    const rail = storyRailRef.current;
    if (!rail) return;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({
      left: direction * rail.clientWidth * 0.72,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  return (
    <div className={styles.portfolio} data-portfolio-root>
      <div className={styles.scrollProgress} aria-hidden="true">
        <span data-page-progress />
      </div>
      <div className={styles.ambient} aria-hidden="true">
        <span className={styles.ambientGlow} data-anime-ambient="one" />
        <span className={styles.ambientGlowSecond} data-anime-ambient="two" />
        <span className={styles.liquidBlob} data-anime-liquid />
        <span className={styles.ambientGrid} />
        <span className={styles.ambientNoise} />
      </div>

      <div className={styles.main}>
        <section id="hero" className={styles.hero}>
          <div className={styles.heroCopy}>
            <div className={styles.eyebrow} data-anime-intro>
              <span className={styles.statusDot} data-anime-pulse />
              <span>Software engineer / creative technologist / 001</span>
            </div>

            <h1 className={styles.heroTitle} data-anime-intro data-anime-type>
              <span className={styles.titleLine}><AnimatedWords text="CODE" /></span>
              <span className={`${styles.titleLine} ${styles.titleOutline}`}>
                <AnimatedWords text="IS" />
              </span>
              <span className={`${styles.titleLine} ${styles.titleAccent}`} data-anime-gradient>
                <AnimatedWords text="ALIVE" className={styles.titleAccentWord} />
                <span className={styles.titlePunctuation}>.</span>
              </span>
            </h1>

            <p className={styles.heroIntro} data-anime-intro>
              I&apos;m Dany Binu — software engineer, designer, and digital
              explorer. I build across frontend, backend, and AI — with a
              soft spot for interfaces that feel like they escaped the screen.
            </p>

            <div className={styles.heroActions} data-anime-intro>
              <a
                className={`${styles.primaryButton} ${styles.resumeButton}`}
                data-anime-hover
                data-anime-resume
                href={RESUME_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                View résumé <ArrowUpRight size={18} aria-hidden="true" data-anime-nudge />
              </a>
              <a className={styles.textLink} data-anime-hover href="#contact">
                Let&apos;s talk <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
            <div className={styles.heroStack} data-anime-intro>
              <span>RUNNING ON</span>
              <strong>REACT</strong>
              <i />
              <strong>NODE</strong>
              <i />
              <strong>THREE.JS</strong>
              <i />
              <strong>AI</strong>
            </div>
            <div className={styles.heroExperience} data-anime-intro>
              <span>EXPERIENCE /</span>
              <strong>LSEG</strong>
              <span>orchestro.ai</span>
              <span>Numato Labs</span>
            </div>
          </div>

          <div className={styles.heroVisual} aria-hidden="true">
            <div className={styles.heroPanel}>
              <div className={styles.heroPanelGrid} />
              <HeroMotionScene />
              <span className={styles.heroPanelIndex}>DANY BINU / SOFTWARE / 001</span>
              <div className={styles.heroMonogram}>DB<span>.</span></div>
              <div className={styles.heroPanelDetails}>
                <span>FRONTEND</span>
                <span>BACKEND</span>
                <span>INTELLIGENCE</span>
              </div>
              <span className={styles.heroPanelCoordinate}>SYSTEMS WITH A LITTLE STRANGE / 001</span>
            </div>
            <div className={styles.heroPanelNote}>
              <span className={styles.noteGlyph} aria-hidden="true">✳</span>
              <span>Real code. Weird energy.</span>
            </div>
          </div>

          <a className={styles.scrollCue} href="#stack">
            <span>Drop into the stack</span>
            <ArrowDown size={15} aria-hidden="true" data-anime-nudge />
          </a>
          <div className={styles.heroCoordinates} aria-hidden="true">
            WEB&nbsp; / &nbsp;AI&nbsp; / &nbsp;IMMERSIVE
          </div>
        </section>

        <section id="stack" className={styles.stackSection}>
          <ScrollBlade className={styles.stackBlade} />
          <div className={styles.stackHeader}>
            <Reveal>
              <div className={styles.stackLabel}>01 / TECH STACK / LIVE WIRES</div>
              <h2 className={styles.stackTitle} data-anime-type>
                <AnimatedWords text="Stack" />
                <br />
                <span><AnimatedWords text="attack." /></span>
              </h2>
            </Reveal>
            <p>
              A full-stack toolkit, tuned for making ambitious ideas work in
              the real world.
            </p>
            <span className={styles.stackOrbit} aria-hidden="true">DB / ID 001</span>
          </div>
          <div className={styles.stackGrid}>
            {skillGroups.map((group, index) => (
              <Reveal
                key={group.name}
                className={styles.stackGroup}
                delay={index * 0.06}
              >
                <div className={styles.stackGroupTop}>
                  <h3>{group.name}</h3>
                  <span>0{index + 1}</span>
                </div>
                <div className={styles.stackTags}>
                  {group.skills.map((skill) => (
                    <span key={skill} data-anime-hover>{skill}</span>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>
          <div className={styles.stackMarquee} aria-hidden="true">
            <div className={styles.stackMarqueeTrack}>
              {[0, 1].map((copy) => (
                <span key={copy}>{stackMarqueeText}</span>
              ))}
            </div>
          </div>
        </section>

        <section id="experience" className={styles.experienceSection}>
          <ScrollBlade className={styles.experienceBlade} />
          <Reveal className={styles.experienceHeading}>
            <div className={styles.sectionLabel}><span>02</span> / The experience file</div>
            <h2 data-anime-type>
              <AnimatedWords text="Good people." />
              <br />
              <span><AnimatedWords text="Big systems." /></span>
            </h2>
            <p>Companies I&apos;ve been part of, each leaving a different signal.</p>
          </Reveal>
          <div className={styles.companyLayout}>
            <Reveal className={styles.companyLead}>
              <span className={styles.companyIndex}>01 / FEATURED CHAPTER</span>
              <div className={styles.companyOrbit} aria-hidden="true" data-anime-spin>
                <span />
                <span />
                <span />
              </div>
              <div className={styles.companyWordmark} data-anime-type>
                <AnimatedWords text="LSEG" />
              </div>
              <h3 data-anime-type><AnimatedWords text="London Stock Exchange Group" /></h3>
              <span className={styles.companyStamp}>IN MY EXPERIENCE FILE</span>
            </Reveal>
            <div className={styles.companySide}>
              <div className={styles.companySideLabel}>ALSO IN THE MIX <span>02—03</span></div>
              {companies.map((company, index) => (
                <Reveal
                  key={company.name}
                  className={styles.companyCard}
                  delay={index * 0.1}
                >
                  <span className={styles.companyCardIndex}>0{index + 2}</span>
                  <h3 data-anime-type><AnimatedWords text={company.name} /></h3>
                  <span className={styles.companyCardSignal} aria-hidden="true">↗</span>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="journey" className={styles.storySection}>
          <ScrollBlade className={styles.storyBlade} />
          <div className={styles.storyHeading}>
            <Reveal>
              <div className={styles.sectionLabel}><span>03</span> / The process</div>
              <h2 data-anime-type>
                <AnimatedWords text="A good idea" />
                <br />
                <span><AnimatedWords text="has a pulse." /></span>
              </h2>
            </Reveal>
            <div className={styles.storyControls}>
              <p>Three moments from a first spark to a living experience.</p>
              <div className={styles.storyButtons}>
                <button
                  type="button"
                  data-anime-hover
                  aria-label="Scroll story backward"
                  onClick={() => scrollStory(-1)}
                >
                  <ArrowLeft size={17} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-anime-hover
                  aria-label="Scroll story forward"
                  onClick={() => scrollStory(1)}
                >
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div
            ref={storyRailRef}
            className={styles.storyRail}
            data-anime-scroll-container=""
            data-story-rail=""
            tabIndex="0"
            role="region"
            aria-label="Three chapters in my creative process. Scroll horizontally to explore."
          >
            {chapters.map((chapter, index) => (
              <Reveal
                key={chapter.number}
                className={styles.storyCard}
                delay={index * 0.08}
              >
                <div className={`${styles.storyArtwork} ${styles[chapter.visual]}`}>
                  <div className={styles.artworkAura} data-anime-spin />
                  <div className={styles.artworkGrid} data-anime-scroll="story" />
                  <div className={styles.artworkObject} data-anime-float>
                    <div className={styles.artworkShape} />
                    <div className={styles.artworkShapeInner} />
                  </div>
                  <span className={styles.artworkNode} data-anime-pulse />
                  <span className={styles.artworkOrbit} />
                  <span className={styles.artworkReadout}>{chapter.caption}</span>
                  <span className={styles.artworkIndex}>0{index + 1}</span>
                </div>
                <div className={styles.storyCardCopy}>
                  <div className={styles.storyCardLabel}>
                    <span>{chapter.number}</span>
                    <span>{chapter.label}</span>
                  </div>
                  <h3 data-anime-type><AnimatedWords text={chapter.title} /></h3>
                  <p>{chapter.description}</p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className={styles.storyProgress} aria-hidden="true">
            <span data-story-progress />
          </div>
        </section>

        <section id="about" className={styles.aboutSection}>
          <ScrollBlade className={styles.aboutBlade} />
          <Reveal className={styles.sectionLabel}>
            <span>04</span> / A little about me
          </Reveal>
          <Reveal className={styles.aboutCopy}>
            <h2 data-anime-type>
              <AnimatedWords text="Good technology should feel " />
              <span><AnimatedWords text="almost inevitable." /></span>
            </h2>
            <p>
              For 4 years, I&apos;ve worked across development, design, and
              emerging technology — turning ambitious ideas into useful,
              human-centered digital products. I care about how things work,
              how they feel, and the small details that make the difference.
            </p>
          </Reveal>
          <Reveal className={styles.aboutAside} delay={0.12}>
            <div className={styles.aboutMark}>
              <Layers3 size={23} strokeWidth={1.4} aria-hidden="true" />
            </div>
            <span>Code with intention.</span>
            <span>Design with feeling.</span>
            <span>Always keep exploring.</span>
          </Reveal>
        </section>

        <section id="services" className={styles.servicesSection}>
          <ScrollBlade className={styles.servicesBlade} />
          <Reveal className={styles.sectionHeading}>
            <div>
              <div className={styles.sectionLabel}><span>05</span> / What I do</div>
              <h2 data-anime-type><AnimatedWords text="Ideas into impact." /></h2>
            </div>
            <p>From the first sketch to the last line of code.</p>
          </Reveal>
          <div className={styles.serviceGrid}>
            {services.map((service, index) => {
              const Icon = service.icon;
              return (
                <Reveal
                  key={service.number}
                  className={styles.serviceCard}
                  delay={index * 0.1}
                >
                  <div className={styles.serviceTop}>
                    <span>{service.number}</span>
                    <span className={styles.serviceIcon} data-anime-icon>
                      <Icon aria-hidden="true" />
                    </span>
                  </div>
                  <h3 data-anime-type><AnimatedWords text={service.title} /></h3>
                  <p>{service.description}</p>
                  <div className={styles.tagList}>
                    {service.tags.map((tag) => <span key={tag}>{tag}</span>)}
                  </div>
                  <ArrowDownRight className={styles.serviceArrow} size={19} aria-hidden="true" />
                </Reveal>
              );
            })}
          </div>
        </section>

        <section id="contact" className={styles.contactSection}>
          <ScrollBlade className={styles.contactBlade} />
          <Reveal className={styles.contactHeading}>
            <div className={styles.sectionLabel}><span>06</span> / Your next move</div>
            <h2 data-anime-type>
              <AnimatedWords text="Have a good" />
              <br />
              <span><AnimatedWords text="feeling about this?" /></span>
            </h2>
            <p>Tell me what you&apos;re imagining. Let&apos;s make it real.</p>
          </Reveal>

          <div className={styles.contactGrid}>
            <Reveal className={styles.contactDetails}>
              <a className={styles.emailLink} data-anime-hover href="mailto:dany.db.dany@gmail.com">
                <span>Start with a hello</span>
                <strong>dany.db.dany@gmail.com</strong>
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
              <div className={styles.socialLinks}>
                <a data-anime-hover href="https://github.com/dabxx" target="_blank" rel="noopener noreferrer">
                  <Github size={17} aria-hidden="true" /> GitHub
                </a>
                <a data-anime-hover href="https://www.linkedin.com/in/dany-binu/" target="_blank" rel="noopener noreferrer">
                  <Linkedin size={17} aria-hidden="true" /> LinkedIn
                </a>
              </div>
              <p className={styles.availability}>
                <span className={styles.statusDot} data-anime-pulse /> Usually replies within 24 hours
              </p>
            </Reveal>

            <Reveal className={styles.contactFormWrap} delay={0.1}>
              <form className={styles.contactForm} onSubmit={handleSubmit}>
                <div className={styles.formRow}>
                  <label>
                    <span>Your name</span>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="How should I call you?"
                      autoComplete="name"
                      required
                    />
                  </label>
                  <label>
                    <span>Email address</span>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      placeholder="you@example.com"
                      autoComplete="email"
                      required
                    />
                  </label>
                </div>
                <label>
                  <span>What are you thinking about?</span>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    placeholder="A project, an idea, a question..."
                    required
                  />
                </label>
                <label>
                  <span>A little more detail</span>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    placeholder="Tell me a bit about it..."
                    rows="4"
                    required
                  />
                </label>
                <button className={styles.submitButton} type="submit" data-anime-hover disabled={isSubmitting}>
                  {isSubmitting ? "Sending your note..." : "Send your note"}
                  <Send size={16} aria-hidden="true" />
                </button>
                {formStatus === "success" && (
                  <p className={styles.formSuccess} role="status">
                    Thanks for reaching out — your message is on its way.
                  </p>
                )}
                {formStatus === "error" && (
                  <p className={styles.formError} role="alert">
                    That didn&apos;t go through. Please try again or email me directly.
                  </p>
                )}
              </form>
            </Reveal>
          </div>
          <footer className={styles.footer}>
            <span>© {new Date().getFullYear()} Dany Binu</span>
            <span>Designed with intent. Built with curiosity.</span>
            <a href="#hero">Back to top ↑</a>
          </footer>
        </section>
      </div>
    </div>
  );
};

export default LandingPage;
