// SPDX-License-Identifier: MIT

import { useContext } from 'react';
import PropTypes from 'prop-types';
import Select from '@bastl-react/components/Select';
import Button from '@bastl-react/components/Button';
import classNames from 'classnames';
import { StudioContext } from '../../StudioContext';
import { cvScales, defaultSlots, effects, noteNames, apc64Scales } from '../../data/effects';
import { defaultSynthConfig, fxRoutingOptions, maxSynthSlots, synthEngines, synthFxOptions } from '../../data/synthEngines';
import { ArtificerHeaderLogo, FxMageHeaderLogo, PanelScrew } from '../FxLogos';
import styles from './StudioTabs.module.scss';

function renderCornerScrews() {
    return (
        <>
            <PanelScrew theme="steel" className={classNames(styles.panelScrew, styles.screwTl)} />
            <PanelScrew theme="steel" className={classNames(styles.panelScrew, styles.screwTr)} />
            <PanelScrew theme="steel" className={classNames(styles.panelScrew, styles.screwBl)} />
            <PanelScrew theme="steel" className={classNames(styles.panelScrew, styles.screwBr)} />
        </>
    );
}

function LedColorPicker({ color, onChange, title }) {
    return (
        <label className={styles.ledPickerLabel} title={title}>
            <span
                className={styles.ledJewel}
                style={{
                    background: `radial-gradient(circle at 32% 28%, #ffffff 0%, ${color} 42%, color-mix(in srgb, ${color} 45%, #05070b) 100%)`,
                    boxShadow: `0 0 10px ${color}, inset 0 -2px 3px rgba(0, 0, 0, 0.55)`
                }}
            />
            <input
                className={styles.ledInputHidden}
                type="color"
                value={color}
                onChange={(e) => onChange(e.target.value)}
            />
        </label>
    );
}

LedColorPicker.propTypes = {
    color: PropTypes.string.isRequired,
    onChange: PropTypes.func.isRequired,
    title: PropTypes.string
};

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
        <section className={styles.card}>
            {renderCornerScrews()}
            <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>CV Out Quantizer</h3>
            </div>
            <p className={styles.cardDesc}>
                Quantizes the pattern generator CV output (Citadel / Kastle 2). Also controllable via MIDI CC 35–39.
            </p>
            <div className={styles.row}>
                <span className={styles.rowLabel}>Enabled</span>
                <input
                    className={styles.checkbox}
                    type="checkbox"
                    checked={quantizer.enabled}
                    onChange={(e) => updateQuantizer({ enabled: e.target.checked })}
                />
            </div>
            <div className={styles.row}>
                <span className={styles.rowLabel}>Mode</span>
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
            <div className={styles.row}>
                <span className={styles.rowLabel}>Scale</span>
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
            <div className={styles.row}>
                <span className={styles.rowLabel}>Root</span>
                <Select
                    id="quantizer-root"
                    value={quantizer.root}
                    onChange={(v) => updateQuantizer({ root: Number(v) })}
                    options={noteNames.map((n, i) => ({ value: i, label: n }))}
                />
            </div>
            <div className={styles.row}>
                <span className={styles.rowLabel}>Steps / octave</span>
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
        </section>
    );
}

function FxWizardMain() {
    const { slots, setSlots } = useContext(StudioContext);

    const updateSlot = (i, patch) => setSlots(slots.map((s, idx) => (idx === i ? { ...s, ...patch } : s)));

    return (
        <div>
            <div className={classNames(styles.firmwareBanner, styles.firmwareBannerFxMage)}>
                {renderCornerScrews()}
                <FxMageHeaderLogo />
            </div>
            <div className={styles.grid}>
                <section className={styles.card}>
                    {renderCornerScrews()}
                    <div className={styles.cardHeader}>
                        <h3 className={styles.cardTitle}>Mode Knob Slots</h3>
                        <Button
                            label="Reset Slots"
                            onClick={() => setSlots(defaultSlots)}
                        />
                    </div>
                    <p className={styles.cardDesc}>
                        Assign any compiled FX Mage effect to each of the 9 mode positions. LED color is optional.
                    </p>
                {slots.map((slot, i) => {
                    const effect = effects[slot.effect];
                    return (
                        <div key={i} className={styles.row}>
                            <span className={styles.slotBadge}>Slot {i + 1}</span>
                            <Select
                                id={`slot-${i}`}
                                value={slot.effect}
                                onChange={(v) => updateSlot(i, { effect: Number(v) })}
                                options={effects.map((e) => ({ value: e.index, label: e.name }))}
                            />
                            <LedColorPicker
                                title="LED color"
                                color={slot.color || effect.color}
                                onChange={(val) => updateSlot(i, { color: val })}
                            />
                            {slot.color && (
                                <button
                                    type="button"
                                    className={styles.ghostBtn}
                                    onClick={() => updateSlot(i, { color: null })}
                                >
                                    Default
                                </button>
                            )}
                        </div>
                    );
                })}
            </section>

            <CvOutQuantizerSection />
            </div>
        </div>
    );
}

function PlaceholderMain({ title, details }) {
    return (
        <section className={styles.card}>
            {renderCornerScrews()}
            <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>{title}</h3>
            </div>
            <p className={styles.cardDesc}>{details}</p>
        </section>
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

    return (
        <div>
            <div className={classNames(styles.firmwareBanner, styles.firmwareBannerArtificer)}>
                {renderCornerScrews()}
                <ArtificerHeaderLogo />
            </div>
            <div className={styles.grid}>
                <div className={styles.stack}>
                <section className={styles.card}>
                    {renderCornerScrews()}
                    <div className={styles.cardHeader}>
                        <h3 className={styles.cardTitle}>Synth Engine Slots</h3>
                    <div className={styles.headerControls}>
                        <label htmlFor="synth-slot-count" className={styles.hint}>
                            Active Slots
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
                        <Button label="Reset" onClick={() => setSynthConfig(defaultSynthConfig)} />
                    </div>
                </div>
                <p className={styles.cardDesc}>
                    Assign swappable synth engines to the {activeCount} active hardware MODE positions, then choose 2 post-synth FX slots.
                </p>
                <div>
                    {cfg.slots.slice(0, activeCount).map((slot, idx) => {
                        const eng = synthEngines.find((e) => e.index === slot.engine) || synthEngines[0];
                        const effectiveColor = slot.color || eng.color;
                        return (
                            <div key={idx} className={styles.row}>
                                <span className={styles.slotBadge}>
                                    Slot {idx + 1}
                                </span>
                                <Select
                                    id={`synth-slot-eng-${idx}`}
                                    value={slot.engine}
                                    onChange={(val) => updateSlot(idx, { engine: Number(val) })}
                                    options={synthEngines.map((e) => ({ value: e.index, label: e.name }))}
                                />
                                <LedColorPicker
                                    color={effectiveColor}
                                    title="LED color for this slot"
                                    onChange={(val) => updateSlot(idx, { color: val })}
                                />
                                {slot.color && (
                                    <button
                                        type="button"
                                        className={styles.ghostBtn}
                                        onClick={() => updateSlot(idx, { color: null })}
                                    >
                                        Default
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
                </section>

                <CvOutQuantizerSection />
            </div>

            <div className={styles.stack}>
                <section className={styles.card}>
                    {renderCornerScrews()}
                    <div className={styles.cardHeader}>
                        <h3 className={styles.cardTitle}>Post-Synth FX Chain (2 Slots)</h3>
                    </div>
                    <p className={styles.cardDesc}>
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
                                <div className={styles.row}>
                                    <span className={styles.rowLabel}>FX Slot 1</span>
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
                                <div className={styles.row}>
                                    <span className={styles.rowLabel}>FX Slot 2</span>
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
                    <div className={styles.row}>
                        <span className={styles.rowLabel}>Routing</span>
                        <Select
                            id="synth-fx-routing"
                            value={(cfg.fxRouting ?? 0) === 1 ? 1 : 0}
                            onChange={(val) => {
                                const r = Number(val);
                                updateCfg({ fxRouting: r });
                                if (midi?.isConnected) midi.sendCC(73, r);
                            }}
                            options={fxRoutingOptions}
                        />
                        <span className={styles.hint}>MIDI CC 73</span>
                    </div>
                </section>

                <section className={styles.card}>
                    {renderCornerScrews()}
                    <div className={styles.cardHeader}>
                        <h3 className={styles.cardTitle}>Granular Cloud FX Override (2 Slots)</h3>
                    </div>
                    <p className={styles.cardDesc}>
                        Granular Cloud uses its own FX pair: Tape Delay, Voidverb, or June 60 Chorus can pair together; Gloomclock must run alone (with Thru in the other slot).
                    </p>
                    {(() => {
                        const isGranularPairAllowed = (a, b) =>
                            !(a !== 0 && a === b) &&
                            !((a === 2 && b !== 0) || (b === 2 && a !== 0));
                        const gFx1 = (cfg.granularFx1 ?? 4) === 1 ? 4 : (cfg.granularFx1 ?? 4);
                        const gFx2 = (cfg.granularFx2 ?? 3) === 1 ? 0 : (cfg.granularFx2 ?? 3);
                        const gFx1Options = synthFxOptions.filter((f) => isGranularPairAllowed(f.index, gFx2));
                        const gFx2Options = synthFxOptions.filter((f) => isGranularPairAllowed(gFx1, f.index));
                        return (
                            <>
                                <div className={styles.row}>
                                    <span className={styles.rowLabel}>Granular FX 1</span>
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
                                <div className={styles.row}>
                                    <span className={styles.rowLabel}>Granular FX 2</span>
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
                </section>
            </div>
            </div>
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
