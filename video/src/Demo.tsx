import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, staticFile } from 'remotion';
import { SceneFade, Stage } from './components';
import { Depth, Dna, Intro, Landing, Ledger, Moments, Onboarding, Outro, Problem, Radar, SignIn } from './scenes';
import { sec } from './theme';

/** Scene lengths in seconds. Total = 180 s. */
const SCENES: { id: string; s: number; C: React.FC }[] = [
  { id: 'intro', s: 9, C: Intro },
  { id: 'problem', s: 12, C: Problem },
  { id: 'landing', s: 12, C: Landing },
  { id: 'onboarding', s: 18, C: Onboarding },
  { id: 'signin', s: 12, C: SignIn },
  { id: 'dna', s: 30, C: Dna },
  { id: 'radar', s: 24, C: Radar },
  { id: 'ledger', s: 24, C: Ledger },
  { id: 'moments', s: 16, C: Moments },
  { id: 'depth', s: 14, C: Depth },
  { id: 'outro', s: 9, C: Outro },
];
export const TOTAL = sec(SCENES.reduce((a, b) => a + b.s, 0));

const MUSIC_LEN = sec(101); // "Digital Clouds" (Mixkit), 1:41
const MUSIC_VOL = 0.2;
const XFADE = sec(3);

export const Demo: React.FC = () => {
  let at = 0;
  // the track is 101 s, so a second copy crossfades in before the first ends
  const second = MUSIC_LEN - XFADE;
  return (
    <Stage>
      <Audio
        src={staticFile('audio/music-digital-clouds.mp3')}
        volume={(f) => MUSIC_VOL * interpolate(f, [0, sec(2), second, MUSIC_LEN], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
      />
      <Sequence from={second} durationInFrames={TOTAL - second}>
        <Audio
          src={staticFile('audio/music-digital-clouds.mp3')}
          startFrom={sec(8)}
          volume={(f) => MUSIC_VOL * interpolate(f, [0, XFADE, TOTAL - second - sec(4), TOTAL - second], [0, 1, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}
        />
      </Sequence>
      {SCENES.map(({ id, s, C }) => {
        const from = at;
        const dur = sec(s);
        at += dur;
        return (
          <Sequence key={id} name={id} from={from} durationInFrames={dur}>
            <SceneFade dur={dur}>
              <C />
            </SceneFade>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ pointerEvents: 'none' }} />
    </Stage>
  );
};
