// SPDX-License-Identifier: MIT

import PropTypes from 'prop-types';
import classNames from 'classnames';
import style from './HudPad.module.scss';

function HudPad({
    tag,
    label,
    subLabel,
    title,
    active = false,
    disabled = false,
    isOffPad = false,
    accentTone = 'teal',
    learnMode = false,
    isBound = false,
    isLearning = false,
    onPress,
    onLearnClick
}) {
    const handleActivate = () => {
        if (learnMode) {
            onLearnClick?.();
        } else {
            onPress();
        }
    };

    return (
        <div
            className={classNames(style.padWrap, {
                [style.learnMode]: learnMode,
                [style.bound]: learnMode && isBound && !isLearning,
                [style.learning]: isLearning
            })}
            onClick={learnMode ? () => onLearnClick?.() : undefined}
            title={
                learnMode
                    ? (isBound ? 'Click to unlearn pad/key binding' : 'Click then hit a pad, key, or CC to bind')
                    : (title || label)
            }
        >
            {learnMode && (
                <div
                    className={classNames(style.topTag, {
                        [style.topTagBound]: isBound && !isLearning,
                        [style.topTagArmed]: isLearning
                    })}
                >
                    {tag}
                </div>
            )}

            <div className={style.padSlot}>
                <button
                    type="button"
                    aria-pressed={active}
                    disabled={disabled}
                    className={classNames(style.padCap, {
                        [style.padCapActive]: active && !isOffPad && accentTone === 'teal',
                        [style.padCapCoralActive]: active && !isOffPad && accentTone === 'coral',
                        [style.padCapOffActive]: active && isOffPad
                    })}
                    onClick={(e) => {
                        e.stopPropagation();
                        handleActivate();
                    }}
                >
                    <span className={style.padLed} />
                </button>
            </div>

            <div className={style.label}>{label}</div>
            <div className={style.valueReadout}>{subLabel}</div>
        </div>
    );
}

HudPad.propTypes = {
    tag: PropTypes.string.isRequired,
    label: PropTypes.string.isRequired,
    subLabel: PropTypes.string,
    title: PropTypes.string,
    active: PropTypes.bool,
    isOffPad: PropTypes.bool,
    accentTone: PropTypes.oneOf(['teal', 'coral']),
    learnMode: PropTypes.bool,
    isBound: PropTypes.bool,
    isLearning: PropTypes.bool,
    onPress: PropTypes.func.isRequired,
    onLearnClick: PropTypes.func
};

export default HudPad;