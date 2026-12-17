// SPDX-License-Identifier: MIT

import { saveAs } from 'file-saver';
import JSZip from 'jszip';
import generateId from '@bastl-react/utils/generateId';
import getCurrentTimestamp from '@bastl-react/utils/getCurrentTimestamp';
import { fxWizardSequencerLength } from '../data/sequencer';
import { defaultDeepPresets, defaultQuantizer, defaultSlots } from '../data/effects';

const workfileData = 'data.json';
const workfileExtension = 'citadel';
const workfileName = 'citadel-studio';

function saveWorkFile(studio) {
    return new Promise((resolve) => {
        const jsonData = JSON.stringify({
            firmwareTarget: studio.firmwareTarget,
            rhythms: studio.rhythms,
            sequencerLength: studio.sequencerLength,
            scales: studio.scales,
            slots: studio.slots,
            quantizer: studio.quantizer,
            deepPresets: studio.deepPresets,
            loadedPresets: studio.loadedPresets
        });
        const jsonBlob = new Blob([jsonData], { type: 'application/json' });
        const zipFile = new JSZip();
        zipFile.file(workfileData, jsonBlob);
        zipFile.generateAsync({ type: 'blob', compression: 'DEFLATE' }).then((content) => {
            saveAs(content, `${workfileName}-${getCurrentTimestamp()}.${workfileExtension}`);
            resolve();
        });
    });
}

function loadWorkFile(file, studio) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            JSZip.loadAsync(event.target.result).then((zip) => {
                zip.file(workfileData).async('text').then((data) => {
                    const json = JSON.parse(data);
                    if (json) {
                        if (json.rhythms) {
                            json.rhythms.forEach((rhythm) => {
                                if (!rhythm.id) {
                                    rhythm.id = generateId();
                                }
                            });
                        }
                        if (json.firmwareTarget) {
                            studio.setFirmwareTarget(json.firmwareTarget);
                        }
                        studio.setRhythms(json.rhythms || []);
                        studio.setSequencerLength(json.sequencerLength || fxWizardSequencerLength);
                        if (json.scales) {
                            studio.setScales(json.scales);
                        }
                        studio.setSlots(json.slots || defaultSlots);
                        studio.setQuantizer(json.quantizer || defaultQuantizer);
                        studio.setDeepPresets(json.deepPresets || defaultDeepPresets);
                        if (json.loadedPresets) {
                            studio.setLoadedPresets(json.loadedPresets);
                        }
                        resolve();
                    }
                });
            });
        };
        reader.readAsArrayBuffer(file);
    });
}

export { saveWorkFile, loadWorkFile, workfileExtension };
