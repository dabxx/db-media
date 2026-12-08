import React, { useMemo, useState } from "react";
import { Music, Piano } from "lucide-react";
import styles from "../CSS-Files/ScaleGenerator.module.css";

const scalePatterns = {
  major: { label: "Major", intervals: [0, 2, 4, 5, 7, 9, 11] },
  minor: { label: "Minor", intervals: [0, 2, 3, 5, 7, 8, 10] },
  dorian: { label: "Dorian", intervals: [0, 2, 3, 5, 7, 9, 10] },
  mixolydian: { label: "Mixolydian", intervals: [0, 2, 4, 5, 7, 9, 10] },
  pentatonicMajor: {
    label: "Pentatonic major",
    intervals: [0, 2, 4, 7, 9],
  },
  pentatonicMinor: {
    label: "Pentatonic minor",
    intervals: [0, 3, 5, 7, 10],
  },
};

const sharpNotes = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const flatNotes = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const notePitchClass = {
  C: 0,
  "B#": 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  Fb: 4,
  "E#": 5,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
  Cb: 11,
};

const circleOfFifths = [
  "C",
  "G",
  "D",
  "A",
  "E",
  "B",
  "F#/Gb",
  "Db",
  "Ab",
  "Eb",
  "Bb",
  "F",
];

const getPitchClass = (note) => notePitchClass[note] ?? -1;

const generateScale = (rootNote, mode) => {
  const rootIndex = getPitchClass(rootNote);
  const pattern = scalePatterns[mode].intervals;
  const noteNames = rootNote.includes("b") ? flatNotes : sharpNotes;

  return pattern.map((interval) => noteNames[(rootIndex + interval) % 12]);
};

const getCirclePosition = (index, radius = 150) => {
  const angle = (index * 30 - 90) * (Math.PI / 180);
  return {
    x: 210 + radius * Math.cos(angle),
    y: 210 + radius * Math.sin(angle),
  };
};

const getOrdinal = (degree) => {
  const lastDigit = degree % 10;
  const lastTwoDigits = degree % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 13) return `${degree}th`;
  if (lastDigit === 1) return `${degree}st`;
  if (lastDigit === 2) return `${degree}nd`;
  if (lastDigit === 3) return `${degree}rd`;
  return `${degree}th`;
};

function BassGuitarNeck({ scaleNotes, selectedNote, onNoteSelect }) {
  const strings = ["B", "E", "A", "D", "G"];
  const frets = Array.from({ length: 13 }, (_, index) => index);
  const markerFrets = [3, 5, 7, 9, 12];
  const selectedPitch = getPitchClass(selectedNote);

  return (
    <article className={styles.instrumentCard}>
      <header className={styles.instrumentHeader}>
        <div className={styles.instrumentTitle}>
          <span className={styles.instrumentIcon}>
            <Music size={17} aria-hidden="true" />
          </span>
          <div>
            <h3>Bass guitar</h3>
            <p>5-string tuning · B E A D G</p>
          </div>
        </div>
        <span className={styles.instrumentIndex}>01 / 02</span>
      </header>

      <div className={styles.fretboardScroller} tabIndex={0} aria-label="Scrollable bass guitar fretboard">
        <div className={styles.fretboard}>
          <div className={styles.fretMarkerRow} aria-hidden="true">
            <span />
            {frets.map((fret) => (
              <span className={styles.fretMarkerCell} key={fret}>
                {markerFrets.includes(fret) && (
                  <i className={fret === 12 ? styles.doubleMarker : undefined} />
                )}
              </span>
            ))}
          </div>

          {strings.map((string) => (
            <div className={styles.fretRow} key={string}>
              <span className={styles.stringLabel}>{string}</span>
              {frets.map((fret) => {
                const note =
                  sharpNotes[(getPitchClass(string) + fret) % sharpNotes.length];
                const isScaleNote = scaleNotes.some(
                  (scaleNote) => getPitchClass(scaleNote) === getPitchClass(note),
                );
                const isRoot = getPitchClass(note) === selectedPitch;

                return (
                  <div className={styles.fretCell} key={fret}>
                    <span className={styles.stringLine} aria-hidden="true" />
                    {isScaleNote && (
                      <button
                        type="button"
                        className={`${styles.fretNote} ${isRoot ? styles.rootNote : ""}`}
                        aria-label={`Select ${note} on ${string} string, fret ${fret}`}
                        aria-pressed={isRoot}
                        onClick={() => onNoteSelect(note)}
                      >
                        {note}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}

          <div className={styles.fretNumberRow} aria-hidden="true">
            <span />
            {frets.map((fret) => (
              <span key={fret}>{fret}</span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}

function PianoKeyboard({ scaleNotes, selectedNote, onNoteSelect }) {
  const whiteKeys = ["C", "D", "E", "F", "G", "A", "B"];
  const blackKeys = [
    { note: "C#", left: 10 },
    { note: "D#", left: 24.3 },
    { note: "F#", left: 52.9 },
    { note: "G#", left: 67.1 },
    { note: "A#", left: 81.4 },
  ];
  const selectedPitch = getPitchClass(selectedNote);
  const isScaleNote = (note) =>
    scaleNotes.some(
      (scaleNote) => getPitchClass(scaleNote) === getPitchClass(note),
    );

  return (
    <article className={styles.instrumentCard}>
      <header className={styles.instrumentHeader}>
        <div className={styles.instrumentTitle}>
          <span className={styles.instrumentIcon}>
            <Piano size={17} aria-hidden="true" />
          </span>
          <div>
            <h3>Piano</h3>
            <p>One octave · chromatic view</p>
          </div>
        </div>
        <span className={styles.instrumentIndex}>02 / 02</span>
      </header>

      <div className={styles.pianoScroller}>
        <div className={styles.piano}>
          <div className={styles.whiteKeys}>
            {whiteKeys.map((note) => {
              const isRoot = getPitchClass(note) === selectedPitch;
              return (
                <button
                  type="button"
                  key={note}
                  className={`${styles.whiteKey} ${
                    isScaleNote(note) ? styles.inScaleKey : ""
                  } ${isRoot ? styles.rootKey : ""}`}
                  aria-label={`Select ${note} on piano`}
                  aria-pressed={isRoot}
                  onClick={() => onNoteSelect(note)}
                >
                  <span>{note}</span>
                </button>
              );
            })}
          </div>
          <div className={styles.blackKeys}>
            {blackKeys.map(({ note, left }) => {
              const isRoot = getPitchClass(note) === selectedPitch;
              return (
                <button
                  type="button"
                  key={note}
                  className={`${styles.blackKey} ${
                    isScaleNote(note) ? styles.inScaleBlackKey : ""
                  } ${isRoot ? styles.rootBlackKey : ""}`}
                  style={{ left: `${left}%` }}
                  aria-label={`Select ${note} on piano`}
                  aria-pressed={isRoot}
                  onClick={() => onNoteSelect(note)}
                >
                  <span>{note}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </article>
  );
}

function CircleOfFifthsApp() {
  const [selectedNote, setSelectedNote] = useState("C");
  const [selectedMode, setSelectedMode] = useState("major");
  const scaleNotes = useMemo(
    () => generateScale(selectedNote, selectedMode),
    [selectedNote, selectedMode],
  );
  const selectedPitch = getPitchClass(selectedNote);

  const handleNoteSelect = (note) => setSelectedNote(note);

  const generateChordForDegree = (scale, degree) =>
    [0, 2, 4, 6].map(
      (offset) => scale[(degree + offset) % scale.length],
    );

  return (
    <div className={styles.page}>
      <div className={styles.ambient} aria-hidden="true">
        <span className={styles.ambientGlow} />
        <span className={styles.ambientGrid} />
      </div>

      <main className={styles.shell}>
        <header className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>
              <span className={styles.statusDot} />
              Sound systems <span>/</span> 001
            </p>
            <h1>
              Find your <em>key.</em>
            </h1>
            <p className={styles.heroDescription}>
              A hands-on map for finding your sound. Pick a root, choose a mode,
              and see the pattern travel from theory to instrument.
            </p>
          </div>
          <div className={styles.heroReadout} aria-live="polite">
            <span className={styles.readoutLabel}>Now tuned to</span>
            <strong>{selectedNote}</strong>
            <span className={styles.readoutMode}>
              {scalePatterns[selectedMode].label} / 12-TET
            </span>
            <span className={styles.readoutCrosshair} aria-hidden="true">
              +
            </span>
          </div>
        </header>

        <section className={styles.explorer} aria-label="Interactive scale explorer">
          <div className={styles.sectionBar}>
            <div>
              <span className={styles.sectionIndex}>01</span>
              <h2>Circle of fifths</h2>
            </div>
            <span className={styles.sectionMeta}>Key map / 12 tones</span>
          </div>

          <div className={styles.explorerGrid}>
            <div className={styles.circlePanel}>
              <div className={styles.circleStage}>
                <span className={styles.orbitLabel}>FIFTHS →</span>
                <svg
                  className={styles.circleSvg}
                  viewBox="0 0 420 420"
                  role="group"
                  aria-label="Choose a root note from the circle of fifths"
                >
                  <defs>
                    <radialGradient id="keyGlow">
                      <stop offset="0%" stopColor="#f0444d" stopOpacity=".32" />
                      <stop offset="100%" stopColor="#f0444d" stopOpacity="0" />
                    </radialGradient>
                    <linearGradient id="keyStroke" x1="0" x2="1" y1="0" y2="1">
                      <stop offset="0%" stopColor="#ff7379" />
                      <stop offset="100%" stopColor="#9b1823" />
                    </linearGradient>
                  </defs>
                  <circle className={styles.outerRing} cx="210" cy="210" r="177" />
                  <circle className={styles.innerRing} cx="210" cy="210" r="132" />
                  <circle className={styles.centerHalo} cx="210" cy="210" r="79" />

                  {circleOfFifths.map((note, index) => {
                    const position = getCirclePosition(index);
                    const isSelected = note
                      .split("/")
                      .some((name) => getPitchClass(name) === selectedPitch);

                    return (
                      <g
                        key={note}
                        className={styles.circleNode}
                        role="button"
                        tabIndex={0}
                        aria-label={`Select ${note.replace("/", " or ")}`}
                        aria-pressed={isSelected}
                        onClick={() => handleNoteSelect(note.split("/")[0])}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            handleNoteSelect(note.split("/")[0]);
                          }
                        }}
                      >
                        {isSelected && (
                          <circle
                            cx={position.x}
                            cy={position.y}
                            r="31"
                            fill="url(#keyGlow)"
                          />
                        )}
                        <circle
                          className={styles.noteDisc}
                          cx={position.x}
                          cy={position.y}
                          r={isSelected ? "22" : "17"}
                          fill={isSelected ? "url(#keyStroke)" : undefined}
                        />
                        <text
                          x={position.x}
                          y={position.y + 4}
                          className={`${styles.noteLabel} ${
                            isSelected ? styles.selectedNoteLabel : ""
                          }`}
                          textAnchor="middle"
                        >
                          {note}
                        </text>
                      </g>
                    );
                  })}

                  <circle className={styles.centerDisc} cx="210" cy="210" r="48" />
                  <text
                    className={styles.centerNote}
                    x="210"
                    y="207"
                    textAnchor="middle"
                  >
                    {selectedNote}
                  </text>
                  <text
                    className={styles.centerMode}
                    x="210"
                    y="228"
                    textAnchor="middle"
                  >
                    {selectedMode.toUpperCase()}
                  </text>
                </svg>
                <span className={styles.orbitLabelBottom}>ROOT / 01</span>
              </div>
              <p className={styles.circleHint}>
                <span>↗</span> Select a key on the ring
              </p>
            </div>

            <div className={styles.scalePanel}>
              <div className={styles.panelEyebrow}>Your current scale</div>
              <div className={styles.scaleHeading}>
                <strong>{selectedNote}</strong>
                <span>{scalePatterns[selectedMode].label}</span>
              </div>
              <p className={styles.scaleSubheading}>
                Every note, every interval, ready to play.
              </p>

              <div className={styles.modeHeader}>
                <span>Choose a mode</span>
                <span>06 options</span>
              </div>
              <div className={styles.modeGrid} role="group" aria-label="Scale mode">
                {Object.entries(scalePatterns).map(([mode, { label }], index) => (
                  <button
                    type="button"
                    key={mode}
                    className={`${styles.modeButton} ${
                      selectedMode === mode ? styles.modeButtonActive : ""
                    }`}
                    aria-pressed={selectedMode === mode}
                    onClick={() => setSelectedMode(mode)}
                  >
                    <span className={styles.modeNumber}>
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {label}
                    <span className={styles.modeArrow} aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>

              <div className={styles.notesHeader}>
                <span>Scale notes</span>
                <span>{scaleNotes.length} tones</span>
              </div>
              <ol className={styles.scaleNotes} aria-label="Generated scale notes">
                {scaleNotes.map((note, index) => {
                  const chordNotes = generateChordForDegree(scaleNotes, index);
                  return (
                    <li
                      className={`${styles.scaleNote} ${
                        getPitchClass(note) === selectedPitch
                          ? styles.scaleNoteRoot
                          : ""
                      }`}
                      key={`${note}-${index}`}
                    >
                      <span className={styles.degree}>{getOrdinal(index + 1)}</span>
                      <strong>{note}</strong>
                      <span className={styles.chordNotes}>
                        {chordNotes.join(" · ")}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </section>

        <section className={styles.instruments} aria-labelledby="instrument-heading">
          <div className={styles.sectionBar}>
            <div>
              <span className={styles.sectionIndex}>02</span>
              <h2 id="instrument-heading">Take it to the instrument</h2>
            </div>
            <span className={styles.sectionMeta}>Scale positions / live</span>
          </div>
          <div className={styles.instrumentStack}>
            <BassGuitarNeck
              scaleNotes={scaleNotes}
              selectedNote={selectedNote}
              onNoteSelect={handleNoteSelect}
            />
            <PianoKeyboard
              scaleNotes={scaleNotes}
              selectedNote={selectedNote}
              onNoteSelect={handleNoteSelect}
            />
          </div>
          <p className={styles.instrumentLegend}>
            <span><i className={styles.legendRoot} /> Root note</span>
            <span><i className={styles.legendScale} /> In-scale note</span>
            Click any highlighted note to make it your new root.
          </p>
        </section>

        <footer className={styles.footer}>
          <div className={styles.footerMark} aria-hidden="true">DB / 01</div>
          <p>
            <strong>Circle of fifths</strong> — move clockwise to build by fifths;
            flip the direction to explore fourths.
          </p>
          <span>MAKE SOME NOISE</span>
        </footer>
      </main>
    </div>
  );
}

export default CircleOfFifthsApp;
