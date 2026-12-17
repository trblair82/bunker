// SPDX-License-Identifier: MIT

import { useContext } from 'react';
import log from 'loglevel';
import { StudioContext } from '../StudioContext';
import { UiContext } from '@bastl-react/UiContext';
import { parseFirmware } from '../utils/parseFirmware';
import { saveWorkFile, loadWorkFile, workfileExtension } from '../utils/workFile';
import { fxWizardSequencerLength } from '../data/sequencer';
import { defaultQuantizer, defaultSlots } from '../data/effects';

export default function useFileOperations() {
    const studio = useContext(StudioContext);
    const uiContext = useContext(UiContext);

    const loadFile = async (file, unsupportedMessage = null) => {
        if (!file?.name) {
            return;
        }
        const isUf2 = file.name.endsWith('.uf2');
        const isDraft = file.name.endsWith(`.${workfileExtension}`);

        if (!isUf2 && !isDraft) {
            uiContext.setErrorMessage(
                unsupportedMessage || `Unsupported file type. Please use a .uf2 or .${workfileExtension} file.`
            );
            return;
        }

        try {
            uiContext.setLoadingMessage('Loading');
            if (isUf2) {
                const firmware = await parseFirmware(file);
                if (firmware) {
                    studio.setRhythms(firmware.rhythms || []);
                    studio.setSequencerLength(firmware.sequencerLength || fxWizardSequencerLength);
                    studio.setSlots(firmware.slots || defaultSlots);
                    studio.setQuantizer(firmware.quantizer || defaultQuantizer);
                } else {
                    throw new Error('Failed to parse firmware');
                }
            } else if (isDraft) {
                await loadWorkFile(file, studio);
            }
        } catch (error) {
            log.error('Error loading file:', error);
            uiContext.setErrorMessage('Failed to load file, probably corrupted or incorrect.');
        } finally {
            uiContext.setLoadingMessage('');
        }
    };

    const saveCurrentWorkFile = async () => {
        try {
            uiContext.setLoadingMessage('Compressing');
            await saveWorkFile(studio);
        } catch (error) {
            log.error('Error saving work file:', error);
            uiContext.setErrorMessage('Failed to save work file.');
        } finally {
            uiContext.setLoadingMessage('');
        }
    };

    return { loadFile, saveCurrentWorkFile };
}
