/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AudioBuffer } from 'react-native-audio-api';

import { loadPianoSamples, nearestSample, semitoneRate } from '../sampler';

const fakeBuffer = (id: string) => ({ id }) as unknown as AudioBuffer;

describe('nearestSample', () => {
	const minorThirds = [57, 60, 63, 66, 69]; // A3 C4 D#4 F#4 A4

	it('uses the sample itself when the note was recorded', () => {
		assert.equal(nearestSample(60, minorThirds), 60);
	});
	it('stays within a semitone between minor-third samples', () => {
		for (let midi = 57; midi <= 69; midi += 1) {
			const sample = nearestSample(midi, minorThirds);
			assert.ok(sample != null && Math.abs(sample - midi) <= 1);
		}
	});
	it('takes the lower sample on a tie', () => {
		assert.equal(nearestSample(62, [60, 64]), 60);
	});
	it('reaches outside the recorded range from the closest end', () => {
		assert.equal(nearestSample(40, minorThirds), 57);
		assert.equal(nearestSample(80, minorThirds), 69);
	});
	it('has nothing to offer without samples', () => {
		assert.equal(nearestSample(60, []), null);
	});
});

describe('semitoneRate', () => {
	it('doubles over an octave and is 1 for no shift', () => {
		assert.equal(semitoneRate(0), 1);
		assert.equal(semitoneRate(12), 2);
		assert.ok(Math.abs(semitoneRate(-12) - 0.5) < 1e-12);
	});
});

describe('loadPianoSamples', () => {
	it('decodes the sources by MIDI number, skipping bad note names', async () => {
		const samples = await loadPianoSamples(
			{ C4: 'c4.mp3', 'D#4': 'ds4.mp3', H2: 'nope.mp3' },
			async input => fakeBuffer(String(input)),
		);
		assert.deepEqual([...samples.keys()].sort(), [60, 63]);
		assert.deepEqual(samples.get(63), fakeBuffer('ds4.mp3'));
	});
	it('keeps the samples that load when others fail', async () => {
		const samples = await loadPianoSamples(
			{ C4: 'ok', A4: 'broken' },
			async input => {
				if (input === 'broken') throw new Error('decode failed');
				return fakeBuffer(String(input));
			},
		);
		assert.deepEqual([...samples.keys()], [60]);
	});
	it('rejects with the first error when nothing loads', async () => {
		await assert.rejects(
			loadPianoSamples({ C4: 'x' }, async () => {
				throw new Error('offline');
			}),
			/offline/,
		);
	});
	it('rejects when there is nothing to load', async () => {
		await assert.rejects(
			loadPianoSamples({}, async () => fakeBuffer('')),
			/No piano sample/,
		);
	});
});
