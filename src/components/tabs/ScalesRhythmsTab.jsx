// SPDX-License-Identifier: MIT

import { useContext, useState } from 'react';
import classNames from 'classnames';
import Button from '@bastl-react/components/Button';
import Selector from '@bastl-react/components/Selector';
import RhythmsEditor from '@bastl-react/components/RhythmsEditor';
import ScalesEditor from '@bastl-react/components/ScalesEditor';
import { StudioContext } from '../../StudioContext';
import { fxWizardRhythms } from '../../data/rhythms';
import { apc64Scales } from '../../data/effects';
import { sequencerLengths } from '@bastl-react/data/sequencer';
import { sharedScales } from '@bastl-react/data/scales';
import { PanelScrew, ScalesRhythmsHeaderLogo } from '../FxLogos';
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
            <div className={classNames(styles.firmwareBanner, styles.firmwareBannerArtificer)}>
                {renderCornerScrews()}
                <ScalesRhythmsHeaderLogo />
            </div>
            <div className={styles.grid}>
                <section className={styles.card}>
                    {renderCornerScrews()}
                    <div className={styles.cardHeader}>
                    <h3 className={styles.cardTitle}>Rhythms &amp; Sequencer</h3>
                </div>
                <p className={styles.cardDesc}>
                    Shared across FX Wizard, Wave Bard, and Custom Synth.
                </p>
                <div className={styles.pillGroup}>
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
            </section>

            <section className={styles.card}>
                {renderCornerScrews()}
                <div className={styles.cardHeader}>
                    <h3 className={styles.cardTitle}>MIDI Scale Bank (CC 36)</h3>
                </div>
                <div className={styles.row}>
                    <span className={styles.rowLabel}>Bank Size</span>
                    <div className={styles.pillGroup}>
                        {[9, 12, 16, 24].map((n) => (
                            <button
                                key={n}
                                type="button"
                                onClick={() => setMidiScaleCount(n)}
                                className={`${styles.pillBtn} ${midiScaleCount === n ? styles.pillBtnActive : ''}`}
                            >
                                {n} Scales{n === 9 ? ' (APC64)' : ''}
                            </button>
                        ))}
                    </div>
                </div>
                <p className={styles.cardDesc}>
                    Sweeping CC 36 across 0–127 maps evenly onto these {midiScaleCount} scales:
                </p>
                <ol className={styles.scaleList}>
                    {scales.slice(0, midiScaleCount).map((s, i, arr) => {
                        const ccMin = Math.ceil((i * 128) / arr.length);
                        const ccMax = Math.ceil(((i + 1) * 128) / arr.length) - 1;
                        return (
                            <li key={s.id || i} className={styles.scaleItem}>
                                <span className={styles.scaleName}>{s.name}</span>
                                <span className={styles.scaleRange}>CC {ccMin}–{ccMax}</span>
                                {midi?.isConnected && (
                                    <button
                                        type="button"
                                        className={`${styles.pillBtn} ${previewedScaleIdx === i ? styles.pillBtnActive : ''}`}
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
            </section>
            </div>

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
