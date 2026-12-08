import { fireEvent, render, screen, within } from '@testing-library/react';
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
  expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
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
