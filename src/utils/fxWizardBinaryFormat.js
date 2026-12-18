// SPDX-License-Identifier: MIT
// Copyright (c) 2025 Vaclav Mach (Bastl Instruments)

import { FirmwareBinaryReader, FirmwareBinaryWriter } from '@bastl-react/utils/firmwareBinaryFormat';
import { defaultGlobalFilter, defaultQuantizer, defaultSlots, effects, paramToMidi, slotCount } from '../data/effects';

/*
 * Embedded config block inside the firmware (.rodata), patched in-place so it
 * lives in the contiguous firmware UF2 (no extra flash blocks or sector-erase issues):
 *   0-7   magic "K2X1CFG!"
 *   8     version (1)
 *   9-17  slot table (9 x effect index 0-8)
 *   18    quantizer enabled (0/1)
 *   19    quantizer mode (0 snap / 1 degree)
 *   20    quantizer root (0-11)
 *   21    reserved
 *   22-23 scale mask (u16 LE, 12 bits)
 *   24-25 steps per octave (u16 LE)
 *   26-52 slot LED colors (9 x R,G,B; 0,0,0 = effect default)
 *   53-70 MIDI CC 36 scale bank (9 x u16 LE, 12-bit scale masks)
 *   71-106 deep params (9 effects x 4 params; bit 7 set = override, bits 0-6 = value 0-127)
 *   107   global filter model (0-4)
 *   108   global filter resonance (0-127, bit 7 set = override)
 *   109   global filter drive (0-127, bit 7 set = override)
 *   110   global filter knob behavior (0=DJ Bipolar, 1=Direct Cutoff)
 */
const EXT_MAGIC = [0x4b, 0x32, 0x58, 0x31, 0x43, 0x46, 0x47, 0x21]; // "K2X1CFG!"
const EXT_SIZE = 512;

const hexToRgb = (hex) => {
    if (!hex) {
        return [0, 0, 0];
    }
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbToHex = (r, g, b) => (r || g || b)
    ? `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`
    : null;

export function findExtensionOffset(bytes) {
    if (!bytes || bytes.length < EXT_SIZE) {
        return -1;
    }
    const limit = bytes.length - EXT_SIZE;
    for (let i = 0; i <= limit; i++) {
        if (
            bytes[i] === EXT_MAGIC[0] &&
            bytes[i + 1] === EXT_MAGIC[1] &&
            bytes[i + 2] === EXT_MAGIC[2] &&
            bytes[i + 3] === EXT_MAGIC[3] &&
            bytes[i + 4] === EXT_MAGIC[4] &&
            bytes[i + 5] === EXT_MAGIC[5] &&
            bytes[i + 6] === EXT_MAGIC[6] &&
            bytes[i + 7] === EXT_MAGIC[7]
        ) {
            return i;
        }
    }
    return -1;
}

export function patchExtensionInFirmware(
    firmwareBytes,
    { slots = defaultSlots, quantizer = defaultQuantizer, globalFilter = defaultGlobalFilter, scales = [], midiScaleCount = 9, deepPresets = [], loadedPresets = {}, rhythms = [], sequencerLength = 16 }
) {
    const offset = findExtensionOffset(firmwareBytes);
    if (offset < 0) {
        return false;
    }
    const view = new DataView(firmwareBytes.buffer, firmwareBytes.byteOffset + offset, EXT_SIZE);
    firmwareBytes[offset + 8] = 1;
    for (let i = 0; i < slotCount; i++) {
        firmwareBytes[offset + 9 + i] = slots[i]?.effect ?? i;
    }
    firmwareBytes[offset + 18] = quantizer.enabled ? 1 : 0;
    firmwareBytes[offset + 19] = quantizer.mode === 1 ? 1 : 0;
    firmwareBytes[offset + 20] = quantizer.root % 12;
    firmwareBytes[offset + 21] = 0;
    view.setUint16(22, quantizer.scaleMask & 0xfff, true);
    view.setUint16(24, quantizer.steps, true);
    for (let i = 0; i < slotCount; i++) {
        const fxDef = effects[slots[i]?.effect];
        const [r, g, b] = hexToRgb(slots[i]?.color || fxDef?.color);
        firmwareBytes[offset + 26 + i * 3] = r;
        firmwareBytes[offset + 27 + i * 3] = g;
        firmwareBytes[offset + 28 + i * 3] = b;
    }
    const bankSize = [9, 12, 16, 24].includes(Number(midiScaleCount)) ? Number(midiScaleCount) : 9;
    const scaleCount = Math.max(1, Math.min(bankSize, Array.isArray(scales) && scales.length > 0 ? scales.length : bankSize));
    firmwareBytes[offset + 386] = 0x80 | (scaleCount & 0x1f);
    for (let i = 0; i < scaleCount; i++) {
        const mask = scales[i]?.semitones ?? 0;
        const scOff = i < 9 ? (53 + i * 2) : (387 + (i - 9) * 2);
        view.setUint16(scOff, mask & 0xfff, true);
    }
    for (let fxIdx = 0; fxIdx < effects.length; fxIdx++) {
        const fx = effects[fxIdx];
        const presetId = loadedPresets?.[fxIdx];
        const preset = deepPresets.find((p) => p.id === presetId);
        const baseOffset = fxIdx < slotCount ? (71 + fxIdx * 4) : (111 + (fxIdx - slotCount) * 4);
        if (baseOffset + 4 > (fxIdx < slotCount ? 107 : 128)) {
            continue;
        }
        for (let pIdx = 0; pIdx < 4; pIdx++) {
            const param = fx?.params[pIdx];
            if (param && preset?.values && preset.values[param.id] !== undefined) {
                firmwareBytes[offset + baseOffset + pIdx] = 0x80 | paramToMidi(param, preset.values[param.id]);
            } else {
                firmwareBytes[offset + baseOffset + pIdx] = 0;
            }
        }
    }
    firmwareBytes[offset + 107] = (globalFilter?.model ?? 0) & 0x7f;
    firmwareBytes[offset + 108] = 0x80 | ((globalFilter?.resonance ?? 31) & 0x7f);
    firmwareBytes[offset + 109] = 0x80 | ((globalFilter?.drive ?? 0) & 0x7f);
    firmwareBytes[offset + 110] = (globalFilter?.knobBehavior ?? 0) & 0x03;

    // Embedded Sequencer Length & Rhythms (128..385)
    const seqLen = Math.max(2, Math.min(64, Number(sequencerLength) || 16));
    firmwareBytes[offset + 128] = 0x80 | (seqLen & 0x7f);
    const rCount = Math.min(64, Array.isArray(rhythms) ? rhythms.length : 0);
    firmwareBytes[offset + 129] = rCount;
    for (let i = 0; i < rCount; i++) {
        view.setUint32(130 + i * 4, (rhythms[i]?.steps ?? 0) >>> 0, true);
    }

    return true;
}

export function parseExtensionFromFirmware(firmwareBytes) {
    const offset = findExtensionOffset(firmwareBytes);
    if (offset < 0 || firmwareBytes[offset + 8] !== 1) {
        return {};
    }
    const view = new DataView(firmwareBytes.buffer, firmwareBytes.byteOffset + offset, EXT_SIZE);
    const slots = [];
    for (let i = 0; i < slotCount; i++) {
        const effect = firmwareBytes[offset + 9 + i];
        slots.push({
            effect: effect < effects.length ? effect : i,
            color: rgbToHex(
                firmwareBytes[offset + 26 + i * 3],
                firmwareBytes[offset + 27 + i * 3],
                firmwareBytes[offset + 28 + i * 3]
            )
        });
    }
    return {
        slots,
        quantizer: {
            enabled: firmwareBytes[offset + 18] === 1,
            mode: firmwareBytes[offset + 19] === 1 ? 1 : 0,
            root: firmwareBytes[offset + 20] % 12,
            scaleMask: view.getUint16(22, true),
            steps: view.getUint16(24, true)
        }
    };
}

/**
 * Writer for FX Wizard firmware format
 */
export class FxWizardBinaryWriter extends FirmwareBinaryWriter {
    constructor() {
        super({
            magicHeader: 'k2fx',
            endMarker: 'ahoj',
            headerSize: 20
        });
    }

    calculateSize(data) {
        const { rhythms } = data;
        let totalSize = this.headerSize; // Main Header size
        totalSize += rhythms.length * 4; // Rhythms
        totalSize += 4; // End Marker size
        return totalSize;
    }

    writeHeader(data) {
        const { rhythms, sequencerLength } = data;

        this.offset = this.writeMagicHeader(this.view, this.offset);

        this.view.setUint32(this.offset, this.calculateSize(data), true); // File Size
        this.offset += 4;

        this.view.setUint8(this.offset++, rhythms.length); // Rhythms count
        this.view.setUint8(this.offset++, sequencerLength); // Sequencer length

        // Fill remaining header bytes
        while (this.offset < this.headerSize) {
            this.view.setUint8(this.offset++, 0);
        }

        // Reset to header size for data writing
        this.offset = this.headerSize;

        return this.offset;
    }

    writeCustomData(data) {
        const { rhythms } = data;

        this.offset = this.writeRhythms(this.view, this.offset, rhythms);

        return this.offset;
    }
}

/**
 * Reader for FX Wizard firmware format
 */
export class FxWizardBinaryReader extends FirmwareBinaryReader {
    constructor() {
        super({
            magicHeader: 'k2fx',
            endMarker: 'ahoj',
            headerSize: 20
        });
    }

    readHeader() {
        // Skip totalSize
        this.offset += 4;

        const rhythmsCount = this.view.getUint8(this.offset++);
        const sequencerLength = this.view.getUint8(this.offset++);

        // Jump to data start after header
        this.offset = this.headerSize;

        return {
            rhythmsCount,
            sequencerLength
        };
    }

    readCustomData(headerData) {
        const { rhythmsCount } = headerData;

        // Read rhythms
        const rhythmsResult = this.readRhythms(this.view, this.offset, rhythmsCount);
        this.offset = rhythmsResult.nextOffset;

        return {
            rhythms: rhythmsResult.rhythms
        };
    }
}
