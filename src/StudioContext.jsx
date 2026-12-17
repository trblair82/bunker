// SPDX-License-Identifier: MIT

import { createContext, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { fxWizardRhythms } from './data/rhythms';
import { fxWizardSequencerLength } from './data/sequencer';
import { apc64Scales, defaultDeepPresets, defaultGlobalFilter, defaultQuantizer, defaultSlots } from './data/effects';
import { defaultSynthConfig } from './data/synthEngines';
import useWebMidi from './hooks/useWebMidi';

const STORAGE_KEY = 'citadel-studio-state-v1';
const LAST_BUILD_KEY = 'citadel-studio-last-build-v1';

const loadLastBuild = () => {
    try {
        return localStorage.getItem(LAST_BUILD_KEY);
    } catch {
        return null;
    }
};

const parseLastBuild = (raw) => {
    if (!raw) {
        return null;
    }
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
};

const defaultScales = apc64Scales.map((s, idx) => ({
    id: `scale-${idx}`,
    name: s.name,
    semitones: s.mask
}));

const defaultLoadedPresets = Object.fromEntries(
    defaultDeepPresets.map((p) => [p.effectIndex, p.id])
);

function loadSavedState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
            return {};
        }
        return JSON.parse(raw) || {};
    } catch {
        return {};
    }
}

function mergePresets(savedPresets) {
    if (!Array.isArray(savedPresets) || savedPresets.length === 0) {
        return defaultDeepPresets;
    }
    // Keep factory defaults up to date with any new parameters, then append unique custom presets
    const savedById = new Map(savedPresets.map((p) => [p.id, p]));
    const merged = defaultDeepPresets.map((def) => {
        const saved = savedById.get(def.id);
        return saved ? { ...def, ...saved, values: { ...def.values, ...saved.values } } : def;
    });
    const seenIds = new Set(merged.map((p) => p.id));
    const seenNames = new Set(merged.map((p) => `${p.effectIndex}::${p.name}`));
    for (const p of savedPresets) {
        if (!p || !p.id || p.id.startsWith('factory-')) {
            continue;
        }
        const def = defaultDeepPresets.find((d) => d.effectIndex === p.effectIndex);
        if (!def) {
            continue;
        }
        const nameKey = `${p.effectIndex}::${p.name}`;
        if (seenIds.has(p.id) || seenNames.has(nameKey)) {
            continue;
        }
        seenIds.add(p.id);
        seenNames.add(nameKey);
        merged.push({ ...p, values: { ...(def.values || {}), ...(p.values || {}) } });
    }
    return merged;
}

const StudioContext = createContext();

const StudioContextProvider = ({ children }) => {
    const [initial] = useState(loadSavedState);

    const [firmwareTarget, setFirmwareTarget] = useState(initial.firmwareTarget || 'fx-wizard');
    const [activeTab, setActiveTab] = useState(initial.activeTab || 'main');
    const [firmware, setFirmware] = useState(null);

    const [rhythms, setRhythms] = useState(initial.rhythms || fxWizardRhythms);
    const [sequencerLength, setSequencerLength] = useState(initial.sequencerLength || fxWizardSequencerLength);
    const [scales, setScales] = useState(initial.scales || defaultScales);
    const [midiScaleCount, setMidiScaleCount] = useState(
        [9, 12, 16, 24].includes(initial.midiScaleCount) ? initial.midiScaleCount : 9
    );

    const [slots, setSlots] = useState(initial.slots || defaultSlots);
    const [synthConfig, setSynthConfig] = useState(() => ({
        ...defaultSynthConfig,
        ...(initial.synthConfig ? {
            slotCount: initial.synthConfig.slotCount ?? defaultSynthConfig.slotCount,
            slots: initial.synthConfig.slots || defaultSynthConfig.slots,
            fx1: initial.synthConfig.fx1 ?? defaultSynthConfig.fx1,
            fx2: initial.synthConfig.fx2 ?? defaultSynthConfig.fx2,
            granularFx1: initial.synthConfig.granularFx1 ?? defaultSynthConfig.granularFx1,
            granularFx2: initial.synthConfig.granularFx2 ?? defaultSynthConfig.granularFx2,
            fxRouting: initial.synthConfig.fxRouting ?? defaultSynthConfig.fxRouting
        } : {})
    }));
    const [synthDeepParams, setSynthDeepParams] = useState({});
    const [quantizer, setQuantizer] = useState(initial.quantizer || defaultQuantizer);
    const [globalFilter, setGlobalFilter] = useState(defaultGlobalFilter);

    const [deepPresets, setDeepPresets] = useState(() => mergePresets(initial.deepPresets));
    const [selectedPresetId, setSelectedPresetId] = useState(
        initial.selectedPresetId || defaultDeepPresets[0].id
    );
    const [loadedPresets, setLoadedPresets] = useState(() => ({
        ...defaultLoadedPresets,
        ...(initial.loadedPresets || {})
    }));
    const [lastBuildJson, setLastBuildJson] = useState(loadLastBuild);
    const [initialLastBuild] = useState(() => parseLastBuild(lastBuildJson));

    // HUD state is decoupled from the firmware builder picker:
    // it initializes from the last built UF2 state (or initial defaults if none)
    // and updates live when connected to the module via SysEx/MIDI.
    const [hudSynthConfig, setHudSynthConfig] = useState(
        () => initialLastBuild?.synthConfig || initial.synthConfig || defaultSynthConfig
    );
    const [hudSynthDeepParams, setHudSynthDeepParams] = useState(
        () => initialLastBuild?.synthDeepParams || initial.synthDeepParams || {}
    );
    const [hudGlobalFilter, setHudGlobalFilter] = useState(
        () => initialLastBuild?.globalFilter || initial.globalFilter || defaultGlobalFilter
    );

    const buildSnapshotObj = {
        firmwareTarget,
        rhythms,
        sequencerLength,
        scales,
        midiScaleCount,
        slots,
        synthConfig,
        synthDeepParams,
        quantizer,
        globalFilter,
        deepPresets,
        selectedPresetId,
        loadedPresets
    };
    const currentBuildJson = JSON.stringify(buildSnapshotObj);
    const hasUnsavedBuildChanges = Boolean(lastBuildJson && currentBuildJson !== lastBuildJson);

    const markBuildSaved = () => {
        const snap = JSON.stringify(buildSnapshotObj);
        setLastBuildJson(snap);
        setHudSynthConfig(synthConfig);
        setHudSynthDeepParams(synthDeepParams);
        setHudGlobalFilter(globalFilter);
        try {
            localStorage.setItem(LAST_BUILD_KEY, snap);
        } catch {
            // Ignore quota / storage errors
        }
    };

    const revertToLastBuild = () => {
        if (!lastBuildJson) {
            return;
        }
        try {
            const snap = JSON.parse(lastBuildJson);
            if (snap.firmwareTarget) setFirmwareTarget(snap.firmwareTarget);
            if (snap.rhythms) setRhythms(snap.rhythms);
            if (snap.sequencerLength !== undefined) setSequencerLength(snap.sequencerLength);
            if (snap.scales) setScales(snap.scales);
            if ([9, 12, 16, 24].includes(snap.midiScaleCount)) setMidiScaleCount(snap.midiScaleCount);
            if (snap.slots) setSlots(snap.slots);
            if (snap.synthConfig) setSynthConfig(snap.synthConfig);
            if (snap.synthDeepParams) setSynthDeepParams(snap.synthDeepParams);
            if (snap.quantizer) setQuantizer(snap.quantizer);
            if (snap.globalFilter) setGlobalFilter(snap.globalFilter);
            if (snap.deepPresets) setDeepPresets(snap.deepPresets);
            if (snap.selectedPresetId) setSelectedPresetId(snap.selectedPresetId);
            if (snap.loadedPresets) setLoadedPresets(snap.loadedPresets);
        } catch {
            // Ignore malformed snapshot
        }
    };

    useEffect(() => {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify({
                    firmwareTarget,
                    activeTab,
                    rhythms,
                    sequencerLength,
                    scales,
                    midiScaleCount,
                    slots,
                    synthConfig,
                    synthDeepParams,
                    quantizer,
                    globalFilter,
                    deepPresets,
                    selectedPresetId,
                    loadedPresets
                })
            );
        } catch {
            // Ignore quota / storage errors
        }
    }, [
        firmwareTarget,
        activeTab,
        rhythms,
        sequencerLength,
        scales,
        midiScaleCount,
        slots,
        synthConfig,
        synthDeepParams,
        quantizer,
        globalFilter,
        deepPresets,
        selectedPresetId,
        loadedPresets
    ]);

    const savePreset = (presetId, values) => {
        if (!presetId || presetId.startsWith('factory-')) {
            return;
        }
        setDeepPresets((prev) =>
            prev.map((p) => (p.id === presetId ? { ...p, values: { ...values } } : p))
        );
    };

    const createPreset = (effectIndex, name, values) => {
        const id = `preset-${Date.now()}`;
        const newPreset = { id, effectIndex, name, values: { ...values } };
        setDeepPresets((prev) => [...prev, newPreset]);
        setSelectedPresetId(id);
        return newPreset;
    };

    const renamePreset = (presetId, newName) => {
        const trimmed = (newName || '').trim();
        if (!presetId || presetId.startsWith('factory-') || !trimmed) {
            return;
        }
        setDeepPresets((prev) =>
            prev.map((p) => (p.id === presetId ? { ...p, name: trimmed } : p))
        );
    };

    const deletePreset = (presetId) => {
        if (!presetId || presetId.startsWith('factory-')) {
            return;
        }
        const target = deepPresets.find((p) => p.id === presetId);
        if (!target) {
            return;
        }
        const fallbackId = `factory-${target.effectIndex}`;
        setDeepPresets((prev) => prev.filter((p) => p.id !== presetId));
        setLoadedPresets((prev) =>
            prev[target.effectIndex] === presetId
                ? { ...prev, [target.effectIndex]: fallbackId }
                : prev
        );
        if (selectedPresetId === presetId) {
            setSelectedPresetId(fallbackId);
        }
    };

    const midi = useWebMidi();

    return (
        <StudioContext.Provider
            value={{
                midi,
                firmwareTarget,
                setFirmwareTarget,
                activeTab,
                setActiveTab,
                firmware,
                setFirmware,
                rhythms,
                setRhythms,
                sequencerLength,
                setSequencerLength,
                scales,
                setScales,
                midiScaleCount,
                setMidiScaleCount,
                slots,
                setSlots,
                synthConfig,
                setSynthConfig,
                synthDeepParams,
                setSynthDeepParams,
                quantizer,
                setQuantizer,
                globalFilter,
                setGlobalFilter,
                hudSynthConfig,
                setHudSynthConfig,
                hudSynthDeepParams,
                setHudSynthDeepParams,
                hudGlobalFilter,
                setHudGlobalFilter,
                deepPresets,
                setDeepPresets,
                selectedPresetId,
                setSelectedPresetId,
                loadedPresets,
                setLoadedPresets,
                savePreset,
                createPreset,
                renamePreset,
                deletePreset,
                hasUnsavedBuildChanges,
                markBuildSaved,
                revertToLastBuild
            }}
        >
            {children}
        </StudioContext.Provider>
    );
};

StudioContextProvider.propTypes = {
    children: PropTypes.node.isRequired,
};

export { StudioContext, StudioContextProvider };
