// SPDX-License-Identifier: MIT

import { useCallback, useEffect, useRef, useState } from 'react';

const MIDI_CHANNEL_STORAGE_KEY = 'bunker-midi-channel';
const MIDI_OUTPUT_STORAGE_KEY = 'bunker-midi-output';

function readSavedChannel() {
    try {
        const raw = Number(localStorage.getItem(MIDI_CHANNEL_STORAGE_KEY));
        return raw >= 1 && raw <= 16 ? raw : 1;
    } catch {
        return 1;
    }
}

function readSavedOutputName() {
    try {
        return localStorage.getItem(MIDI_OUTPUT_STORAGE_KEY) || '';
    } catch {
        return '';
    }
}

export default function useWebMidi() {
    const supported = typeof navigator !== 'undefined' && typeof navigator.requestMIDIAccess === 'function';
    const [status, setStatus] = useState(supported ? 'disconnected' : 'unsupported');
    const [outputs, setOutputs] = useState([]);
    const [inputs, setInputs] = useState([]);
    const [selectedOutputId, setSelectedOutputIdState] = useState('');
    const [channel, setChannelState] = useState(readSavedChannel);
    const [lastTx, setLastTx] = useState('');
    const [lastRx, setLastRx] = useState('');
    const [errorText, setErrorText] = useState('');

    const accessRef = useRef(null);
    const listenersRef = useRef(new Set());
    const channelRef = useRef(channel);
    channelRef.current = channel;

    const subscribe = useCallback((fn) => {
        listenersRef.current.add(fn);
        return () => listenersRef.current.delete(fn);
    }, []);

    const handleMidiMessage = useCallback((event) => {
        const data = event.data;
        if (!data || data.length === 0) {
            return;
        }
        const statusByte = data[0];

        // Ignore high-rate MIDI clock / active sensing spam for the UI badge
        if (statusByte === 0xf8 || statusByte === 0xfe) {
            listenersRef.current.forEach((fn) => fn({ type: 'realtime', status: statusByte, raw: data }));
            return;
        }

        // SysEx frame (e.g. Citadel hardware status telemetry)
        if (statusByte === 0xf0) {
            setLastRx(`SysEx (${data.length}B)`);
            listenersRef.current.forEach((fn) => fn({ type: 'sysex', raw: data }));
            return;
        }

        const cmd = statusByte & 0xf0;
        const msgCh = (statusByte & 0x0f) + 1;
        const d1 = data[1] ?? 0;
        const d2 = data[2] ?? 0;

        if (cmd === 0xb0) {
            setLastRx(`CC ${d1} = ${d2}`);
            listenersRef.current.forEach((fn) => fn({ type: 'cc', channel: msgCh, cc: d1, value: d2, raw: data }));
        } else if (cmd === 0x90 && d2 > 0) {
            setLastRx(`Note ${d1}`);
            listenersRef.current.forEach((fn) => fn({ type: 'noteon', channel: msgCh, note: d1, velocity: d2, raw: data }));
        } else if (cmd === 0x80 || (cmd === 0x90 && d2 === 0)) {
            listenersRef.current.forEach((fn) => fn({ type: 'noteoff', channel: msgCh, note: d1, velocity: 0, raw: data }));
        } else if (cmd === 0xc0) {
            setLastRx(`PC ${d1}`);
            listenersRef.current.forEach((fn) => fn({ type: 'pc', channel: msgCh, program: d1, raw: data }));
        }
    }, []);

    const syncPorts = useCallback((access) => {
        const outList = [];
        for (const out of access.outputs.values()) {
            if (out.state === 'connected') {
                outList.push({ id: out.id, name: out.name || out.id });
            }
        }
        setOutputs(outList);

        const inList = [];
        for (const inp of access.inputs.values()) {
            if (inp.state === 'connected') {
                inp.onmidimessage = handleMidiMessage;
                inList.push({ id: inp.id, name: inp.name || inp.id });
            } else {
                inp.onmidimessage = null;
            }
        }
        setInputs(inList);

        const savedName = readSavedOutputName();
        setSelectedOutputIdState((prev) => {
            if (prev && outList.some((o) => o.id === prev)) {
                return prev;
            }
            if (savedName) {
                const bySavedName = outList.find((o) => o.name === savedName);
                if (bySavedName) {
                    return bySavedName.id;
                }
            }
            const preferred = outList.find((o) => /citadel|kastle|bastl|minifuse/i.test(o.name));
            return preferred ? preferred.id : (outList[0]?.id || '');
        });
    }, [handleMidiMessage]);

    const setSelectedOutputId = useCallback((id) => {
        setSelectedOutputIdState(id);
        const match = accessRef.current?.outputs.get(id);
        if (match?.name) {
            try {
                localStorage.setItem(MIDI_OUTPUT_STORAGE_KEY, match.name);
            } catch {
                // Ignore storage errors
            }
        }
    }, []);

    const connect = useCallback(async () => {
        if (!supported) {
            setStatus('unsupported');
            return false;
        }
        setStatus('connecting');
        setErrorText('');
        try {
            let access;
            try {
                access = await navigator.requestMIDIAccess({ sysex: true });
            } catch {
                access = await navigator.requestMIDIAccess({ sysex: false });
                setErrorText('SysEx denied — live HUD telemetry and Sleep LEDs disabled.');
            }
            accessRef.current = access;
            syncPorts(access);
            access.onstatechange = () => syncPorts(access);
            setStatus('connected');
            return true;
        } catch (err) {
            setErrorText(err ? `${err.name || 'Error'}: ${err.message || String(err)}` : 'Permission denied');
            setStatus('denied');
            return false;
        }
    }, [supported, syncPorts]);

    useEffect(() => {
        if (!supported) {
            return undefined;
        }
        if (navigator.permissions?.query) {
            navigator.permissions
                .query({ name: 'midi', sysex: true })
                .then((res) => {
                    if (res.state === 'granted') {
                        connect();
                    }
                })
                .catch(() => {
                    // Wait for explicit user click
                });
        }
        return () => {
            if (accessRef.current) {
                accessRef.current.onstatechange = null;
                for (const inp of accessRef.current.inputs.values()) {
                    inp.onmidimessage = null;
                }
            }
        };
    }, [supported, connect]);

    const setChannel = useCallback((ch) => {
        const clamped = Math.max(1, Math.min(16, Number(ch) || 1));
        setChannelState(clamped);
        try {
            localStorage.setItem(MIDI_CHANNEL_STORAGE_KEY, String(clamped));
        } catch {
            // Ignore storage errors
        }
    }, []);

    const getActiveOutput = useCallback(() => {
        if (!accessRef.current || !selectedOutputId) {
            return null;
        }
        return accessRef.current.outputs.get(selectedOutputId) || null;
    }, [selectedOutputId]);

    const sendCC = useCallback((cc, value) => {
        const out = getActiveOutput();
        if (!out) {
            return false;
        }
        const ccNum = Math.max(0, Math.min(127, Math.round(cc)));
        const ccVal = Math.max(0, Math.min(127, Math.round(value)));
        const statusByte = 0xb0 | ((channel - 1) & 0x0f);
        out.send([statusByte, ccNum, ccVal]);
        setLastTx(`CC ${ccNum} = ${ccVal}`);
        return true;
    }, [getActiveOutput, channel]);

    const sendNoteOn = useCallback((note, velocity = 100) => {
        const out = getActiveOutput();
        if (!out) {
            return false;
        }
        const n = Math.max(0, Math.min(127, Math.round(note)));
        const v = Math.max(0, Math.min(127, Math.round(velocity)));
        out.send([0x90 | ((channel - 1) & 0x0f), n, v]);
        setLastTx(`Note ${n}`);
        return true;
    }, [getActiveOutput, channel]);

    const sendNoteOff = useCallback((note) => {
        const out = getActiveOutput();
        if (!out) {
            return false;
        }
        const n = Math.max(0, Math.min(127, Math.round(note)));
        out.send([0x80 | ((channel - 1) & 0x0f), n, 0]);
        return true;
    }, [getActiveOutput, channel]);

    const sendProgramChange = useCallback((program) => {
        const out = getActiveOutput();
        if (!out) {
            return false;
        }
        const p = Math.max(0, Math.min(127, Math.round(program)));
        out.send([0xc0 | ((channel - 1) & 0x0f), p]);
        setLastTx(`PC ${p}`);
        return true;
    }, [getActiveOutput, channel]);

    const sendSysEx = useCallback((payloadBytes) => {
        const out = getActiveOutput();
        if (!out || !accessRef.current?.sysexEnabled) {
            return false;
        }
        const frame = [0xf0, 0x7d, 0x4b, 0x32, ...payloadBytes.map((b) => b & 0x7f), 0xf7];
        out.send(frame);
        setLastTx(`SysEx ${payloadBytes.map((b) => b.toString(16).padStart(2, '0')).join(' ')}`);
        return true;
    }, [getActiveOutput]);

    return {
        supported,
        status,
        outputs,
        inputs,
        selectedOutputId,
        setSelectedOutputId,
        channel,
        setChannel,
        lastTx,
        lastRx,
        errorText,
        sysexEnabled: Boolean(accessRef.current?.sysexEnabled),
        isConnected: status === 'connected' && Boolean(selectedOutputId),
        connect,
        subscribe,
        sendCC,
        sendNoteOn,
        sendNoteOff,
        sendProgramChange,
        sendSysEx
    };
}