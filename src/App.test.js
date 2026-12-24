import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import App from './App';
import CircleOfFifthsApp from './Pages/ScaleGenerator';

jest.mock('./Components/HeroMotionScene', () => () => null);

test('renders the portfolio story and contact form', () => {
  render(<App />);
  expect(
    screen.getByRole('heading', { name: /code is alive/i }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: /stack attack/i }),
  ).toBeInTheDocument();
  expect(screen.getByText('Anime.js')).toBeInTheDocument();
  const marqueeGroups = document.querySelectorAll('.stackMarqueeTrack > span');
  expect(marqueeGroups).toHaveLength(2);
  expect(marqueeGroups[0].textContent).toBe(marqueeGroups[1].textContent);
  expect(marqueeGroups[0]).toHaveTextContent('ANIME.JS');
  expect(screen.getAllByText('LSEG')).toHaveLength(2);
  expect(screen.getAllByText('orchestro.ai')).toHaveLength(2);
  expect(
    screen.getByRole('heading', { name: 'Numato Labs' }),
  ).toBeInTheDocument();
  expect(
    Array.from(document.querySelectorAll('main section'))
      .slice(0, 3)
      .map((section) => section.id),
  ).toEqual(['hero', 'stack', 'experience']);
  expect(document.querySelectorAll('[data-anime-scroll="blade"]')).toHaveLength(6);
  expect(document.querySelector('#work')).not.toBeInTheDocument();
  expect(document.querySelector('nav a.navCta')).toHaveTextContent(/view résumé/i);
  expect(document.querySelector('main a.resumeButton')).toHaveTextContent(/view résumé/i);
  const resumeLinks = document.querySelectorAll('a[href*="drive.google.com"]');
  expect(resumeLinks).toHaveLength(2);
  expect(resumeLinks[0].getAttribute('href')).toBe(
    resumeLinks[1].getAttribute('href'),
  );
  expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
});

test('the logo opens on click and seals again when scrolling up at the top', async () => {
  window.scrollTo = jest.fn();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  const { container } = render(<App />);
  const intro = container.querySelector('[data-phase]');
  expect(intro).toHaveAttribute('data-phase', 'closed');
  expect(document.documentElement.style.overflow).toBe('hidden');

  // jsdom has no WebGL, so this follows the flat-logo path.
  await waitFor(() => expect(intro).toHaveAttribute('data-mode', 'flat'));
  fireEvent.click(screen.getByRole('button', { name: /enter the site/i }));
  await waitFor(() => expect(intro).toHaveAttribute('data-phase', 'open'));
  expect(document.documentElement.style.overflow).toBe('');

  fireEvent.wheel(window, { deltaY: 100 });
  expect(intro).toHaveAttribute('data-phase', 'open');
  fireEvent.wheel(window, { deltaY: -100 });
  await waitFor(() => expect(intro).toHaveAttribute('data-phase', 'closed'));
  expect(intro).toHaveAttribute('data-covered', 'true');
});

test('selecting a flat root shows the matching scale across the explorer', () => {
  render(<CircleOfFifthsApp />);

  fireEvent.click(screen.getByRole('button', { name: 'Select Db' }));

  const scaleNotes = within(
    screen.getByRole('list', { name: 'Generated scale notes' }),
  )
    .getAllByRole('listitem')
    .map((item) => item.querySelector('strong').textContent);

  expect(scaleNotes).toEqual(['Db', 'Eb', 'F', 'Gb', 'Ab', 'Bb', 'C']);
  expect(screen.getByRole('button', { name: 'Select Db' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('the bass fretboard includes the low B string', () => {
  render(<CircleOfFifthsApp />);

  fireEvent.click(screen.getByRole('button', { name: 'Select B on piano' }));

  expect(
    screen.getByRole('button', { name: 'Select B on B string, fret 0' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('the Christmas greeting tells Jesus’ story through artwork and video', async () => {
  const originalPath = window.location.pathname;
  window.history.pushState({}, '', '/merry-christmas-daniel');

  const { unmount } = render(<App />);

  expect(
    await screen.findByRole('heading', { name: /the light came near/i }),
  ).toBeInTheDocument();
  expect(document.querySelectorAll('img')).toHaveLength(4);
  expect(document.querySelectorAll('figcaption')).toHaveLength(0);
  expect(screen.queryByText(/public domain|view artwork|pexels/i)).not.toBeInTheDocument();
  expect(document.querySelectorAll('[data-story-motif]')).toHaveLength(4);
  expect(
    Array.from(document.querySelectorAll('video source')).map((source) =>
      source.getAttribute('src'),
    ),
  ).toEqual([
    '/images/christmas/dark-storm-clouds.mp4',
    '/images/christmas/sunrise-clouds.mp4',
  ]);
  expect(document.querySelectorAll('[data-3d-relic]')).toHaveLength(2);
  expect(document.querySelectorAll('canvas')).toHaveLength(2);
  expect(document.querySelector('[data-floating-cross]')).toBeInTheDocument();
  await waitFor(() =>
    expect(document.querySelector('[data-floating-cross]').style.transform).toContain(
      'translate3d',
    ),
  );
  expect(
    document.querySelector('[data-story-motif="olive"]'),
  ).toBeInTheDocument();
  expect(document.querySelector('[data-lottie-animation]')).not.toBeInTheDocument();
  expect(document.querySelectorAll('[data-story-reveal]').length).toBeGreaterThan(5);
  expect(
    screen.getByRole('heading', { name: /love made visible/i }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: /love stayed to the end/i }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: /the story opens into hope/i }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: /the story is not over/i }),
  ).toBeInTheDocument();
  expect(screen.getByText('JOHN 3:16 · KING JAMES VERSION')).toBeInTheDocument();
  expect(
    screen.getByText(/the second coming—the promised return/i),
  ).toBeInTheDocument();
  expect(
    screen.getByRole('heading', { name: /merry christmas, daniel/i }),
  ).toBeInTheDocument();
  expect(screen.getByText(/new year filled with peace/i)).toBeInTheDocument();
  const footer = within(screen.getByRole('contentinfo'));
  expect(footer.getByText(/designed and developed by/i)).toBeInTheDocument();
  expect(footer.getByRole('link', { name: 'DB Media portfolio home' })).toHaveAttribute(
    'href',
    '/',
  );
  expect(screen.getByRole('navigation', { name: /story chapters/i })).toBeInTheDocument();

  unmount();
  window.history.pushState({}, '', originalPath);
});
