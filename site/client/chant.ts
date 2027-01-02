import { find } from './dom';
import { verseAt } from './verses';

const ECHO_SECONDS = 4.5;

/** Noise that dies away, which is what a clap in a cathedral sounds like: a sound played through it is heard in one. */
const cathedral = (context: AudioContext): AudioBuffer => {
  const length = Math.round(context.sampleRate * ECHO_SECONDS);
  const echo = context.createBuffer(2, length, context.sampleRate);
  for (const channel of [0, 1]) {
    echo.getChannelData(channel).set(Float32Array.from({ length }, (_, at) => (Math.random() * 2 - 1) * (1 - at / length) ** 3));
  }
  return echo;
};

/** Shows what is being sung, for as long as it is. */
const subtitle = (audio: HTMLAudioElement) => {
  const verse = verseAt(audio.currentTime);
  find('#verse').hidden = audio.paused;
  find('#verse i').textContent = verse?.latin ?? '';
  find('#verse span').textContent = verse?.english ?? '';
};

/** The chant, sung in a cathedral. */
const chant = (): HTMLAudioElement => {
  const audio = new Audio('sounds/dies-irae.m4a');
  audio.loop = true;
  const context = new AudioContext();
  const voice = context.createMediaElementSource(audio);
  const echo = new ConvolverNode(context, { buffer: cathedral(context) });
  const near = new GainNode(context, { gain: 0.5 });
  const far = new GainNode(context, { gain: 0.9 });
  voice.connect(near).connect(context.destination);
  voice.connect(echo).connect(far).connect(context.destination);
  for (const change of ['play', 'pause', 'timeupdate']) {
    audio.addEventListener(change, () => {
      subtitle(audio);
    });
  }
  return audio;
};

/** Plays the chant when asked, and only then: nothing is loaded before. */
export const startChant = () => {
  const button = find('#chant');
  const made: { audio?: HTMLAudioElement } = {};
  const toggle = async () => {
    made.audio ??= chant();
    const { audio } = made;
    if (audio.paused) {
      await audio.play();
    } else {
      audio.pause();
    }
    button.textContent = audio.paused ? 'Let there be sound' : 'Silence';
  };
  button.addEventListener('click', () => {
    toggle().catch((error: unknown) => {
      console.warn('The chant did not play', error);
      button.textContent = 'The choir is out';
    });
  });
};
