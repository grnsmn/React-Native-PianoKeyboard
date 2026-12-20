# Changelog

## 2.1.0

### Added

- Grand piano: `react-native-piano-keyboard/grand-piano` exports `GRAND_PIANO`,
  the Salamander Grand Piano recordings (Alexander Holm, CC BY 3.0, credit
  required) from A1 to C5, and `GRAND_PIANO_CREDIT`. Apps that do not import it
  do not bundle the files.
- `usePianoPlayer({ samples })` plays recordings instead of the synthesizer,
  repitching the closest one for each note; the synthesizer plays while they
  load. It returns `instrument`, `samplesStatus` and `samplesError`.
- `loadPianoSamples`, `createPianoSampler`, `nearestSample`.

### Changed

- `package.json` now has an `exports` map (`.`, `./grand-piano`,
  `./package.json`): deep imports such as `react-native-piano-keyboard/dist/...`,
  never documented, no longer resolve.

## 2.0.0

A rewrite, and a breaking release: see "Migrating from 1.x" in the README.

### Added

- Sound through `react-native-audio-api`: offline, no WebView, the same engine on
  iOS, Android and the web, New Architecture ready.
- `usePianoPlayer`: held notes (`noteOn`/`noteOff`), one-shot notes, and
  sequences scheduled on the audio clock with `onStep`, `onEnd`, `startIndex`,
  `velocity` and `noteLength`; an optional shared `AudioContext`.
- `activeNotes` to highlight keys, with automatic scrolling to them.
- `onReleaseKey`, `disabled`, custom `colors`, `labels`, `keyLabel`
  (e.g. Do Re Mi) and `keyAccessibilityLabel`.
- Computer keyboard on the web (A–K, W E T Y U, Z/X).
- Accessibility: every key is a labelled button.
- Firefox support (`ensureWebAudioListener`) and resuming suspended contexts.
- Helpers: `noteToMidi`, `midiToNote`, `isBlackKey`, `midiToFrequency`,
  `layoutKeyboard`, `createPianoSynth`, `useComputerKeyboard`.
- Tests (`npm test`) and an example app in `example/` on Expo SDK 58.

### Removed

- `MidiProvider`, `useMidi`, the WebView + Tone.js engine and the samples loaded
  from a third-party website.
- Props `startKey`, `endKey`, `keyDisabled` (now `startNote`, `endNote`, `disabled`).
- Key images and the peer dependencies `expo`, `expo-av`, `expo-image`, `tone`,
  `tonal` and `react-native-webview`.

## 1.0.3

- Repository, bugs and homepage fields in `package.json`.
