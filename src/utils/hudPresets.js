// SPDX-License-Identifier: MIT

import { saveAs } from 'file-saver';

const HUD_PRESETS_STORAGE_KEY = 'citadel-studio-hud-presets-v1';

export function loadHudPresets() {
    try {
        const raw = localStorage.getItem(HUD_PRESETS_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === 'object') {
                return parsed;
            }
        }
    } catch {
        // Ignore malformed storage
    }
    return {};
}

export function saveHudPresets(presetsByTarget) {
    try {
        localStorage.setItem(HUD_PRESETS_STORAGE_KEY, JSON.stringify(presetsByTarget));
    } catch {
        // Ignore quota / storage errors
    }
}

export function createHudPresetId() {
    return `hud-p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function sendMidiMessagesPaced(midi, messages, batchSize = 8, delayMs = 10) {
    if (!midi?.isConnected || !Array.isArray(messages) || messages.length === 0) {
        return;
    }
    for (let i = 0; i < messages.length; i += batchSize) {
        const batch = messages.slice(i, i + batchSize);
        batch.forEach((m) => {
            if (m.type === 'pc' && midi.sendProgramChange) {
                midi.sendProgramChange(m.value);
            } else if (m.type === 'cc' && midi.sendCC) {
                midi.sendCC(m.cc, Math.max(0, Math.min(127, Math.round(m.value))));
            }
        });
        if (i + batchSize < messages.length) {
            await new Promise((r) => setTimeout(r, delayMs));
        }
    }
}

export function exportHudPresetsToFile(presets, firmwareTarget) {
    const payload = {
        version: 1,
        firmwareTarget,
        exportedAt: new Date().toISOString(),
        presets
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    saveAs(blob, `citadel-hud-presets-${firmwareTarget}.json`);
}

export function parseImportedHudPresets(jsonText, expectedTarget) {
    const parsed = JSON.parse(jsonText);
    const list = Array.isArray(parsed) ? parsed : parsed?.presets;
    if (!Array.isArray(list)) {
        throw new Error('Invalid HUD preset JSON file (expected a presets array).');
    }
    if (parsed?.firmwareTarget && parsed.firmwareTarget !== expectedTarget) {
        throw new Error(`Preset file is for "${parsed.firmwareTarget}", not "${expectedTarget}".`);
    }
    return list
        .filter((p) => p && typeof p === 'object' && p.data && typeof p.data === 'object')
        .map((p) => ({
            id: createHudPresetId(),
            name: String(p.name || 'Imported Preset').slice(0, 48),
            data: p.data
        }));
}
