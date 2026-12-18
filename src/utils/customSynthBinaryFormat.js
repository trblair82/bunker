// SPDX-License-Identifier: MIT

import { defaultGlobalFilter, defaultQuantizer, paramToMidi } from '../data/effects';
import { defaultKnobMap, defaultSynthConfig, maxSynthSlots, synthEngines, synthFxOptions } from '../data/synthEngines';

const EXT_MAGIC = [0x4b, 0x32, 0x53, 0x31, 0x43, 0x46, 0x47, 0x21]; // "K2S1CFG!"
const EXT_SIZE = 512;
const UF2_MAGIC_START0 = 0x0a324655;

function findSynthExtensionOffset(bytes) {
    for (let i = 0; i <= bytes.length - EXT_SIZE; i++) {
        let match = true;
        for (let j = 0; j < EXT_MAGIC.length; j++) {
            if (bytes[i + j] !== EXT_MAGIC[j]) {
                match = false;
                break;
            }
        }
        if (match) {
            return i;
        }
    }
    return -1;
}

function hexToRgb(hex) {
    if (!hex || typeof hex !== 'string') {
        return [0, 0, 0];
    }
    const clean = hex.replace('#', '');
    if (clean.length !== 6) {
        return [0, 0, 0];
    }
    return [
        parseInt(clean.slice(0, 2), 16) & 0xff,
        parseInt(clean.slice(2, 4), 16) & 0xff,
        parseInt(clean.slice(4, 6), 16) & 0xff
    ];
}

export function patchCustomSynthExtension(
    firmwareBytes,
    { synthConfig = defaultSynthConfig, synthDeepParams = {}, globalFilter = defaultGlobalFilter, quantizer = defaultQuantizer, scales = [], midiScaleCount = 9, rhythms = [], sequencerLength = 16 }
) {
    const offset = findSynthExtensionOffset(firmwareBytes);
    if (offset < 0) {
        return false;
    }

    const slotCount = Math.max(2, Math.min(maxSynthSlots, Number(synthConfig?.slotCount) || 2));
    firmwareBytes[offset + 8] = 1;
    firmwareBytes[offset + 9] = slotCount;

    for (let i = 0; i < maxSynthSlots; i++) {
        const s = synthConfig?.slots?.[i];
        const engIdx = s?.engine ?? synthEngines[i % synthEngines.length].index;
        const engDef = synthEngines.find((e) => e.index === engIdx);
        firmwareBytes[offset + 10 + i] = engIdx;
        const [r, g, b] = hexToRgb(s?.color || engDef?.color);
        firmwareBytes[offset + 19 + i * 3] = r;
        firmwareBytes[offset + 20 + i * 3] = g;
        firmwareBytes[offset + 21 + i * 3] = b;
    }

    firmwareBytes[offset + 46] = (synthConfig?.fx1 ?? 0) & 0x7f;
    firmwareBytes[offset + 47] = (synthConfig?.fx2 ?? 0) & 0x7f;
    firmwareBytes[offset + 136] = 0x80 | ((synthConfig?.granularFx1 ?? 1) & 0x7f);
    firmwareBytes[offset + 137] = 0x80 | ((synthConfig?.granularFx2 ?? 3) & 0x7f);
    firmwareBytes[offset + 138] = 0x80 | (synthConfig?.djFilterEnabled ? 1 : 0);
    firmwareBytes[offset + 139] = 0x80 | (Math.round(((synthConfig?.djFilterCutoff ?? 50) / 100) * 127) & 0x7f);
    firmwareBytes[offset + 140] = 0x80 | (Math.round(((synthConfig?.djFilterResonance ?? 0) / 100) * 127) & 0x7f);
    firmwareBytes[offset + 72] = 0x80 | (synthConfig?.fx1Bypass ? 1 : 0);
    firmwareBytes[offset + 73] = 0x80 | (synthConfig?.fx2Bypass ? 1 : 0);

    firmwareBytes[offset + 48] = (globalFilter?.model ?? 0) & 0x7f;
    firmwareBytes[offset + 49] = 0x80 | ((globalFilter?.resonance ?? 31) & 0x7f);
    firmwareBytes[offset + 50] = 0x80 | ((globalFilter?.drive ?? 0) & 0x7f);
    const kb = globalFilter?.knobBehavior ?? 1;
    firmwareBytes[offset + 51] = kb >= 0 && kb <= 3 ? kb : 1;

    for (let i = 0; i < synthEngines.length; i++) {
        const engDef = synthEngines[i];
        const engIdx = engDef.index;
        const saved = synthDeepParams?.[`synth-${engIdx}`] || {};
        if (engIdx === 11) {
            for (let pIdx = 0; pIdx < 8; pIdx++) {
                const param = engDef?.params?.[pIdx];
                if (param) {
                    const val = saved[param.id] ?? param.default;
                    firmwareBytes[offset + 128 + pIdx] = 0x80 | paramToMidi(param, val);
                } else {
                    firmwareBytes[offset + 128 + pIdx] = 0;
                }
            }
            continue;
        }
        const baseOff = engIdx < 2 ? (52 + engIdx * 4) : (104 + (engIdx - 2) * 4);
        for (let pIdx = 0; pIdx < 4; pIdx++) {
            const param = engDef?.params?.[pIdx];
            if (param) {
                const val = saved[param.id] ?? param.default;
                firmwareBytes[offset + baseOff + pIdx] = 0x80 | paramToMidi(param, val);
            } else {
                firmwareBytes[offset + baseOff + pIdx] = 0;
            }
        }
    }

    const gloomDef = synthFxOptions.find((x) => x.index === 2);
    const gloomSaved = synthDeepParams?.['synth-fx-2'] || {};
    for (let bIdx = 0; bIdx < 3; bIdx++) {
        const param = gloomDef?.params?.[bIdx];
        if (param) {
            const val = gloomSaved[param.id] ?? param.default;
            firmwareBytes[offset + 141 + bIdx] = 0x80 | paramToMidi(param, val);
        } else {
            firmwareBytes[offset + 141 + bIdx] = 0;
        }
    }
    for (let pIdx = 0; pIdx < 4; pIdx++) {
        const param = gloomDef?.params?.[3 + pIdx];
        if (param) {
            const val = gloomSaved[param.id] ?? param.default;
            firmwareBytes[offset + 60 + pIdx] = 0x80 | paramToMidi(param, val);
        } else {
            firmwareBytes[offset + 60 + pIdx] = 0;
        }
    }

    const revDef = synthFxOptions.find((x) => x.index === 3);
    const revSaved = synthDeepParams?.['synth-fx-3'] || {};
    for (let bIdx = 0; bIdx < 2; bIdx++) {
        const param = revDef?.params?.[bIdx];
        if (param) {
            const val = revSaved[param.id] ?? param.default;
            firmwareBytes[offset + 70 + bIdx] = 0x80 | paramToMidi(param, val);
        }
    }
    for (let pIdx = 0; pIdx < 4; pIdx++) {
        const param = revDef?.params?.[2 + pIdx];
        if (param) {
            const val = revSaved[param.id] ?? param.default;
            firmwareBytes[offset + 64 + pIdx] = 0x80 | paramToMidi(param, val);
        } else {
            firmwareBytes[offset + 64 + pIdx] = 0;
        }
    }

    const knobMap = Array.isArray(synthConfig?.knobMap) && synthConfig.knobMap.length === 8
        ? synthConfig.knobMap
        : defaultKnobMap;
    for (let s = 0; s < 8; s++) {
        firmwareBytes[offset + 74 + s] = 0x80 | ((knobMap[s] ?? defaultKnobMap[s]) & 0x7f);
    }

    firmwareBytes[offset + 87] = 0x80 | ((synthConfig?.fxRouting ?? 0) & 0x03);

    // Tape Delay (144..150): 3 base params + 4 deep params
    const tapeDef = synthFxOptions.find((x) => x.index === 4);
    const tapeSaved = synthDeepParams?.['synth-fx-4'] || {};
    for (let bIdx = 0; bIdx < 3; bIdx++) {
        const param = tapeDef?.params?.[bIdx];
        if (param) {
            const val = tapeSaved[param.id] ?? param.default;
            firmwareBytes[offset + 144 + bIdx] = 0x80 | paramToMidi(param, val);
        } else {
            firmwareBytes[offset + 144 + bIdx] = 0;
        }
    }
    for (let pIdx = 0; pIdx < 4; pIdx++) {
        const param = tapeDef?.params?.[3 + pIdx];
        if (param) {
            const val = tapeSaved[param.id] ?? param.default;
            firmwareBytes[offset + 147 + pIdx] = 0x80 | paramToMidi(param, val);
        } else {
            firmwareBytes[offset + 147 + pIdx] = 0;
        }
    }

    // June 60 Chorus (151..157): 3 base params + 4 deep params
    const chorusDef = synthFxOptions.find((x) => x.index === 5);
    const chorusSaved = synthDeepParams?.['synth-fx-5'] || {};
    for (let bIdx = 0; bIdx < 3; bIdx++) {
        const param = chorusDef?.params?.[bIdx];
        if (param) {
            const val = chorusSaved[param.id] ?? param.default;
            firmwareBytes[offset + 151 + bIdx] = 0x80 | paramToMidi(param, val);
        } else {
            firmwareBytes[offset + 151 + bIdx] = 0;
        }
    }
    for (let pIdx = 0; pIdx < 4; pIdx++) {
        const param = chorusDef?.params?.[3 + pIdx];
        if (param) {
            const val = chorusSaved[param.id] ?? param.default;
            firmwareBytes[offset + 154 + pIdx] = 0x80 | paramToMidi(param, val);
        } else {
            firmwareBytes[offset + 154 + pIdx] = 0;
        }
    }

    // CV Out Quantizer (158..182)
    const q = quantizer || defaultQuantizer;
    const extView = new DataView(firmwareBytes.buffer, firmwareBytes.byteOffset + offset, EXT_SIZE);
    firmwareBytes[offset + 158] = 0x80 | (q.enabled ? 1 : 0);
    firmwareBytes[offset + 159] = q.mode === 1 ? 1 : 0;
    firmwareBytes[offset + 160] = (q.root ?? 0) % 12;
    extView.setUint16(161, (q.scaleMask ?? 0xfff) & 0xfff, true);
    extView.setUint16(163, q.steps ?? 220, true);
    const bankSize = [9, 12, 16, 24].includes(Number(midiScaleCount)) ? Number(midiScaleCount) : 9;
    const scaleCount = Math.max(1, Math.min(bankSize, Array.isArray(scales) && scales.length > 0 ? scales.length : bankSize));
    firmwareBytes[offset + 441] = 0x80 | (scaleCount & 0x1f);
    for (let i = 0; i < scaleCount; i++) {
        const mask = scales[i]?.semitones ?? 0;
        const scOff = i < 9 ? (165 + i * 2) : (442 + (i - 9) * 2);
        extView.setUint16(scOff, mask & 0xfff, true);
    }

    // Embedded Sequencer Length & Rhythms (183..440)
    const seqLen = Math.max(2, Math.min(64, Number(sequencerLength) || 16));
    firmwareBytes[offset + 183] = 0x80 | (seqLen & 0x7f);
    const rCount = Math.min(64, Array.isArray(rhythms) ? rhythms.length : 0);
    firmwareBytes[offset + 184] = rCount;
    for (let i = 0; i < rCount; i++) {
        extView.setUint32(185 + i * 4, (rhythms[i]?.steps ?? 0) >>> 0, true);
    }

    return true;
}

export function patchCustomSynthInUf2(uf2Bytes, studioState) {
    if (!uf2Bytes || uf2Bytes.length < 512) {
        return false;
    }
    const view = new DataView(uf2Bytes.buffer, uf2Bytes.byteOffset, uf2Bytes.byteLength);
    const blocks = [];
    for (let off = 0; off + 512 <= uf2Bytes.length; off += 512) {
        if (view.getUint32(off, true) !== UF2_MAGIC_START0) {
            continue;
        }
        const payloadSize = view.getUint32(off + 16, true);
        if (payloadSize === 256) {
            blocks.push(off);
        }
    }
    if (blocks.length === 0) {
        return false;
    }

    const flat = new Uint8Array(blocks.length * 256);
    blocks.forEach((off, idx) => {
        flat.set(uf2Bytes.subarray(off + 32, off + 32 + 256), idx * 256);
    });

    if (!patchCustomSynthExtension(flat, studioState)) {
        return false;
    }

    blocks.forEach((off, idx) => {
        uf2Bytes.set(flat.subarray(idx * 256, (idx + 1) * 256), off + 32);
    });
    return true;
}
