// SPDX-License-Identifier: MIT

import { useContext } from 'react';
import PropTypes from 'prop-types';
import Select from '@bastl-react/components/Select';
import Button from '@bastl-react/components/Button';
import { StudioContext } from '../../StudioContext';
import { cvScales, defaultSlots, effects, noteNames, apc64Scales } from '../../data/effects';
import { defaultSynthConfig, fxRoutingOptions, maxSynthSlots, synthEngines, synthFxOptions } from '../../data/synthEngines';

const rowStyle = { display: 'flex', alignItems: 'center', gap: '0.6em', margin: '0.35em 0' };
const labelStyle = { minWidth: '7.5em' };

function CvOutQuantizerSection() {
    const { midi, quantizer, setQuantizer } = useContext(StudioContext);

    const updateQuantizer = (patch) => {
        const next = { ...quantizer, ...patch };
        setQuantizer(next);
        if (midi?.isConnected) {
            if ('enabled' in patch) {
                midi.sendCC(35, next.enabled ? 127 : 0);
            }
            if ('mode' in patch) {
                midi.sendCC(38, next.mode === 1 ? 127 : 0);
            }
            if ('root' in patch) {
                midi.sendCC(37, next.root % 12);
            }
            if ('steps' in patch) {
                midi.sendCC(39, Math.max(0, Math.min(127, Math.round((next.steps - 100) / 4))));
            }
            if ('scaleMask' in patch) {
                const idx = apc64Scales.findIndex((s) => s.mask === next.scaleMask);
                if (idx >= 0) {
                    midi.sendCC(36, Math.ceil((idx * 128) / 9));
                }
            }
        }
    };
    const scaleKnown = cvScales.some((s) => s.mask === quantizer.scaleMask);

    return (
        <>
            <h3 style={{ marginTop: '1.5em' }}>CV out quantizer</h3>
            <p style={{ opacity: 0.7, marginTop: 0 }}>
                Quantizes the pattern generator CV output (Citadel / Kastle 2). Also controllable via MIDI CC 35–39.
            </p>
            <div style={rowStyle}>
                <span style={labelStyle}>Enabled</span>
                <input
                    type="checkbox"
                    checked={quantizer.enabled}
                    onChange={(e) => updateQuantizer({ enabled: e.target.checked })}
                />
            </div>
            <div style={rowStyle}>
                <span style={labelStyle}>Mode</span>
                <Select
                    id="quantizer-mode"
                    value={quantizer.mode}
                    onChange={(v) => updateQuantizer({ mode: Number(v) })}
                    options={[
                        { value: 0, label: 'Snap (nearest scale note)' },
                        { value: 1, label: 'Degree (level N = Nth scale note)' }
                    ]}
                />
            </div>
            <div style={rowStyle}>
                <span style={labelStyle}>Scale</span>
                <Select
                    id="quantizer-scale"
                    value={scaleKnown ? quantizer.scaleMask : -1}
                    onChange={(v) => Number(v) >= 0 && updateQuantizer({ scaleMask: Number(v) })}
                    options={[
                        ...(scaleKnown ? [] : [{ value: -1, label: 'Custom' }]),
                        ...cvScales.map((s) => ({ value: s.mask, label: s.name }))
                    ]}
                />
            </div>
            <div style={rowStyle}>
                <span style={labelStyle}>Root</span>
                <Select
                    id="quantizer-root"
                    value={quantizer.root}
                    onChange={(v) => updateQuantizer({ root: Number(v) })}
                    options={noteNames.map((n, i) => ({ value: i, label: n }))}
                />
            </div>
            <div style={rowStyle}>
                <span style={labelStyle}>Steps / octave</span>
                <input
                    type="number"
                    min={24}
                    max={1023}
                    value={quantizer.steps}
                    onChange={(e) => {
                        const n = Math.max(24, Math.min(1023, Number(e.target.value) || 220));
                        updateQuantizer({ steps: n });
                    }}
                />
            </div>
        </>
    );
}

function FxWizardMain() {
    const { slots, setSlots } = useContext(StudioContext);

    const updateSlot = (i, patch) => setSlots(slots.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));

    return (
        <div>
            <h3>Mode knob slots</h3>
            <p style={{ opacity: 0.7, marginTop: 0 }}>
                Assign any compiled FX Wizard effect to each of the 9 mode positions. LED color is optional.
            </p>
            {slots.map((slot, i) => {
                const effect = effects[slot.effect];
                return (
                    <div
                        key={i}
                        style={rowStyle}
                    >
                        <span style={labelStyle}>Slot {i + 1}</span>
                        <Select
                            id={`slot-${i}`}
                            value={slot.effect}
                            onChange={(v) => updateSlot(i, { effect: Number(v) })}
                            options={effects.map((e) => ({ value: e.index, label: e.name }))}
                        />
                        <input
                            type="color"
                            title="LED color"
                            value={slot.color || effect.color}
                            onChange={(e) => updateSlot(i, { color: e.target.value })}
                        />
                        <Button
                            label="Default color"
                            onClick={() => updateSlot(i, { color: null })}
                        />
                    </div>
                );
            })}
            <div style={{ marginTop: '0.75em' }}>
                <Button
                    label="Reset slots"
                    onClick={() => setSlots(defaultSlots)}
                />
            </div>

            <CvOutQuantizerSection />
        </div>
    );
}

function PlaceholderMain({ title, details }) {
    return (
        <div style={{ padding: '1.5em', border: '1px dashed #555', borderRadius: '6px' }}>
            <h3 style={{ marginTop: 0 }}>{title}</h3>
            <p style={{ opacity: 0.75, marginBottom: 0 }}>{details}</p>
        </div>
    );
}

PlaceholderMain.propTypes = {
    title: PropTypes.string.isRequired,
    details: PropTypes.string.isRequired
};

function CustomSynthMain() {
    const { midi, synthConfig, setSynthConfig } = useContext(StudioContext);
    const cfg = synthConfig || defaultSynthConfig;
    const activeCount = Math.max(2, Math.min(maxSynthSlots, cfg.slotCount || 2));

    const updateCfg = (patch) => setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), ...patch }));
    const updateSlot = (idx, patch) => {
        setSynthConfig((prev) => {
            const base = prev || defaultSynthConfig;
            const next = [...base.slots];
            next[idx] = { ...next[idx], ...patch };
            return { ...base, slots: next };
        });
    };

    const rowStyle = {
        display: 'flex',
        alignItems: 'center',
        gap: '0.75em',
        padding: '0.35em 0'
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5em' }}>
                <h3 style={{ margin: 0 }}>Synth Engine Slots</h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75em' }}>
                    <label htmlFor="synth-slot-count" style={{ fontSize: '0.9em', opacity: 0.85 }}>
                        Active Slots:
                    </label>
                    <Select
                        id="synth-slot-count"
                        value={activeCount}
                        onChange={(v) => updateCfg({ slotCount: Number(v) })}
                        options={Array.from({ length: maxSynthSlots - 1 }, (_, i) => {
                            const n = i + 2;
                            return { value: n, label: `${n} Slots` };
                        })}
                    />
                    <Button label="RESET" onClick={() => setSynthConfig(defaultSynthConfig)} />
                </div>
            </div>
            <p style={{ opacity: 0.75, fontSize: '0.9em', marginTop: 0 }}>
                Assign swappable synth engines to the {activeCount} active hardware MODE positions, then choose 2 post-synth FX slots.
            </p>
            <div>
                {cfg.slots.slice(0, activeCount).map((slot, idx) => {
                    const eng = synthEngines.find((e) => e.index === slot.engine) || synthEngines[0];
                    const effectiveColor = slot.color || eng.color;
                    return (
                        <div key={idx} style={rowStyle}>
                            <span style={{ minWidth: '58px', fontFamily: 'monospace', opacity: 0.75 }}>
                                Slot {idx + 1}
                            </span>
                            <Select
                                id={`synth-slot-eng-${idx}`}
                                value={slot.engine}
                                onChange={(val) => updateSlot(idx, { engine: Number(val) })}
                                options={synthEngines.map((e) => ({ value: e.index, label: e.name }))}
                            />
                            <input
                                type="color"
                                value={effectiveColor}
                                title="LED color for this slot"
                                onChange={(e) => updateSlot(idx, { color: e.target.value })}
                            />
                            {slot.color && (
                                <button
                                    type="button"
                                    onClick={() => updateSlot(idx, { color: null })}
                                    style={{ fontSize: '0.8em', opacity: 0.7, cursor: 'pointer' }}
                                >
                                    default
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            <h3 style={{ marginTop: '1.4em', marginBottom: '0.4em' }}>Post-Synth FX Chain (2 Slots)</h3>
            <p style={{ opacity: 0.75, fontSize: '0.9em', marginTop: 0 }}>
                Audio flows Synth → VCA → Post-Filter → FX Slot 1 → FX Slot 2 (controlled by Shift + FX pot). Gloomclock and Tape Delay cannot be paired together due to RP2040 RAM.
            </p>
            {(() => {
                const isGlobalPairAllowed = (a, b) =>
                    !(a !== 0 && a === b) &&
                    !((a === 2 && b === 4) || (a === 4 && b === 2));
                const cur1 = (cfg.fx1 ?? 4) === 1 ? 4 : (cfg.fx1 ?? 4);
                const cur2 = (cfg.fx2 ?? 3) === 1 ? 0 : (cfg.fx2 ?? 3);
                const fx1Options = synthFxOptions.filter((f) => isGlobalPairAllowed(f.index, cur2));
                const fx2Options = synthFxOptions.filter((f) => isGlobalPairAllowed(cur1, f.index));
                return (
                    <>
                        <div style={rowStyle}>
                            <span style={{ minWidth: '90px' }}>FX Slot 1</span>
                            <Select
                                id="synth-fx-1"
                                value={cur1}
                                onChange={(val) => {
                                    const next1 = Number(val);
                                    const patch = { fx1: next1 };
                                    if (!isGlobalPairAllowed(next1, cur2)) {
                                        patch.fx2 = 0;
                                    }
                                    updateCfg(patch);
                                }}
                                options={fx1Options.map((f) => ({ value: f.index, label: f.name }))}
                            />
                        </div>
                        <div style={rowStyle}>
                            <span style={{ minWidth: '90px' }}>FX Slot 2</span>
                            <Select
                                id="synth-fx-2"
                                value={cur2}
                                onChange={(val) => {
                                    const next2 = Number(val);
                                    const patch = { fx2: next2 };
                                    if (!isGlobalPairAllowed(cur1, next2)) {
                                        patch.fx1 = 0;
                                    }
                                    updateCfg(patch);
                                }}
                                options={fx2Options.map((f) => ({ value: f.index, label: f.name }))}
                            />
                        </div>
                    </>
                );
            })()}
            <div style={rowStyle}>
                <span style={{ minWidth: '90px' }}>Routing</span>
                <Select
                    id="synth-fx-routing"
                    value={cfg.fxRouting ?? 0}
                    onChange={(val) => {
                        const r = Number(val);
                        updateCfg({ fxRouting: r });
                        if (midi?.isConnected) midi.sendCC(73, r);
                    }}
                    options={fxRoutingOptions}
                />
                <span style={{ opacity: 0.65, fontSize: '0.82em' }}>(MIDI CC 73)</span>
            </div>

            <h3 style={{ marginTop: '1.4em', marginBottom: '0.4em' }}>Granular Cloud FX Override (2 Slots)</h3>
            <p style={{ opacity: 0.75, fontSize: '0.9em', marginTop: 0 }}>
                Granular Cloud uses its own FX pair: Tape Delay, Dark Reverb, or June 60 Chorus can pair together; Gloomclock pairs only with Thru or June 60 Chorus.
            </p>
            {(() => {
                const isGranularPairAllowed = (a, b) =>
                    !(a !== 0 && a === b) &&
                    !((a === 2 && b !== 0 && b !== 5) || (b === 2 && a !== 0 && a !== 5));
                const gFx1 = (cfg.granularFx1 ?? 4) === 1 ? 4 : (cfg.granularFx1 ?? 4);
                const gFx2 = (cfg.granularFx2 ?? 3) === 1 ? 0 : (cfg.granularFx2 ?? 3);
                const gFx1Options = synthFxOptions.filter((f) => isGranularPairAllowed(f.index, gFx2));
                const gFx2Options = synthFxOptions.filter((f) => isGranularPairAllowed(gFx1, f.index));
                return (
                    <>
                        <div style={rowStyle}>
                            <span style={{ minWidth: '90px' }}>Granular FX 1</span>
                            <Select
                                id="granular-fx-1"
                                value={gFx1}
                                onChange={(val) => {
                                    const next1 = Number(val);
                                    const patch = { granularFx1: next1 };
                                    if (!isGranularPairAllowed(next1, gFx2)) {
                                        patch.granularFx2 = 0;
                                    }
                                    updateCfg(patch);
                                }}
                                options={gFx1Options.map((f) => ({ value: f.index, label: f.name }))}
                            />
                        </div>
                        <div style={rowStyle}>
                            <span style={{ minWidth: '90px' }}>Granular FX 2</span>
                            <Select
                                id="granular-fx-2"
                                value={gFx2}
                                onChange={(val) => {
                                    const next2 = Number(val);
                                    const patch = { granularFx2: next2 };
                                    if (!isGranularPairAllowed(gFx1, next2)) {
                                        patch.granularFx1 = 0;
                                    }
                                    updateCfg(patch);
                                }}
                                options={gFx2Options.map((f) => ({ value: f.index, label: f.name }))}
                            />
                        </div>
                    </>
                );
            })()}

            <CvOutQuantizerSection />
        </div>
    );
}

function MainTab() {
    const { firmwareTarget } = useContext(StudioContext);

    if (firmwareTarget === 'fx-wizard') {
        return <FxWizardMain />;
    }
    if (firmwareTarget === 'wave-bard') {
        return (
            <PlaceholderMain
                title="Wave Bard — Sample Banks & Recorder (Coming Soon)"
                details="This tab will hold the 8x32 sample bank organizer, WebAudio microphone/line recorder, waveform trim/normalize editor, and k2wb UF2 packer. Scales & Rhythms are already active in the next tab."
            />
        );
    }
    return <CustomSynthMain />;
}

export default MainTab;
