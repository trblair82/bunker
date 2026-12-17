// SPDX-License-Identifier: MIT

import { useContext } from 'react';
import { StudioContext } from '../StudioContext';
import { generateBinaryData } from '../utils/generateFirmware';
import { patchExtensionInFirmware } from '../utils/fxWizardBinaryFormat';
import { patchCustomSynthInUf2 } from '../utils/customSynthBinaryFormat';
import { synthFxOptions } from '../data/synthEngines';
import { generateUf2, readUf2, validateUf2, mergeUf2, UF2_FAMILY_ID, USER_DATA_BEGIN } from '@bastl-react/utils/uf2Utils';
import { saveAs } from 'file-saver';
import useFirmwares from './useFirmwares';

const FLASH_BEGIN = 0x10000000;

function useFirmwareGeneration() {
    const studio = useContext(StudioContext);
    const { firmwares } = useFirmwares();
    const targetFirmware = firmwares.find((x) => x.target === studio.firmwareTarget);
    const firmware = targetFirmware || studio.firmware || firmwares.find((x) => x.default);

    const isOverAllocated = (fw) => {
        const r = fw?.resources;
        if (!r) {
            return false;
        }
        const poolUsed = studio.firmwareTarget === 'custom-synth'
            ? ((synthFxOptions.find((x) => x.index === studio.synthConfig?.fx1)?.ramBytes || 0) +
               (synthFxOptions.find((x) => x.index === studio.synthConfig?.fx2)?.ramBytes || 0))
            : r.ramPoolUsed;
        return (
            r.flashUsed > r.flashTotal ||
            (r.ramStaticUsed + poolUsed) > r.ramTotal ||
            r.fastcodeUsed > r.fastcodeTotal
        );
    };

    const buildUf2Blob = async () => {
        if (isOverAllocated(firmware)) {
            throw new Error('Firmware resources exceed RP2040 Flash, SRAM, or Fastcode limits — build blocked.');
        }
        const binArray = generateBinaryData(studio);
        const uf2Blob = generateUf2(UF2_FAMILY_ID, USER_DATA_BEGIN, binArray);
        const firmwareFilePath = firmware?.filename;
        const outputFileName = firmware?.output || 'citadel-studio.uf2';
        if (!firmwareFilePath) {
            throw new Error('No base firmware found for the selected target.');
        }

        const response = await fetch(`${import.meta.env.BASE_URL}${firmwareFilePath}`, { cache: 'no-cache' });
        if (!response.ok) {
            throw new Error(`Failed to load base firmware (${firmwareFilePath}): HTTP ${response.status}`);
        }
        let firmwareBlob = await response.blob();

        if (studio.firmwareTarget === 'custom-synth') {
            const rawUf2 = new Uint8Array(await firmwareBlob.arrayBuffer());
            if (!patchCustomSynthInUf2(rawUf2, studio)) {
                throw new Error('Could not locate K2S1CFG! config block in Custom Synth UF2.');
            }
            const mergedUf2Blob = new Blob([rawUf2], { type: 'application/octet-stream' });
            const isValid = await validateUf2(mergedUf2Blob);
            if (!isValid) {
                throw new Error('Generated UF2 failed validation.');
            }
            return { mergedUf2Blob, outputFileName };
        }

        const fwBytes = await readUf2(new Uint8Array(await firmwareBlob.arrayBuffer()));
        if (fwBytes && patchExtensionInFirmware(fwBytes, studio)) {
            const mergedUf2Blob = generateUf2(UF2_FAMILY_ID, FLASH_BEGIN, fwBytes);
            const isValid = await validateUf2(mergedUf2Blob);
            if (!isValid) {
                throw new Error('Generated UF2 failed validation.');
            }
            return { mergedUf2Blob, outputFileName };
        }

        const mergedUf2Blob = await mergeUf2([firmwareBlob, uf2Blob], false);
        const isValid = await validateUf2(mergedUf2Blob);
        if (!isValid) {
            throw new Error('Generated UF2 failed validation.');
        }
        return { mergedUf2Blob, outputFileName };
    };

    const generateUf2Firmware = async () => {
        const { mergedUf2Blob, outputFileName } = await buildUf2Blob();
        saveAs(mergedUf2Blob, outputFileName);
    };

    const flashUf2Firmware = async () => {
        if (typeof window === 'undefined' || typeof window.showDirectoryPicker !== 'function') {
            throw new Error('Direct UF2 flashing requires a Chromium browser (Chrome, Edge, Brave).');
        }
        const { mergedUf2Blob, outputFileName } = await buildUf2Blob();
        if (studio.midi?.isConnected && studio.midi?.sendSysEx) {
            studio.midi.sendSysEx([0x7f, 0x52, 0x42]);
            await new Promise((r) => setTimeout(r, 1200));
        }
        const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        const fileHandle = await dirHandle.getFileHandle(outputFileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(mergedUf2Blob);
        try {
            await writable.close();
        } catch (err) {
            // RP2040 auto-ejects RPI-RP2 immediately on the final UF2 block
            if (err?.name !== 'AbortError' && err?.name !== 'NotFoundError') {
                throw err;
            }
        }
    };

    return { generateUf2Firmware, flashUf2Firmware };
}

export default useFirmwareGeneration;
