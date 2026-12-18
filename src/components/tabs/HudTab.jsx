// SPDX-License-Identifier: MIT

import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import classNames from 'classnames';
import { StudioContext } from '../../StudioContext';
import {
    createHudPresetId,
    exportHudPresetsToFile,
    loadHudPresets,
    parseImportedHudPresets,
    saveHudPresets,
    sendMidiMessagesPaced
} from '../../utils/hudPresets';
import { sharedScales } from '@bastl-react/data/scales';
import { apc64Scales, cvScales, defaultSlots, effects, filterModels, noteNames, paramToMidi } from '../../data/effects';
import {
    audioInRoutingOptions,
    defaultKnobMap,
    defaultSynthConfig,
    fxRoutingOptions,
    knobTargets,
    maxSynthSlots,
    synthEngines,
    synthFxOptions
} from '../../data/synthEngines';
import HudKnob from '../HudKnob';
import { AudioInHeaderLogo, EngineHeaderLogo, FilterHeaderLogo, FxHeaderLogo, PanelScrew, QuantizerHeaderLogo, getFxThemeKey } from '../FxLogos';

const FX_THEME_CLASS = {
    gloomclock: 'fxThemeGloom',
    'dark-reverb': 'fxThemeDarkReverb',
    'tape-delay': 'fxThemeTapeDelay',
    'june-chorus': 'fxThemeJuneChorus'
};

function renderCornerScrews(theme = 'gun') {
    return (
        <>
            <PanelScrew theme={theme} className={classNames(style.panelScrew, style.screwTl)} />
            <PanelScrew theme={theme} className={classNames(style.panelScrew, style.screwTr)} />
            <PanelScrew theme={theme} className={classNames(style.panelScrew, style.screwBl)} />
            <PanelScrew theme={theme} className={classNames(style.panelScrew, style.screwBr)} />
        </>
    );
}
import HudPad from '../HudPad';
import style from './HudTab.module.scss';

const HUD_IN_CC_STORAGE_KEY = 'bunker-hud-in-cc-v1';
const HUD_PAD_TRIGGERS_STORAGE_KEY = 'bunker-hud-pad-triggers-v1';

// Direct CC mapping matching Custom Synth firmware CCs
const TARGET_ID_TO_CC = {
    1: 10,  // Pitch
    2: 11,  // Pitch Mod (Attenuverter)
    3: 12,  // Timbre
    4: 13,  // Timbre Mod (Attenuverter)
    5: 14,  // Env / Decay
    6: 15,  // Env Mod (Attenuverter)
    7: 40,  // Engine Deep 1
    8: 41,  // Engine Deep 2
    9: 42,  // Engine Deep 3
    10: 43, // Engine Deep 4
    11: 60, // Filter Cutoff
    12: 61, // Filter Resonance
    13: 62, // Filter Drive
    14: 63, // FX Mix (All)
    15: 52, // Delay Mix
    16: 67, // Delay Feedback
    17: 53, // Reverb Mix
    18: 54, // Reverb Size
    19: 55, // Reverb Decay
    20: 48, // Reverb Damping
    21: 49, // Reverb Mod / Sag
    22: 50, // Reverb Tank Grit
    23: 51, // Reverb Lo-Cut
    24: 66, // Delay Time Scale
    25: 68, // Delay Stereo Spread
    26: 69, // Delay Filter Tone
    27: 70, // Delay Filter Resonance
    28: 74, // FX1 Time / Speed
    29: 75, // FX1 Feedback
    30: 76, // FX1 Stereo / Mod
    31: 77, // FX1 Mix
    32: 82, // FX2 Time / Speed
    33: 83, // FX2 Feedback
    34: 84, // FX2 Stereo / Mod
    35: 85, // FX2 Mix
    36: 123, // DJ Filter Cutoff (Post-FX)
    37: 124 // DJ Filter Resonance (Post-FX)
};

// Bastl Base CCs: CC 7 (Out Vol), CC 9 (In Gain), CC 22 (LFO Rate), CC 23 (LFO Mod), CC 24 (Tempo), CC 25 (Rhythm)
const PANEL_KNOB_TARGETS = {
    pot1_main: { slotIdx: 0 },
    pot1_shift: { fixedCc: 9 },
    pot2_main: { slotIdx: 1 },
    pot2_shift: { slotIdx: 5 },
    pot3_main: { fixedCc: 23 },
    pot3_shift: { fixedCc: 25 },
    pot4_main: { slotIdx: 2 },
    pot4_shift: { slotIdx: 6 },
    pot5_main: { slotIdx: 3 },
    pot5_shift: { fixedCc: 7 },
    pot6_main: { slotIdx: 4 },
    pot6_shift: { slotIdx: 7 },
    pot7_main: { fixedCc: 22 },
    pot7_shift: { fixedCc: 24 }
};

const ASSIGNABLE_PANEL_KEYS = [
    'pot1_main', // slotIdx 0
    'pot2_main', // slotIdx 1
    'pot4_main', // slotIdx 2
    'pot5_main', // slotIdx 3
    'pot6_main', // slotIdx 4
    'pot2_shift', // slotIdx 5
    'pot4_shift', // slotIdx 6
    'pot6_shift' // slotIdx 7
];

const BASE_TELEMETRY_KEYS = [
    'pot1_shift', // [0] In Gain
    'pot3_main',  // [1] LFO Mod
    'pot3_shift', // [2] Rhythm
    'pot5_shift', // [3] Out Vol
    'pot7_main',  // [4] LFO Rate
    'pot7_shift'  // [5] Tempo
];

const FILTER_PAD_DEFS = [
    { model: 0, shortLabel: 'OFF', title: 'Bypass / Open (CC 71 = 0)' },
    { model: 1, shortLabel: 'SVF', title: '2-Pole SVF (CC 71 = 1)' },
    { model: 2, shortLabel: '24dB', title: '24dB Ladder (CC 71 = 2)' },
    { model: 3, shortLabel: 'WASP', title: 'Wasp Sallen-Key (CC 71 = 3)' },
    { model: 5, shortLabel: 'ST-P', title: 'Steiner-Parker (CC 71 = 5)' }
];

const FX_WIZARD_DEFAULT_KNOB_MAP = [1, 2, 3, 4, 5, 6, 7, 8];

const FX_WIZARD_TARGET_TO_CC = {
    1: 15, // Time Mod
    2: 17, // Feedback Mod
    3: 18, // Amount / Mix
    4: 14, // Time / Rate
    5: 16, // Feedback / Depth
    6: 21, // Stereo
    7: 19, // Amount Mod
    8: 20, // Filter Cutoff
    9: 97, // Filter Resonance
    10: 98 // Filter Drive
};

const INTERNAL_PITCH_SCALES = [
    { value: 0, label: 'Minor Chord' },
    { value: 1, label: 'Minor Pentatonic' },
    { value: 2, label: 'Minor Diatonic' },
    { value: 3, label: 'Chromatic' },
    { value: 4, label: 'Major Diatonic' },
    { value: 5, label: 'Major Pentatonic' },
    { value: 6, label: 'Major Chord' }
];

const STOCK_TARGET_CONFIGS = {
    'wave-bard': {
        title: 'WAVE BARD EXTRA CCs',
        panel: {
            pot1_main: { label: 'Pitch Mod', cc: 15 },
            pot1_shift: { label: 'Input Gain', cc: 9 },
            pot2_main: { label: 'Sample Mod', cc: 17 },
            pot2_shift: { label: 'FX', cc: 21 },
            pot3_main: { label: 'LFO Mod', cc: 23 },
            pot3_shift: { label: 'Rhythm', cc: 25 },
            pot4_main: { label: 'Length', cc: 18 },
            pot4_shift: { label: 'Length Mod', cc: 19 },
            pot5_main: { label: 'Pitch', cc: 14 },
            pot5_shift: { label: 'Out Volume', cc: 7 },
            pot6_main: { label: 'Sample', cc: 16 },
            pot6_shift: { label: 'Filter', cc: 20 },
            pot7_main: { label: 'LFO Rate', cc: 22 },
            pot7_shift: { label: 'Tempo', cc: 24 }
        },
        extra: [
            { id: 'bank', label: 'Bank', cc: 1, default: 0 },
            { id: 'bank_mod', label: 'Bank Mod', cc: 26, default: 64 },
            { id: 'scale', label: 'Scale', cc: 27, default: 0 },
            { id: 'root', label: 'Root', cc: 28, default: 64 },
            { id: 'fine', label: 'Fine Tune', cc: 29, default: 64 }
        ]
    },
    alchemist: {
        title: 'ALCHEMIST EXTRA CCs',
        panel: {
            pot1_main: { label: 'Pitch Mod', cc: 15 },
            pot1_shift: { label: 'Input Gain', cc: 9 },
            pot2_main: { label: 'Timbre Mod', cc: 17 },
            pot2_shift: { label: 'FX', cc: 21 },
            pot3_main: { label: 'LFO Mod', cc: 23 },
            pot3_shift: { label: 'Rhythm', cc: 25 },
            pot4_main: { label: 'ENV', cc: 18 },
            pot4_shift: { label: 'Env Mod', cc: 19 },
            pot5_main: { label: 'Pitch', cc: 14 },
            pot5_shift: { label: 'Out Volume', cc: 7 },
            pot6_main: { label: 'Timbre', cc: 16 },
            pot6_shift: { label: 'Ratio', cc: 20 },
            pot7_main: { label: 'LFO Rate', cc: 22 },
            pot7_shift: { label: 'Tempo', cc: 24 }
        },
        extra: [
            { id: 'mode', label: 'Synth Mode', cc: 1, default: 0 },
            { id: 'scale', label: 'Scale', cc: 27, default: 0 },
            { id: 'root', label: 'Pitch Root', cc: 28, default: 64 },
            { id: 'fine', label: 'Fine Tune', cc: 29, default: 64 },
            { id: 'slide', label: 'Portamento', cc: 30, default: 64 }
        ]
    }
};

function midiToParam(param, ccVal) {
    if (!param || param.max === param.min) {
        return param?.default ?? 0;
    }
    const raw = param.min + (ccVal / 127) * (param.max - param.min);
    const step = param.step || 1;
    const snapped = Math.round((raw - param.min) / step) * step + param.min;
    const clamped = Math.max(param.min, Math.min(param.max, snapped));
    return step < 1 ? Number(clamped.toFixed(2)) : Math.round(clamped);
}

function formatParamValue(param, val) {
    if (param.valueLabels) {
        return param.valueLabels[val] ?? String(val);
    }
    if (param.kind === 'granularDir') {
        if (val === 50) return '1x Norm';
        return val < 50 ? `${val}% Rev` : `${val}% Fwd`;
    }
    if (param.kind === 'granularCount') {
        if (val === 50) return '0 Grn';
        return val < 50
            ? `${Math.round(((50 - val) / 50) * 12)} Cnst`
            : `${Math.round(((val - 50) / 50) * 12)} Rnd`;
    }
    if (param.kind === 'waveform303') {
        if (val <= 5) return 'Saw';
        if (val < 45) return 'Saw/Sqr';
        if (val <= 55) return '50/50';
        if (val < 95) return 'Sqr/Saw';
        return 'Square';
    }
    return `${val}${param.unit ? ` ${param.unit}` : ''}`;
}

function HudTab({ hideTopBar = false, onToggleTopBar = null }) {
    const [isBrowserFullscreen, setIsBrowserFullscreen] = useState(
        () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
    );

    useEffect(() => {
        if (typeof document === 'undefined') {
            return undefined;
        }
        const onFsChange = () => setIsBrowserFullscreen(Boolean(document.fullscreenElement));
        document.addEventListener('fullscreenchange', onFsChange);
        return () => document.removeEventListener('fullscreenchange', onFsChange);
    }, []);

    const toggleBrowserFullscreen = useCallback(() => {
        if (typeof document === 'undefined') {
            return;
        }
        if (document.fullscreenElement) {
            document.exitFullscreen?.().catch(() => {});
        } else {
            document.documentElement.requestFullscreen?.().catch(() => {});
        }
    }, []);
    const {
        firmwareTarget,
        midi,
        slots,
        setSlots,
        scales,
        midiScaleCount,
        quantizer,
        setQuantizer,
        deepPresets,
        setDeepPresets,
        loadedPresets,
        setLoadedPresets,
        hudSynthConfig: synthConfig,
        setHudSynthConfig: setSynthConfig,
        hudSynthDeepParams: synthDeepParams,
        setHudSynthDeepParams: setSynthDeepParams,
        hudGlobalFilter: globalFilter,
        setHudGlobalFilter: setGlobalFilter
    } = useContext(StudioContext);

    const [fxWizardKnobMap, setFxWizardKnobMap] = useState(FX_WIZARD_DEFAULT_KNOB_MAP);
    const [hwScaleBank, setHwScaleBank] = useState(null);
    const [hwHasCustomScales, setHwHasCustomScales] = useState(false);
    const [hwSeqDiag, setHwSeqDiag] = useState(null);
    const [internalPitchScale, setInternalPitchScale] = useState(3);
    const [internalPitchRoot, setInternalPitchRoot] = useState(0);

    const activeCvScales = useMemo(() => {
        if (Array.isArray(hwScaleBank) && hwScaleBank.length > 0) {
            return hwScaleBank;
        }
        if (Array.isArray(scales) && scales.length > 0) {
            const count = [9, 12, 16, 24].includes(midiScaleCount) ? midiScaleCount : 9;
            return scales.slice(0, count).map((s, idx) => ({
                name: s.name || `Scale ${idx + 1}`,
                mask: s.semitones ?? 0
            }));
        }
        return apc64Scales;
    }, [hwScaleBank, scales, midiScaleCount]);

    const isFxWizard = firmwareTarget === 'fx-wizard';
    const isStockTarget = firmwareTarget === 'wave-bard' || firmwareTarget === 'alchemist';
    const stockConfig = STOCK_TARGET_CONFIGS[firmwareTarget] || null;
    const fxSlots = Array.isArray(slots) && slots.length > 0 ? slots : defaultSlots;
    const [extraKnobValues, setExtraKnobValues] = useState({});

    const [hudPresetsByTarget, setHudPresetsByTarget] = useState(loadHudPresets);
    const [selectedHudPresetId, setSelectedHudPresetId] = useState('');
    const [savingNewPreset, setSavingNewPreset] = useState(false);
    const [newPresetName, setNewPresetName] = useState('');
    const [presetStatus, setPresetStatus] = useState('');
    const presetFileInputRef = useRef(null);
    const lastHwAssignableRef = useRef(null);
    const targetHudPresets = hudPresetsByTarget[firmwareTarget] || [];

    useEffect(() => {
        saveHudPresets(hudPresetsByTarget);
    }, [hudPresetsByTarget]);

    useEffect(() => {
        setSelectedHudPresetId('');
        setSavingNewPreset(false);
        setPresetStatus('');
    }, [firmwareTarget]);

    const cfg = synthConfig || defaultSynthConfig;
    const activeSlotCount = isFxWizard
        ? fxSlots.length
        : Math.max(2, Math.min(maxSynthSlots, cfg.slotCount || 9));

    const [activeSlotIdx, setActiveSlotIdx] = useState(0);

    // Per-section MIDI Learn mode ('faceplate' | 'engine' | 'fx1' | 'fx2' | 'filters' | null)
    const [learnSection, setLearnSection] = useState(null);
    const [faceplateAssign, setFaceplateAssign] = useState(false);

    // Armed control keys waiting for next incoming MIDI message
    const [learningKey, setLearningKey] = useState(null);
    const [learningTriggerKey, setLearningTriggerKey] = useState(null);

    const [learnedInCcMap, setLearnedInCcMap] = useState(() => {
        try {
            const raw = localStorage.getItem(HUD_IN_CC_STORAGE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch {
            return {};
        }
    });

    // Trigger bindings for buttons & pads: { [key]: { type: 'note' | 'cc', num: number } }
    const [learnedTriggerMap, setLearnedTriggerMap] = useState(() => {
        try {
            const raw = localStorage.getItem(HUD_PAD_TRIGGERS_STORAGE_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch {
            return {};
        }
    });

    useEffect(() => {
        try {
            localStorage.setItem(HUD_IN_CC_STORAGE_KEY, JSON.stringify(learnedInCcMap));
        } catch {
            // Ignore storage errors
        }
    }, [learnedInCcMap]);

    useEffect(() => {
        try {
            localStorage.setItem(HUD_PAD_TRIGGERS_STORAGE_KEY, JSON.stringify(learnedTriggerMap));
        } catch {
            // Ignore storage errors
        }
    }, [learnedTriggerMap]);

    // Exit Learn or Assign mode on Escape
    useEffect(() => {
        if (!learnSection && !faceplateAssign) {
            return undefined;
        }
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                setLearnSection(null);
                setFaceplateAssign(false);
                setLearningKey(null);
                setLearningTriggerKey(null);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [learnSection, faceplateAssign]);

    // Request live telemetry snapshot from the module whenever MIDI connects
    useEffect(() => {
        if (midi?.isConnected && midi?.sendSysEx) {
            midi.sendSysEx([0x03, 0x00]);
        }
    }, [midi?.isConnected, midi?.sendSysEx]);

    // Values for the 14 physical faceplate controls (7 Main White + 7 Shift Silver)
    const [panelValues, setPanelValues] = useState(() => ({
        pot1_main: 64,
        pot1_shift: 100, // Input Gain (CC 9)
        pot2_main: 64,
        pot2_shift: 64,
        pot3_main: 64,   // LFO Mod Attenuverter (CC 23, 64=center)
        pot3_shift: 0,   // Rhythm (CC 25)
        pot4_main: 64,
        pot4_shift: 64,
        pot5_main: 64,
        pot5_shift: 110, // Output Volume (CC 7)
        pot6_main: 64,
        pot6_shift: 64,
        pot7_main: 48,   // LFO Rate (CC 22)
        pot7_shift: 60   // Tempo (CC 24)
    }));

    const knobMap = Array.isArray(cfg.knobMap) && cfg.knobMap.length === 8
        ? cfg.knobMap
        : defaultKnobMap;

    const getTargetLabel = (slotIdx) => {
        const id = knobMap[slotIdx];
        const found = knobTargets.find((t) => t.id === id);
        return found ? found.label.replace(/\s*\(.*?\)/g, '') : 'Unassigned';
    };

    const clampedSlotIdx = Math.min(activeSlotIdx, activeSlotCount - 1);
    const currentSlot = cfg.slots?.[clampedSlotIdx] || { engine: 0, color: null };
    const activeEngine = synthEngines.find((e) => e.index === currentSlot.engine) || synthEngines[0];
    const isGranular = !isFxWizard && activeEngine.index === 11;

    const activeFxWizardSlot = fxSlots[clampedSlotIdx] || fxSlots[0];
    const activeFxWizardDef = effects.find((e) => e.index === activeFxWizardSlot.effect) || effects[0];

    const activeFxWizardValues = useMemo(() => {
        const presetId = loadedPresets?.[activeFxWizardDef.index];
        const preset =
            (presetId && deepPresets?.find((p) => p.id === presetId)) ||
            deepPresets?.find((p) => p.effectIndex === activeFxWizardDef.index);
        return preset?.values || {};
    }, [activeFxWizardDef.index, deepPresets, loadedPresets]);

    const updateFxWizardDeepParam = useCallback((fxDef, param, val) => {
        const targetId = loadedPresets?.[fxDef.index];
        setDeepPresets((prev) => {
            const list = Array.isArray(prev) ? prev : [];
            let idx = targetId ? list.findIndex((p) => p.id === targetId) : -1;
            if (idx < 0) {
                idx = list.findIndex((p) => p.effectIndex === fxDef.index);
            }
            if (idx < 0) {
                const defaults = Object.fromEntries(fxDef.params.map((p) => [p.id, p.default]));
                const newPreset = {
                    id: `hud-${fxDef.index}`,
                    effectIndex: fxDef.index,
                    name: `${fxDef.name} HUD`,
                    values: { ...defaults, [param.id]: val }
                };
                if (setLoadedPresets) {
                    setLoadedPresets((lp) => ({ ...(lp || {}), [fxDef.index]: newPreset.id }));
                }
                return [...list, newPreset];
            }
            const next = [...list];
            next[idx] = {
                ...next[idx],
                values: { ...(next[idx].values || {}), [param.id]: val }
            };
            return next;
        });
    }, [loadedPresets, setDeepPresets, setLoadedPresets]);

    const resolveOutboundCitadelCc = useCallback((panelKey) => {
        if (stockConfig) {
            return stockConfig.panel[panelKey]?.cc;
        }
        const spec = PANEL_KNOB_TARGETS[panelKey];
        if (!spec) {
            return undefined;
        }
        if (isFxWizard) {
            if (spec.slotIdx !== undefined) {
                const targetId = fxWizardKnobMap[spec.slotIdx] ?? FX_WIZARD_DEFAULT_KNOB_MAP[spec.slotIdx];
                if (targetId >= 11 && targetId <= 14) {
                    return 40 + activeFxWizardDef.index * 4 + (targetId - 11);
                }
                return FX_WIZARD_TARGET_TO_CC[targetId];
            }
            return spec.fixedCc;
        }
        if (spec.slotIdx !== undefined) {
            const targetId = knobMap[spec.slotIdx];
            if (targetId >= 7 && targetId <= 10) {
                const engCcBase = activeEngine.ccBase ?? (activeEngine.index < 2 ? 40 + activeEngine.index * 4 : 90 + (activeEngine.index - 2) * 4);
                return engCcBase + (targetId - 7);
            }
            return TARGET_ID_TO_CC[targetId];
        }
        return spec.fixedCc;
    }, [stockConfig, isFxWizard, fxWizardKnobMap, activeFxWizardDef.index, knobMap, activeEngine]);

    const activeFx1Id = isGranular ? (cfg.granularFx1 ?? 1) : (cfg.fx1 ?? 0);
    const activeFx2Id = isGranular ? (cfg.granularFx2 ?? 3) : (cfg.fx2 ?? 0);

    const resolveFxBlock = (slotNum, fxId) => {
        const fx = synthFxOptions.find((x) => x.index === fxId) || synthFxOptions[0];
        if (fx.index === 0) {
            return { key: `fx-thru-${slotNum}`, slotNum, fx, ccBase: 74, params: [] };
        }
        if (fx.index >= 4) {
            return {
                key: `synth-slot-${slotNum}-fx-${fx.index}`,
                slotNum,
                fx,
                ccBase: slotNum === 1 ? 74 : 82,
                params: [...(fx.mainParams || []), ...(fx.params || [])]
            };
        }
        const ccBase = fx.index === 1 ? 66 : (fx.index === 2 ? 56 : 54);
        return {
            key: `synth-fx-${fx.index}`,
            slotNum,
            fx,
            ccBase,
            params: fx.params || []
        };
    };

    const fxBlock1 = useMemo(() => resolveFxBlock(1, activeFx1Id), [activeFx1Id]);
    const fxBlock2 = useMemo(() => resolveFxBlock(2, activeFx2Id), [activeFx2Id]);

    const updateDeepParam = useCallback((stateKey, allParams, param, nextVal) => {
        setSynthDeepParams((prev) => ({
            ...(prev || {}),
            [stateKey]: {
                ...Object.fromEntries(allParams.map((p) => [p.id, p.default])),
                ...((prev || {})[stateKey] || {}),
                [param.id]: nextVal
            }
        }));
    }, [setSynthDeepParams]);

    // Syncs both active FX slots' individual Mix knobs when Master FX Mix (CC 63) moves
    const syncAllFxMixState = useCallback((ccVal) => {
        [fxBlock1, fxBlock2].forEach((block) => {
            if (block.fx.index === 0) {
                return;
            }
            if (block.fx.index >= 4) {
                const amtParam = block.params.find((p) => p.id === 'amount');
                if (amtParam) {
                    updateDeepParam(block.key, block.params, amtParam, midiToParam(amtParam, ccVal));
                }
            } else {
                const mixParam = block.params.find((p) => p.id === 'mix');
                if (mixParam) {
                    updateDeepParam(block.key, block.params, mixParam, midiToParam(mixParam, ccVal));
                }
            }
        });
    }, [fxBlock1, fxBlock2, updateDeepParam]);

    // Apply a hardware knob target value (0..127) to HUD React state without echoing MIDI TX back
    const applyHardwareTargetToHud = useCallback((targetId, ccVal, engIndex) => {
        if (!targetId) {
            return;
        }
        if (targetId >= 7 && targetId <= 10) {
            const pIdx = targetId - 7;
            const engDef = synthEngines.find((e) => e.index === engIndex) || synthEngines[0];
            const param = engDef.params?.[pIdx];
            if (param) {
                updateDeepParam(`synth-${engDef.index}`, engDef.params, param, midiToParam(param, ccVal));
            }
            return;
        }
        if (targetId === 11) {
            setGlobalFilter((prev) => ({ ...prev, cutoff: ccVal }));
            return;
        }
        if (targetId === 12) {
            setGlobalFilter((prev) => ({ ...prev, resonance: ccVal }));
            return;
        }
        if (targetId === 13) {
            setGlobalFilter((prev) => ({ ...prev, drive: ccVal }));
            return;
        }
        if (targetId === 14) {
            syncAllFxMixState(ccVal);
            return;
        }
        if (targetId === 15 || targetId === 16 || (targetId >= 24 && targetId <= 27)) {
            const delayDef = synthFxOptions.find((x) => x.index === 1);
            const idMap = { 15: 'mix', 16: 'feedback', 24: 'timeScale', 25: 'stereoSpread', 26: 'filterTone', 27: 'filterRes' };
            const param = delayDef?.params?.find((p) => p.id === idMap[targetId]);
            if (param) {
                updateDeepParam('synth-fx-1', delayDef.params, param, midiToParam(param, ccVal));
            }
            return;
        }
        if (targetId >= 17 && targetId <= 23) {
            const revDef = synthFxOptions.find((x) => x.index === 3);
            const idMap = { 17: 'mix', 18: 'size', 19: 'decay', 20: 'damping', 21: 'modSag', 22: 'tankGrit', 23: 'loCut' };
            const param = revDef?.params?.find((p) => p.id === idMap[targetId]);
            if (param) {
                updateDeepParam('synth-fx-3', revDef.params, param, midiToParam(param, ccVal));
            }
            return;
        }
        if (targetId >= 28 && targetId <= 35) {
            const isSlot1 = targetId <= 31;
            const block = isSlot1 ? fxBlock1 : fxBlock2;
            const idMap = ['time', 'feedback', 'stereo', 'amount'];
            const param = block.params.find((p) => p.id === idMap[(targetId - 28) % 4]);
            if (param) {
                updateDeepParam(block.key, block.params, param, midiToParam(param, ccVal));
            }
            return;
        }
        if (targetId === 36) {
            const pct = Math.round((ccVal / 127) * 100);
            setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), djFilterCutoff: pct }));
            return;
        }
        if (targetId === 37) {
            const pct = Math.round((ccVal / 127) * 100);
            setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), djFilterResonance: pct }));
        }
    }, [fxBlock1, fxBlock2, updateDeepParam, syncAllFxMixState, setGlobalFilter, setSynthConfig]);

    const resetFxWizardDefaults = useCallback((fxDef) => {
        if (!fxDef) {
            return;
        }
        fxDef.params.forEach((param, idx) => {
            updateFxWizardDeepParam(fxDef, param, param.default);
            if (midi?.isConnected) {
                midi.sendCC(40 + fxDef.index * 4 + idx, paramToMidi(param, param.default));
            }
        });
    }, [midi, updateFxWizardDeepParam]);

    const selectSlot = useCallback((idx) => {
        setActiveSlotIdx(idx);
        if (midi?.isConnected) {
            midi.sendProgramChange(idx);
        }
    }, [midi]);

    const selectFilterModel = useCallback((modelIdx) => {
        setGlobalFilter((prev) => ({ ...prev, model: modelIdx }));
        if (midi?.isConnected) {
            midi.sendCC(isFxWizard ? 96 : 71, modelIdx);
        }
    }, [isFxWizard, midi, setGlobalFilter]);

    const selectAudioInRouting = useCallback((routeVal) => {
        setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), audioInRouting: routeVal }));
        if (midi?.isConnected) {
            midi.sendCC(66, routeVal);
        }
    }, [midi, setSynthConfig]);

    const toggleDjFilter = useCallback(() => {
        if (isGranular) {
            return;
        }
        setSynthConfig((prev) => {
            const base = prev || defaultSynthConfig;
            const nextEn = !base.djFilterEnabled;
            if (midi?.isConnected) {
                midi.sendCC(122, nextEn ? 127 : 0);
            }
            return { ...base, djFilterEnabled: nextEn };
        });
    }, [isGranular, midi, setSynthConfig]);

    const toggleFxBypass = useCallback((bypassKey, bypassCc) => {
        setSynthConfig((prev) => {
            const base = prev || defaultSynthConfig;
            const nextVal = !base[bypassKey];
            if (midi?.isConnected) {
                midi.sendCC(bypassCc, nextVal ? 127 : 0);
            }
            return { ...base, [bypassKey]: nextVal };
        });
    }, [midi, setSynthConfig]);

    const toggleSectionLearn = useCallback((sectionId) => {
        setLearningKey(null);
        setLearningTriggerKey(null);
        if (sectionId === 'faceplate') {
            setFaceplateAssign(false);
        }
        setLearnSection((prev) => (prev === sectionId ? null : sectionId));
    }, []);

    const handleKnobAssignChange = useCallback((slotIdx, targetId) => {
        if (isFxWizard) {
            setFxWizardKnobMap((prev) => {
                const next = [...prev];
                next[slotIdx] = targetId;
                return next;
            });
            if (midi?.isConnected && midi?.sendSysEx) {
                midi.sendSysEx([0x02, slotIdx & 0x7f, targetId & 0x7f]);
            }
            return;
        }
        setSynthConfig((prev) => {
            const base = prev || defaultSynthConfig;
            const prevMap = Array.isArray(base.knobMap) && base.knobMap.length === 8
                ? base.knobMap
                : defaultKnobMap;
            const nextMap = [...prevMap];
            nextMap[slotIdx] = targetId;
            return { ...base, knobMap: nextMap };
        });
        if (midi?.isConnected && midi?.sendSysEx) {
            midi.sendSysEx([0x02, slotIdx & 0x7f, targetId & 0x7f]);
        }
    }, [isFxWizard, midi, setSynthConfig]);

    // Arm or clear a rotary knob in Learn mode
    const handleKnobLearnClick = useCallback((key) => {
        setLearningTriggerKey(null);
        if (learningKey === key) {
            setLearningKey(null);
            return;
        }
        if (learnedInCcMap[key] !== undefined) {
            setLearnedInCcMap((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
            return;
        }
        setLearningKey(key);
    }, [learningKey, learnedInCcMap]);

    // Arm or clear a pad/button trigger in Learn mode
    const handleTriggerLearnClick = useCallback((key) => {
        setLearningKey(null);
        if (learningTriggerKey === key) {
            setLearningTriggerKey(null);
            return;
        }
        if (learnedTriggerMap[key] !== undefined) {
            setLearnedTriggerMap((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
            return;
        }
        setLearningTriggerKey(key);
    }, [learningTriggerKey, learnedTriggerMap]);

    const clearLearnPrefixes = useCallback((ccPrefixes, triggerPrefixes = []) => {
        if (ccPrefixes.length > 0) {
            setLearnedInCcMap((prev) => {
                const next = {};
                Object.entries(prev).forEach(([k, v]) => {
                    if (!ccPrefixes.some((p) => k.startsWith(p))) {
                        next[k] = v;
                    }
                });
                return next;
            });
            if (learningKey && ccPrefixes.some((p) => learningKey.startsWith(p))) {
                setLearningKey(null);
            }
        }
        if (triggerPrefixes.length > 0) {
            setLearnedTriggerMap((prev) => {
                const next = {};
                Object.entries(prev).forEach(([k, v]) => {
                    if (!triggerPrefixes.some((p) => k.startsWith(p))) {
                        next[k] = v;
                    }
                });
                return next;
            });
            if (learningTriggerKey && triggerPrefixes.some((p) => learningTriggerKey.startsWith(p))) {
                setLearningTriggerKey(null);
            }
        }
    }, [learningKey, learningTriggerKey]);

    const activeFilterModel = globalFilter.model === 4 ? 0 : (globalFilter.model ?? 0);
    const isPreFilterEnabled = activeFilterModel !== 0;
    const isDjFilterEnabled = !isGranular && Boolean(cfg.djFilterEnabled);

    // Bi-directional MIDI-In Translation & Hardware Telemetry Listener
    useEffect(() => {
        if (!midi?.subscribe) {
            return undefined;
        }
        return midi.subscribe((msg) => {
            // 1. Pad/Button Trigger Learn (accepts Note On or CC > 0)
            if (learningTriggerKey) {
                if (msg.type === 'noteon') {
                    setLearnedTriggerMap((prev) => ({
                        ...prev,
                        [learningTriggerKey]: { type: 'note', num: msg.note }
                    }));
                    setLearningTriggerKey(null);
                    return;
                }
                if (msg.type === 'cc' && msg.value > 0) {
                    setLearnedTriggerMap((prev) => ({
                        ...prev,
                        [learningTriggerKey]: { type: 'cc', num: msg.cc }
                    }));
                    setLearningTriggerKey(null);
                    return;
                }
            }

            // 2. Continuous CC Learn (for rotary knobs)
            if (learningKey && msg.type === 'cc') {
                setLearnedInCcMap((prev) => ({ ...prev, [learningKey]: msg.cc }));
                setLearningKey(null);
                return;
            }

            // Dispatch any bound Note On or CC > 0 trigger across Slots, Filter Pads, DJ Filter, and FX Bypasses
            const dispatchTrigger = (incomingType, incomingNum) => {
                const matches = (key) => {
                    const trig = learnedTriggerMap[key];
                    return trig?.type === incomingType && trig.num === incomingNum;
                };

                // Slot buttons
                for (let idx = 0; idx < activeSlotCount; idx++) {
                    if (matches(`slot:${idx}`)) {
                        selectSlot(idx);
                    }
                }

                // Pre-FX Filter pads
                for (const def of FILTER_PAD_DEFS) {
                    if (matches(`flt:model:${def.model}`)) {
                        selectFilterModel(def.model);
                    }
                }

                // Post-FX DJ Filter toggle pad
                if (matches('flt:dj:toggle')) {
                    toggleDjFilter();
                }

                // FX 1 & FX 2 Bypass buttons
                if (matches('fx1:bypass')) {
                    toggleFxBypass('fx1Bypass', 64);
                }
                if (matches('fx2:bypass')) {
                    toggleFxBypass('fx2Bypass', 65);
                }

                // Audio In Routing pads
                for (const opt of audioInRoutingOptions) {
                    if (matches(`audioin:route:${opt.value}`)) {
                        selectAudioInRouting(opt.value);
                    }
                }
            };

            // 3. Incoming Note On -> Trigger bindings
            if (msg.type === 'noteon') {
                dispatchTrigger('note', msg.note);
            }

            // 4. Incoming Program Change switches active slot on HUD
            if (msg.type === 'pc' && msg.channel === midi.channel) {
                setActiveSlotIdx(msg.program % activeSlotCount);
            }

            // 5. Incoming SysEx telemetry from Citadel RP2040:
            // Format: F0 7D 4B 32 10 <slot> <eng> <fx1> <fx2> <assignable[0..7]> <basePots[0..5]> [knobMap[0..7]] F7
            if (msg.type === 'sysex' && msg.raw?.length >= 9) {
                const r = msg.raw;
                if (r[1] === 0x7d && r[2] === 0x4b && r[3] === 0x32 && r[4] === 0x10) {
                    const hwSlot = r[5] % activeSlotCount;
                    const hwEngine = r[6];
                    const hwFx1 = r[7];
                    const hwFx2 = r[8];
                    const hwKnobMap = r.length >= 31
                        ? Array.from({ length: 8 }, (_, s) => r[23 + s])
                        : knobMap;

                    setActiveSlotIdx(hwSlot);
                    setSynthConfig((prev) => {
                        const base = prev || defaultSynthConfig;
                        const nextSlots = [...base.slots];
                        if (nextSlots[hwSlot]) {
                            nextSlots[hwSlot] = { ...nextSlots[hwSlot], engine: hwEngine };
                        }
                        const updated = hwEngine === 11
                            ? { ...base, slots: nextSlots, granularFx1: hwFx1, granularFx2: hwFx2 }
                            : { ...base, slots: nextSlots, fx1: hwFx1, fx2: hwFx2 };
                        if (r.length >= 31) {
                            updated.knobMap = hwKnobMap;
                        }
                        return updated;
                    });

                    // Sync all 14 faceplate pots + mapped target parameters if extended frame is present
                    if (r.length >= 23) {
                        setPanelValues((prev) => {
                            const next = { ...prev };
                            for (let s = 0; s < ASSIGNABLE_PANEL_KEYS.length; s++) {
                                next[ASSIGNABLE_PANEL_KEYS[s]] = r[9 + s];
                            }
                            for (let b = 0; b < BASE_TELEMETRY_KEYS.length; b++) {
                                next[BASE_TELEMETRY_KEYS[b]] = r[17 + b];
                            }
                            return next;
                        });
                        const prevHw = lastHwAssignableRef.current;
                        const nextHw = Array.from({ length: 8 }, (_, s) => r[9 + s]);
                        lastHwAssignableRef.current = nextHw;
                        if (prevHw) {
                            for (let s = 0; s < 8; s++) {
                                if (prevHw[s] !== nextHw[s]) {
                                    applyHardwareTargetToHud(hwKnobMap[s], nextHw[s], hwEngine);
                                }
                            }
                        }
                    }
                }
            }

            // 5b. Incoming SysEx telemetry from FX Wizard RP2040:
            // Format: F0 7D 4B 32 11 <slot> <fxIdx> <panel[0..7]> <basePots[0..5]> [knobMap[0..7]] F7
            if (msg.type === 'sysex' && msg.raw?.length >= 22) {
                const r = msg.raw;
                if (r[1] === 0x7d && r[2] === 0x4b && r[3] === 0x32 && r[4] === 0x11 && isFxWizard) {
                    const hwSlot = r[5] % activeSlotCount;
                    const hwFxIdx = r[6];
                    setActiveSlotIdx(hwSlot);
                    if (r.length >= 30) {
                        setFxWizardKnobMap(Array.from({ length: 8 }, (_, s) => r[21 + s]));
                    }
                    setSlots((prev) => {
                        const list = Array.isArray(prev) ? [...prev] : [...defaultSlots];
                        if (list[hwSlot] && list[hwSlot].effect !== hwFxIdx) {
                            list[hwSlot] = { ...list[hwSlot], effect: hwFxIdx };
                        }
                        return list;
                    });
                    setPanelValues((prev) => {
                        const next = { ...prev };
                        for (let s = 0; s < ASSIGNABLE_PANEL_KEYS.length; s++) {
                            next[ASSIGNABLE_PANEL_KEYS[s]] = r[7 + s];
                        }
                        for (let b = 0; b < BASE_TELEMETRY_KEYS.length; b++) {
                            next[BASE_TELEMETRY_KEYS[b]] = r[15 + b];
                        }
                        return next;
                    });
                    setGlobalFilter((prev) => ({ ...prev, cutoff: r[14] }));
                }
            }

            // 5c. Incoming SysEx scales & quantizer snapshot (F0 7D 4B 32 12 <9x2B masks> <en> <mode> <root> <2B activeMask> F7)
            if (msg.type === 'sysex' && msg.raw?.length >= 29) {
                const r = msg.raw;
                if (r[1] === 0x7d && r[2] === 0x4b && r[3] === 0x32 && r[4] === 0x12) {
                    const knownPool = [
                        ...(Array.isArray(scales) ? scales.map((s) => ({ name: s.name, mask: s.semitones })) : []),
                        ...sharedScales.map((s) => ({ name: s.name, mask: s.semitones })),
                        ...cvScales,
                        ...apc64Scales
                    ];
                    const parsedBank = [];
                    let anyHwScale = false;
                    for (let i = 0; i < 9; i++) {
                        const mask = (r[5 + i * 2] & 0x7f) | ((r[6 + i * 2] & 0x1f) << 7);
                        if (mask !== 0) anyHwScale = true;
                        const resolvedMask = mask === 0 ? (apc64Scales[i]?.mask ?? 0xfff) : mask;
                        const match = knownPool.find((k) => k.mask === resolvedMask);
                        parsedBank.push({
                            name: match?.name || `Custom ${i + 1} (0x${resolvedMask.toString(16)})`,
                            mask: resolvedMask
                        });
                    }
                    setHwScaleBank(parsedBank);
                    setHwHasCustomScales(anyHwScale);
                    const activeMask = (r[26] & 0x7f) | ((r[27] & 0x1f) << 7);
                    setQuantizer((prev) => ({
                        ...prev,
                        enabled: r[23] === 1,
                        mode: r[24] === 1 ? 1 : 0,
                        root: r[25] % 12,
                        scaleMask: activeMask || prev.scaleMask
                    }));
                    if (r.length >= 31) {
                        setHwSeqDiag({
                            rhythms: r[28],
                            seqLen: r[29]
                        });
                    }
                }
            }

            if (msg.type === 'sysex' && msg.raw?.length >= 9) {
                const r = msg.raw;
                if (r[1] === 0x7d && r[2] === 0x4b && r[3] === 0x32 && r[4] === 0x13) {
                    const knownPool = [
                        ...(Array.isArray(scales) ? scales.map((s) => ({ name: s.name, mask: s.semitones })) : []),
                        ...sharedScales.map((s) => ({ name: s.name, mask: s.semitones })),
                        ...cvScales,
                        ...apc64Scales
                    ];
                    const extraCount = r[5] & 0x7f;
                    const extraScales = [];
                    for (let i = 0; i < extraCount && (7 + i * 2) < r.length; i++) {
                        const mask = (r[6 + i * 2] & 0x7f) | ((r[7 + i * 2] & 0x1f) << 7);
                        const resolvedMask = mask === 0 ? 0xfff : mask;
                        const match = knownPool.find((k) => k.mask === resolvedMask);
                        extraScales.push({
                            name: match?.name || `Custom ${10 + i} (0x${resolvedMask.toString(16)})`,
                            mask: resolvedMask
                        });
                    }
                    setHwScaleBank((prev) => {
                        const base = Array.isArray(prev) ? prev.slice(0, 9) : [];
                        return [...base, ...extraScales];
                    });
                }
            }

            // 6. Inbound CC -> Translate to matched triggers, faceplate, filter, engine, or FX knobs
            if (msg.type === 'cc') {
                // 6a. CC-triggered pads & buttons (on CC > 0)
                if (msg.value > 0) {
                    dispatchTrigger('cc', msg.cc);
                }

                // 6b. Master FX Mix CC 63 syncs both FX mix knobs
                if (msg.cc === 63) {
                    syncAllFxMixState(msg.value);
                }

                // 6c. Faceplate knobs
                const matchedPanelKeys = Object.keys(PANEL_KNOB_TARGETS).filter((k) => {
                    if (learnedInCcMap[k] !== undefined) {
                        return learnedInCcMap[k] === msg.cc;
                    }
                    return Boolean(stockConfig?.panel?.[k]?.cc === msg.cc);
                });
                if (matchedPanelKeys.length > 0) {
                    setPanelValues((prev) => {
                        const next = { ...prev };
                        matchedPanelKeys.forEach((k) => {
                            next[k] = msg.value;
                        });
                        return next;
                    });
                    matchedPanelKeys.forEach((k) => {
                        if (learnedInCcMap[k] === undefined) {
                            return;
                        }
                        const citadelCc = resolveOutboundCitadelCc(k);
                        if (citadelCc === 63) {
                            syncAllFxMixState(msg.value);
                        }
                        if (citadelCc !== undefined && midi.isConnected) {
                            midi.sendCC(citadelCc, msg.value);
                        }
                    });
                }

                // 6c-stock. Stock target extra CCs (Wave Bard / Alchemist)
                if (stockConfig) {
                    stockConfig.extra.forEach((item) => {
                        const learnKey = `extra:${firmwareTarget}:${item.id}`;
                        const learned = learnedInCcMap[learnKey];
                        if ((learned !== undefined && learned === msg.cc) || (learned === undefined && msg.cc === item.cc)) {
                            setExtraKnobValues((prev) => ({ ...prev, [learnKey]: msg.value }));
                            if (learned !== undefined && midi.isConnected) {
                                midi.sendCC(item.cc, msg.value);
                            }
                        }
                    });
                }

                // 6d. Pre-FX Global Filter (Custom Synth: 60/61/62, FX Wizard: 20/97/98)
                if (isPreFilterEnabled) {
                    const cutCc = isFxWizard ? 20 : 60;
                    const resCc = isFxWizard ? 97 : 61;
                    const drvCc = isFxWizard ? 98 : 62;
                    const cutLearned = learnedInCcMap['flt:pre:cutoff'];
                    if ((cutLearned !== undefined && cutLearned === msg.cc) || (cutLearned === undefined && msg.cc === cutCc)) {
                        setGlobalFilter((prev) => ({ ...prev, cutoff: msg.value }));
                        if (cutLearned !== undefined && midi.isConnected) {
                            midi.sendCC(cutCc, msg.value);
                        }
                    }
                    const resLearned = learnedInCcMap['flt:pre:resonance'];
                    if ((resLearned !== undefined && resLearned === msg.cc) || (resLearned === undefined && msg.cc === resCc)) {
                        setGlobalFilter((prev) => ({ ...prev, resonance: msg.value }));
                        if (resLearned !== undefined && midi.isConnected) {
                            midi.sendCC(resCc, msg.value);
                        }
                    }
                    const drvLearned = learnedInCcMap['flt:pre:drive'];
                    if ((drvLearned !== undefined && drvLearned === msg.cc) || (drvLearned === undefined && msg.cc === drvCc)) {
                        setGlobalFilter((prev) => ({ ...prev, drive: msg.value }));
                        if (drvLearned !== undefined && midi.isConnected) {
                            midi.sendCC(drvCc, msg.value);
                        }
                    }
                }

                // 6e. Post-FX DJ Filter (Sweep CC 123, Resonance CC 124)
                if (isDjFilterEnabled) {
                    const sweepLearned = learnedInCcMap['flt:dj:cutoff'];
                    if ((sweepLearned !== undefined && sweepLearned === msg.cc) || (sweepLearned === undefined && msg.cc === 123)) {
                        const pct = Math.round((msg.value / 127) * 100);
                        setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), djFilterCutoff: pct }));
                        if (sweepLearned !== undefined && midi.isConnected) {
                            midi.sendCC(123, pct === 50 ? 64 : msg.value);
                        }
                    }
                    const djResLearned = learnedInCcMap['flt:dj:resonance'];
                    if ((djResLearned !== undefined && djResLearned === msg.cc) || (djResLearned === undefined && msg.cc === 124)) {
                        const pct = Math.round((msg.value / 127) * 100);
                        setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), djFilterResonance: pct }));
                        if (djResLearned !== undefined && midi.isConnected) {
                            midi.sendCC(124, msg.value);
                        }
                    }
                }

                // 6e-bis. Artificer External Audio In Routing (CC 66) & Level (CC 67)
                if (!isFxWizard && !isStockTarget) {
                    if (msg.cc === 66 && learnedInCcMap['audioin:0:level'] !== 66) {
                        const r = msg.value <= 3
                            ? msg.value
                            : (msg.value < 32 ? 0 : (msg.value < 64 ? 1 : (msg.value < 96 ? 2 : 3)));
                        setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), audioInRouting: r }));
                    }
                    const inLvlLearned = learnedInCcMap['audioin:0:level'];
                    if ((inLvlLearned !== undefined && inLvlLearned === msg.cc) || (inLvlLearned === undefined && msg.cc === 67)) {
                        const pct = Math.round((msg.value / 127) * 100);
                        setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), audioInLevel: pct }));
                        if (inLvlLearned !== undefined && midi.isConnected) {
                            midi.sendCC(67, msg.value);
                        }
                    }
                }

                // 6f. Active Engine Deep params (via learned inbound CC OR direct native CC)
                const engCcBase = activeEngine.ccBase ?? (activeEngine.index < 2 ? 40 + activeEngine.index * 4 : 90 + (activeEngine.index - 2) * 4);
                activeEngine.params.forEach((param, idx) => {
                    const learnKey = `eng:${activeEngine.index}:${param.id}`;
                    const outCc = param.cc !== undefined ? param.cc : (engCcBase + idx);
                    const learnedIn = learnedInCcMap[learnKey];
                    const isLearnedMatch = learnedIn !== undefined && learnedIn === msg.cc;
                    const isDirectMatch = learnedIn === undefined && outCc === msg.cc;

                    if (isLearnedMatch || isDirectMatch) {
                        const scaled = midiToParam(param, msg.value);
                        updateDeepParam(`synth-${activeEngine.index}`, activeEngine.params, param, scaled);
                        if (isLearnedMatch && midi.isConnected) {
                            midi.sendCC(outCc, paramToMidi(param, scaled));
                        }
                    }
                });

                // 6g. Active FX1 / FX2 Deep params (via learned inbound CC OR direct native CC)
                [fxBlock1, fxBlock2].forEach((block) => {
                    block.params.forEach((param, idx) => {
                        const learnKey = `fx${block.slotNum}:${block.fx.index}:${param.id}`;
                        const outCc = param.cc !== undefined ? param.cc : (block.ccBase + idx);
                        const learnedIn = learnedInCcMap[learnKey];
                        const isLearnedMatch = learnedIn !== undefined && learnedIn === msg.cc;
                        const isDirectMatch = learnedIn === undefined && outCc === msg.cc;

                        if (isLearnedMatch || isDirectMatch) {
                            const scaled = midiToParam(param, msg.value);
                            updateDeepParam(block.key, block.params, param, scaled);
                            if (isLearnedMatch && midi.isConnected) {
                                midi.sendCC(outCc, paramToMidi(param, scaled));
                            }
                        }
                    });
                });
                // 6h. FX Wizard Active Effect Deep params
                if (isFxWizard) {
                    activeFxWizardDef.params.forEach((param, idx) => {
                        const learnKey = `fxwiz:${activeFxWizardDef.index}:${param.id}`;
                        const outCc = 40 + activeFxWizardDef.index * 4 + idx;
                        const learnedIn = learnedInCcMap[learnKey];
                        const isLearnedMatch = learnedIn !== undefined && learnedIn === msg.cc;
                        const isDirectMatch = learnedIn === undefined && outCc === msg.cc;
                        if (isLearnedMatch || isDirectMatch) {
                            const scaled = midiToParam(param, msg.value);
                            updateFxWizardDeepParam(activeFxWizardDef, param, scaled);
                            if (isLearnedMatch && midi.isConnected) {
                                midi.sendCC(outCc, paramToMidi(param, scaled));
                            }
                        }
                    });
                }
            }
        });
    }, [
        isFxWizard,
        midi,
        learningKey,
        learningTriggerKey,
        learnedTriggerMap,
        selectSlot,
        selectFilterModel,
        toggleDjFilter,
        toggleFxBypass,
        activeSlotCount,
        learnedInCcMap,
        resolveOutboundCitadelCc,
        knobMap,
        applyHardwareTargetToHud,
        syncAllFxMixState,
        isPreFilterEnabled,
        isDjFilterEnabled,
        activeEngine,
        activeFxWizardDef,
        updateFxWizardDeepParam,
        fxBlock1,
        fxBlock2,
        updateDeepParam,
        setSlots,
        setSynthConfig,
        setGlobalFilter
    ]);

    const handlePanelKnobChange = useCallback((key, val) => {
        setPanelValues((prev) => ({ ...prev, [key]: val }));
        const citadelCc = resolveOutboundCitadelCc(key);
        if (citadelCc === 63) {
            syncAllFxMixState(val);
        }
        if (!midi?.isConnected) {
            return;
        }
        if (citadelCc !== undefined) {
            midi.sendCC(citadelCc, val);
        }
    }, [midi, resolveOutboundCitadelCc, syncAllFxMixState]);

    const handleEngineParamChange = (param, idx, val) => {
        const key = `synth-${activeEngine.index}`;
        updateDeepParam(key, activeEngine.params, param, val);
        if (midi?.isConnected) {
            const ccBase = activeEngine.ccBase ?? (activeEngine.index < 2 ? 40 + activeEngine.index * 4 : 90 + (activeEngine.index - 2) * 4);
            const cc = param.cc !== undefined ? param.cc : (ccBase + idx);
            midi.sendCC(cc, paramToMidi(param, val));
        }
    };

    const handleFxParamChange = (block, param, idx, val) => {
        updateDeepParam(block.key, block.params, param, val);
        if (midi?.isConnected) {
            const cc = param.cc !== undefined ? param.cc : (block.ccBase + idx);
            midi.sendCC(cc, paramToMidi(param, val));
        }
    };

    const formatPanelTag = (key, defaultTag, inLearn) => {
        const inCc = learnedInCcMap[key];
        const outCc = resolveOutboundCitadelCc(key);
        if (inCc !== undefined) {
            return outCc !== undefined ? `IN:${inCc}→${outCc}` : `IN:${inCc}`;
        }
        if (inLearn) {
            return 'LEARN';
        }
        return defaultTag;
    };

    const formatDeepTag = (learnKey, outCc, inLearn) => {
        const inCc = learnedInCcMap[learnKey];
        if (inCc !== undefined) {
            return `IN:${inCc}→${outCc}`;
        }
        if (inLearn) {
            return 'LEARN';
        }
        return `CC ${outCc}`;
    };

    const formatTriggerBadge = (trigKey) => {
        if (learningTriggerKey === trigKey) {
            return 'HIT';
        }
        const bound = learnedTriggerMap[trigKey];
        if (bound) {
            return bound.type === 'note' ? `N:${bound.num}` : `C:${bound.num}`;
        }
        return '—';
    };

    const engineSaved = synthDeepParams?.[`synth-${activeEngine.index}`] || {};
    const availableFilters = filterModels.filter((m) => m.index !== 4);

    const getFxWizardTargetOptions = () => {
        const ml = activeFxWizardDef.mainLabels || {};
        const mainOpts = [
            { id: 4, label: ml.time || 'Time / Rate', group: 'Active Effect' },
            { id: 5, label: ml.feedback || 'Feedback / Depth', group: 'Active Effect' },
            { id: 3, label: ml.amount || 'Amount / Mix', group: 'Active Effect' },
            { id: 6, label: 'Stereo', group: 'Active Effect' },
            { id: 1, label: 'Time Mod', group: 'Active Effect' },
            { id: 2, label: 'Feedback Mod', group: 'Active Effect' },
            { id: 7, label: 'Amount Mod', group: 'Active Effect' }
        ];
        const deepOpts = activeFxWizardDef.params.map((p, idx) => ({
            id: 11 + idx,
            label: p.label,
            group: 'Effect Deep'
        }));
        const filterOpts = [
            { id: 8, label: 'Filter Cutoff', group: 'Filters' },
            { id: 9, label: 'Filter Resonance', group: 'Filters' },
            { id: 10, label: 'Filter Drive', group: 'Filters' }
        ];
        const noneOpts = [{ id: 0, label: 'Unassigned', group: 'None' }];
        return [...mainOpts, ...deepOpts, ...filterOpts, ...noneOpts];
    };

    const fxWizardTargetOptions = isFxWizard ? getFxWizardTargetOptions() : [];
    const getFxWizardTargetLabel = (slotIdx) => {
        const id = fxWizardKnobMap[slotIdx] ?? FX_WIZARD_DEFAULT_KNOB_MAP[slotIdx];
        const found = fxWizardTargetOptions.find((t) => t.id === id);
        return found ? found.label : 'Unassigned';
    };

    const ASSIGN_GROUPS = ['Synth & Mod', 'Engine Deep', 'Filters', 'FX', 'None'];
    const FX_ASSIGN_GROUPS = ['Active Effect', 'Effect Deep', 'Filters', 'None'];
    const renderAssignSelect = (slotIdx) => {
        if (!faceplateAssign || slotIdx === undefined) {
            return null;
        }
        if (isFxWizard) {
            return (
                <select
                    aria-label={`Assign knob slot ${slotIdx + 1}`}
                    className={style.assignSelect}
                    value={fxWizardKnobMap[slotIdx] ?? FX_WIZARD_DEFAULT_KNOB_MAP[slotIdx]}
                    onChange={(e) => handleKnobAssignChange(slotIdx, Number(e.target.value))}
                >
                    {FX_ASSIGN_GROUPS.map((group) => (
                        <optgroup key={group} label={group}>
                            {fxWizardTargetOptions
                                .filter((t) => t.group === group)
                                .map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.label}
                                    </option>
                                ))}
                        </optgroup>
                    ))}
                </select>
            );
        }
        return (
            <select
                aria-label={`Assign knob slot ${slotIdx + 1}`}
                className={style.assignSelect}
                value={knobMap[slotIdx] ?? 0}
                onChange={(e) => handleKnobAssignChange(slotIdx, Number(e.target.value))}
            >
                {ASSIGN_GROUPS.map((group) => (
                    <optgroup key={group} label={group}>
                        {knobTargets
                            .filter((t) => t.group === group)
                            .map((t) => (
                                <option key={t.id} value={t.id}>
                                    {t.label}
                                </option>
                            ))}
                    </optgroup>
                ))}
            </select>
        );
    };

    const isFaceplateLearn = learnSection === 'faceplate';
    const isEngineLearn = learnSection === 'engine';
    const isFxWizardLearn = learnSection === 'fxwiz';
    const isFiltersLearn = learnSection === 'filters';
    const isAudioInLearn = learnSection === 'audioin';

    const hasMainLearned =
        Object.keys(learnedInCcMap).some((k) => k.startsWith('pot')) ||
        Object.keys(learnedTriggerMap).some((k) => k.startsWith('slot:'));
    const hasFiltersLearned =
        Object.keys(learnedInCcMap).some((k) => k.startsWith('flt:')) ||
        Object.keys(learnedTriggerMap).some((k) => k.startsWith('flt:'));
    const hasAudioInLearned =
        Object.keys(learnedInCcMap).some((k) => k.startsWith('audioin:')) ||
        Object.keys(learnedTriggerMap).some((k) => k.startsWith('audioin:'));
    const enginePrefix = `eng:${activeEngine.index}:`;
    const hasEngineLearned = Object.keys(learnedInCcMap).some((k) => k.startsWith(enginePrefix));
    const fxWizardPrefix = `fxwiz:${activeFxWizardDef.index}:`;
    const hasFxWizardLearned =
        Object.keys(learnedInCcMap).some((k) => k.startsWith(fxWizardPrefix));

    const leftRows = [
        {
            shift: { key: 'pot1_shift', tag: 'P1·S', label: stockConfig ? stockConfig.panel.pot1_shift.label : 'Input Gain' },
            main: { key: 'pot1_main', tag: 'P1', label: stockConfig ? stockConfig.panel.pot1_main.label : (isFxWizard ? getFxWizardTargetLabel(0) : getTargetLabel(0)), slotIdx: 0 }
        },
        {
            shift: { key: 'pot2_shift', tag: 'P2·S', label: stockConfig ? stockConfig.panel.pot2_shift.label : (isFxWizard ? getFxWizardTargetLabel(5) : getTargetLabel(5)), slotIdx: 5 },
            main: { key: 'pot2_main', tag: 'P2', label: stockConfig ? stockConfig.panel.pot2_main.label : (isFxWizard ? getFxWizardTargetLabel(1) : getTargetLabel(1)), slotIdx: 1 }
        },
        {
            shift: { key: 'pot3_shift', tag: 'P3·S', label: stockConfig ? stockConfig.panel.pot3_shift.label : 'Rhythm' },
            main: { key: 'pot3_main', tag: 'P3', label: stockConfig ? stockConfig.panel.pot3_main.label : 'LFO Mod' }
        }
    ];

    const rightRows = [
        {
            main: { key: 'pot5_main', tag: 'P5', label: stockConfig ? stockConfig.panel.pot5_main.label : (isFxWizard ? getFxWizardTargetLabel(3) : getTargetLabel(3)), slotIdx: 3 },
            shift: { key: 'pot5_shift', tag: 'P5·S', label: stockConfig ? stockConfig.panel.pot5_shift.label : 'Out Volume' }
        },
        {
            main: { key: 'pot6_main', tag: 'P6', label: stockConfig ? stockConfig.panel.pot6_main.label : (isFxWizard ? getFxWizardTargetLabel(4) : getTargetLabel(4)), slotIdx: 4 },
            shift: { key: 'pot6_shift', tag: 'P6·S', label: stockConfig ? stockConfig.panel.pot6_shift.label : (isFxWizard ? getFxWizardTargetLabel(7) : getTargetLabel(7)), slotIdx: 7 }
        },
        {
            main: { key: 'pot7_main', tag: 'P7', label: stockConfig ? stockConfig.panel.pot7_main.label : 'LFO Rate' },
            shift: { key: 'pot7_shift', tag: 'P7·S', label: stockConfig ? stockConfig.panel.pot7_shift.label : 'Tempo' }
        }
    ];

    const renderFxCard = (block, bypassKey, bypassCc) => {
        const sectionId = `fx${block.slotNum}`;
        const isSectionLearn = learnSection === sectionId;
        const isBypassed = Boolean(cfg[bypassKey]);
        const saved = synthDeepParams?.[block.key] || {};
        const fxPrefix = `fx${block.slotNum}:${block.fx.index}:`;
        const bypassTrigKey = `fx${block.slotNum}:bypass`;
        const hasFxLearned =
            Object.keys(learnedInCcMap).some((k) => k.startsWith(fxPrefix)) ||
            Boolean(learnedTriggerMap[bypassTrigKey]);

        const fxThemeKey = getFxThemeKey(block.fx.name);
        const fxThemeClass = FX_THEME_CLASS[fxThemeKey] ? style[FX_THEME_CLASS[fxThemeKey]] : null;
        const screwTheme = fxThemeKey === 'dark-reverb' ? 'brass' : fxThemeKey === 'june-chorus' ? 'steel' : 'gun';

        return (
            <section className={classNames(style.sectionCard, fxThemeClass, { [style.fxCardBypassed]: isBypassed })}>
                {renderCornerScrews(screwTheme)}
                <div className={style.sectionHeader}>
                    <div className={style.sectionTitle}>
                        <span style={{ opacity: 0.65, fontFamily: 'var(--font-mono)', fontSize: '0.85em' }}>
                            FX {block.slotNum}
                        </span>
                        <FxHeaderLogo name={block.fx.name} fallbackColor={block.fx.color} />
                        {isGranular && (
                            <span style={{ fontSize: '0.72em', fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>
                                (GRANULAR)
                            </span>
                        )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45em' }}>
                        <button
                            type="button"
                            className={classNames(style.hwButton, style.learnBtn, {
                                [style.hwButtonCoral]: isSectionLearn
                            })}
                            onClick={() => toggleSectionLearn(sectionId)}
                            title="Toggle MIDI Learn for this FX slot"
                        >
                            {isSectionLearn ? 'DONE' : 'LEARN'}
                        </button>
                        {hasFxLearned && (
                            <button
                                type="button"
                                className={classNames(style.hwButton, style.learnBtn)}
                                onClick={() => clearLearnPrefixes([fxPrefix], [bypassTrigKey])}
                                title={`Clear learned bindings for FX ${block.slotNum}`}
                            >
                                CLEAR
                            </button>
                        )}
                        <button
                            type="button"
                            className={classNames(style.hwButton, {
                                [style.hwButtonCoral]: isBypassed,
                                [style.learnTargetBtn]: isSectionLearn,
                                [style.learnTargetBtnBound]: isSectionLearn && Boolean(learnedTriggerMap[bypassTrigKey]),
                                [style.learnTargetBtnArmed]: learningTriggerKey === bypassTrigKey
                            })}
                            onClick={() => {
                                if (isSectionLearn) {
                                    handleTriggerLearnClick(bypassTrigKey);
                                } else {
                                    toggleFxBypass(bypassKey, bypassCc);
                                }
                            }}
                        >
                            {isSectionLearn
                                ? `${isBypassed ? 'BYP' : 'ACT'} [${formatTriggerBadge(bypassTrigKey)}]`
                                : (isBypassed ? 'BYPASSED' : 'ACTIVE')}
                        </button>
                    </div>
                </div>

                <div className={style.oledStrip}>
                    <span>{isBypassed ? 'STATUS: BYPASSED' : 'STATUS: ACTIVE'}</span>
                    <span>
                        {block.params.length > 0
                            ? `${block.params.length} PARAMS · MIX ${saved.mix ?? saved.amount ?? 50}%`
                            : 'THRU'}
                    </span>
                </div>

                {block.params.length === 0 ? (
                    <div style={{ opacity: 0.6, fontSize: '0.82em', padding: '0.8em 0' }}>
                        Bypass / Thru — no deep parameters exposed.
                    </div>
                ) : (
                    <div className={style.fxKnobStrip}>
                        {(() => {
                            const entries = block.params.map((param, idx) => ({ param, idx }));
                            const mixEntries = entries.filter(({ param }) => param.id === 'mix' || param.id === 'amount');
                            const otherEntries = entries.filter(({ param }) => param.id !== 'mix' && param.id !== 'amount');
                            const ordered = otherEntries.length >= 6
                                ? [...otherEntries.slice(0, 5), ...mixEntries, ...otherEntries.slice(5)]
                                : [...otherEntries, ...mixEntries];
                            return ordered;
                        })().map(({ param, idx }) => {
                            const val = saved[param.id] ?? param.default;
                            const outCc = param.cc !== undefined ? param.cc : (block.ccBase + idx);
                            const learnKey = `${fxPrefix}${param.id}`;
                            return (
                                <HudKnob
                                    key={param.id}
                                    tag={formatDeepTag(learnKey, outCc, isSectionLearn)}
                                    label={param.label}
                                    value={val}
                                    min={param.min}
                                    max={param.max}
                                    step={param.step}
                                    defaultValue={param.default}
                                    displayValue={formatParamValue(param, val)}
                                    accentColor={block.fx.color}
                                    learnMode={isSectionLearn}
                                    isBound={learnedInCcMap[learnKey] !== undefined}
                                    isLearning={learningKey === learnKey}
                                    onLearnClick={() => handleKnobLearnClick(learnKey)}
                                    onChange={(nextVal) => handleFxParamChange(block, param, idx, nextVal)}
                                />
                            );
                        })}
                    </div>
                )}
            </section>
        );
    };

    const currentFilterDef = availableFilters.find((f) => f.index === activeFilterModel) || availableFilters[0];
    const djToggleTrigKey = 'flt:dj:toggle';

    const captureHudPresetData = () => {
        const base = {
            panelValues: { ...panelValues },
            activeSlotIdx: clampedSlotIdx
        };
        if (stockConfig) {
            const extra = {};
            stockConfig.extra.forEach((item) => {
                const key = `extra:${firmwareTarget}:${item.id}`;
                extra[item.id] = extraKnobValues[key] ?? item.default;
            });
            return { ...base, extra };
        }
        if (isFxWizard) {
            return {
                ...base,
                fxEffectIndex: activeFxWizardDef.index,
                fxDeepValues: { ...activeFxWizardValues },
                globalFilter: { ...globalFilter },
                quantizer: { ...quantizer }
            };
        }
        return {
            ...base,
            synthDeepParams: JSON.parse(JSON.stringify(synthDeepParams || {})),
            synthFx: {
                fx1: cfg.fx1 ?? 0,
                fx2: cfg.fx2 ?? 0,
                granularFx1: cfg.granularFx1 ?? 1,
                granularFx2: cfg.granularFx2 ?? 3,
                fxRouting: cfg.fxRouting ?? 0,
                fx1Bypass: Boolean(cfg.fx1Bypass),
                fx2Bypass: Boolean(cfg.fx2Bypass),
                djFilterEnabled: isGranular ? false : Boolean(cfg.djFilterEnabled),
                djFilterCutoff: isGranular ? 50 : (cfg.djFilterCutoff ?? 50),
                djFilterResonance: isGranular ? 0 : (cfg.djFilterResonance ?? 0),
                audioInRouting: cfg.audioInRouting ?? 0,
                audioInLevel: cfg.audioInLevel ?? 100
            },
            globalFilter: { ...globalFilter },
            quantizer: { ...quantizer },
            internalPitchScale,
            internalPitchRoot
        };
    };

    const applyHudPreset = async (preset) => {
        if (!preset?.data) {
            return;
        }
        const d = preset.data;
        const msgs = [];

        if (!isStockTarget && typeof d.activeSlotIdx === 'number') {
            const nextSlot = Math.max(0, Math.min(activeSlotCount - 1, d.activeSlotIdx));
            setActiveSlotIdx(nextSlot);
            msgs.push({ type: 'pc', value: nextSlot });
        }

        if (d.panelValues && typeof d.panelValues === 'object') {
            setPanelValues((prev) => ({ ...prev, ...d.panelValues }));
            Object.entries(d.panelValues).forEach(([k, v]) => {
                const cc = resolveOutboundCitadelCc(k);
                if (cc !== undefined && typeof v === 'number') {
                    msgs.push({ type: 'cc', cc, value: v });
                }
            });
        }

        if (stockConfig && d.extra) {
            const updates = {};
            stockConfig.extra.forEach((item) => {
                const val = d.extra[item.id] ?? item.default;
                updates[`extra:${firmwareTarget}:${item.id}`] = val;
                msgs.push({ type: 'cc', cc: item.cc, value: val });
            });
            setExtraKnobValues((prev) => ({ ...prev, ...updates }));
        } else if (isFxWizard) {
            if (d.fxDeepValues && d.fxEffectIndex !== undefined) {
                const fxDef = effects.find((e) => e.index === d.fxEffectIndex) || activeFxWizardDef;
                fxDef.params.forEach((p, pIdx) => {
                    const val = d.fxDeepValues[p.id] ?? p.default;
                    updateFxWizardDeepParam(fxDef, p, val);
                    msgs.push({ type: 'cc', cc: 40 + fxDef.index * 4 + pIdx, value: paramToMidi(p, val) });
                });
            }
            if (d.globalFilter) {
                setGlobalFilter((prev) => ({ ...prev, ...d.globalFilter }));
                msgs.push({ type: 'cc', cc: 71, value: d.globalFilter.model ?? 0 });
                msgs.push({ type: 'cc', cc: 20, value: d.globalFilter.cutoff ?? 64 });
                msgs.push({ type: 'cc', cc: 97, value: d.globalFilter.resonance ?? 31 });
                msgs.push({ type: 'cc', cc: 98, value: d.globalFilter.drive ?? 0 });
                msgs.push({ type: 'cc', cc: 99, value: d.globalFilter.knobBehavior ?? 0 });
            }
            if (d.quantizer) {
                setQuantizer((prev) => ({ ...prev, ...d.quantizer }));
                msgs.push({ type: 'cc', cc: 35, value: d.quantizer.enabled ? 127 : 0 });
                msgs.push({ type: 'cc', cc: 38, value: d.quantizer.mode === 1 ? 127 : 0 });
                const qIdx = activeCvScales.findIndex((s) => s.mask === d.quantizer.scaleMask);
                if (qIdx >= 0) {
                    msgs.push({ type: 'cc', cc: 36, value: Math.ceil((qIdx * 128) / activeCvScales.length) });
                }
                msgs.push({ type: 'cc', cc: 37, value: (d.quantizer.root ?? 0) % 12 });
                msgs.push({ type: 'cc', cc: 39, value: Math.max(0, Math.min(127, Math.round(((d.quantizer.steps ?? 220) - 100) / 4))) });
            }
        } else {
            if (d.synthDeepParams) {
                setSynthDeepParams(d.synthDeepParams);
                const engIdx = typeof d.activeSlotIdx === 'number'
                    ? (cfg.slots?.[Math.min(d.activeSlotIdx, activeSlotCount - 1)]?.engine ?? activeEngine.index)
                    : activeEngine.index;
                const engDef = synthEngines.find((e) => e.index === engIdx) || activeEngine;
                const engSaved = d.synthDeepParams[`synth-${engDef.index}`] || {};
                const engCcBase = engDef.ccBase ?? (engDef.index < 2 ? 40 + engDef.index * 4 : 90 + (engDef.index - 2) * 4);
                engDef.params.forEach((p, idx) => {
                    const val = engSaved[p.id] ?? p.default;
                    msgs.push({ type: 'cc', cc: p.cc !== undefined ? p.cc : (engCcBase + idx), value: paramToMidi(p, val) });
                });
                [fxBlock1, fxBlock2].forEach((block) => {
                    const saved = d.synthDeepParams[block.key] || {};
                    block.params.forEach((p, idx) => {
                        const val = saved[p.id] ?? p.default;
                        msgs.push({ type: 'cc', cc: p.cc !== undefined ? p.cc : (block.ccBase + idx), value: paramToMidi(p, val) });
                    });
                });
            }
            if (d.synthFx) {
                setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), ...d.synthFx }));
                msgs.push({ type: 'cc', cc: 73, value: d.synthFx.fxRouting ?? 0 });
                msgs.push({ type: 'cc', cc: 64, value: d.synthFx.fx1Bypass ? 127 : 0 });
                msgs.push({ type: 'cc', cc: 65, value: d.synthFx.fx2Bypass ? 127 : 0 });
                msgs.push({ type: 'cc', cc: 122, value: d.synthFx.djFilterEnabled ? 127 : 0 });
                const djCut = d.synthFx.djFilterCutoff ?? 50;
                msgs.push({ type: 'cc', cc: 123, value: djCut === 50 ? 64 : Math.round((djCut / 100) * 127) });
                msgs.push({ type: 'cc', cc: 124, value: Math.round(((d.synthFx.djFilterResonance ?? 0) / 100) * 127) });
                msgs.push({ type: 'cc', cc: 66, value: d.synthFx.audioInRouting ?? 0 });
                msgs.push({ type: 'cc', cc: 67, value: Math.round(((d.synthFx.audioInLevel ?? 100) / 100) * 127) });
            }
            if (d.globalFilter) {
                setGlobalFilter((prev) => ({ ...prev, ...d.globalFilter }));
                msgs.push({ type: 'cc', cc: 71, value: d.globalFilter.model ?? 0 });
                msgs.push({ type: 'cc', cc: 60, value: d.globalFilter.cutoff ?? 64 });
                msgs.push({ type: 'cc', cc: 61, value: d.globalFilter.resonance ?? 31 });
                msgs.push({ type: 'cc', cc: 62, value: d.globalFilter.drive ?? 0 });
                msgs.push({ type: 'cc', cc: 72, value: d.globalFilter.knobBehavior ?? 0 });
            }
            if (d.quantizer) {
                setQuantizer((prev) => ({ ...prev, ...d.quantizer }));
                msgs.push({ type: 'cc', cc: 35, value: d.quantizer.enabled ? 127 : 0 });
                msgs.push({ type: 'cc', cc: 38, value: d.quantizer.mode === 1 ? 127 : 0 });
                const qIdx = activeCvScales.findIndex((s) => s.mask === d.quantizer.scaleMask);
                if (qIdx >= 0) {
                    msgs.push({ type: 'cc', cc: 36, value: Math.ceil((qIdx * 128) / activeCvScales.length) });
                }
                msgs.push({ type: 'cc', cc: 37, value: (d.quantizer.root ?? 0) % 12 });
                msgs.push({ type: 'cc', cc: 39, value: Math.max(0, Math.min(127, Math.round(((d.quantizer.steps ?? 220) - 100) / 4))) });
            }
            if (typeof d.internalPitchScale === 'number') {
                setInternalPitchScale(d.internalPitchScale);
                msgs.push({ type: 'cc', cc: 88, value: d.internalPitchScale });
            }
            if (typeof d.internalPitchRoot === 'number') {
                setInternalPitchRoot(d.internalPitchRoot);
                msgs.push({ type: 'cc', cc: 89, value: d.internalPitchRoot % 12 });
            }
        }

        if (midi?.isConnected) {
            setPresetStatus(`Sending ${msgs.length} CCs...`);
            await sendMidiMessagesPaced(midi, msgs);
            setPresetStatus(`Loaded "${preset.name}"`);
        } else {
            setPresetStatus(`Loaded "${preset.name}" (MIDI offline)`);
        }
    };

    const handleSaveOverwritePreset = () => {
        if (!selectedHudPresetId) {
            setNewPresetName(`Preset ${targetHudPresets.length + 1}`);
            setSavingNewPreset(true);
            return;
        }
        const data = captureHudPresetData();
        setHudPresetsByTarget((prev) => ({
            ...prev,
            [firmwareTarget]: (prev[firmwareTarget] || []).map((p) =>
                p.id === selectedHudPresetId ? { ...p, data } : p
            )
        }));
        setPresetStatus('Saved');
    };

    const handleSaveNewPreset = () => {
        const cleanName = newPresetName.trim() || `Preset ${targetHudPresets.length + 1}`;
        const newPreset = {
            id: createHudPresetId(),
            name: cleanName,
            data: captureHudPresetData()
        };
        setHudPresetsByTarget((prev) => ({
            ...prev,
            [firmwareTarget]: [...(prev[firmwareTarget] || []), newPreset]
        }));
        setSelectedHudPresetId(newPreset.id);
        setSavingNewPreset(false);
        setNewPresetName('');
        setPresetStatus(`Saved "${cleanName}"`);
    };

    const handleDeletePreset = () => {
        if (!selectedHudPresetId) {
            return;
        }
        setHudPresetsByTarget((prev) => ({
            ...prev,
            [firmwareTarget]: (prev[firmwareTarget] || []).filter((p) => p.id !== selectedHudPresetId)
        }));
        setSelectedHudPresetId('');
        setPresetStatus('Deleted');
    };

    const handleImportPresetsFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) {
            return;
        }
        try {
            const text = await file.text();
            const imported = parseImportedHudPresets(text, firmwareTarget);
            if (imported.length === 0) {
                setPresetStatus('No valid presets in file');
                return;
            }
            setHudPresetsByTarget((prev) => ({
                ...prev,
                [firmwareTarget]: [...(prev[firmwareTarget] || []), ...imported]
            }));
            setSelectedHudPresetId(imported[0].id);
            setPresetStatus(`Imported ${imported.length}`);
        } catch (err) {
            setPresetStatus(err?.message || 'Import failed');
        }
    };

    const renderQuantizerSection = () => (
        <section
            className={style.sectionCard}
            aria-label="Quantizer and Scales"
            style={{
                background: 'linear-gradient(180deg, rgba(192, 132, 252, 0.11) 0%, var(--bg-panel) 45%, rgba(192, 132, 252, 0.04) 100%)',
                borderColor: 'rgba(192, 132, 252, 0.36)',
                boxShadow: 'var(--shadow-raised), 0 0 22px rgba(192, 132, 252, 0.10)'
            }}
        >
            {renderCornerScrews('steel')}
            <div className={style.sectionHeader}>
                <div className={style.sectionTitle}>
                    <QuantizerHeaderLogo
                        label={isFxWizard ? 'CV OUT QUANTIZER' : 'CV & PITCH QUANTIZER'}
                    />
                </div>
                <button
                    type="button"
                    className={classNames(style.hwButton, {
                        [style.hwButtonActive]: Boolean(quantizer?.enabled)
                    })}
                    onClick={() => {
                        const nextEn = !quantizer?.enabled;
                        setQuantizer((prev) => ({ ...prev, enabled: nextEn }));
                        if (midi?.isConnected) midi.sendCC(35, nextEn ? 127 : 0);
                    }}
                    title="Toggle CV Out Quantizer (CC 35)"
                >
                    {quantizer?.enabled ? 'CV QUANT: ON' : 'CV QUANT: OFF'}
                </button>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75em', alignItems: 'center', marginTop: '0.35em' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2em', fontSize: '0.78em' }}>
                    <span style={{ opacity: 0.7 }}>CV Mode (CC 38)</span>
                    <select
                        value={quantizer?.mode ?? 0}
                        onChange={(e) => {
                            const m = Number(e.target.value);
                            setQuantizer((prev) => ({ ...prev, mode: m }));
                            if (midi?.isConnected) midi.sendCC(38, m === 1 ? 127 : 0);
                        }}
                    >
                        <option value={0}>Snap (Nearest)</option>
                        <option value={1}>Degree (Nth Note)</option>
                    </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2em', fontSize: '0.78em' }}>
                    <span style={{ opacity: 0.7 }}>CV Scale (CC 36)</span>
                    <select
                        value={activeCvScales.some((s) => s.mask === quantizer?.scaleMask) ? quantizer.scaleMask : -1}
                        onChange={(e) => {
                            const mask = Number(e.target.value);
                            if (mask < 0) return;
                            setQuantizer((prev) => ({ ...prev, scaleMask: mask }));
                            const idx = activeCvScales.findIndex((s) => s.mask === mask);
                            if (idx >= 0 && midi?.isConnected) {
                                midi.sendCC(36, Math.ceil((idx * 128) / activeCvScales.length));
                            }
                        }}
                    >
                        {!activeCvScales.some((s) => s.mask === quantizer?.scaleMask) && (
                            <option value={-1}>
                                {(cvScales.find((s) => s.mask === quantizer?.scaleMask)?.name) || 'Custom'}
                            </option>
                        )}
                        {activeCvScales.map((s, i) => (
                            <option key={`${i}-${s.name}`} value={s.mask}>
                                {i + 1}: {s.name}
                            </option>
                        ))}
                    </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2em', fontSize: '0.78em' }}>
                    <span style={{ opacity: 0.7 }}>CV Root (CC 37)</span>
                    <select
                        value={quantizer?.root ?? 0}
                        onChange={(e) => {
                            const r = Number(e.target.value);
                            setQuantizer((prev) => ({ ...prev, root: r }));
                            if (midi?.isConnected) midi.sendCC(37, r % 12);
                        }}
                    >
                        {noteNames.map((n, i) => (
                            <option key={n} value={i}>{n}</option>
                        ))}
                    </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2em', fontSize: '0.78em' }}>
                    <span style={{ opacity: 0.7 }}>Steps/Oct (CC 39)</span>
                    <input
                        type="number"
                        min={24}
                        max={1023}
                        style={{ width: '5.5em' }}
                        value={quantizer?.steps ?? 220}
                        onChange={(e) => {
                            const n = Math.max(24, Math.min(1023, Number(e.target.value) || 220));
                            setQuantizer((prev) => ({ ...prev, steps: n }));
                            if (midi?.isConnected) {
                                midi.sendCC(39, Math.max(0, Math.min(127, Math.round((n - 100) / 4))));
                            }
                        }}
                    />
                </label>
                {!isFxWizard && !isStockTarget && (
                    <>
                        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2em', fontSize: '0.78em' }}>
                            <span style={{ opacity: 0.7, color: 'var(--accent-secondary)' }}>Synth Scale (CC 88)</span>
                            <select
                                value={internalPitchScale}
                                onChange={(e) => {
                                    const s = Number(e.target.value);
                                    setInternalPitchScale(s);
                                    if (midi?.isConnected) midi.sendCC(88, s);
                                }}
                            >
                                {(hwScaleBank !== null ? hwHasCustomScales : Array.isArray(scales) && scales.length > 0)
                                    ? activeCvScales.map((s, idx) => (
                                        <option key={`${idx}-${s.name}`} value={idx}>{s.name}</option>
                                    ))
                                    : INTERNAL_PITCH_SCALES.map((s) => (
                                        <option key={s.value} value={s.value}>{s.label}</option>
                                    ))}
                            </select>
                        </label>

                        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.2em', fontSize: '0.78em' }}>
                            <span style={{ opacity: 0.7, color: 'var(--accent-secondary)' }}>Synth Root (CC 89)</span>
                            <select
                                value={internalPitchRoot}
                                onChange={(e) => {
                                    const r = Number(e.target.value);
                                    setInternalPitchRoot(r);
                                    if (midi?.isConnected) midi.sendCC(89, r % 12);
                                }}
                            >
                                {noteNames.map((n, i) => (
                                    <option key={n} value={i}>{n}</option>
                                ))}
                            </select>
                        </label>
                    </>
                )}
            </div>
        </section>
    );

    const renderFiltersSection = () => (
        <section
            className={style.sectionCard}
            aria-label="Pre-FX and Post-FX Filters"
            style={{
                background: 'linear-gradient(180deg, rgba(45, 212, 191, 0.10) 0%, var(--bg-panel) 45%, rgba(45, 212, 191, 0.04) 100%)',
                borderColor: 'rgba(45, 212, 191, 0.36)',
                boxShadow: 'var(--shadow-raised), 0 0 22px rgba(45, 212, 191, 0.10)'
            }}
        >
            {renderCornerScrews('steel')}
            <div className={style.sectionHeader}>
                <div className={style.sectionTitle}>
                    <FilterHeaderLogo
                        label={isFxWizard ? 'POST-FX FILTERS' : 'PRE-FX & POST-FX FILTERS'}
                        subLabel={
                            isFxWizard
                                ? (activeFilterModel === 0 ? 'DJ Filter' : currentFilterDef.name)
                                : `${currentFilterDef.name} · DJ FLT ${isDjFilterEnabled ? 'ON' : 'OFF'}`
                        }
                    />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45em' }}>
                    <button
                        type="button"
                        className={classNames(style.hwButton, style.learnBtn, {
                            [style.hwButtonCoral]: isFiltersLearn
                        })}
                        onClick={() => toggleSectionLearn('filters')}
                        title="Toggle MIDI Learn for filter pads and knobs"
                    >
                        {isFiltersLearn ? 'DONE' : 'LEARN'}
                    </button>
                    {hasFiltersLearned && (
                        <button
                            type="button"
                            className={classNames(style.hwButton, style.learnBtn)}
                            onClick={() => clearLearnPrefixes(['flt:'], ['flt:'])}
                            title="Clear learned filter pad and knob bindings"
                        >
                            CLEAR
                        </button>
                    )}
                    {!isFxWizard && isDjFilterEnabled && (
                        <button
                            type="button"
                            className={classNames(style.hwButton, style.learnBtn)}
                            onClick={() => {
                                setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), djFilterCutoff: 50 }));
                                if (midi?.isConnected) midi.sendCC(123, 64);
                            }}
                            title="Center DJ filter (0 CPU bypass)"
                        >
                            CENTER DJ
                        </button>
                    )}
                    <select
                        aria-label="Filter Knob Behavior"
                        title={isFxWizard ? 'Post-FX Filter Knob Mode (CC 99)' : 'Pre-FX Filter Knob Mode (CC 72)'}
                        value={globalFilter.knobBehavior ?? 0}
                        style={{ fontSize: '0.76em', padding: '0.2em 0.45em' }}
                        onChange={(e) => {
                            const kb = Number(e.target.value);
                            setGlobalFilter((prev) => ({ ...prev, knobBehavior: kb }));
                            if (midi?.isConnected) midi.sendCC(isFxWizard ? 99 : 72, kb);
                        }}
                    >
                        <option value={0}>Knob: DJ (LP↔HP)</option>
                        <option value={1}>Knob: Low-Pass</option>
                        <option value={2}>Knob: Band-Pass</option>
                        <option value={3}>Knob: High-Pass</option>
                    </select>
                </div>
            </div>

            <div className={style.filtersSplit}>
                {/* 5 Pre-FX Filter Pads + 1 Coral DJ Filter Toggle Pad */}
                <div className={style.filterPadRow} role="group" aria-label="Filter Model and DJ Toggle Pads">
                    {FILTER_PAD_DEFS.map((pad) => {
                        const trigKey = `flt:model:${pad.model}`;
                        const bound = learnedTriggerMap[trigKey];
                        const isArmed = learningTriggerKey === trigKey;
                        const isActive = activeFilterModel === pad.model;
                        const tagText = isArmed
                            ? 'HIT PAD'
                            : bound
                                ? (bound.type === 'note' ? `N:${bound.num}` : `CC:${bound.num}`)
                                : 'LEARN';

                        return (
                            <HudPad
                                key={pad.model}
                                tag={tagText}
                                label={isFxWizard && pad.model === 0 ? 'DJ FLT' : pad.shortLabel}
                                subLabel={isActive ? 'ACTIVE' : `CC ${isFxWizard ? 96 : 71}:${pad.model}`}
                                title={isFxWizard ? `${pad.model === 0 ? 'DJ Filter' : pad.shortLabel} (CC 96 = ${pad.model})` : pad.title}
                                active={isActive}
                                isOffPad={!isFxWizard && pad.model === 0}
                                learnMode={isFiltersLearn}
                                isBound={Boolean(bound)}
                                isLearning={isArmed}
                                onPress={() => selectFilterModel(pad.model)}
                                onLearnClick={() => handleTriggerLearnClick(trigKey)}
                            />
                        );
                    })}

                    {/* Matching Coral DJ Filter Toggle Pad (Custom Synth only) */}
                    {!isFxWizard && (
                        <HudPad
                            tag={
                                learningTriggerKey === djToggleTrigKey
                                    ? 'HIT PAD'
                                    : learnedTriggerMap[djToggleTrigKey]
                                        ? (learnedTriggerMap[djToggleTrigKey].type === 'note'
                                            ? `N:${learnedTriggerMap[djToggleTrigKey].num}`
                                            : `CC:${learnedTriggerMap[djToggleTrigKey].num}`)
                                        : 'LEARN'
                            }
                            label="DJ FLT"
                            subLabel={isGranular ? 'GRANULAR OFF' : (isDjFilterEnabled ? 'ON' : 'CC 122')}
                            title={isGranular ? 'DJ Filter is disabled on Granular Cloud' : 'Toggle Post-FX Master DJ Filter (CC 122)'}
                            active={isDjFilterEnabled}
                            disabled={isGranular}
                            accentTone="coral"
                            learnMode={isFiltersLearn}
                            isBound={Boolean(learnedTriggerMap[djToggleTrigKey])}
                            isLearning={learningTriggerKey === djToggleTrigKey}
                            onPress={toggleDjFilter}
                            onLearnClick={() => handleTriggerLearnClick(djToggleTrigKey)}
                        />
                    )}
                </div>

                {/* Pre-FX Filter Knobs (Teal) + Post-FX DJ Filter Knobs (Coral) to the right */}
                {(isPreFilterEnabled || isFxWizard || (!isFxWizard && isDjFilterEnabled)) && (
                    <div className={style.filterKnobsRow}>
                        {(isPreFilterEnabled || isFxWizard) && (
                            <>
                                <HudKnob
                                    tag={formatDeepTag('flt:pre:cutoff', isFxWizard ? 20 : 60, isFiltersLearn)}
                                    label="Cutoff"
                                    value={globalFilter.cutoff ?? 127}
                                    min={0}
                                    max={127}
                                    step={1}
                                    defaultValue={127}
                                    displayValue={`${Math.round(((globalFilter.cutoff ?? 127) / 127) * 100)}%`}
                                    learnMode={isFiltersLearn}
                                    isBound={learnedInCcMap['flt:pre:cutoff'] !== undefined}
                                    isLearning={learningKey === 'flt:pre:cutoff'}
                                    onLearnClick={() => handleKnobLearnClick('flt:pre:cutoff')}
                                    onChange={(v) => {
                                        setGlobalFilter((prev) => ({ ...prev, cutoff: v }));
                                        if (midi?.isConnected) midi.sendCC(isFxWizard ? 20 : 60, v);
                                    }}
                                />

                                <HudKnob
                                    tag={formatDeepTag('flt:pre:resonance', isFxWizard ? 97 : 61, isFiltersLearn)}
                                    label="Resonance"
                                    value={globalFilter.resonance ?? 31}
                                    min={0}
                                    max={127}
                                    step={1}
                                    defaultValue={31}
                                    displayValue={`${Math.round(((globalFilter.resonance ?? 31) / 127) * 100)}%`}
                                    learnMode={isFiltersLearn}
                                    isBound={learnedInCcMap['flt:pre:resonance'] !== undefined}
                                    isLearning={learningKey === 'flt:pre:resonance'}
                                    onLearnClick={() => handleKnobLearnClick('flt:pre:resonance')}
                                    onChange={(v) => {
                                        setGlobalFilter((prev) => ({ ...prev, resonance: v }));
                                        if (midi?.isConnected) midi.sendCC(isFxWizard ? 97 : 61, v);
                                    }}
                                />

                                {isPreFilterEnabled && (
                                    <HudKnob
                                        tag={formatDeepTag('flt:pre:drive', isFxWizard ? 98 : 62, isFiltersLearn)}
                                        label="Drive"
                                        value={globalFilter.drive ?? 0}
                                        min={0}
                                        max={127}
                                        step={1}
                                        defaultValue={0}
                                        displayValue={`${Math.round(((globalFilter.drive ?? 0) / 127) * 100)}%`}
                                        learnMode={isFiltersLearn}
                                        isBound={learnedInCcMap['flt:pre:drive'] !== undefined}
                                        isLearning={learningKey === 'flt:pre:drive'}
                                        onLearnClick={() => handleKnobLearnClick('flt:pre:drive')}
                                        onChange={(v) => {
                                            setGlobalFilter((prev) => ({ ...prev, drive: v }));
                                            if (midi?.isConnected) midi.sendCC(isFxWizard ? 98 : 62, v);
                                        }}
                                    />
                                )}
                            </>
                        )}

                        {!isFxWizard && isDjFilterEnabled && (
                            <>
                                <HudKnob
                                    tag={formatDeepTag('flt:dj:cutoff', 123, isFiltersLearn)}
                                    label="Sweep LP↔HP"
                                    value={cfg.djFilterCutoff ?? 50}
                                    min={0}
                                    max={100}
                                    step={1}
                                    defaultValue={50}
                                    displayValue={
                                        (cfg.djFilterCutoff ?? 50) === 50
                                            ? 'OPEN'
                                            : (cfg.djFilterCutoff ?? 50) < 50
                                                ? `LP ${cfg.djFilterCutoff}%`
                                                : `HP ${cfg.djFilterCutoff}%`
                                    }
                                    accentColor="var(--accent-secondary)"
                                    learnMode={isFiltersLearn}
                                    isBound={learnedInCcMap['flt:dj:cutoff'] !== undefined}
                                    isLearning={learningKey === 'flt:dj:cutoff'}
                                    onLearnClick={() => handleKnobLearnClick('flt:dj:cutoff')}
                                    onChange={(v) => {
                                        setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), djFilterCutoff: v }));
                                        if (midi?.isConnected) {
                                            midi.sendCC(123, v === 50 ? 64 : Math.round((v / 100) * 127));
                                        }
                                    }}
                                />

                                <HudKnob
                                    tag={formatDeepTag('flt:dj:resonance', 124, isFiltersLearn)}
                                    label="DJ Res"
                                    value={cfg.djFilterResonance ?? 0}
                                    min={0}
                                    max={100}
                                    step={1}
                                    defaultValue={0}
                                    displayValue={`${cfg.djFilterResonance ?? 0}%`}
                                    accentColor="var(--accent-secondary)"
                                    learnMode={isFiltersLearn}
                                    isBound={learnedInCcMap['flt:dj:resonance'] !== undefined}
                                    isLearning={learningKey === 'flt:dj:resonance'}
                                    onLearnClick={() => handleKnobLearnClick('flt:dj:resonance')}
                                    onChange={(v) => {
                                        setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), djFilterResonance: v }));
                                        if (midi?.isConnected) {
                                            midi.sendCC(124, Math.round((v / 100) * 127));
                                        }
                                    }}
                                />
                            </>
                        )}
                    </div>
                )}
            </div>
        </section>
    );

    return (
        <div className={classNames(style.hudRoot, { [style.hudRootCentered]: isStockTarget })}>
            <div className={style.hudPresetBar} aria-label="HUD Presets">
                <div className={style.hudPresetGroup}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72em', letterSpacing: '0.08em', color: 'var(--text-secondary)' }}>
                        HUD PRESETS:
                    </span>
                    <select
                        aria-label="Select HUD Preset"
                        value={selectedHudPresetId}
                        onChange={(e) => {
                            const id = e.target.value;
                            setSelectedHudPresetId(id);
                            const found = targetHudPresets.find((p) => p.id === id);
                            if (found) {
                                applyHudPreset(found);
                            }
                        }}
                    >
                        <option value="">-- Select Preset ({targetHudPresets.length}) --</option>
                        {targetHudPresets.map((p) => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                    {selectedHudPresetId && (
                        <button
                            type="button"
                            className={style.hwButton}
                            onClick={() => {
                                const found = targetHudPresets.find((p) => p.id === selectedHudPresetId);
                                if (found) applyHudPreset(found);
                            }}
                            title="Re-send selected preset to module"
                        >
                            LOAD
                        </button>
                    )}
                    {presetStatus && (
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72em', color: 'var(--text-lcd)' }}>
                            {presetStatus}
                        </span>
                    )}
                </div>

                <div className={style.hudPresetGroup}>
                    {savingNewPreset ? (
                        <>
                            <input
                                type="text"
                                placeholder="Preset name"
                                value={newPresetName}
                                onChange={(e) => setNewPresetName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveNewPreset();
                                    if (e.key === 'Escape') setSavingNewPreset(false);
                                }}
                                style={{ width: '11em', fontSize: '0.78em' }}
                                autoFocus
                            />
                            <button type="button" className={classNames(style.hwButton, style.hwButtonActive)} onClick={handleSaveNewPreset}>
                                SAVE
                            </button>
                            <button type="button" className={style.hwButton} onClick={() => setSavingNewPreset(false)}>
                                CANCEL
                            </button>
                        </>
                    ) : (
                        <>
                            {selectedHudPresetId && (
                                <button type="button" className={style.hwButton} onClick={handleSaveOverwritePreset} title="Overwrite selected preset">
                                    SAVE
                                </button>
                            )}
                            <button
                                type="button"
                                className={style.hwButton}
                                onClick={() => {
                                    setNewPresetName(`Preset ${targetHudPresets.length + 1}`);
                                    setSavingNewPreset(true);
                                }}
                                title="Save current HUD state as a new preset"
                            >
                                SAVE AS
                            </button>
                            {selectedHudPresetId && (
                                <button type="button" className={style.hwButton} onClick={handleDeletePreset} title="Delete selected preset">
                                    DEL
                                </button>
                            )}
                            {targetHudPresets.length > 0 && (
                                <button
                                    type="button"
                                    className={style.hwButton}
                                    onClick={() => exportHudPresetsToFile(targetHudPresets, firmwareTarget)}
                                    title="Export presets for this firmware as JSON"
                                >
                                    EXPORT
                                </button>
                            )}
                            <button
                                type="button"
                                className={style.hwButton}
                                onClick={() => presetFileInputRef.current?.click()}
                                title="Import presets from JSON"
                            >
                                IMPORT
                            </button>
                            {onToggleTopBar && (
                                <button
                                    type="button"
                                    className={classNames(style.hwButton, {
                                        [style.hwButtonActive]: hideTopBar
                                    })}
                                    onClick={onToggleTopBar}
                                    title={hideTopBar ? 'Show Bunker top header and tabs' : 'Hide Bunker top header and tabs'}
                                >
                                    {hideTopBar ? 'SHOW MENU' : 'HUD ONLY'}
                                </button>
                            )}
                            {typeof document !== 'undefined' && document.fullscreenEnabled && (
                                <button
                                    type="button"
                                    className={classNames(style.hwButton, {
                                        [style.hwButtonActive]: isBrowserFullscreen
                                    })}
                                    onClick={toggleBrowserFullscreen}
                                    title={isBrowserFullscreen ? 'Exit browser fullscreen (Esc)' : 'Enter browser fullscreen'}
                                >
                                    {isBrowserFullscreen ? 'EXIT FS' : 'FULLSCREEN'}
                                </button>
                            )}
                            <input
                                ref={presetFileInputRef}
                                type="file"
                                accept=".json,application/json"
                                style={{ display: 'none' }}
                                onChange={handleImportPresetsFile}
                            />
                        </>
                    )}
                </div>
            </div>
            {/* LEFT COLUMN: CITADEL FACEPLATE + AUDIO IN ROUTING */}
            <div className={style.hudLeftCol}>
            <section className={style.faceplateShell} aria-label="Citadel Faceplate HUD">
                {renderCornerScrews('steel')}
                <div className={style.faceplateHeader}>
                    <div className={style.faceplateTitle}>
                        <span
                            style={{
                                display: 'inline-block',
                                fontFamily: 'var(--font-display, var(--font-ui))',
                                fontSize: '1.12em',
                                fontWeight: 800,
                                letterSpacing: '0.07em',
                                backgroundImage: 'linear-gradient(90deg, #f8fafc 0%, #cbd5e1 55%, #94a3b8 100%)',
                                backgroundClip: 'text',
                                WebkitBackgroundClip: 'text',
                                color: 'transparent',
                                WebkitTextFillColor: 'transparent'
                            }}
                        >
                            CITADEL FACEPLATE
                        </span>
                        <span style={{ color: 'var(--text-lcd)' }}>
                            {midi?.lastRx ? `RX: ${midi.lastRx}` : 'RX: READY'}
                        </span>
                    </div>

                    <div className={style.legendPills}>
                        <span><i className={style.dotWhite} />MAIN</span>
                        <span><i className={style.dotSilver} />SHIFT</span>
                        {!isStockTarget && (
                            <button
                                type="button"
                                className={classNames(style.hwButton, style.learnBtn, {
                                    [style.hwButtonActive]: faceplateAssign
                                })}
                                onClick={() => {
                                    setFaceplateAssign((prev) => !prev);
                                    setLearnSection(null);
                                    setLearningKey(null);
                                    setLearningTriggerKey(null);
                                }}
                                title="Assign physical module knob targets (persists on module)"
                            >
                                {faceplateAssign ? 'DONE' : 'ASSIGN'}
                            </button>
                        )}
                        <button
                            type="button"
                            className={classNames(style.hwButton, style.learnBtn, {
                                [style.hwButtonCoral]: isFaceplateLearn
                            })}
                            onClick={() => toggleSectionLearn('faceplate')}
                            title="Toggle MIDI Learn for faceplate knobs and slot buttons"
                        >
                            {isFaceplateLearn ? 'DONE' : 'LEARN'}
                        </button>
                        {hasMainLearned && (
                            <button
                                type="button"
                                className={classNames(style.hwButton, style.learnBtn)}
                                onClick={() => clearLearnPrefixes(['pot'], ['slot:'])}
                                title="Clear learned faceplate knob and slot bindings"
                            >
                                CLEAR
                            </button>
                        )}
                    </div>
                </div>

                <div className={style.potMatrix}>
                    <div className={style.sideBank}>
                        {leftRows.map((row) => (
                            <div key={row.main.key} className={style.potPairRow}>
                                <HudKnob
                                    tag={formatPanelTag(row.shift.key, row.shift.tag, isFaceplateLearn)}
                                    tagTone="shift"
                                    capTone="silver"
                                    label={row.shift.label}
                                    labelNode={!isStockTarget ? renderAssignSelect(row.shift.slotIdx) : null}
                                    value={panelValues[row.shift.key]}
                                    defaultValue={64}
                                    learnMode={isFaceplateLearn}
                                    isBound={learnedInCcMap[row.shift.key] !== undefined}
                                    isLearning={learningKey === row.shift.key}
                                    onLearnClick={() => handleKnobLearnClick(row.shift.key)}
                                    onChange={(v) => handlePanelKnobChange(row.shift.key, v)}
                                />
                                <HudKnob
                                    tag={formatPanelTag(row.main.key, row.main.tag, isFaceplateLearn)}
                                    tagTone="main"
                                    capTone="white"
                                    label={row.main.label}
                                    labelNode={!isStockTarget ? renderAssignSelect(row.main.slotIdx) : null}
                                    value={panelValues[row.main.key]}
                                    defaultValue={64}
                                    learnMode={isFaceplateLearn}
                                    isBound={learnedInCcMap[row.main.key] !== undefined}
                                    isLearning={learningKey === row.main.key}
                                    onLearnClick={() => handleKnobLearnClick(row.main.key)}
                                    onChange={(v) => handlePanelKnobChange(row.main.key, v)}
                                />
                            </div>
                        ))}
                    </div>

                    <div className={style.centerStack}>
                        <HudKnob
                            tag={formatPanelTag('pot4_main', 'P4 · MAIN', isFaceplateLearn)}
                            tagTone="main"
                            capTone="white"
                            label={stockConfig ? stockConfig.panel.pot4_main.label : (isFxWizard ? getFxWizardTargetLabel(2) : getTargetLabel(2))}
                            labelNode={!isStockTarget ? renderAssignSelect(2) : null}
                            value={panelValues.pot4_main}
                            defaultValue={64}
                            learnMode={isFaceplateLearn}
                            isBound={learnedInCcMap.pot4_main !== undefined}
                            isLearning={learningKey === 'pot4_main'}
                            onLearnClick={() => handleKnobLearnClick('pot4_main')}
                            onChange={(v) => handlePanelKnobChange('pot4_main', v)}
                        />
                        <HudKnob
                            tag={formatPanelTag('pot4_shift', 'P4 · SHIFT', isFaceplateLearn)}
                            tagTone="shift"
                            capTone="silver"
                            label={stockConfig ? stockConfig.panel.pot4_shift.label : (isFxWizard ? getFxWizardTargetLabel(6) : getTargetLabel(6))}
                            labelNode={!isStockTarget ? renderAssignSelect(6) : null}
                            value={panelValues.pot4_shift}
                            defaultValue={64}
                            learnMode={isFaceplateLearn}
                            isBound={learnedInCcMap.pot4_shift !== undefined}
                            isLearning={learningKey === 'pot4_shift'}
                            onLearnClick={() => handleKnobLearnClick('pot4_shift')}
                            onChange={(v) => handlePanelKnobChange('pot4_shift', v)}
                        />
                    </div>

                    <div className={style.sideBank}>
                        {rightRows.map((row) => (
                            <div key={row.main.key} className={style.potPairRow}>
                                <HudKnob
                                    tag={formatPanelTag(row.main.key, row.main.tag, isFaceplateLearn)}
                                    tagTone="main"
                                    capTone="white"
                                    label={row.main.label}
                                    labelNode={!isStockTarget ? renderAssignSelect(row.main.slotIdx) : null}
                                    value={panelValues[row.main.key]}
                                    defaultValue={64}
                                    learnMode={isFaceplateLearn}
                                    isBound={learnedInCcMap[row.main.key] !== undefined}
                                    isLearning={learningKey === row.main.key}
                                    onLearnClick={() => handleKnobLearnClick(row.main.key)}
                                    onChange={(v) => handlePanelKnobChange(row.main.key, v)}
                                />
                                <HudKnob
                                    tag={formatPanelTag(row.shift.key, row.shift.tag, isFaceplateLearn)}
                                    tagTone="shift"
                                    capTone="silver"
                                    label={row.shift.label}
                                    labelNode={!isStockTarget ? renderAssignSelect(row.shift.slotIdx) : null}
                                    value={panelValues[row.shift.key]}
                                    defaultValue={64}
                                    learnMode={isFaceplateLearn}
                                    isBound={learnedInCcMap[row.shift.key] !== undefined}
                                    isLearning={learningKey === row.shift.key}
                                    onLearnClick={() => handleKnobLearnClick(row.shift.key)}
                                    onChange={(v) => handlePanelKnobChange(row.shift.key, v)}
                                />
                            </div>
                        ))}
                    </div>
                </div>

                {/* Slot Selector Buttons + FX Routing & Filter Knob Mode Dropdowns */}
                {!isStockTarget && (
                <div className={style.switchDeck}>
                    <div className={style.switchGroup}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72em', color: 'var(--text-secondary)' }}>
                            SLOT:
                        </span>
                        {(isFxWizard ? fxSlots : cfg.slots.slice(0, activeSlotCount)).map((s, idx) => {
                            const item = isFxWizard
                                ? (effects.find((e) => e.index === s.effect) || effects[0])
                                : (synthEngines.find((e) => e.index === s.engine) || synthEngines[0]);
                            const isSelected = idx === clampedSlotIdx;
                            const trigKey = `slot:${idx}`;
                            const isBound = Boolean(learnedTriggerMap[trigKey]);
                            const isArmed = learningTriggerKey === trigKey;
                            return (
                                <button
                                    key={idx}
                                    type="button"
                                    title={
                                        isFaceplateLearn
                                            ? `Slot ${idx + 1}: click to arm or clear MIDI trigger`
                                            : `Slot ${idx + 1}: ${item.name} (PC ${idx})`
                                    }
                                    className={classNames(style.hwButton, {
                                        [style.hwButtonActive]: isSelected && !isFaceplateLearn,
                                        [style.learnTargetBtn]: isFaceplateLearn,
                                        [style.learnTargetBtnBound]: isFaceplateLearn && isBound,
                                        [style.learnTargetBtnArmed]: isArmed
                                    })}
                                    style={{ padding: '0.35em 0.52em' }}
                                    onClick={() => {
                                        if (isFaceplateLearn) {
                                            handleTriggerLearnClick(trigKey);
                                        } else {
                                            selectSlot(idx);
                                        }
                                    }}
                                >
                                    {isFaceplateLearn ? formatTriggerBadge(trigKey) : (idx + 1)}
                                </button>
                            );
                        })}
                    </div>

                    {!isFxWizard && (
                        <div className={style.dropdownPair} style={{ gridTemplateColumns: '1fr' }}>
                            <select
                                aria-label="FX Routing"
                                value={(cfg.fxRouting ?? 0) === 1 ? 1 : 0}
                                onChange={(e) => {
                                    const r = Number(e.target.value);
                                    setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), fxRouting: r }));
                                    if (midi?.isConnected) midi.sendCC(73, r);
                                }}
                            >
                                {fxRoutingOptions.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>
                )}
            </section>

            {!isFxWizard && !isStockTarget && (() => {
                const activeRouteVal = cfg.audioInRouting ?? 0;
                const activeRouteOpt = audioInRoutingOptions.find((o) => o.value === activeRouteVal) || audioInRoutingOptions[0];
                const inLevelPct = cfg.audioInLevel ?? 100;
                return (
                    <section className={classNames(style.sectionCard, style.audioInCard)} aria-label="Audio In Routing">
                        {renderCornerScrews('steel')}
                        <div className={style.sectionHeader}>
                            <div className={style.sectionTitle}>
                                <AudioInHeaderLogo subLabel={activeRouteOpt.flow} />
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45em' }}>
                                <button
                                    type="button"
                                    className={classNames(style.hwButton, style.learnBtn, {
                                        [style.hwButtonCoral]: isAudioInLearn
                                    })}
                                    onClick={() => toggleSectionLearn('audioin')}
                                    title="Toggle MIDI Learn for Audio In routing pads and level"
                                >
                                    {isAudioInLearn ? 'DONE' : 'LEARN'}
                                </button>
                                {hasAudioInLearned && (
                                    <button
                                        type="button"
                                        className={classNames(style.hwButton, style.learnBtn)}
                                        onClick={() => clearLearnPrefixes(['audioin:'], ['audioin:'])}
                                        title="Clear learned Audio In bindings"
                                    >
                                        CLEAR
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className={style.audioInBody}>
                            <div className={style.audioInPadGrid} role="group" aria-label="External Audio In Routing">
                                {audioInRoutingOptions.map((opt) => {
                                    const trigKey = `audioin:route:${opt.value}`;
                                    const bound = learnedTriggerMap[trigKey];
                                    const isArmed = learningTriggerKey === trigKey;
                                    const isActive = activeRouteVal === opt.value;
                                    const tagText = isArmed
                                        ? 'HIT PAD'
                                        : bound
                                            ? (bound.type === 'note' ? `N:${bound.num}` : `CC:${bound.num}`)
                                            : 'LEARN';
                                    return (
                                        <HudPad
                                            key={opt.value}
                                            tag={tagText}
                                            label={opt.shortLabel}
                                            subLabel={isActive ? 'ACTIVE' : `CC 66:${opt.value}`}
                                            title={opt.title}
                                            active={isActive}
                                            isOffPad={opt.value === 3}
                                            learnMode={isAudioInLearn}
                                            isBound={Boolean(bound)}
                                            isLearning={isArmed}
                                            onPress={() => selectAudioInRouting(opt.value)}
                                            onLearnClick={() => handleTriggerLearnClick(trigKey)}
                                        />
                                    );
                                })}
                            </div>

                            <HudKnob
                                tag={formatDeepTag('audioin:0:level', 67, isAudioInLearn)}
                                label="In Level"
                                value={inLevelPct}
                                min={0}
                                max={100}
                                defaultValue={100}
                                size={42}
                                accent="#38bdf8"
                                displayValue={`${inLevelPct}%`}
                                learnMode={isAudioInLearn}
                                isBound={learnedInCcMap['audioin:0:level'] !== undefined}
                                isLearning={learningKey === 'audioin:0:level'}
                                onLearnClick={() => handleKnobLearnClick('audioin:0:level')}
                                onChange={(v) => {
                                    setSynthConfig((prev) => ({ ...(prev || defaultSynthConfig), audioInLevel: v }));
                                    if (midi?.isConnected) {
                                        midi.sendCC(67, Math.round((v / 100) * 127));
                                    }
                                }}
                            />
                        </div>

                        <div className={style.audioInMeta}>
                            <span>P1·S (CC 9): Preamp &amp; Clip LED · In Level (CC 67): Mix</span>
                            <span>{activeRouteVal === 3 ? 'Input Muted' : 'CC 66 / 67'}</span>
                        </div>
                    </section>
                );
            })()}
            </div>

            {isStockTarget ? (
                <section className={classNames(style.sectionCard, style.extraStockCard)} aria-label={stockConfig.title}>
                    <div className={style.sectionHeader}>
                        <div className={style.sectionTitle}>
                            <span
                                className={style.colorPip}
                                style={{ background: 'var(--accent-primary)' }}
                            />
                            <span>{stockConfig.title}</span>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45em' }}>
                            <button
                                type="button"
                                className={classNames(style.hwButton, style.learnBtn, {
                                    [style.hwButtonCoral]: learnSection === 'extra'
                                })}
                                onClick={() => toggleSectionLearn('extra')}
                                title="Toggle MIDI Learn for extra CCs"
                            >
                                {learnSection === 'extra' ? 'DONE' : 'LEARN'}
                            </button>
                            {Object.keys(learnedInCcMap).some((k) => k.startsWith(`extra:${firmwareTarget}:`)) && (
                                <button
                                    type="button"
                                    className={classNames(style.hwButton, style.learnBtn)}
                                    onClick={() => clearLearnPrefixes([`extra:${firmwareTarget}:`])}
                                    title="Clear learned bindings for extra CCs"
                                >
                                    CLEAR
                                </button>
                            )}
                            <button
                                type="button"
                                className={style.hwButton}
                                onClick={() => {
                                    const updates = {};
                                    stockConfig.extra.forEach((item) => {
                                        const key = `extra:${firmwareTarget}:${item.id}`;
                                        updates[key] = item.default;
                                        if (midi?.isConnected) {
                                            midi.sendCC(item.cc, item.default);
                                        }
                                    });
                                    setExtraKnobValues((prev) => ({ ...prev, ...updates }));
                                }}
                                title="Reset extra CCs to defaults"
                            >
                                RESET
                            </button>
                        </div>
                    </div>

                    <div className={style.extraKnobRow}>
                        {stockConfig.extra.map((item) => {
                            const learnKey = `extra:${firmwareTarget}:${item.id}`;
                            const val = extraKnobValues[learnKey] ?? item.default;
                            return (
                                <HudKnob
                                    key={item.id}
                                    tag={formatDeepTag(learnKey, item.cc, learnSection === 'extra')}
                                    label={item.label}
                                    value={val}
                                    min={0}
                                    max={127}
                                    step={1}
                                    defaultValue={item.default}
                                    displayValue={`${val}`}
                                    accentColor="var(--accent-primary)"
                                    learnMode={learnSection === 'extra'}
                                    isBound={learnedInCcMap[learnKey] !== undefined}
                                    isLearning={learningKey === learnKey}
                                    onLearnClick={() => handleKnobLearnClick(learnKey)}
                                    onChange={(v) => {
                                        setExtraKnobValues((prev) => ({ ...prev, [learnKey]: v }));
                                        if (midi?.isConnected) {
                                            midi.sendCC(item.cc, v);
                                        }
                                    }}
                                />
                            );
                        })}
                    </div>
                </section>
            ) : (
            <>
            <div className={style.rightDeck}>
                {isFxWizard ? (
                    <section
                        className={classNames(
                            style.sectionCard,
                            FX_THEME_CLASS[getFxThemeKey(activeFxWizardDef.name)]
                                ? style[FX_THEME_CLASS[getFxThemeKey(activeFxWizardDef.name)]]
                                : null
                        )}
                        aria-label="Active FX Wizard Effect"
                    >
                        {renderCornerScrews(getFxThemeKey(activeFxWizardDef.name) === 'dark-reverb' ? 'brass' : 'gun')}
                        <div className={style.sectionHeader}>
                            <div className={style.sectionTitle}>
                                <span style={{ opacity: 0.65, fontFamily: 'var(--font-mono)', fontSize: '0.85em' }}>
                                    SLOT {clampedSlotIdx + 1}
                                </span>
                                <FxHeaderLogo
                                    name={activeFxWizardDef.name}
                                    fallbackColor={activeFxWizardSlot.color || activeFxWizardDef.color}
                                />
                                <span style={{ fontSize: '0.75em', fontFamily: 'var(--font-mono)', color: 'var(--text-secondary)' }}>
                                    ({activeFxWizardDef.params.length} DEEP PARAMS)
                                </span>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45em' }}>
                                <button
                                    type="button"
                                    className={classNames(style.hwButton, style.learnBtn)}
                                    onClick={() => resetFxWizardDefaults(activeFxWizardDef)}
                                    title={`Reset ${activeFxWizardDef.name} deep parameters to factory defaults`}
                                >
                                    DEFAULTS
                                </button>
                                <button
                                    type="button"
                                    className={classNames(style.hwButton, style.learnBtn, {
                                        [style.hwButtonCoral]: isFxWizardLearn
                                    })}
                                    onClick={() => toggleSectionLearn('fxwiz')}
                                    title="Toggle MIDI Learn for active effect deep parameters"
                                >
                                    {isFxWizardLearn ? 'DONE' : 'LEARN'}
                                </button>
                                {hasFxWizardLearned && (
                                    <button
                                        type="button"
                                        className={classNames(style.hwButton, style.learnBtn)}
                                        onClick={() => clearLearnPrefixes([fxWizardPrefix])}
                                        title={`Clear learned CC bindings for ${activeFxWizardDef.name}`}
                                    >
                                        CLEAR
                                    </button>
                                )}
                            </div>
                        </div>

                        <div className={style.knobStrip}>
                            {activeFxWizardDef.params.map((param, idx) => {
                                const val = activeFxWizardValues[param.id] ?? param.default;
                                const outCc = 40 + activeFxWizardDef.index * 4 + idx;
                                const learnKey = `${fxWizardPrefix}${param.id}`;
                                return (
                                    <HudKnob
                                        key={param.id}
                                        tag={formatDeepTag(learnKey, outCc, isFxWizardLearn)}
                                        label={param.label}
                                        value={val}
                                        min={param.min}
                                        max={param.max}
                                        step={param.step}
                                        defaultValue={param.default}
                                        displayValue={formatParamValue(param, val)}
                                        accentColor={activeFxWizardSlot.color || activeFxWizardDef.color}
                                        learnMode={isFxWizardLearn}
                                        isBound={learnedInCcMap[learnKey] !== undefined}
                                        isLearning={learningKey === learnKey}
                                        onLearnClick={() => handleKnobLearnClick(learnKey)}
                                        onChange={(nextVal) => {
                                            updateFxWizardDeepParam(activeFxWizardDef, param, nextVal);
                                            if (midi?.isConnected) {
                                                midi.sendCC(outCc, paramToMidi(param, nextVal));
                                            }
                                        }}
                                    />
                                );
                            })}
                        </div>
                        {activeFxWizardDef.index <= 8 && (
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68em', color: 'var(--text-secondary)', opacity: 0.85, paddingTop: '0.25em' }}>
                                Bastl factory deep params — experimental internals; use DEFAULTS to restore normal behavior.
                            </div>
                        )}
                    </section>
                ) : (
                    <>
                        {/* 2. HORIZONTAL ENGINE DEEP PARAMETERS ROW (4 or 8 KNOBS) */}
                        {(() => {
                            const engineColor = currentSlot.color || activeEngine.color;
                            return (
                        <section
                            className={style.sectionCard}
                            aria-label="Active Synth Engine Deep Parameters"
                            style={{
                                background: `linear-gradient(180deg, color-mix(in srgb, ${engineColor} 12%, var(--bg-panel)) 0%, var(--bg-panel) 48%, color-mix(in srgb, ${engineColor} 5%, var(--bg-panel)) 100%)`,
                                borderColor: `color-mix(in srgb, ${engineColor} 42%, var(--border-light))`,
                                boxShadow: `var(--shadow-raised), 0 0 24px color-mix(in srgb, ${engineColor} 14%, transparent)`
                            }}
                        >
                            {renderCornerScrews('steel')}
                            <div className={style.sectionHeader}>
                                <div className={style.sectionTitle}>
                                    <span style={{ opacity: 0.65, fontFamily: 'var(--font-mono)', fontSize: '0.85em' }}>
                                        SLOT {clampedSlotIdx + 1}
                                    </span>
                                    <EngineHeaderLogo
                                        engineIndex={activeEngine.index}
                                        name={activeEngine.name}
                                        color={engineColor}
                                    />
                                </div>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45em' }}>
                                    <button
                                        type="button"
                                        className={classNames(style.hwButton, style.learnBtn, {
                                            [style.hwButtonCoral]: isEngineLearn
                                        })}
                                        onClick={() => toggleSectionLearn('engine')}
                                        title="Toggle MIDI Learn for active engine parameters"
                                    >
                                        {isEngineLearn ? 'DONE' : 'LEARN'}
                                    </button>
                                    {hasEngineLearned && (
                                        <button
                                            type="button"
                                            className={classNames(style.hwButton, style.learnBtn)}
                                            onClick={() => clearLearnPrefixes([enginePrefix])}
                                            title={`Clear learned CC bindings for ${activeEngine.name}`}
                                        >
                                            CLEAR
                                        </button>
                                    )}
                                </div>
                            </div>

                            <div className={style.oledStrip} style={{ color: engineColor }}>
                                <span>ENGINE {activeEngine.index} · SLOT {clampedSlotIdx + 1}/{activeSlotCount}</span>
                                <span>{activeEngine.params.length} DEEP PARAMS</span>
                            </div>

                            {activeEngine.index === 1 && (
                                <div
                                    style={{
                                        fontSize: '0.72em',
                                        opacity: 0.72,
                                        marginBottom: '0.45em',
                                        fontFamily: 'var(--font-mono)'
                                    }}
                                >
                                    FM depth scales with Timbre (P6) — turn Timbre up from 0% to hear Ratio, Op Feedback, Mod Decay &amp; Algorithm changes.
                                </div>
                            )}

                    <div className={style.knobStrip}>
                        {activeEngine.params.map((param, idx) => {
                            const val = engineSaved[param.id] ?? param.default;
                            const ccBase = activeEngine.ccBase ?? (activeEngine.index < 2 ? 40 + activeEngine.index * 4 : 90 + (activeEngine.index - 2) * 4);
                            const outCc = param.cc !== undefined ? param.cc : (ccBase + idx);
                            const learnKey = `${enginePrefix}${param.id}`;
                            return (
                                <HudKnob
                                    key={param.id}
                                    tag={formatDeepTag(learnKey, outCc, isEngineLearn)}
                                    label={param.label}
                                    value={val}
                                    min={param.min}
                                    max={param.max}
                                    step={param.step}
                                    defaultValue={param.default}
                                    displayValue={formatParamValue(param, val)}
                                    accentColor={currentSlot.color || activeEngine.color}
                                    learnMode={isEngineLearn}
                                    isBound={learnedInCcMap[learnKey] !== undefined}
                                    isLearning={learningKey === learnKey}
                                    onLearnClick={() => handleKnobLearnClick(learnKey)}
                                    onChange={(nextVal) => handleEngineParamChange(param, idx, nextVal)}
                                />
                            );
                        })}
                    </div>
                        </section>
                            );
                        })()}

                {/* 3. SIDE-BY-SIDE FX 1 & FX 2 DEEP PARAMETER SECTIONS */}
                <div className={style.fxGrid}>
                    {renderFxCard(fxBlock1, 'fx1Bypass', 64)}
                    {renderFxCard(fxBlock2, 'fx2Bypass', 65)}
                </div>
                    </>
                )}

                {/* 4. UNIFIED PRE-FX & POST-FX DJ FILTER CARD */}
                {!isStockTarget && renderFiltersSection()}

                {/* 5. CV OUT QUANTIZER (stacked in right column for FX Mage so 2-col layout squares up) */}
                {isFxWizard && renderQuantizerSection()}
            </div>

            {!isFxWizard && (
                <div className={style.bottomFullDeck}>
                    {renderQuantizerSection()}
                </div>
            )}
            </>
            )}
        </div>
    );
}

export default HudTab;