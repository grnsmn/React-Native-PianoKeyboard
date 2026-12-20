import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PianoKeyboard, usePianoPlayer } from '../src';

const C_MAJOR = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'B4', 'A4', 'G4', 'F4', 'E4', 'D4', 'C4'];
const BPM = 100;

/** Demo: play keys by touch (or the computer keyboard on the web) and a scale in time. */
export default function App() {
	const player = usePianoPlayer();
	const [lastKey, setLastKey] = useState<string | null>(null);
	const current = player.activeIndex >= 0 ? C_MAJOR[player.activeIndex] : undefined;

	return (
		<View style={styles.container}>
			<Text style={styles.title}>React Native Piano Keyboard</Text>
			<Text style={styles.text}>Tap the keys, or on a computer use A–K (Z/X change octave).</Text>
			<Text style={styles.text}>Last key: {lastKey ?? '—'}</Text>
			{!player.available && (
				<Text style={styles.warning}>Sound needs react-native-audio-api (not available in Expo Go).</Text>
			)}
			<Pressable
				accessibilityRole="button"
				style={styles.button}
				onPress={() => (player.playing ? player.stop() : player.playSequence(C_MAJOR, 60 / BPM))}
			>
				<Text style={styles.buttonText}>{player.playing ? 'Stop' : `Play C major at ${BPM} BPM`}</Text>
			</Pressable>
			<View style={styles.spacer} />
			<PianoKeyboard
				startNote="C3"
				endNote="C6"
				activeNotes={current ? [current] : []}
				onPressKey={note => {
					setLastKey(note);
					player.noteOn(note);
				}}
				onReleaseKey={player.noteOff}
				computerKeyboard
				computerKeyboardStart="C4"
			/>
			<StatusBar style="light" />
		</View>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1, backgroundColor: '#111827', paddingTop: 72 },
	title: { color: '#F9FAFB', fontSize: 28, fontWeight: '700', textAlign: 'center' },
	text: { color: '#D1D5DB', fontSize: 16, textAlign: 'center', marginTop: 12, paddingHorizontal: 24 },
	warning: { color: '#FCA5A5', fontSize: 14, textAlign: 'center', marginTop: 12, paddingHorizontal: 24 },
	button: {
		alignSelf: 'center',
		marginTop: 24,
		paddingHorizontal: 24,
		paddingVertical: 14,
		borderRadius: 999,
		backgroundColor: '#8ED1FF',
	},
	buttonText: { color: '#111827', fontSize: 16, fontWeight: '600' },
	spacer: { flex: 1 },
});
