import type {
	AudioBuffer,
	AudioBufferSourceNode,
	AudioContext,
	GainNode,
} from 'react-native-audio-api';

import { noteToMidi } from './notes';

/**
 * Recordings to build a sampled piano from, by note name ('C4', 'D#4'…): an asset
 * module id (`require('./C4.mp3')`, native only), a URL or the encoded bytes.
 * One sample every few semitones is enough: the notes in between are repitched.
 * Pass the same object on every render (e.g. a module constant): a new one reloads.
 */
export type PianoSampleSources = Readonly<
	Record<string, number | string | ArrayBuffer>
>;

/** Decoded recordings by MIDI number. */
export type PianoSamples = ReadonlyMap<number, AudioBuffer>;

type DecodeAudio = (input: number | string | ArrayBuffer) => Promise<AudioBuffer>;

/**
 * Decodes the recordings. Notes that fail to load are left out, as long as at
 * least one loads; when none does, the promise rejects with the first error.
 */
export async function loadPianoSamples(
	sources: PianoSampleSources,
	decode: DecodeAudio,
): Promise<PianoSamples> {
	const entries = Object.entries(sources).flatMap(([note, source]) => {
		const midi = noteToMidi(note);
		return midi == null ? [] : [{ midi, source }];
	});
	const results = await Promise.allSettled(
		entries.map(({ source }) => decode(source)),
	);
	const samples = new Map<number, AudioBuffer>();
	results.forEach((result, i) => {
		if (result.status === 'fulfilled') samples.set(entries[i].midi, result.value);
	});
	if (samples.size === 0) {
		const failure = results.find(r => r.status === 'rejected');
		throw failure?.reason ?? new Error('No piano sample to load');
	}
	return samples;
}

/** The sampled note closest to `midi` (the lower one on a tie), or null when there is none. */
export function nearestSample(
	midi: number,
	sampled: Iterable<number>,
): number | null {
	let best: number | null = null;
	for (const candidate of sampled) {
		const distance = Math.abs(candidate - midi);
		const bestDistance = best == null ? Infinity : Math.abs(best - midi);
		if (
			distance < bestDistance ||
			(distance === bestDistance && best != null && candidate < best)
		)
			best = candidate;
	}
	return best;
}

/** Playback rate that moves a recording by `semitones`. */
export const semitoneRate = (semitones: number) => 2 ** (semitones / 12);

export type SampleVoice = {
	readonly source: AudioBufferSourceNode;
	readonly gain: GainNode;
};

/** Loudness of a sample at full velocity: leaves headroom for chords and overlapping tails */
const PEAK = 0.7;
/** Dampers on the strings: a released note dies away within about a second */
const RELEASE_TIME_CONSTANT_S = 0.2;
const RELEASE_TAIL_S = 1.2;
const CUT_TIME_CONSTANT_S = 0.02;
const CUT_TAIL_S = 0.1;

/**
 * A piano made of recordings: each note plays the closest sample, repitched.
 * The recording carries its own attack and decay, so a held note simply rings
 * until its sample ends or it is released. Same interface as the synth.
 */
export function createPianoSampler(ctx: AudioContext, samples: PianoSamples) {
	function play(
		midi: number,
		time: number,
		duration?: number,
		velocity = 1,
	): SampleVoice {
		const sampled = nearestSample(midi, samples.keys()) ?? midi;
		const source = ctx.createBufferSource();
		source.buffer = samples.get(sampled) ?? null;
		source.playbackRate.value = semitoneRate(midi - sampled);
		const gain = ctx.createGain();
		gain.gain.setValueAtTime(PEAK * Math.min(1, Math.max(0, velocity)), time);
		source.connect(gain);
		gain.connect(ctx.destination);
		source.start(time);
		if (duration != null) {
			gain.gain.setTargetAtTime(0, time + duration, RELEASE_TIME_CONSTANT_S);
			source.stop(time + duration + RELEASE_TAIL_S);
		}
		return { source, gain };
	}

	/** Ends a held note (or any voice) like a key let go. */
	function release(voice: SampleVoice) {
		fadeOut(voice, RELEASE_TIME_CONSTANT_S, RELEASE_TAIL_S);
	}

	/** Silences a voice right away, with a short fade to avoid a click. */
	function cut(voice: SampleVoice) {
		fadeOut(voice, CUT_TIME_CONSTANT_S, CUT_TAIL_S);
	}

	function fadeOut(voice: SampleVoice, timeConstant: number, tail: number) {
		const now = ctx.currentTime;
		voice.gain.gain.cancelScheduledValues(now);
		voice.gain.gain.setTargetAtTime(0, now, timeConstant);
		voice.source.stop(now + tail);
	}

	return { play, release, cut };
}

export type PianoSampler = ReturnType<typeof createPianoSampler>;
