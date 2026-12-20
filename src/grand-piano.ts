/* eslint-disable @typescript-eslint/no-require-imports -- bundlers turn each require into an asset */
import type { PianoSampleSources } from './sampler';

/**
 * A grand piano to pass as `usePianoPlayer({ samples: GRAND_PIANO })`: the
 * Salamander Grand Piano by Alexander Holm (CC BY 3.0, credit the author),
 * one recording every minor third from A1 to C5, about 1.2 MB in all.
 * Kept in its own entry point so that apps which do not import it do not bundle it.
 *
 * Each value is what the bundler gives for an audio file: an asset id on
 * native, a URL on the web (Metro/Expo), both of which the player can decode.
 */
export const GRAND_PIANO: PianoSampleSources = {
	A1: require('../samples/grand-piano/A1.mp3'),
	C2: require('../samples/grand-piano/C2.mp3'),
	'D#2': require('../samples/grand-piano/Ds2.mp3'),
	'F#2': require('../samples/grand-piano/Fs2.mp3'),
	A2: require('../samples/grand-piano/A2.mp3'),
	C3: require('../samples/grand-piano/C3.mp3'),
	'D#3': require('../samples/grand-piano/Ds3.mp3'),
	'F#3': require('../samples/grand-piano/Fs3.mp3'),
	A3: require('../samples/grand-piano/A3.mp3'),
	C4: require('../samples/grand-piano/C4.mp3'),
	'D#4': require('../samples/grand-piano/Ds4.mp3'),
	'F#4': require('../samples/grand-piano/Fs4.mp3'),
	A4: require('../samples/grand-piano/A4.mp3'),
	C5: require('../samples/grand-piano/C5.mp3'),
};

/** Credit line the sample license asks apps to show. */
export const GRAND_PIANO_CREDIT =
	'Piano samples: Salamander Grand Piano by Alexander Holm, CC BY 3.0';
