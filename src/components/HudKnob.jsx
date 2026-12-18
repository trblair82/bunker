// SPDX-License-Identifier: MIT

import { useId, useMemo, useRef } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import style from './HudKnob.module.scss';

const KNOB_CX = 32;
const KNOB_CY = 32;
const KNOB_R_OUTER = 16.5;
const KNOB_R_CAP = 11.4;
const KNOB_ARC_R = 22.5;
const KNOB_TICK_R1 = 25.0;
const KNOB_TICK_R2 = 27.5;
const KNOB_START_DEG = -225;
const KNOB_SWEEP_DEG = 270;

function polar(cx, cy, rad, deg) {
    const rads = (deg * Math.PI) / 180;
    return [cx + rad * Math.cos(rads), cy + rad * Math.sin(rads)];
}

function makeSweepArc(cx, cy, rad, frac) {
    const clamped = Math.max(0.012, Math.min(1, frac));
    const endDeg = KNOB_START_DEG + clamped * KNOB_SWEEP_DEG;
    const [x1, y1] = polar(cx, cy, rad, KNOB_START_DEG);
    const [x2, y2] = polar(cx, cy, rad, endDeg);
    const large = clamped * KNOB_SWEEP_DEG > 180 ? 1 : 0;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rad} ${rad} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

const STATIC_TICKS = Array.from({ length: 11 }, (_, i) => {
    const deg = KNOB_START_DEG + (i / 10) * KNOB_SWEEP_DEG;
    const [x1, y1] = polar(KNOB_CX, KNOB_CY, KNOB_TICK_R1, deg);
    const [x2, y2] = polar(KNOB_CX, KNOB_CY, KNOB_TICK_R2, deg);
    return { x1, y1, x2, y2, major: i % 5 === 0 };
});

const { SKIRT_POINTS, FLUTE_LINES } = (() => {
    const lobes = 10;
    const pts = [];
    const flutes = [];
    for (let i = 0; i < lobes * 2; i += 1) {
        const deg = (i * 360) / (lobes * 2);
        const rad = i % 2 === 0 ? KNOB_R_OUTER : KNOB_R_OUTER - 1.8;
        const [px, py] = polar(KNOB_CX, KNOB_CY, rad, deg);
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
        if (i % 2 === 0) {
            const [ix, iy] = polar(KNOB_CX, KNOB_CY, KNOB_R_CAP, deg);
            flutes.push({ x1: px, y1: py, x2: ix, y2: iy });
        }
    }
    return { SKIRT_POINTS: pts.join(' '), FLUTE_LINES: flutes };
})();

function HudKnob({
    label,
    tag,
    tagTone = 'neutral',
    capTone = 'dark',
    value,
    min = 0,
    max = 127,
    step = 1,
    defaultValue,
    displayValue,
    accentColor,
    learnMode = false,
    isBound = false,
    isLearning = false,
    labelNode = null,
    onChange,
    onLearnClick
}) {
    const uid = useId().replace(/:/g, '');
    const dragRef = useRef({ active: false, startY: 0, startVal: value });

    const norm = max === min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)));
    // -135 deg to +135 deg sweep
    const angle = -135 + norm * 270;

    const arcGradient = useMemo(() => {
        if (accentColor) {
            return {
                start: `color-mix(in srgb, ${accentColor} 32%, #ffffff)`,
                mid: accentColor,
                end: `color-mix(in srgb, ${accentColor} 38%, #070510)`
            };
        }
        if (capTone === 'silver') {
            return {
                start: '#f3e8ff',
                mid: '#c084fc',
                end: '#4c1d95'
            };
        }
        return {
            start: '#ccfbf1',
            mid: '#2dd4bf',
            end: '#0f4c46'
        };
    }, [accentColor, capTone]);
    const trackPath = useMemo(() => makeSweepArc(KNOB_CX, KNOB_CY, KNOB_ARC_R, 1), []);
    const valuePath = useMemo(() => makeSweepArc(KNOB_CX, KNOB_CY, KNOB_ARC_R, norm), [norm]);

    const capPalette = useMemo(() => {
        if (capTone === 'white') {
            return {
                skirt: '#151922',
                skirtStroke: '#07090e',
                flute: '#07090e',
                capTop: '#333a47',
                capMid: '#171b23',
                capEdge: '#090c11',
                pointer: '#ffffff'
            };
        }
        if (capTone === 'silver') {
            return {
                skirt: '#8590a1',
                skirtStroke: '#475569',
                flute: '#334155',
                capTop: '#e2e8f0',
                capMid: '#94a3b8',
                capEdge: '#475569',
                pointer: '#0f172a'
            };
        }
        return {
            skirt: '#1d2432',
            skirtStroke: '#090d14',
            flute: '#090d14',
            capTop: '#3a4457',
            capMid: '#1c2331',
            capEdge: '#0b0f17',
            pointer: accentColor || '#2dd4bf'
        };
    }, [capTone, accentColor]);

    const commitValue = (raw) => {
        const clamped = Math.max(min, Math.min(max, raw));
        const snapped = Math.round((clamped - min) / step) * step + min;
        const precision = step < 1 ? 2 : 0;
        const finalVal = Number(snapped.toFixed(precision));
        if (finalVal !== value) {
            onChange(finalVal);
        }
    };

    const handlePointerDown = (e) => {
        if (learnMode) {
            onLearnClick?.();
            return;
        }
        if (e.button !== 0 && e.pointerType === 'mouse') {
            return;
        }
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { active: true, startY: e.clientY, startVal: value };
    };

    const handlePointerMove = (e) => {
        if (!dragRef.current.active) {
            return;
        }
        const dy = dragRef.current.startY - e.clientY;
        const sensitivity = e.shiftKey ? 360 : 140;
        const delta = (dy / sensitivity) * (max - min);
        commitValue(dragRef.current.startVal + delta);
    };

    const handlePointerUp = (e) => {
        if (dragRef.current.active) {
            dragRef.current.active = false;
            try {
                e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {
                // Ignore if already released
            }
        }
    };

    const handleWheel = (e) => {
        if (learnMode) {
            return;
        }
        e.preventDefault();
        const dir = e.deltaY < 0 ? 1 : -1;
        const mult = e.shiftKey ? 1 : Math.max(1, Math.round((max - min) / 40));
        commitValue(value + dir * step * mult);
    };

    return (
        <div
            className={classNames(style.knobWrap, {
                [style.learnMode]: learnMode,
                [style.bound]: learnMode && isBound && !isLearning,
                [style.learning]: isLearning
            })}
            onClick={learnMode ? () => onLearnClick?.() : undefined}
            title={
                learnMode
                    ? (isBound ? 'Click to unlearn MIDI CC binding' : 'Click to arm MIDI CC Learn')
                    : `${label} (${displayValue ?? value}) — Drag vertically, scroll, or double-click to reset`
            }
        >
            {tag && (
                <div className={style.topTag}>
                    <span
                        className={classNames({
                            [style.mainBadge]: tagTone === 'main',
                            [style.shiftBadge]: tagTone === 'shift',
                            [style.learnTagArmed]: isLearning
                        })}
                    >
                        {isLearning ? 'WAIT CC' : tag}
                    </span>
                </div>
            )}

            <div
                className={style.dialOuter}
                style={{ cursor: learnMode ? 'pointer' : 'ns-resize' }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onWheel={handleWheel}
                onDoubleClick={() => {
                    if (!learnMode && defaultValue !== undefined) {
                        commitValue(defaultValue);
                    }
                }}
            >
                <svg className={style.knobSvg} viewBox="0 0 64 64">
                    <defs>
                        <linearGradient
                            id={`karc-${uid}`}
                            gradientUnits="userSpaceOnUse"
                            x1={KNOB_CX - KNOB_ARC_R}
                            y1={KNOB_CY}
                            x2={KNOB_CX + KNOB_ARC_R}
                            y2={KNOB_CY}
                        >
                            <stop offset="0%" stopColor={arcGradient.start} />
                            <stop offset="48%" stopColor={arcGradient.mid} />
                            <stop offset="100%" stopColor={arcGradient.end} />
                        </linearGradient>
                        <radialGradient id={`kcap-${uid}`} cx="36%" cy="30%" r="72%">
                            <stop offset="0%" stopColor={capPalette.capTop} />
                            <stop offset="58%" stopColor={capPalette.capMid} />
                            <stop offset="100%" stopColor={capPalette.capEdge} />
                        </radialGradient>
                        <radialGradient id={`klens-${uid}`} cx="34%" cy="28%" r="65%">
                            <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
                            <stop offset="48%" stopColor="rgba(255,255,255,0.04)" />
                            <stop offset="100%" stopColor="rgba(0,0,0,0.34)" />
                        </radialGradient>
                        <filter id={`kshadow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
                            <feDropShadow dx="0" dy="2.5" stdDeviation="2.2" floodColor="#000" floodOpacity="0.72" />
                        </filter>
                    </defs>

                    {/* Radial scale ticks */}
                    {STATIC_TICKS.map((t, idx) => (
                        <line
                            key={idx}
                            x1={t.x1.toFixed(1)}
                            y1={t.y1.toFixed(1)}
                            x2={t.x2.toFixed(1)}
                            y2={t.y2.toFixed(1)}
                            stroke={t.major ? 'var(--text-secondary)' : 'var(--text-muted)'}
                            strokeWidth={t.major ? '1.1' : '0.8'}
                            strokeLinecap="round"
                            opacity={t.major ? 0.85 : 0.45}
                        />
                    ))}

                    {/* 270-deg track & glowing value arc */}
                    <path
                        d={trackPath}
                        fill="none"
                        stroke="rgba(255,255,255,0.08)"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                    />
                    {norm > 0.005 && (
                        <path
                            d={valuePath}
                            fill="none"
                            stroke={`url(#karc-${uid})`}
                            strokeWidth="3.2"
                            strokeLinecap="round"
                        />
                    )}

                    {/* Rotating scalloped skirt + fluted lines + pointer */}
                    <g
                        transform={`rotate(${angle.toFixed(2)} ${KNOB_CX} ${KNOB_CY})`}
                        filter={`url(#kshadow-${uid})`}
                    >
                        <polygon
                            points={SKIRT_POINTS}
                            fill={capPalette.skirt}
                            stroke={capPalette.skirtStroke}
                            strokeWidth="0.9"
                            strokeLinejoin="round"
                        />
                        {FLUTE_LINES.map((f, idx) => (
                            <line
                                key={idx}
                                x1={f.x1.toFixed(1)}
                                y1={f.y1.toFixed(1)}
                                x2={f.x2.toFixed(1)}
                                y2={f.y2.toFixed(1)}
                                stroke={capPalette.flute}
                                strokeWidth="1.05"
                                strokeLinecap="round"
                            />
                        ))}
                        <circle
                            cx={KNOB_CX}
                            cy={KNOB_CY}
                            r={KNOB_R_CAP}
                            fill={`url(#kcap-${uid})`}
                            stroke={capPalette.skirtStroke}
                            strokeWidth="0.8"
                        />
                        <line
                            x1={KNOB_CX}
                            y1={KNOB_CY - 2.5}
                            x2={KNOB_CX}
                            y2={KNOB_CY - KNOB_R_CAP + 1.3}
                            stroke={capPalette.pointer}
                            strokeWidth="2.3"
                            strokeLinecap="round"
                        />
                    </g>

                    {/* Stationary top-left specular lens (stays fixed to chassis lighting) */}
                    <circle
                        cx={KNOB_CX}
                        cy={KNOB_CY}
                        r={KNOB_R_CAP}
                        fill={`url(#klens-${uid})`}
                        pointerEvents="none"
                    />
                </svg>
            </div>

            {labelNode || <div className={style.label}>{label}</div>}
            <div className={style.valueReadout}>{displayValue ?? value}</div>
        </div>
    );
}

HudKnob.propTypes = {
    label: PropTypes.string.isRequired,
    tag: PropTypes.string,
    tagTone: PropTypes.oneOf(['neutral', 'main', 'shift']),
    capTone: PropTypes.oneOf(['white', 'silver', 'dark']),
    value: PropTypes.number.isRequired,
    min: PropTypes.number,
    max: PropTypes.number,
    step: PropTypes.number,
    defaultValue: PropTypes.number,
    displayValue: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    accentColor: PropTypes.string,
    learnMode: PropTypes.bool,
    isBound: PropTypes.bool,
    isLearning: PropTypes.bool,
    labelNode: PropTypes.node,
    onChange: PropTypes.func.isRequired,
    onLearnClick: PropTypes.func
};

export default HudKnob;