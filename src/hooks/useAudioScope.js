// SPDX-License-Identifier: MIT

import { useCallback, useEffect, useRef, useState } from 'react';

const AUDIO_DEVICE_STORAGE_KEY = 'citadel-studio-audio-input';

export default function useAudioScope() {
    const supported =
        typeof navigator !== 'undefined' &&
        Boolean(navigator.mediaDevices?.getUserMedia) &&
        typeof window !== 'undefined' &&
        Boolean(window.AudioContext || window.webkitAudioContext);

    const [devices, setDevices] = useState([]);
    const [selectedDeviceId, setSelectedDeviceIdState] = useState(() => {
        try {
            return localStorage.getItem(AUDIO_DEVICE_STORAGE_KEY) || '';
        } catch {
            return '';
        }
    });
    const [isRunning, setIsRunning] = useState(false);
    const [isStereo, setIsStereo] = useState(false);
    const [errorText, setErrorText] = useState('');

    const audioCtxRef = useRef(null);
    const streamRef = useRef(null);
    const analyserLRef = useRef(null);
    const analyserRRef = useRef(null);

    // Modular hook for future 30-50Hz 12-bit Eurorack CV SysEx stream
    // Shape when populated: { cvIn1: Float32Array, cvIn2: Float32Array, cvOut: Float32Array, updatedAt: number }
    const cvTelemetryRef = useRef(null);

    const refreshDevices = useCallback(async () => {
        if (!navigator.mediaDevices?.enumerateDevices) {
            return;
        }
        try {
            const all = await navigator.mediaDevices.enumerateDevices();
            const inputs = all
                .filter((d) => d.kind === 'audioinput')
                .map((d, idx) => ({
                    deviceId: d.deviceId,
                    label: d.label || `Audio Input ${idx + 1}`
                }));
            setDevices(inputs);
        } catch {
            // Ignore enumeration errors before permission grant
        }
    }, []);

    const stop = useCallback(() => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
        }
        if (audioCtxRef.current) {
            audioCtxRef.current.close().catch(() => {});
            audioCtxRef.current = null;
        }
        analyserLRef.current = null;
        analyserRRef.current = null;
        setIsRunning(false);
        setIsStereo(false);
    }, []);

    const start = useCallback(
        async (overrideDeviceId) => {
            if (!supported) {
                setErrorText('Web Audio input not supported in this browser.');
                return false;
            }
            stop();
            setErrorText('');

            const targetId = overrideDeviceId !== undefined ? overrideDeviceId : selectedDeviceId;

            try {
                const constraints = {
                    audio: {
                        ...(targetId ? { deviceId: { exact: targetId } } : {}),
                        echoCancellation: false,
                        noiseSuppression: false,
                        autoGainControl: false,
                        channelCount: { ideal: 2 }
                    },
                    video: false
                };

                const stream = await navigator.mediaDevices.getUserMedia(constraints);
                streamRef.current = stream;

                const track = stream.getAudioTracks()[0];
                const settings = track?.getSettings?.() || {};
                const detectedChannels = settings.channelCount || 1;
                setIsStereo(detectedChannels >= 2);

                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                const ctx = new AudioCtx({ latencyHint: 'interactive' });
                if (ctx.state === 'suspended') {
                    await ctx.resume();
                }
                audioCtxRef.current = ctx;

                const source = ctx.createMediaStreamSource(stream);
                const splitter = ctx.createChannelSplitter(2);

                const analyserL = ctx.createAnalyser();
                analyserL.fftSize = 2048;
                analyserL.smoothingTimeConstant = 0.72;

                const analyserR = ctx.createAnalyser();
                analyserR.fftSize = 2048;
                analyserR.smoothingTimeConstant = 0.72;

                // Strictly routed to AnalyserNodes ONLY — never connected to ctx.destination
                source.connect(splitter);
                splitter.connect(analyserL, 0);
                splitter.connect(analyserR, detectedChannels >= 2 ? 1 : 0);

                analyserLRef.current = analyserL;
                analyserRRef.current = analyserR;
                setIsRunning(true);

                await refreshDevices();
                if (settings.deviceId) {
                    setSelectedDeviceIdState(settings.deviceId);
                    try {
                        localStorage.setItem(AUDIO_DEVICE_STORAGE_KEY, settings.deviceId);
                    } catch {
                        // Ignore storage errors
                    }
                }
                return true;
            } catch (err) {
                stop();
                setErrorText(err?.message || 'Could not open audio input');
                return false;
            }
        },
        [supported, selectedDeviceId, stop, refreshDevices]
    );

    const setSelectedDeviceId = useCallback(
        (id) => {
            setSelectedDeviceIdState(id);
            try {
                localStorage.setItem(AUDIO_DEVICE_STORAGE_KEY, id);
            } catch {
                // Ignore storage errors
            }
            if (isRunning) {
                start(id);
            }
        },
        [isRunning, start]
    );

    useEffect(() => {
        refreshDevices();
        if (!navigator.mediaDevices?.addEventListener) {
            return () => stop();
        }
        navigator.mediaDevices.addEventListener('devicechange', refreshDevices);
        return () => {
            navigator.mediaDevices.removeEventListener('devicechange', refreshDevices);
            stop();
        };
    }, [refreshDevices, stop]);

    return {
        supported,
        devices,
        selectedDeviceId,
        setSelectedDeviceId,
        isRunning,
        isStereo,
        errorText,
        start,
        stop,
        analyserLRef,
        analyserRRef,
        cvTelemetryRef
    };
}