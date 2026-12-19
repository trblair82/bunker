// SPDX-License-Identifier: MIT

import { useContext, useEffect, useState } from 'react';
import classNames from 'classnames';
import log from 'loglevel';

import Button from '@bastl-react/components/Button';
import FilePickerButton from '@bastl-react/components/FilePickerButton';
import Select from '@bastl-react/components/Select';
import SimpleOverlay from '@bastl-react/components/SimpleOverlay';
import Dialog from '@bastl-react/components/Dialog';
import FirmwareGeneratedDialog from '@bastl-react/components/FirmwareGeneratedDialog';

import { UiContext } from '@bastl-react/UiContext';
import { StudioContext } from './StudioContext';
import { firmwareTargets } from './data/firmwareTargets';
import { synthFxOptions } from './data/synthEngines';
import useFileOperations from './hooks/useFileOperations';
import useFirmwareGeneration from './hooks/useFirmwareGeneration';
import useFirmwares from './hooks/useFirmwares';
import useStats from './hooks/useStats';
import { workfileExtension } from './utils/workFile';
import AudioScope from './components/AudioScope';
import { BunkerBrandHeader } from './components/FxLogos';

import style from './App.module.scss';

const SKIN_STORAGE_KEY = 'bunker-skin';
const QUICKSTART_HIDE_KEY = 'bunker-hide-quickstart-v1';
const MANUAL_URL = `${import.meta.env.BASE_URL}manual.html`;

const SKINS = [
    { value: 'ad-harmonics', label: 'AD Harmonics' },
    { value: 'neumorphic', label: 'Neumorphic Hardware' },
    { value: 'winamp', label: 'Winamp 2.x Classic' },
    { value: 'modern-dark', label: 'Modern Studio Dark' }
];

function App() {
    const [showFirmwareDialog, setShowFirmwareDialog] = useState(false);
    const [showFlashConfirm, setShowFlashConfirm] = useState(false);
    const [disableFirmwareDialog, setDisableFirmwareDialog] = useState(false);
    const [ledsAsleep, setLedsAsleep] = useState(false);
    const [hideHudTopBar, setHideHudTopBar] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);
    const [fbCategory, setFbCategory] = useState('Bug Report');
    const [fbEmail, setFbEmail] = useState('');
    const [fbMessage, setFbMessage] = useState('');
    const [fbStatus, setFbStatus] = useState('idle'); // idle | sending | sent | error
    const [fbError, setFbError] = useState('');
    const [showQuickStart, setShowQuickStart] = useState(() => {
        try {
            return localStorage.getItem(QUICKSTART_HIDE_KEY) !== '1';
        } catch {
            return true;
        }
    });
    const [dontShowQuickStart, setDontShowQuickStart] = useState(() => {
        try {
            return localStorage.getItem(QUICKSTART_HIDE_KEY) === '1';
        } catch {
            return false;
        }
    });

    const closeQuickStart = (persistPref = dontShowQuickStart) => {
        setShowQuickStart(false);
        try {
            if (persistPref) {
                localStorage.setItem(QUICKSTART_HIDE_KEY, '1');
            } else {
                localStorage.removeItem(QUICKSTART_HIDE_KEY);
            }
        } catch {
            // Ignore storage errors
        }
    };
    const [skin, setSkin] = useState(() => {
        try {
            return localStorage.getItem(SKIN_STORAGE_KEY) || 'ad-harmonics';
        } catch {
            return 'ad-harmonics';
        }
    });

    useEffect(() => {
        document.documentElement.setAttribute('data-skin', skin);
        try {
            localStorage.setItem(SKIN_STORAGE_KEY, skin);
        } catch {
            // Ignore storage errors
        }
    }, [skin]);

    const uiContext = useContext(UiContext);
    const studio = useContext(StudioContext);
    const fileOperations = useFileOperations();
    const { generateUf2Firmware, flashUf2Firmware } = useFirmwareGeneration();
    const { firmwares } = useFirmwares();
    const stats = useStats();

    const canMidi = Boolean(studio.midi?.supported);
    const canDirectFlash = typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';
    const canBuildAndFlash = canMidi && canDirectFlash;

    const currentTarget = firmwareTargets.find((t) => t.id === studio.firmwareTarget) || firmwareTargets[0];
    const visibleTabs = currentTarget.tabs.filter((t) => canMidi || t.id !== 'hud');
    const currentTab = visibleTabs.find((t) => t.id === studio.activeTab) || visibleTabs[0];
    const ActiveTabComponent = currentTab.Component;
    const isHud = currentTab.id === 'hud';
    const isStockTarget = studio.firmwareTarget === 'wave-bard' || studio.firmwareTarget === 'alchemist';

    useEffect(() => {
        if (!isHud && hideHudTopBar) {
            setHideHudTopBar(false);
        }
    }, [isHud, hideHudTopBar]);

    const activeFirmware = studio.firmware || firmwares.find((x) => x.default);
    const targetFw = firmwares.find((x) => x.target === studio.firmwareTarget) || activeFirmware;
    const rawRes = (studio.firmwareTarget === 'fx-wizard' || studio.firmwareTarget === 'custom-synth') ? targetFw?.resources : null;
    const fxPoolRam = studio.firmwareTarget === 'custom-synth'
        ? ((synthFxOptions.find((x) => x.index === studio.synthConfig?.fx1)?.ramBytes || 0) +
           (synthFxOptions.find((x) => x.index === studio.synthConfig?.fx2)?.ramBytes || 0))
        : rawRes?.ramPoolUsed;
    const res = rawRes ? { ...rawRes, ramPoolUsed: fxPoolRam } : null;

    const renderResourceBar = (label, used, total, title) => {
        const pct = Math.min(100, Math.round((used / total) * 1000) / 10);
        const color = pct >= 92 ? 'var(--accent-danger)' : pct >= 78 ? 'var(--accent-secondary)' : 'var(--accent-primary)';
        const kb = (b) => (b / 1024).toFixed(1);
        return (
            <div
                key={label}
                title={title}
                style={{ flex: 1, minWidth: '170px', display: 'flex', flexDirection: 'column', gap: '4px' }}
            >
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76em', color: 'var(--text-secondary)' }}>
                    <strong>{label}</strong>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-lcd)' }}>
                        {kb(used)} / {kb(total)} KB ({pct}%)
                    </span>
                </div>
                <div style={{ height: '7px', background: 'var(--bg-panel)', borderRadius: '999px', overflow: 'hidden', border: '1px solid var(--border-dark)' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: '999px', transition: 'width 0.2s ease' }} />
                </div>
            </div>
        );
    };

    const handleTargetChange = (nextId) => {
        studio.setFirmwareTarget(nextId);
        const nextTarget = firmwareTargets.find((t) => t.id === nextId);
        if (nextTarget && !nextTarget.tabs.some((t) => t.id === studio.activeTab)) {
            studio.setActiveTab(nextTarget.tabs[0].id);
        }
    };

    const handleGenerateFirmware = () => {
        if (studio.firmwareTarget !== 'fx-wizard' && studio.firmwareTarget !== 'custom-synth') {
            uiContext.setCustomMessage(`${currentTarget.label} UF2 generation will be wired in the next iteration.`);
            return;
        }
        const f = firmwares.find((x) => x.target === studio.firmwareTarget) || studio.firmware || firmwares.find((x) => x.default);
        if (!f) {
            log.error('Cannot find default firmware');
            uiContext.setErrorMessage('Base firmware list is still loading or failed to load (firmwares.json).');
            return;
        }
        uiContext.setLoadingMessage('Generating UF2 firmware...');
        generateUf2Firmware()
            .then((ok) => {
                if (ok !== false) {
                    studio.markBuildSaved();
                }
                if (!disableFirmwareDialog) {
                    setShowFirmwareDialog(true);
                }
            })
            .catch((err) => {
                log.error('Firmware generation failed:', err);
                uiContext.setErrorMessage(err?.message || 'Failed to generate UF2 firmware.');
            })
            .finally(() => {
                uiContext.setLoadingMessage('');
            });
    };

    const handleFlashFirmware = () => {
        setShowFlashConfirm(false);
        uiContext.setLoadingMessage('Building & rebooting Citadel into RPI-RP2... Select RPI-RP2 when prompted.');
        flashUf2Firmware()
            .then(() => {
                studio.markBuildSaved();
                uiContext.setCustomMessage('Firmware flashed! Your Citadel will reboot into the new firmware automatically.');
            })
            .catch((err) => {
                if (err?.name === 'AbortError') {
                    return;
                }
                log.error('Build & Flash failed:', err);
                uiContext.setErrorMessage(err?.message || 'Failed to flash UF2 firmware.');
            })
            .finally(() => {
                uiContext.setLoadingMessage('');
            });
    };

    return (
        <>
            <Dialog
                isOpen={showQuickStart}
                title="Welcome to Bunker — Quick Start"
                onCloseClick={() => closeQuickStart(dontShowQuickStart)}
            >
                <ol style={{ marginTop: 0, paddingLeft: '1.25em', lineHeight: 1.55 }}>
                    <li>
                        <strong>Use Chrome, Edge, or Brave</strong> and connect your Citadel / Kastle 2 via USB-C (grant MIDI + SysEx permissions when prompted).
                    </li>
                    <li>
                        <strong>Pick your firmware</strong> in the top bar (<strong>Artificer</strong> 9-slot synth or <strong>FX Mage</strong> 9-slot stereo FX) and customize slots on <strong>Main</strong>.
                    </li>
                    <li>
                        Click <strong>BUILD &amp; FLASH</strong> (on macOS press <code>Cmd+Shift+C</code> in the folder dialog to pick <code>RPI-RP2</code>; on Windows choose <strong>This PC → RPI-RP2</strong>).
                    </li>
                    <li>
                        Open the <strong>HUD</strong> tab for live SysEx sync, deep params, <strong>Audio In Routing</strong>, <strong>MIDI Learn</strong>, <strong>ASSIGN</strong>, oscilloscope, and presets.
                    </li>
                </ol>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5em', marginTop: '0.75em', fontSize: '0.88em', cursor: 'pointer' }}>
                    <input
                        type="checkbox"
                        checked={dontShowQuickStart}
                        onChange={(e) => setDontShowQuickStart(e.target.checked)}
                    />
                    <span>Don&apos;t show this quick start again</span>
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: '0.55em', marginTop: '1em' }}>
                    <a
                        href={MANUAL_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={style.tabButton}
                        style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                    >
                        Open Full Manual
                    </a>
                    <a
                        href={MANUAL_URL}
                        download="Bunker-User-Manual.html"
                        className={style.tabButton}
                        style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                    >
                        Download Manual
                    </a>
                    <Button label="Got it" onClick={() => closeQuickStart(dontShowQuickStart)} />
                </div>
            </Dialog>
            <Dialog
                isOpen={showFlashConfirm}
                title="Build & Flash Firmware"
                onCloseClick={() => setShowFlashConfirm(false)}
            >
                <p style={{ marginTop: 0 }}>
                    <strong>Recommended:</strong> Disconnect Eurorack / rack power first (per Bastl&apos;s flashing instructions) and power Citadel over USB only.
                </p>
                <p>
                    Clicking <strong>Continue &amp; Flash</strong> will reboot your connected Citadel into <code>RPI-RP2</code> bootloader mode (stopping any active audio) and open a folder picker—select the <code>RPI-RP2</code> drive to write the <code>.uf2</code>.
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6em', marginTop: '1em' }}>
                    <Button label="Cancel" onClick={() => setShowFlashConfirm(false)} />
                    <Button label="Continue & Flash" onClick={handleFlashFirmware} />
                </div>
            </Dialog>
            <FirmwareGeneratedDialog
                isOpen={showFirmwareDialog}
                onCloseClick={(dis) => {
                    setShowFirmwareDialog(false);
                    setDisableFirmwareDialog(dis);
                }}
            />
            <div
                className={classNames(style.app, { [style.appHud]: isHud })}
                onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const file = e.dataTransfer.files[0];
                    fileOperations.loadFile(file, null);
                }}
                onDragOver={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                }}
            >
                {!(isHud && hideHudTopBar) && (
                <header className={style.topBar}>
                    <div className={style.brandBlock}>
                        <div className={style.titleRow}>
                            <h1 className={style.title} style={{ display: 'contents' }}>
                                <BunkerBrandHeader />
                            </h1>
                        </div>
                        {!isHud && <span className={style.subtitle}>{currentTarget.description}</span>}
                    </div>

                    <div className={style.targetPicker}>
                        {!canMidi ? null : studio.midi.status !== 'connected' ? (
                            <>
                                <Button
                                    label={
                                        studio.midi.status === 'connecting'
                                            ? 'Connecting MIDI...'
                                            : studio.midi.status === 'denied'
                                                ? 'MIDI Denied (Retry)'
                                                : 'Connect MIDI'
                                    }
                                    title="USB must be connected when powering on Citadel for USB MIDI control"
                                    onClick={studio.midi.connect}
                                />
                                <span
                                    style={{ opacity: 0.68, fontSize: '0.75em' }}
                                    title="USB must be connected at boot for USB MIDI enumeration"
                                >
                                    USB must be connected at boot
                                </span>
                                {studio.midi.errorText && (
                                    <span
                                        title={studio.midi.errorText}
                                        style={{ color: 'var(--accent-danger)', fontSize: '0.78em' }}
                                    >
                                        {studio.midi.errorText}
                                    </span>
                                )}
                            </>
                        ) : (
                            <div className={style.controlGroup}>
                                <label htmlFor="midi-output-select">MIDI</label>
                                <Select
                                    id="midi-output-select"
                                    value={studio.midi.selectedOutputId}
                                    onChange={(v) => studio.midi.setSelectedOutputId(v)}
                                    options={
                                        studio.midi.outputs.length > 0
                                            ? studio.midi.outputs.map((o) => ({ value: o.id, label: o.name }))
                                            : [{ value: '', label: 'No MIDI Outputs' }]
                                    }
                                />
                                <Select
                                    id="midi-channel-select"
                                    value={studio.midi.channel}
                                    onChange={(v) => studio.midi.setChannel(Number(v))}
                                    options={Array.from({ length: 16 }, (_, i) => ({
                                        value: i + 1,
                                        label: `Ch ${i + 1}`
                                    }))}
                                />
                                <Button
                                    label={ledsAsleep ? 'Wake LEDs' : 'Sleep LEDs'}
                                    onClick={() => {
                                        const next = !ledsAsleep;
                                        setLedsAsleep(next);
                                        studio.midi.sendSysEx([0x01, next ? 0x01 : 0x00]);
                                    }}
                                />
                                {studio.midi.lastTx && (
                                    <span
                                        title="Last MIDI message sent to selected output"
                                        style={{
                                            fontSize: '0.8em',
                                            fontFamily: 'var(--font-mono)',
                                            padding: '0.2em 0.55em',
                                            borderRadius: 'var(--radius-control)',
                                            background: 'var(--bg-panel)',
                                            border: '1px solid var(--border-accent)',
                                            color: 'var(--text-lcd)'
                                        }}
                                    >
                                        TX: {studio.midi.lastTx}
                                    </span>
                                )}
                            </div>
                        )}

                        <div className={style.controlGroup}>
                            <label htmlFor="firmware-target">FW</label>
                            <Select
                                id="firmware-target"
                                value={studio.firmwareTarget}
                                onChange={handleTargetChange}
                                options={firmwareTargets.map((t) => ({ value: t.id, label: t.label }))}
                            />
                        </div>

                        <div className={style.controlGroup}>
                            <label htmlFor="skin-selector">SKIN</label>
                            <Select
                                id="skin-selector"
                                value={skin}
                                onChange={setSkin}
                                options={SKINS}
                            />
                        </div>
                    </div>
                </header>
                )}

                {!(isHud && hideHudTopBar) && (
                <nav className={style.tabs}>
                    {visibleTabs.map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            className={classNames(style.tabButton, {
                                [style.tabButtonActive]: tab.id === currentTab.id
                            })}
                            onClick={() => studio.setActiveTab(tab.id)}
                        >
                            {tab.label}
                        </button>
                    ))}
                </nav>
                )}

                <main className={classNames(style.tabContent, { [style.tabContentHud]: isHud })}>
                    {!canMidi && (
                        <div
                            style={{
                                padding: '0.55em 0.9em',
                                marginBottom: '0.9em',
                                borderRadius: 'var(--radius-control)',
                                background: 'rgba(56, 189, 248, 0.1)',
                                border: '1px solid var(--border-accent)',
                                color: 'var(--text-primary)',
                                fontSize: '0.84em'
                            }}
                        >
                            Live HUD, MIDI Learn, and 1-click Build &amp; Flash require a Chromium browser (Chrome, Edge, Brave). You can still build and download <code>.uf2</code> firmware here.
                        </div>
                    )}
                    {isHud && <AudioScope skin={skin} />}

                    {!isStockTarget && (currentTab.id === 'main' || currentTab.id === 'scales-rhythms') && studio.hasUnsavedBuildChanges && (
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '0.75em',
                                padding: '0.55em 0.9em',
                                marginBottom: '0.9em',
                                borderRadius: 'var(--radius-control)',
                                background: 'rgba(224, 122, 108, 0.14)',
                                border: '1px solid var(--accent-secondary)',
                                color: 'var(--text-primary)',
                                fontSize: '0.86em'
                            }}
                        >
                            <span>
                                Selections changed since your last UF2 build — rebuild to update the module, or revert to match what&apos;s on your Citadel.
                            </span>
                            <Button
                                label="Revert to Last Build"
                                onClick={studio.revertToLastBuild}
                            />
                        </div>
                    )}

                    <ActiveTabComponent
                        {...(isHud ? {
                            hideTopBar: hideHudTopBar,
                            onToggleTopBar: () => setHideHudTopBar((v) => !v)
                        } : {})}
                    />
                </main>

                {!isHud && res && (
                    <div className={style.resourceBar}>
                        <span style={{ fontSize: '0.78em', fontFamily: 'var(--font-mono)', color: 'var(--text-lcd)' }}>
                            FW v{res.version}
                        </span>
                        {renderResourceBar('Flash', res.flashUsed, res.flashTotal, 'Program flash usage')}
                        {renderResourceBar(
                            'SRAM (Static + Pool)',
                            res.ramStaticUsed + res.ramPoolUsed,
                            res.ramTotal,
                            `Static: ${(res.ramStaticUsed / 1024).toFixed(1)} KB + Delay Pool: ${(res.ramPoolUsed / 1024).toFixed(1)} KB`
                        )}
                        {renderResourceBar('Fastcode RAM', res.fastcodeUsed, res.fastcodeTotal, `Hot audio-loop RAM (${(res.fastcodeTotal / 1024).toFixed(0)} KB max)`)}
                    </div>
                )}

                {!isHud && !isStockTarget && (
                    <div className={style.actions}>
                        {res && (res.flashUsed > res.flashTotal || (res.ramStaticUsed + res.ramPoolUsed) > res.ramTotal || res.fastcodeUsed > res.fastcodeTotal) && (
                            <div style={{ color: 'var(--accent-danger)', fontSize: '0.8em', fontWeight: 700 }}>
                                BUILD BLOCKED: Resource budget exceeded!
                            </div>
                        )}
                        <Button
                            label={
                                res && (res.flashUsed > res.flashTotal || (res.ramStaticUsed + res.ramPoolUsed) > res.ramTotal || res.fastcodeUsed > res.fastcodeTotal)
                                    ? 'OVER-ALLOCATED — BLOCKED'
                                    : (stats.generateDisabled ? 'FIX RHYTHMS FIRST' : 'GENERATE FIRMWARE')
                            }
                            disabled={Boolean(res && (res.flashUsed > res.flashTotal || (res.ramStaticUsed + res.ramPoolUsed) > res.ramTotal || res.fastcodeUsed > res.fastcodeTotal))}
                            onClick={handleGenerateFirmware}
                        />
                        {canBuildAndFlash && (
                            <Button
                                label="BUILD & FLASH"
                                disabled={Boolean(res && (res.flashUsed > res.flashTotal || (res.ramStaticUsed + res.ramPoolUsed) > res.ramTotal || res.fastcodeUsed > res.fastcodeTotal))}
                                onClick={() => setShowFlashConfirm(true)}
                            />
                        )}
                    </div>
                )}

                <SimpleOverlay
                    active={!!uiContext.loadingMessage}
                    message={uiContext.loadingMessage}
                    animated
                />
                <SimpleOverlay
                    active={!!uiContext.customMessage}
                    message={uiContext.customMessage}
                    onCloseClick={() => uiContext.setCustomMessage(null)}
                />
                <SimpleOverlay
                    error
                    active={!!uiContext.errorMessage}
                    message={uiContext.errorMessage}
                    onCloseClick={() => uiContext.setErrorMessage('')}
                />

                {!isHud && (
                    <footer style={{ marginTop: '1em', padding: '0.85em 0 0', borderTop: '1px solid var(--border-dark)', textAlign: 'center', fontSize: '0.8em', color: 'var(--text-secondary)' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: '0.6em', marginBottom: '0.6em' }}>
                            <Button label="Quick Start" onClick={() => setShowQuickStart(true)} />
                            <a
                                href={MANUAL_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={style.tabButton}
                                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                            >
                                Open Full Manual
                            </a>
                            <a
                                href={MANUAL_URL}
                                download="Bunker-User-Manual.html"
                                className={style.tabButton}
                                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                            >
                                Download Manual
                            </a>
                            <Button
                                label="Feedback / Bug Report"
                                onClick={() => {
                                    setFbStatus('idle');
                                    setFbError('');
                                    setShowFeedback(true);
                                }}
                            />
                        </div>
                        <p style={{ margin: '0.2em 0' }}>
                            <strong>Bunker</strong> · Copyright &copy; 2026{' '}
                            <a
                                href="/"
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: 'var(--accent-primary)' }}
                            >
                                AD Harmonics
                            </a>
                            {' · Open source: '}
                            <a
                                href="https://github.com/trblair82/bunker"
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: 'var(--accent-primary)' }}
                            >
                                bunker
                            </a>
                            {' / '}
                            <a
                                href="https://github.com/trblair82/bunker-dsp"
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{ color: 'var(--accent-primary)' }}
                            >
                                bunker-dsp
                            </a>
                        </p>
                        <p style={{ margin: '0.2em 0' }}>
                            Built on{' '}
                            <a
                                href="https://bastl-instruments.com"
                                target="_blank"
                                rel="noreferrer"
                                style={{ color: 'var(--accent-primary)' }}
                            >
                                Bastl Instruments
                            </a>
                            &apos; MIT-licensed <code>kastle2</code> &amp; <code>bastl-react</code> · Not an official Bastl product
                        </p>
                    </footer>
                )}

                <Dialog
                    isOpen={showFeedback}
                    onCloseClick={() => setShowFeedback(false)}
                >
                    <h3 style={{ marginTop: 0, marginBottom: '0.6em' }}>Bunker Feedback &amp; Bug Report</h3>
                    {fbStatus === 'sent' ? (
                        <div>
                            <p style={{ marginTop: 0, lineHeight: 1.55 }}>
                                Thanks — your message has been sent to AD Harmonics!
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1em' }}>
                                <Button label="Close" onClick={() => setShowFeedback(false)} />
                            </div>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7em' }}>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25em', fontSize: '0.88em' }}>
                                <span>Topic</span>
                                <select
                                    value={fbCategory}
                                    onChange={(e) => setFbCategory(e.target.value)}
                                    style={{ padding: '0.45em 0.6em', background: 'var(--bg-elevated, #121722)', color: 'var(--text-primary)', border: '1px solid var(--border-dark)', borderRadius: 'var(--radius-control)' }}
                                >
                                    <option value="Bug Report">Bug Report</option>
                                    <option value="Feature Request">Feature Request</option>
                                    <option value="DSP / Sound">DSP / Sound</option>
                                    <option value="General Feedback">General Feedback</option>
                                </select>
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25em', fontSize: '0.88em' }}>
                                <span>Your Email (optional, if you&apos;d like a reply)</span>
                                <input
                                    type="email"
                                    value={fbEmail}
                                    onChange={(e) => setFbEmail(e.target.value)}
                                    placeholder="you@example.com"
                                    style={{ padding: '0.45em 0.6em', background: 'var(--bg-elevated, #121722)', color: 'var(--text-primary)', border: '1px solid var(--border-dark)', borderRadius: 'var(--radius-control)' }}
                                />
                            </label>
                            <label style={{ display: 'flex', flexDirection: 'column', gap: '0.25em', fontSize: '0.88em' }}>
                                <span>Message</span>
                                <textarea
                                    required
                                    rows={4}
                                    value={fbMessage}
                                    onChange={(e) => setFbMessage(e.target.value)}
                                    placeholder="Describe what happened, what you expected, or what you'd love to see..."
                                    style={{ padding: '0.5em 0.6em', background: 'var(--bg-elevated, #121722)', color: 'var(--text-primary)', border: '1px solid var(--border-dark)', borderRadius: 'var(--radius-control)', resize: 'vertical' }}
                                />
                            </label>
                            {fbStatus === 'error' && (
                                <div style={{ color: 'var(--accent-danger)', fontSize: '0.82em' }}>
                                    {fbError}
                                </div>
                            )}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.6em', marginTop: '0.35em' }}>
                                <a
                                    href="https://github.com/trblair82/bunker/issues/new"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={{ color: 'var(--accent-primary)', fontSize: '0.82em' }}
                                >
                                    Or open a GitHub Issue &rarr;
                                </a>
                                <div style={{ display: 'flex', gap: '0.5em' }}>
                                    <Button label="Cancel" onClick={() => setShowFeedback(false)} />
                                    <Button
                                        label={fbStatus === 'sending' ? 'Sending...' : 'Send Feedback'}
                                        disabled={fbStatus === 'sending' || !fbMessage.trim()}
                                        onClick={async () => {
                                            if (!fbMessage.trim()) return;
                                            setFbStatus('sending');
                                            setFbError('');
                                            try {
                                                const res = await fetch('https://api.web3forms.com/submit', {
                                                    method: 'POST',
                                                    headers: {
                                                        'Content-Type': 'application/json',
                                                        Accept: 'application/json'
                                                    },
                                                    body: JSON.stringify({
                                                        access_key: '1236e529-2cb2-4c89-a10e-20f80734297c',
                                                        subject: `[Bunker ${fbCategory}] ${currentTarget.label}`,
                                                        from_name: 'Bunker Web App',
                                                        category: fbCategory,
                                                        email: fbEmail.trim() || undefined,
                                                        message: fbMessage.trim(),
                                                        firmware: currentTarget.label,
                                                        browser: typeof navigator !== 'undefined' ? navigator.userAgent : ''
                                                    })
                                                });
                                                const data = await res.json();
                                                if (data && data.success) {
                                                    setFbStatus('sent');
                                                    setFbMessage('');
                                                } else {
                                                    setFbStatus('error');
                                                    setFbError((data && data.message) || 'Submission failed. Please try again.');
                                                }
                                            } catch (err) {
                                                setFbStatus('error');
                                                setFbError(err?.message || 'Network error while sending feedback.');
                                            }
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </Dialog>
            </div>
        </>
    );
}

export default App;