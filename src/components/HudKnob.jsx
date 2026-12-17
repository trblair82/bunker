// SPDX-License-Identifier: MIT

import { useRef } from 'react';
import PropTypes from 'prop-types';
import classNames from 'classnames';
import style from './HudKnob.module.scss';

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
    const dragRef = useRef({ active: false, startY: 0, startVal: value });

    const norm = max === min ? 0 : Math.max(0, Math.min(1, (value - min) / (max - min)));
    // -135 deg to +135 deg sweep
    const angle = -135 + norm * 270;

    // SVG Arc math (radius 23, center 27,27, 270-deg sweep starting at 135 deg)
    const r = 23;
    const circ = 2 * Math.PI * r;
    const arcLen = circ * 0.75;
    const dashOffset = arcLen * (1 - norm);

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
                <svg className={style.arcSvg} viewBox="0 0 54 54">
                    <circle
                        cx="27"
                        cy="27"
                        r={r}
                        fill="none"
                        stroke="rgba(255,255,255,0.09)"
                        strokeWidth="3"
                        strokeDasharray={`${arcLen} ${circ}`}
                        strokeLinecap="round"
                        transform="rotate(135 27 27)"
                    />
                    <circle
                        cx="27"
                        cy="27"
                        r={r}
                        fill="none"
                        stroke={accentColor || 'var(--accent-primary)'}
                        strokeWidth="3"
                        strokeDasharray={`${arcLen} ${circ}`}
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                        transform="rotate(135 27 27)"
                    />
                </svg>

                <div
                    className={classNames(style.cap, {
                        [style.capWhite]: capTone === 'white',
                        [style.capSilver]: capTone === 'silver',
                        [style.capDark]: capTone === 'dark'
                    })}
                    style={{ transform: `rotate(${angle}deg)` }}
                >
                    <span className={style.pointer} />
                </div>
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