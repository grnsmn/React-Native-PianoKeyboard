# React Native Piano Keyboard

A piano keyboard for React Native and the web: keys drawn with views, colors
and labels from props, and notes scheduled on the audio clock so that scales
and exercises play exactly in time. Works offline, on iOS, Android and the web,
with the New Architecture.

> **2.0 is a breaking release.** It replaces the WebView + Tone.js engine of
> 1.x. See [Migrating from 1.x](#migrating-from-1x).

## Installation

```bash
npm install react-native-piano-keyboard react-native-audio-api
```

Sound comes from [`react-native-audio-api`](https://github.com/software-mansion/react-native-audio-api)
(the Web Audio API on iOS, Android and the web). It has native code: in an Expo
app add it to the `plugins` in `app.json` and use a
[development build](https://docs.expo.dev/develop/development-builds/introduction/);
it is not available in Expo Go. Without it the keyboard still works, silent.

## Usage

```tsx
import { PianoKeyboard, usePianoPlayer } from 'react-native-piano-keyboard';

const SCALE = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];

export function Piano() {
	const player = usePianoPlayer();
	const current = player.activeIndex >= 0 ? SCALE[player.activeIndex] : undefined;

	return (
		<>
			<Button title="Play" onPress={() => player.playSequence(SCALE, 60 / 100)} />
			<PianoKeyboard
				startNote="C3"
				endNote="C6"
				activeNotes={current ? [current] : []}
				onPressKey={note => player.noteOn(note)}
				onReleaseKey={player.noteOff}
				computerKeyboard
			/>
		</>
	);
}
```

## `<PianoKeyboard>`

Draws the keys and reports presses; it makes no sound by itself.

| Prop | Default | |
| --- | --- | --- |
| `startNote`, `endNote` | `C2`, `C5` | Range; a black key at an end widens it to the next white key |
| `activeNotes` | `[]` | Keys to highlight; enharmonics match (`Db3` lights `C#3`) |
| `onPressKey(note)` | | A key goes down: touch, click or computer key |
| `onReleaseKey(note)` | | The same key comes back up |
| `disabled` | `false` | Keys ignore presses |
| `computerKeyboard` | `false` | Web only: A–K white keys, W E T Y U black keys, Z/X octave |
| `computerKeyboardStart` | `C3` | Note played by the A key |
| `whiteKeyWidth`, `height` | `44`, `170` | Size in points |
| `colors` | dark grey and white | `background`, `white`, `black`, `active`, `border`, `label`, `activeLabel` |
| `labels` | `'c'` | Names on the C keys only (`'c'`), on all white keys (`'all'`), or none (`'none'`) |
| `keyLabel(note)` | note name | Text on a key, e.g. solfège: Do Re Mi |
| `keyAccessibilityLabel(note)` | note name | Screen reader label |
| `followActive` | `true` | Scrolls to keep the first highlighted key in view |

Every key is an accessible button with its label and selected state.

## Grand piano

By default the player uses a small built-in synthesizer. For a real piano, pass
the bundled recordings:

```tsx
import { usePianoPlayer } from 'react-native-piano-keyboard';
import { GRAND_PIANO } from 'react-native-piano-keyboard/grand-piano';

const player = usePianoPlayer({ samples: GRAND_PIANO });
```

- The recordings load on mount; the synthesizer plays until they are ready, and
  if none can load.
- Only apps that import `react-native-piano-keyboard/grand-piano` bundle the
  files (about 1.2 MB of MP3, A1 to C5).
- They are the *Salamander Grand Piano* by Alexander Holm, under
  [CC BY 3.0](http://creativecommons.org/licenses/by/3.0/): **an app that ships
  them must credit the author**. `GRAND_PIANO_CREDIT` holds a credit line you
  can show, e.g. in an about screen. Details in `samples/grand-piano/README.md`.
- To use other recordings, pass your own `samples`: note names mapped to an
  asset (`require('./C4.mp3')`), a URL or encoded bytes. One every few semitones
  is enough: each note plays the closest recording, repitched. Pass the same
  object on every render (e.g. a module constant): a new one reloads.

## `usePianoPlayer({ context?, samples? })`

| Returns | |
| --- | --- |
| `noteOn(note, velocity?)`, `noteOff(note)` | A held note, for keys pressed by the user; it fades slowly while held, like a piano |
| `playNote(note, { duration?, velocity? })` | A note played once |
| `playSequence(notes, stepSeconds, options?)` | Notes in time, scheduled on the audio clock. Options: `startIndex`, `velocity`, `noteLength` (0–1), `onStep(index, note)`, `onEnd()` |
| `stop()` | Stops a sequence |
| `playing`, `activeIndex` | Whether a sequence plays, and which note sounds now (following the audio clock) |
| `available` | False when `react-native-audio-api` is missing |
| `instrument` | `'sampler'` once the `samples` play, `'synth'` otherwise |
| `samplesStatus`, `samplesError` | `'none'`, `'loading'`, `'ready'` or `'error'`, and why none loaded |

- `context`: pass an `AudioContext` your app already uses (e.g. for a
  metronome) to share one clock. Without it the player creates one on the first
  note and closes it on unmount; a context passed in is never closed.
- The context is resumed on every note the user plays, as browsers (Firefox in
  particular) require.
- `samples`: recordings to play instead of the synthesizer (see [Grand piano](#grand-piano)).

## Helpers

- `noteToMidi`, `midiToNote`, `isBlackKey`, `midiToFrequency`: note maths.
- `layoutKeyboard(startMidi, endMidi, whiteKeyWidth)`: key positions, to draw your own keyboard.
- `createPianoSynth(context)`: the synthesizer on its own.
- `loadPianoSamples(sources, decode)`, `createPianoSampler(context, samples)`,
  `nearestSample`: the sampler on its own.
- `useComputerKeyboard`: the web computer-key mapping on its own.
- `ensureWebAudioListener()`: on Firefox, `react-native-audio-api` 1.0.2 fails to
  create an `AudioContext` because of missing `AudioListener` parameters. The
  player calls this fix by itself; call it before creating your own context.

## Migrating from 1.x

| 1.x | 2.0 |
| --- | --- |
| `<MidiProvider>` around the app | Not needed: call `usePianoPlayer()` where you play notes |
| `useMidi().triggerAttackRelease(note, duration)` | `player.playNote(note, { duration })` |
| `useMidi().triggerAttack(note)` / `triggerRelease(note)` | `player.noteOn(note)` / `player.noteOff(note)` |
| `startKey`, `endKey` | `startNote`, `endNote` |
| `keyDisabled` | `disabled` |
| `onPressKey` played the note by itself | `onPressKey` only reports it: call `noteOn` (and `noteOff` in `onReleaseKey`) |
| Peer deps `expo-av`, `expo-image`, `tone`, `tonal`, `react-native-webview` | Only `react-native-audio-api` (optional) |

The keys are no longer images: set `colors` to match your design.

## Example app

```bash
cd example
npm install
npm run web      # or: npm run android / npm run ios (development build)
```

## Development

```bash
npm install
npm run typecheck
npm test         # Node's test runner, through tsx
npm run build    # TypeScript to dist/
```

## Contributors

- [zhen1007](https://github.com/zhen1007) ([Portfolio](https://zhen-portfolio.vercel.app/))
- [gscripts](https://github.com/grnsmn) ([Portfolio](https://simoneguarnuccio.vercel.app/))

## License

MIT. The grand piano recordings in `samples/grand-piano/` are CC BY 3.0
(Alexander Holm), see above.
