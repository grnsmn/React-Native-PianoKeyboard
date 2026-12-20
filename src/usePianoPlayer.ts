import { useCallback, useEffect, useRef, useState } from 'react';
import type { AudioContext } from 'react-native-audio-api';

import { noteToMidi } from './notes';
import {
	createPianoSampler,
	loadPianoSamples,
	type PianoSampleSources,
	type PianoSamples,
} from './sampler';
import { createPianoSynth } from './synth';
import { ensureWebAudioListener } from './webAudioCompat';

// The audio library has native code and is missing in Expo Go, where importing
// it throws: load it only if present. Without it the keyboard still works, silent.
let audioApi: typeof import('react-native-audio-api') | null = null;
try {
	// eslint-disable-next-line @typescript-eslint/no-require-imports -- intentional conditional import
	audioApi = require('react-native-audio-api');
} catch {
	audioApi = null;
}
export const pianoHasSound = audioApi != null;

/** Margin before the first note of a sequence, so it is not scheduled late */
const LEAD_IN_S = 0.1;
/** How often the screen checks which note is sounding (display only, not timing) */
const DISPLAY_TICK_MS = 25;
/** A one-shot note rings this long */
const DEFAULT_NOTE_S = 1.2;
/** Part of each step a sequence note is held */
const DEFAULT_NOTE_LENGTH = 0.85;

export type PianoPlayerOptions = {
	/**
	 * An audio context the app already uses (e.g. for a metronome), so that both
	 * share one clock. Without it the player makes its own on the first note and
	 * closes it when the component unmounts; a context passed in is never closed.
	 */
	context?: AudioContext;
	/**
	 * Recordings to play instead of the built-in synth (see PianoSampleSources).
	 * They load on mount; until they are ready, and if none loads, the synth plays.
	 */
	samples?: PianoSampleSources;
};

/** What makes the sound: the synth or the sampler, both with this interface. */
type Instrument = {
	play(midi: number, time: number, duration?: number, velocity?: number): unknown;
	release(voice: unknown): void;
	cut(voice: unknown): void;
};

/** A sounding note and the instrument that plays it, which also ends it. */
type Sounding = { readonly voice: unknown; readonly instrument: Instrument };

/** Outcome of loading one set of sources */
type SampleResult = { readonly sources: PianoSampleSources } & (
	| { readonly status: 'ready'; readonly samples: PianoSamples }
	| { readonly status: 'error'; readonly error: unknown }
);

export type SequenceOptions = {
	/** Start from this note of the sequence (default 0) */
	startIndex?: number;
	/** Loudness 0–1 (default 1) */
	velocity?: number;
	/** Part of each step the note is held, 0–1 (default 0.85) */
	noteLength?: number;
	/** Called as each note starts sounding, on the screen's clock */
	onStep?: (index: number, note: string) => void;
	/** Called once after the last note */
	onEnd?: () => void;
};

/**
 * Plays notes: held ones (noteOn/noteOff, for keys pressed by the user),
 * one-shot ones (playNote) and timed sequences (playSequence). Every note is
 * scheduled on the audio clock; `activeIndex` follows the same clock.
 */
export function usePianoPlayer({ context, samples }: PianoPlayerOptions = {}) {
	const ownCtx = useRef<AudioContext | null>(null);
	const instrumentRef = useRef<{
		ctx: AudioContext;
		samples: PianoSamples | null;
		instrument: Instrument;
	} | null>(null);
	const held = useRef(new Map<number, Sounding>());
	const scheduled = useRef<Sounding[]>([]);
	const [sampleResult, setSampleResult] = useState<SampleResult | null>(null);
	// A result for other sources is stale: the current ones are still loading
	const result = sampleResult?.sources === samples ? sampleResult : null;
	const loadable = samples != null && audioApi != null;
	const samplesStatus = result?.status ?? (loadable ? 'loading' : 'none');
	const loaded = result?.status === 'ready' ? result.samples : null;
	const timer = useRef<ReturnType<typeof setInterval> | null>(null);
	const [playing, setPlaying] = useState(false);
	/** Index of the sounding note of the sequence, -1 when none */
	const [activeIndex, setActiveIndex] = useState(-1);

	useEffect(() => {
		if (!samples || !audioApi) return;
		const decode = audioApi.decodeAudioData;
		let current = true;
		// Decoding on the web goes through an audio context, which needs the listener fix
		ensureWebAudioListener();
		loadPianoSamples(samples, input => decode(input)).then(
			loadedSamples => {
				if (current)
					setSampleResult({
						sources: samples,
						status: 'ready',
						samples: loadedSamples,
					});
			},
			(error: unknown) => {
				if (current) setSampleResult({ sources: samples, status: 'error', error });
			},
		);
		return () => {
			current = false;
		};
	}, [samples]);

	// The context is created on the first note: browsers only allow audio after a gesture.
	const audio = useCallback(() => {
		if (!audioApi && !context) return null;
		ensureWebAudioListener();
		const ctx =
			context ?? (ownCtx.current ??= new audioApi!.AudioContext());
		const last = instrumentRef.current;
		if (last?.ctx !== ctx || last.samples !== loaded)
			instrumentRef.current = {
				ctx,
				samples: loaded,
				instrument: loaded
					? createPianoSampler(ctx, loaded)
					: createPianoSynth(ctx),
			};
		// Firefox keeps a context suspended when it was created outside a gesture it
		// accepts (e.g. on pointer down): resume it on every note the user plays.
		// It must run synchronously inside the gesture.
		if (ctx.state === 'suspended') void ctx.resume();
		return instrumentRef.current;
	}, [context, loaded]);

	const clearTimer = () => {
		if (timer.current) clearInterval(timer.current);
		timer.current = null;
	};

	const stop = useCallback(() => {
		clearTimer();
		for (const s of scheduled.current) s.instrument.cut(s.voice);
		scheduled.current = [];
		setPlaying(false);
		setActiveIndex(-1);
	}, []);

	/** Starts a note that rings until noteOff (or fades away by itself). */
	const noteOn = useCallback(
		(note: string, velocity = 1) => {
			const midi = noteToMidi(note);
			const a = audio();
			if (midi == null || !a) return;
			const previous = held.current.get(midi);
			if (previous) previous.instrument.cut(previous.voice);
			held.current.set(midi, {
				voice: a.instrument.play(midi, a.ctx.currentTime, undefined, velocity),
				instrument: a.instrument,
			});
		},
		[audio],
	);

	const noteOff = useCallback((note: string) => {
		const midi = noteToMidi(note);
		const sounding = midi == null ? undefined : held.current.get(midi);
		if (midi == null || !sounding) return;
		sounding.instrument.release(sounding.voice);
		held.current.delete(midi);
	}, []);

	/** Plays a note once, for `duration` seconds. */
	const playNote = useCallback(
		(
			note: string,
			{
				duration = DEFAULT_NOTE_S,
				velocity = 1,
			}: { duration?: number; velocity?: number } = {},
		) => {
			const midi = noteToMidi(note);
			const a = audio();
			if (midi == null || !a) return;
			a.instrument.play(midi, a.ctx.currentTime, duration, velocity);
		},
		[audio],
	);

	/** Plays the notes one per step (`stepSeconds`), starting right away. */
	const playSequence = useCallback(
		(
			notes: readonly string[],
			stepSeconds: number,
			options: SequenceOptions = {},
		) => {
			const {
				startIndex = 0,
				velocity = 1,
				noteLength = DEFAULT_NOTE_LENGTH,
				onStep,
				onEnd,
			} = options;
			stop();
			const a = audio();
			const midis = notes.map(noteToMidi);
			const first = Math.max(0, Math.min(startIndex, notes.length));
			if (!a || first >= notes.length || midis.some(m => m == null))
				return;
			// `start` is when note 0 would sound, so a resumed sequence keeps its numbering
			const start = a.ctx.currentTime + LEAD_IN_S - first * stepSeconds;
			scheduled.current = midis.slice(first).map((midi, i) => ({
				voice: a.instrument.play(
					midi as number,
					start + (first + i) * stepSeconds,
					stepSeconds * noteLength,
					velocity,
				),
				instrument: a.instrument,
			}));
			const end = start + notes.length * stepSeconds;
			let shown = -1;
			setPlaying(true);
			timer.current = setInterval(() => {
				const now = a.ctx.currentTime;
				if (now >= end) {
					clearTimer();
					scheduled.current = [];
					setPlaying(false);
					setActiveIndex(-1);
					onEnd?.();
					return;
				}
				const index = Math.floor((now - start) / stepSeconds);
				if (index >= first && index !== shown) {
					shown = index;
					setActiveIndex(index);
					onStep?.(index, notes[index]);
				}
			}, DISPLAY_TICK_MS);
		},
		[audio, stop],
	);

	useEffect(
		() => () => {
			clearTimer();
			// Forget the context, so a remount (e.g. React Strict Mode) makes a new one
			// instead of playing into a closed context; closing twice would throw.
			const ctx = ownCtx.current;
			ownCtx.current = null;
			instrumentRef.current = null;
			held.current.clear();
			if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
		},
		[],
	);

	return {
		available: pianoHasSound || context != null,
		/** Whether the recordings play ('sampler') or the built-in synth does */
		instrument: loaded ? ('sampler' as const) : ('synth' as const),
		/** Loading of `samples`: 'none' when there are none to load */
		samplesStatus,
		/** Why no recording could load, when samplesStatus is 'error' */
		samplesError: result?.status === 'error' ? result.error : null,
		playing,
		activeIndex,
		noteOn,
		noteOff,
		playNote,
		playSequence,
		stop,
	};
}
