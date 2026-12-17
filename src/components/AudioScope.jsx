// SPDX-License-Identifier: MIT

import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import useAudioScope from '../hooks/useAudioScope';
import style from './AudioScope.module.scss';

const MODES = [
    { id: 'scope', label: 'SCOPE' },
    { id: 'xy', label: 'X-Y PHASE' },
    { id: 'spectrum', label: 'SPECTRUM' }
];

const TIMEBASES = [256, 512, 1024, 2048];

function readThemePalette(el) {
    if (!el) {
        return {
            bg: '#101215',
            grid: 'rgba(255,255,255,0.06)',
            primary: '#7ec4b6',
            secondary: '#e07a6c',
            peak: '#f4a296',
            specLow: '#7ec4b6',
            specMid: '#b8a398',
            specHigh: '#e07a6c'
        };
    }
    const cs = getComputedStyle(el);
    const get = (name, fallback) => cs.getPropertyValue(name).trim() || fallback;
    return {
        bg: get('--vis-bg', '#101215'),
        grid: get('--vis-grid', 'rgba(255,255,255,0.06)'),
        primary: get('--vis-trace-primary', '#7ec4b6'),
        secondary: get('--vis-trace-secondary', '#e07a6c'),
        peak: get('--vis-peak', '#f4a296'),
        specLow: get('--vis-spec-low', '#7ec4b6'),
        specMid: get('--vis-spec-mid', '#b8a398'),
        specHigh: get('--vis-spec-high', '#e07a6c')
    };
}

function AudioScope({ skin }) {
    const scope = useAudioScope();
    const [collapsed, setCollapsed] = useState(false);
    const [mode, setMode] = useState('scope');
    const [frozen, setFrozen] = useState(false);
    const [gain, setGain] = useState(1.2);
    const [triggerLevel, setTriggerLevel] = useState(0.0);
    const [windowSamples, setWindowSamples] = useState(512);
    const [peakDb, setPeakDb] = useState('-INF');

    const canvasRef = useRef(null);
    const frozenSnapshotRef = useRef(null);
    const peaksRef = useRef(new Float32Array(48));
    const peakHoldRef = useRef(new Uint8Array(48));

    useEffect(() => {
        if (collapsed) {
            return undefined;
        }
        let rafId = 0;
        const timeL = new Float32Array(2048);
        const timeR = new Float32Array(2048);
        const freqBins = new Uint8Array(1024);
        let frameCounter = 0;

        const render = () => {
            rafId = requestAnimationFrame(render);
            const canvas = canvasRef.current;
            if (!canvas) {
                return;
            }
            const dpr = window.devicePixelRatio || 1;
            const rect = canvas.getBoundingClientRect();
            const targetW = Math.max(1, Math.floor(rect.width * dpr));
            const targetH = Math.max(1, Math.floor(rect.height * dpr));
            if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
            }

            const ctx = canvas.getContext('2d');
            const w = canvas.width;
            const h = canvas.height;
            const pal = readThemePalette(canvas);

            // Background & subtle graticule
            if (mode === 'xy' && scope.isRunning && !frozen) {
                ctx.fillStyle = pal.bg;
                ctx.globalAlpha = 0.28;
                ctx.fillRect(0, 0, w, h);
                ctx.globalAlpha = 1;
            } else {
                ctx.fillStyle = pal.bg;
                ctx.fillRect(0, 0, w, h);
            }

            ctx.strokeStyle = pal.grid;
            ctx.lineWidth = Math.max(1, dpr);
            ctx.beginPath();
            for (let gx = 1; gx < 8; gx++) {
                const x = (w / 8) * gx;
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
            }
            for (let gy = 1; gy < 4; gy++) {
                const y = (h / 4) * gy;
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
            }
            ctx.stroke();

            // Acquire live samples or frozen snapshot
            let activeL = timeL;
            let activeR = timeR;
            let activeFreq = freqBins;

            if (frozen && frozenSnapshotRef.current) {
                activeL = frozenSnapshotRef.current.l;
                activeR = frozenSnapshotRef.current.r;
                activeFreq = frozenSnapshotRef.current.freq;
            } else if (scope.isRunning && scope.analyserLRef.current) {
                scope.analyserLRef.current.getFloatTimeDomainData(timeL);
                if (scope.analyserRRef.current) {
                    scope.analyserRRef.current.getFloatTimeDomainData(timeR);
                } else {
                    timeR.set(timeL);
                }
                scope.analyserLRef.current.getByteFrequencyData(freqBins);

                frozenSnapshotRef.current = {
                    l: new Float32Array(timeL),
                    r: new Float32Array(timeR),
                    freq: new Uint8Array(freqBins)
                };
            } else {
                // Idle standby baseline / subtle synthetic pulse
                const t = performance.now() * 0.002;
                for (let i = 0; i < timeL.length; i++) {
                    timeL[i] = Math.sin(i * 0.03 + t) * 0.025;
                    timeR[i] = Math.cos(i * 0.03 + t) * 0.025;
                }
                freqBins.fill(0);
            }

            // Update peak dBFS readout ~12Hz
            frameCounter++;
            if (frameCounter % 5 === 0) {
                let maxAbs = 0;
                for (let i = 0; i < 512; i++) {
                    const a = Math.abs(activeL[i]);
                    if (a > maxAbs) maxAbs = a;
                }
                if (maxAbs < 0.0001) {
                    setPeakDb('-INF');
                } else {
                    const db = (20 * Math.log10(maxAbs)).toFixed(1);
                    setPeakDb(`${db} dB`);
                }
            }

            if (mode === 'scope') {
                // Trigger threshold guide line
                const trigY = h * 0.5 - triggerLevel * gain * (h * 0.44);
                ctx.strokeStyle = pal.secondary;
                ctx.globalAlpha = 0.28;
                ctx.setLineDash([4 * dpr, 4 * dpr]);
                ctx.beginPath();
                ctx.moveTo(0, trigY);
                ctx.lineTo(w, trigY);
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.globalAlpha = 1;

                // Zero-crossing / rising-edge trigger search
                const maxSearch = activeL.length - windowSamples - 1;
                let triggerIdx = 0;
                for (let i = 1; i < maxSearch; i++) {
                    if (activeL[i - 1] < triggerLevel && activeL[i] >= triggerLevel) {
                        triggerIdx = i;
                        break;
                    }
                }

                // Draw Right channel faintly if stereo
                if (scope.isStereo) {
                    ctx.strokeStyle = pal.secondary;
                    ctx.globalAlpha = 0.45;
                    ctx.lineWidth = 1.4 * dpr;
                    ctx.beginPath();
                    for (let i = 0; i < windowSamples; i++) {
                        const x = (i / (windowSamples - 1)) * w;
                        const s = Math.max(-1.1, Math.min(1.1, activeR[triggerIdx + i] * gain));
                        const y = h * 0.5 - s * (h * 0.44);
                        if (i === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.stroke();
                    ctx.globalAlpha = 1;
                }

                // Draw Primary (Left / Mono) waveform
                ctx.strokeStyle = pal.primary;
                ctx.lineWidth = 2 * dpr;
                ctx.beginPath();
                for (let i = 0; i < windowSamples; i++) {
                    const x = (i / (windowSamples - 1)) * w;
                    const s = Math.max(-1.1, Math.min(1.1, activeL[triggerIdx + i] * gain));
                    const y = h * 0.5 - s * (h * 0.44);
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            } else if (mode === 'xy') {
                const cx = w * 0.5;
                const cy = h * 0.5;
                const radius = Math.min(w, h) * 0.44;
                const count = 768;

                ctx.strokeStyle = pal.primary;
                ctx.lineWidth = 1.75 * dpr;
                ctx.beginPath();
                for (let i = 0; i < count; i++) {
                    const lVal = activeL[i] * gain;
                    // True stereo R if available, otherwise 64-sample quadrature offset for mono visualization
                    const rVal = (scope.isStereo ? activeR[i] : activeL[i + 64]) * gain;
                    // Rotate 45 deg so mono in-phase signal appears vertical (classic goniometer)
                    const mid = (lVal + rVal) * 0.7071;
                    const side = (lVal - rVal) * 0.7071;
                    const x = cx + side * radius;
                    const y = cy - mid * radius;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.stroke();
            } else if (mode === 'spectrum') {
                // Segmented VISCOLOR spectrum analyzer (32 log-spaced bands)
                const numBands = 32;
                const segsPerCol = 14;
                const padX = 8 * dpr;
                const padY = 8 * dpr;
                const usableW = w - padX * 2;
                const usableH = h - padY * 2;
                const colW = usableW / numBands;
                const barW = Math.max(2 * dpr, colW - 3 * dpr);
                const segH = usableH / segsPerCol;

                for (let b = 0; b < numBands; b++) {
                    // Log-ish bin mapping across 20Hz..16kHz
                    const startBin = Math.floor(Math.pow(b / numBands, 1.75) * 420) + 1;
                    const endBin = Math.max(startBin + 1, Math.floor(Math.pow((b + 1) / numBands, 1.75) * 420) + 1);
                    let sum = 0;
                    for (let k = startBin; k < endBin; k++) {
                        sum += activeFreq[k] || 0;
                    }
                    const avg = sum / (endBin - startBin);
                    const norm = Math.min(1, (avg / 255) * gain);

                    if (norm >= peaksRef.current[b]) {
                        peaksRef.current[b] = norm;
                        peakHoldRef.current[b] = 24;
                    } else if (peakHoldRef.current[b] > 0) {
                        peakHoldRef.current[b] -= 1;
                    } else {
                        peaksRef.current[b] = Math.max(0, peaksRef.current[b] - 0.025);
                    }

                    const activeSegs = Math.round(norm * segsPerCol);
                    const peakSeg = Math.min(segsPerCol - 1, Math.round(peaksRef.current[b] * segsPerCol));
                    const x = padX + b * colW + (colW - barW) * 0.5;

                    for (let s = 0; s < activeSegs; s++) {
                        const ratio = s / segsPerCol;
                        ctx.fillStyle = ratio > 0.78 ? pal.specHigh : ratio > 0.48 ? pal.specMid : pal.specLow;
                        const y = h - padY - (s + 1) * segH + 1.5 * dpr;
                        ctx.fillRect(x, y, barW, Math.max(1.5 * dpr, segH - 2 * dpr));
                    }

                    if (peaksRef.current[b] > 0.03) {
                        ctx.fillStyle = pal.peak;
                        const py = h - padY - (peakSeg + 1) * segH + 1.5 * dpr;
                        ctx.fillRect(x, py, barW, Math.max(2 * dpr, segH - 2 * dpr));
                    }
                }
            }
        };

        rafId = requestAnimationFrame(render);
        return () => cancelAnimationFrame(rafId);
    }, [collapsed, mode, frozen, gain, triggerLevel, windowSamples, scope.isRunning, scope.isStereo, scope.analyserLRef, scope.analyserRRef, skin]);

    return (
        <section className={style.dock} aria-label="Audio Oscilloscope and Analyzer">
            <div className={style.headerBar}>
                <div className={style.leftGroup}>
                    <span className={style.lcdBadge}>
                        <span className={classNames(style.liveDot, { [style.liveDotActive]: scope.isRunning })} />
                        <span>{scope.isRunning ? (scope.isStereo ? 'AUDIO IN · STEREO' : 'AUDIO IN · MONO') : 'SCOPE · STANDBY'}</span>
                    </span>

                    <div className={style.pillGroup}>
                        {MODES.map((m) => (
                            <button
                                key={m.id}
                                type="button"
                                className={classNames(style.pillBtn, { [style.pillBtnActive]: mode === m.id })}
                                onClick={() => setMode(m.id)}
                            >
                                {m.label}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        className={classNames(style.pillBtn, { [style.pillBtnCoral]: frozen })}
                        onClick={() => setFrozen((f) => !f)}
                        title="Freeze current waveform frame"
                    >
                        {frozen ? 'FROZEN' : 'HOLD'}
                    </button>
                </div>

                <div className={style.rightGroup}>
                    {scope.supported && (
                        <>
                            <select
                                aria-label="Audio input device"
                                value={scope.selectedDeviceId}
                                onChange={(e) => scope.setSelectedDeviceId(e.target.value)}
                                style={{ maxWidth: '200px' }}
                            >
                                <option value="">Default Audio Input</option>
                                {scope.devices.map((d) => (
                                    <option key={d.deviceId} value={d.deviceId}>
                                        {d.label}
                                    </option>
                                ))}
                            </select>

                            <button
                                type="button"
                                className={classNames(style.pillBtn, {
                                    [style.pillBtnCoral]: scope.isRunning,
                                    [style.pillBtnActive]: !scope.isRunning
                                })}
                                onClick={() => (scope.isRunning ? scope.stop() : scope.start())}
                            >
                                {scope.isRunning ? 'STOP AUDIO' : 'ENABLE AUDIO'}
                            </button>
                        </>
                    )}

                    <button
                        type="button"
                        className={style.pillBtn}
                        onClick={() => setCollapsed((c) => !c)}
                    >
                        {collapsed ? 'SHOW SCOPE ▾' : 'HIDE ▴'}
                    </button>
                </div>
            </div>

            {scope.errorText && (
                <div style={{ color: 'var(--accent-danger)', fontSize: '0.78em', fontFamily: 'var(--font-mono)' }}>
                    {scope.errorText}
                </div>
            )}

            {!collapsed && (
                <div className={style.bodyGrid}>
                    <div className={style.screenFrame}>
                        <canvas ref={canvasRef} className={style.canvas} />
                        <div className={style.overlayHud}>
                            <span>
                                {mode === 'scope'
                                    ? `TRIG ${(triggerLevel >= 0 ? '+' : '') + triggerLevel.toFixed(2)} · ${windowSamples} SMP`
                                    : mode === 'xy'
                                        ? (scope.isStereo ? 'L/R GONIOMETER' : 'MONO PHASE SIM')
                                        : '32-BAND VISCOLOR FFT'}
                            </span>
                            <span>PEAK {peakDb}</span>
                        </div>
                    </div>

                    <div className={style.controlsCol}>
                        <div className={style.controlRow}>
                            <div className={style.controlLabel}>
                                <span>INPUT GAIN</span>
                                <strong>{gain.toFixed(1)}x</strong>
                            </div>
                            <input
                                type="range"
                                min={0.4}
                                max={4.0}
                                step={0.1}
                                value={gain}
                                onChange={(e) => setGain(Number(e.target.value))}
                            />
                        </div>

                        <div className={style.controlRow}>
                            <div className={style.controlLabel}>
                                <span>TRIG LEVEL</span>
                                <strong>{(triggerLevel >= 0 ? '+' : '') + triggerLevel.toFixed(2)}</strong>
                            </div>
                            <input
                                type="range"
                                min={-0.8}
                                max={0.8}
                                step={0.02}
                                disabled={mode !== 'scope'}
                                value={triggerLevel}
                                onChange={(e) => setTriggerLevel(Number(e.target.value))}
                            />
                        </div>

                        <div className={style.controlRow}>
                            <div className={style.controlLabel}>
                                <span>TIMEBASE</span>
                                <strong>{windowSamples} SMP</strong>
                            </div>
                            <div className={style.pillGroup} style={{ justifyContent: 'space-between' }}>
                                {TIMEBASES.map((tb) => (
                                    <button
                                        key={tb}
                                        type="button"
                                        disabled={mode !== 'scope'}
                                        className={classNames(style.pillBtn, {
                                            [style.pillBtnActive]: windowSamples === tb
                                        })}
                                        style={{ flex: 1, padding: '0.22em 0.35em' }}
                                        onClick={() => setWindowSamples(tb)}
                                    >
                                        {tb}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}

AudioScope.propTypes = {
    skin: PropTypes.string.isRequired
};

export default AudioScope;