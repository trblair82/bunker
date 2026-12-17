// SPDX-License-Identifier: MIT

import { useContext } from 'react';
import PropTypes from 'prop-types';
import Button from '@bastl-react/components/Button';
import Knob from '@bastl-react/components/Knob';
import { StudioContext } from '../../StudioContext';
import { defaultKnobMap, knobTargets } from '../../data/synthEngines';

// Physical Citadel 7-pot vertical Eurorack layout:
// Left column (top -> bottom):  POT 1, POT 2, POT 3
// Center (dead center):         POT 4
// Right column (top -> bottom): POT 5, POT 6, POT 7
const LEFT_COL_POTS = [
    { pot: 'POT 1', sub: 'Top-Left', size: 'large', normalSlot: 0, shiftFixed: 'Input Gain (Bastl Base)' },
    { pot: 'POT 2', sub: 'Mid-Left', size: 'large', normalSlot: 1, shiftSlot: 5 },
    { pot: 'POT 3', sub: 'Bot-Left', size: 'large', normalFixed: 'LFO Mod (Bastl Base)', shiftFixed: 'Rhythm (Bastl Base)' }
];

const CENTER_POT = { pot: 'POT 4', sub: 'Center', size: 'large', normalSlot: 2, shiftSlot: 6 };

const RIGHT_COL_POTS = [
    { pot: 'POT 5', sub: 'Top-Right', size: 'large', normalSlot: 3, shiftFixed: 'Output Volume (Bastl Base)' },
    { pot: 'POT 6', sub: 'Mid-Right', size: 'large', normalSlot: 4, shiftSlot: 7 },
    { pot: 'POT 7', sub: 'Bot-Right', size: 'large', normalFixed: 'LFO (Bastl Base)', shiftFixed: 'Tempo (Bastl Base)' }
];

const GROUPS = ['Synth & Mod', 'Engine Deep', 'Filters', 'FX', 'None'];

function DualSlotSelect({ layer, slotIdx, fixedLabel, value, onChange }) {
    const isFixed = slotIdx === undefined;
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', width: '100%' }}>
            <span
                style={{
                    fontSize: '0.7em',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    opacity: isFixed ? 0.55 : 0.85,
                    fontWeight: 700,
                    color: layer === 'SHIFT +' ? '#f59e0b' : '#e4e4e7'
                }}
            >
                {layer}
            </span>
            {isFixed ? (
                <select
                    aria-label={`${layer} fixed`}
                    disabled
                    value={fixedLabel}
                    style={{
                        width: '100%',
                        padding: '5px 7px',
                        borderRadius: '6px',
                        border: '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(255,255,255,0.04)',
                        color: 'rgba(255,255,255,0.5)',
                        fontSize: '0.8em',
                        cursor: 'not-allowed'
                    }}
                >
                    <option value={fixedLabel}>{fixedLabel}</option>
                </select>
            ) : (
                <select
                    aria-label={`${layer} target`}
                    value={value}
                    onChange={(e) => onChange(slotIdx, Number(e.target.value))}
                    style={{
                        width: '100%',
                        padding: '5px 7px',
                        borderRadius: '6px',
                        border: '1px solid rgba(255,255,255,0.22)',
                        background: '#141417',
                        color: '#f4f4f5',
                        fontSize: '0.8em'
                    }}
                >
                    {GROUPS.map((group) => (
                        <optgroup
                            key={group}
                            label={group}
                        >
                            {knobTargets
                                .filter((t) => t.group === group)
                                .map((t) => (
                                    <option
                                        key={t.id}
                                        value={t.id}
                                    >
                                        {t.label}
                                    </option>
                                ))}
                        </optgroup>
                    ))}
                </select>
            )}
        </div>
    );
}

DualSlotSelect.propTypes = {
    layer: PropTypes.string.isRequired,
    slotIdx: PropTypes.number,
    fixedLabel: PropTypes.string,
    value: PropTypes.number,
    onChange: PropTypes.func.isRequired
};

function PotUnit({ config, knobMap, onChange }) {
    const isSmall = config.size === 'small';
    const isFullyFixed = config.normalSlot === undefined && config.shiftSlot === undefined;
    const knobScale = isSmall ? '3.3em' : '4.4em';
    const rotation = config.normalSlot !== undefined ? -45 : 0;

    return (
        <div
            style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.6em',
                padding: '0.85em 0.7em',
                borderRadius: '10px',
                background: isFullyFixed ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.42)',
                border: isFullyFixed ? '1px solid rgba(255,255,255,0.08)' : '1px solid rgba(255,255,255,0.16)'
            }}
        >
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                <strong style={{ fontSize: '0.9em', letterSpacing: '0.06em' }}>{config.pot}</strong>
                <span style={{ fontSize: '0.7em', opacity: 0.55 }}>{config.sub}</span>
            </div>

            <div
                style={{
                    width: knobScale,
                    height: knobScale,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: '50%',
                    padding: '4px',
                    background: 'radial-gradient(circle at 30% 30%, rgba(255,255,255,0.12), rgba(0,0,0,0.6))',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.6), inset 0 1px 1px rgba(255,255,255,0.15)'
                }}
            >
                <div style={{ color: isFullyFixed ? '#27272a' : '#18181b', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Knob rotation={rotation} />
                </div>
            </div>

            <DualSlotSelect
                layer="NORMAL"
                slotIdx={config.normalSlot}
                fixedLabel={config.normalFixed}
                value={config.normalSlot !== undefined ? knobMap[config.normalSlot] : undefined}
                onChange={onChange}
            />

            <DualSlotSelect
                layer="SHIFT +"
                slotIdx={config.shiftSlot}
                fixedLabel={config.shiftFixed}
                value={config.shiftSlot !== undefined ? knobMap[config.shiftSlot] : undefined}
                onChange={onChange}
            />
        </div>
    );
}

PotUnit.propTypes = {
    config: PropTypes.shape({
        pot: PropTypes.string.isRequired,
        sub: PropTypes.string.isRequired,
        size: PropTypes.string.isRequired,
        normalSlot: PropTypes.number,
        shiftSlot: PropTypes.number,
        normalFixed: PropTypes.string,
        shiftFixed: PropTypes.string
    }).isRequired,
    knobMap: PropTypes.arrayOf(PropTypes.number).isRequired,
    onChange: PropTypes.func.isRequired
};

function PanelMapTab() {
    const { synthConfig, setSynthConfig } = useContext(StudioContext);
    const knobMap = Array.isArray(synthConfig?.knobMap) && synthConfig.knobMap.length === 8
        ? synthConfig.knobMap
        : defaultKnobMap;

    const handleChange = (slotIdx, targetId) => {
        const nextMap = [...knobMap];
        nextMap[slotIdx] = targetId;
        setSynthConfig((prev) => ({
            ...prev,
            knobMap: nextMap
        }));
    };

    const handleReset = () => {
        setSynthConfig((prev) => ({
            ...prev,
            knobMap: [...defaultKnobMap]
        }));
    };

    return (
        <div style={{ maxWidth: '980px', display: 'flex', flexDirection: 'column', gap: '1em' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75em' }}>
                <div>
                    <h3 style={{ margin: 0 }}>Citadel 7-Pot Panel Mapper</h3>
                    <span style={{ opacity: 0.72, fontSize: '0.86em' }}>
                        Matches the physical Citadel 7-pot faceplate (POT 1–3 left, POT 4 center, POT 5–7 right). Baked into firmware on Build.
                    </span>
                </div>
                <Button
                    label="Reset Defaults"
                    onClick={handleReset}
                />
            </div>

            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '1.1em',
                    padding: '1.25em',
                    borderRadius: '14px',
                    background: 'linear-gradient(180deg, #222227 0%, #16161a 100%)',
                    border: '2px solid rgba(255,255,255,0.16)',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.45)'
                }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75em', letterSpacing: '0.12em', opacity: 0.55, textTransform: 'uppercase' }}>
                    <span>● CITADEL EURORACK PANEL (16HP)</span>
                    <span>CUSTOM SYNTH ●</span>
                </div>

                {/* 3-Column Citadel Layout: POT 1-3 Left | POT 4 Center | POT 5-7 Right */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(3, minmax(210px, 1fr))',
                        gap: '1.1em',
                        alignItems: 'center'
                    }}
                >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1em' }}>
                        {LEFT_COL_POTS.map((p) => (
                            <PotUnit
                                key={p.pot}
                                config={p}
                                knobMap={knobMap}
                                onChange={handleChange}
                            />
                        ))}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                        <PotUnit
                            config={CENTER_POT}
                            knobMap={knobMap}
                            onChange={handleChange}
                        />
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1em' }}>
                        {RIGHT_COL_POTS.map((p) => (
                            <PotUnit
                                key={p.pot}
                                config={p}
                                knobMap={knobMap}
                                onChange={handleChange}
                            />
                        ))}
                    </div>
                </div>
            </div>

            <div style={{ fontSize: '0.82em', opacity: 0.72 }}>
                <strong>MODE layer (fixed):</strong> POT 1 = Scale, POT 2 = Root Note, POT 3 = Fine Tune, POT 4 = Mode Mod, POT 7 = Swing.
            </div>
        </div>
    );
}

export default PanelMapTab;
