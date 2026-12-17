// SPDX-License-Identifier: MIT

import { useContext, useState } from 'react';
import Button from '@bastl-react/components/Button';
import Dialog from '@bastl-react/components/Dialog';
import FilePickerButton from '@bastl-react/components/FilePickerButton';
import { validateUf2 } from '@bastl-react/utils/uf2Utils';
import { UiContext } from '@bastl-react/UiContext';
import { StudioContext } from '../../StudioContext';
import { firmwareTargets } from '../../data/firmwareTargets';

function LocalUf2Tab() {
    const uiContext = useContext(UiContext);
    const { firmwareTarget, midi } = useContext(StudioContext);
    const [selectedFile, setSelectedFile] = useState(null);
    const [showConfirm, setShowConfirm] = useState(false);

    const targetMeta = firmwareTargets.find((t) => t.id === firmwareTarget);
    const targetName = targetMeta?.label || 'Firmware';
    const canDirectFlash = typeof window !== 'undefined' && typeof window.showDirectoryPicker === 'function';

    const handleFilePicked = async (files) => {
        const file = files ? files[0] : null;
        if (!file) {
            return;
        }
        try {
            const valid = await validateUf2(file);
            if (!valid) {
                uiContext.setErrorMessage('Selected file is not a valid UF2 firmware image.');
                return;
            }
            setSelectedFile(file);
        } catch (err) {
            uiContext.setErrorMessage(err?.message || 'Could not validate the selected UF2 file.');
        }
    };

    const handleFlashLocalUf2 = async () => {
        setShowConfirm(false);
        if (!selectedFile) {
            return;
        }
        if (!canDirectFlash) {
            uiContext.setErrorMessage('Direct UF2 flashing requires a Chromium browser (Chrome, Edge, Brave).');
            return;
        }
        uiContext.setLoadingMessage(`Rebooting Citadel into RPI-RP2... Select RPI-RP2 to flash ${selectedFile.name}.`);
        try {
            if (midi?.isConnected && midi?.sendSysEx) {
                midi.sendSysEx([0x7f, 0x52, 0x42]);
                await new Promise((r) => setTimeout(r, 1200));
            }
            const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
            const fileHandle = await dirHandle.getFileHandle(selectedFile.name, { create: true });
            const writable = await fileHandle.createWritable();
            await writable.write(selectedFile);
            try {
                await writable.close();
            } catch (err) {
                // RP2040 auto-ejects RPI-RP2 immediately on the final UF2 block
                if (err?.name !== 'AbortError' && err?.name !== 'NotFoundError') {
                    throw err;
                }
            }
            uiContext.setCustomMessage(`Flashed ${selectedFile.name}! Your Citadel will reboot automatically.`);
        } catch (err) {
            if (err?.name !== 'AbortError') {
                uiContext.setErrorMessage(err?.message || 'Failed to flash local UF2 file.');
            }
        } finally {
            uiContext.setLoadingMessage('');
        }
    };

    return (
        <div>
            <Dialog
                isOpen={showConfirm}
                title={`Flash ${targetName} UF2`}
                onCloseClick={() => setShowConfirm(false)}
            >
                <p style={{ marginTop: 0 }}>
                    <strong>Recommended:</strong> Disconnect Eurorack / rack power first (per Bastl&apos;s flashing instructions) and power Citadel over USB only.
                </p>
                <p>
                    Clicking <strong>Continue &amp; Flash</strong> will reboot your connected Citadel into <code>RPI-RP2</code> bootloader mode (if connected via USB MIDI) and open a folder picker—select the <code>RPI-RP2</code> drive to write <code>{selectedFile?.name}</code>.
                </p>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6em', marginTop: '1em' }}>
                    <Button label="Cancel" onClick={() => setShowConfirm(false)} />
                    <Button label="Continue & Flash" onClick={handleFlashLocalUf2} />
                </div>
            </Dialog>

            <h3>{targetName} — Local UF2 Flasher</h3>
            <p style={{ opacity: 0.78, marginTop: 0, maxWidth: '62ch' }}>
                Citadel Studio does not host Bastl&apos;s stock {targetName} binary. If you already have {targetName} flashed on your module, switch straight to the <strong>HUD</strong> tab and connect MIDI. To flash or update {targetName}, select your own local <code>.uf2</code> file below.
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85em', flexWrap: 'wrap', marginTop: '1em' }}>
                <FilePickerButton
                    buttonProps={{ label: selectedFile ? `CHANGE UF2 (${selectedFile.name})` : 'SELECT LOCAL .UF2' }}
                    accept=".uf2"
                    onChange={handleFilePicked}
                />
                {selectedFile && canDirectFlash && (
                    <Button
                        label={`FLASH ${selectedFile.name}`}
                        onClick={() => setShowConfirm(true)}
                    />
                )}
            </div>

            {selectedFile && (
                <p style={{ fontSize: '0.85em', opacity: 0.75, marginTop: '0.75em' }}>
                    Ready: <code>{selectedFile.name}</code> ({(selectedFile.size / 1024).toFixed(1)} KB)
                </p>
            )}

            {!canDirectFlash && (
                <p style={{ fontSize: '0.85em', color: 'var(--accent-secondary)', marginTop: '0.9em' }}>
                    Direct flashing requires Chrome, Edge, or Brave. In other browsers, hold Shift while powering on / connecting USB and copy your <code>.uf2</code> to <code>RPI-RP2</code> manually.
                </p>
            )}
        </div>
    );
}

export default LocalUf2Tab;
