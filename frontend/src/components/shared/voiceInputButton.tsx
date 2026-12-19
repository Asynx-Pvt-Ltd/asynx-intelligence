'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import { cn } from '@/src/lib/utils';

type VoiceInputButtonProps = {
	onTranscript: (text: string) => void;
	disabled?: boolean;
	className?: string;
	showLabel?: boolean;
};

type WindowWithSpeechRecognition = Window & {
	SpeechRecognition?: new () => SpeechRecognition;
	webkitSpeechRecognition?: new () => SpeechRecognition;
};

export function VoiceInputButton({
	onTranscript,
	disabled = false,
	className,
	showLabel = true,
}: VoiceInputButtonProps) {
	const [isRecording, setIsRecording] = useState(false);
	const [isSupported] = useState(() => {
		if (typeof window === 'undefined') return true;
		const speechWindow = window as WindowWithSpeechRecognition;
		return Boolean(
			speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition,
		);
	});
	const recognitionRef = useRef<SpeechRecognition | null>(null);
	const onTranscriptRef = useRef(onTranscript);

	useEffect(() => {
		onTranscriptRef.current = onTranscript;
	}, [onTranscript]);

	useEffect(() => {
		if (typeof window === 'undefined') return;

		const speechWindow = window as WindowWithSpeechRecognition;
		const SpeechRecognitionCtor =
			speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

		if (!SpeechRecognitionCtor) {
			recognitionRef.current = null;
			return;
		}

		const recognition = new SpeechRecognitionCtor();
		recognition.lang = 'en-US';
		recognition.continuous = false;
		recognition.interimResults = true;

		recognition.onresult = (event: SpeechRecognitionEvent) => {
			let finalTranscript = '';
			let interimTranscript = '';

			for (let i = event.resultIndex; i < event.results.length; i++) {
				const res = event.results[i];
				if (res.isFinal) {
					finalTranscript += res[0].transcript;
				} else {
					interimTranscript += res[0].transcript;
				}
			}

			const text = finalTranscript || interimTranscript;
			if (text) {
				onTranscriptRef.current(text);
			}
		};

		recognition.onerror = (e) => {
			console.error('Speech recognition error', e);
			setIsRecording(false);
		};

		recognition.onend = () => {
			setIsRecording(false);
		};

		recognitionRef.current = recognition;

		return () => {
			recognition.stop();
			recognitionRef.current = null;
		};
	}, []);

	const toggleRecording = () => {
		const recognition = recognitionRef.current;
		if (!recognition || disabled || !isSupported) {
			console.warn('Cannot start recognition: not supported or disabled');
			return;
		}

		if (!isRecording) {
			try {
				recognition.start();
				setIsRecording(true);
			} catch (err) {
				console.error('Error starting recognition', err);
			}
		} else {
			recognition.stop();
			setIsRecording(false);
		}
	};

	const effectiveDisabled = disabled || !isSupported;

	return (
		<div className="flex items-center gap-1">
			<Button
				type="button"
				size="icon"
				onClick={toggleRecording}
				disabled={effectiveDisabled}
				className={cn(
					'h-10 w-10 rounded-full',
					isRecording ? 'bg-destructive text-destructive-foreground hover:bg-destructive/90' : '',
					className,
				)}
			>
				{isRecording ? (
					<MicOff className="h-4 w-4" />
				) : (
					<Mic className="h-4 w-4" />
				)}
			</Button>

			{showLabel && (
				<span className="text-[11px] sm:text-xs text-muted-foreground">
					{isSupported
						? isRecording
							? 'Listening…'
							: 'Voice'
						: 'No mic support'}
				</span>
			)}
		</div>
	);
}
