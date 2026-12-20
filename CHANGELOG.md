# Changelog

## 2.0.0 (unreleased)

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
