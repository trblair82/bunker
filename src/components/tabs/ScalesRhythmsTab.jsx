// SPDX-License-Identifier: MIT

import { useContext, useState } from 'react';
import Button from '@bastl-react/components/Button';
import Selector from '@bastl-react/components/Selector';
import RhythmsEditor from '@bastl-react/components/RhythmsEditor';
import ScalesEditor from '@bastl-react/components/ScalesEditor';
import { StudioContext } from '../../StudioContext';
import { fxWizardRhythms } from '../../data/rhythms';
import { apc64Scales } from '../../data/effects';
import { sequencerLengths } from '@bastl-react/data/sequencer';
import { sharedScales } from '@bastl-react/data/scales';

const defaultScales = apc64Scales.map((s, idx) => ({
    id: `scale-${idx}`,
    name: s.name,
    semitones: s.mask
}));

const libraryScales = [
    ...defaultScales,
    ...sharedScales.filter((s) => !defaultScales.some((d) => d.semitones === s.semitones))
];

function ScalesRhythmsTab() {
    const {
        midi,
        rhythms,
        setRhythms,
        sequencerLength,
        setSequencerLength,
        scales,
        setScales,
        midiScaleCount,
        setMidiScaleCount
    } = useContext(StudioContext);

    const [rhythmsOpen, setRhythmsOpen] = useState(false);
    const [scalesOpen, setScalesOpen] = useState(false);
    const [previewedScaleIdx, setPreviewedScaleIdx] = useState(null);

    return (
        <div>
            <h3>Rhythms & Sequencer</h3>
            <p style={{ opacity: 0.7, marginTop: 0 }}>
                Shared across FX Wizard, Wave Bard, and Custom Synth.
            </p>
            <div style={{ display: 'flex', gap: '0.75em', flexWrap: 'wrap', marginBottom: '1em' }}>
                <Button
                    id="rhythmEditor"
                    onClick={() => setRhythmsOpen(true)}
                    label={`Rhythms Editor (${rhythms.length})`}
                />
                <Button
                    id="scaleEditor"
                    onClick={() => setScalesOpen(true)}
                    label={`Scales Editor (${scales.length})`}
                />
            </div>

            <Selector
                grid
                id="sequencer-length-selector"
                label="Sequencer Length"
                onChange={(val) => setSequencerLength(val)}
                value={sequencerLength}
                options={sequencerLengths}
            />

            <h3 style={{ marginTop: '1.5em' }}>MIDI Scale Bank (CC 36)</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75em', flexWrap: 'wrap', marginBottom: '0.5em' }}>
                <span style={{ opacity: 0.7 }}>MIDI Scale Bank Size:</span>
                {[9, 12, 16, 24].map((n) => (
                    <button
                        key={n}
                        type="button"
                        onClick={() => setMidiScaleCount(n)}
                        style={{
                            cursor: 'pointer',
                            padding: '0.25em 0.7em',
                            borderRadius: '4px',
                            border: midiScaleCount === n ? '1px solid #4ade80' : '1px solid #666',
                            background: midiScaleCount === n ? '#22c55e' : 'transparent',
                            color: midiScaleCount === n ? '#09150d' : 'inherit',
                            fontWeight: midiScaleCount === n ? 700 : 400
                        }}
                    >
                        {n} Scales{n === 9 ? ' (APC64)' : ''}
                    </button>
                ))}
            </div>
            <p style={{ opacity: 0.7, marginTop: 0 }}>
                Sweeping CC 36 across 0–127 maps evenly onto these {midiScaleCount} scales:
            </p>
            <ol style={{ margin: '0.5em 0', paddingLeft: '1.5em', lineHeight: 1.6 }}>
                {scales.slice(0, midiScaleCount).map((s, i, arr) => {
                    const ccMin = Math.ceil((i * 128) / arr.length);
                    const ccMax = Math.ceil(((i + 1) * 128) / arr.length) - 1;
                    return (
                        <li key={s.id || i}>
                            <strong>{s.name}</strong>{' '}
                            <span style={{ opacity: 0.6 }}>(CC 36: {ccMin}–{ccMax})</span>
                            {midi?.isConnected && (
                                <button
                                    type="button"
                                    style={{
                                        marginLeft: '0.6em',
                                        fontSize: '0.8em',
                                        cursor: 'pointer',
                                        padding: '0.15em 0.55em',
                                        borderRadius: '4px',
                                        border: previewedScaleIdx === i ? '1px solid #4ade80' : '1px solid #666',
                                        background: previewedScaleIdx === i ? '#22c55e' : 'transparent',
                                        color: previewedScaleIdx === i ? '#09150d' : 'inherit',
                                        fontWeight: previewedScaleIdx === i ? 700 : 400
                                    }}
                                    onClick={() => {
                                        setPreviewedScaleIdx(i);
                                        midi.sendCC(35, 127);
                                        midi.sendCC(36, ccMin);
                                    }}
                                >
                                    {previewedScaleIdx === i ? 'Previewing' : 'Preview'}
                                </button>
                            )}
                        </li>
                    );
                })}
            </ol>

            <RhythmsEditor
                isOpen={rhythmsOpen}
                onCloseClick={() => setRhythmsOpen(false)}
                rhythms={rhythms}
                setRhythms={setRhythms}
                defaultRhythms={fxWizardRhythms}
                sequencerLength={sequencerLength}
            />

            <ScalesEditor
                isOpen={scalesOpen}
                onCloseClick={() => setScalesOpen(false)}
                scales={scales}
                setScales={setScales}
                defaultScales={defaultScales}
                availableScales={libraryScales}
            />
        </div>
    );
}

export default ScalesRhythmsTab;
