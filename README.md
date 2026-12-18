# Bunker

Browser-based UF2 firmware patcher, scale & rhythm editor, and real-time WebMIDI / audio HUD for **Bastl Instruments Citadel / Kastle 2** running AD Harmonics firmwares (**FX Mage** and **Artificer**).

Live at **[ad-harmonics.com/bunker](https://ad-harmonics.com/bunker/)**.

## Features

- **FX Mage (`FX-9`)** — 9-slot stereo FX processor builder with custom slot ordering, LED color assignment, CV out quantizer config, and deep parameter HUD.
- **Artificer (`SYNTH-9`)** — 9-slot swappable synth engine rack with dual post-synth FX chain, Granular Cloud FX override, pre/post filters, and CV out quantizer.
- **Scales & Rhythms** — Interactive scale and 64-step rhythm editors patched directly into the `.uf2` binary in the browser.
- **Live HUD** — Bidirectional WebMIDI control, MIDI Learn / CC assignment, preset save/export/import, and built-in Web Audio oscilloscope / X-Y phase / spectrum analyzer.
- **Zero-install flashing** — Downloads a ready-to-flash `.uf2` directly for RP2040 bootloader mode.

## Browser Compatibility

Bunker relies on **WebMIDI** (with SysEx) and **Web Audio** (`getUserMedia` + `AudioContext`), both of which require a secure context (`https://` or `localhost`):

| Browser | UF2 Patching & Download | Direct `BUILD & FLASH` | Web Audio Scope | WebMIDI + SysEx HUD | Notes |
| --- | --- | --- | --- | --- | --- |
| **Chrome / Edge / Brave / Arc** | Yes | Yes | Yes | Yes | **Recommended.** Full bidirectional HUD, SysEx state sync, MIDI Learn/CC control, and one-click `BUILD & FLASH`. |
| **Firefox** | Yes | No | Yes | Partial | Supports WebMIDI (SysEx prompts/behavior can vary), but lacks the File System Access API for direct flashing — use manual `.uf2` copy. |
| **Safari (macOS / iOS)** | Yes | No | Yes | No | Safari does not implement WebMIDI (`navigator.requestMIDIAccess`) or `showDirectoryPicker`; firmware patching and `.uf2` downloads still work. |

### Direct `BUILD & FLASH` Instructions (Chrome / Edge / Brave / Arc)

1. Connect your Citadel / Kastle 2 over USB and select it in the **MIDI** device dropdown.
2. Click **BUILD & FLASH**, then **Continue & Flash**. Bunker automatically reboots the module into `RPI-RP2` bootloader mode and opens a folder picker.
3. Select the **`RPI-RP2`** drive in the picker:
   - **macOS:** If `RPI-RP2` isn't immediately visible in the dialog, press **`Cmd + Shift + C`** to jump to **Computer** (all mounted drives), select **`RPI-RP2`**, and confirm.
   - **Windows:** In the folder picker, click **This PC** in the left sidebar (or press **`Alt + D`**, type **`This PC`**, and press **Enter**), select **`RPI-RP2`**, and click **Select Folder**.
4. Approve write access if the browser prompts you. Bunker writes the `.uf2` directly and the module reboots automatically when the final block finishes.

### Manual Flashing (Firefox, Safari, or fallback)

1. Build and download your `.uf2` file from Bunker.
2. Hold **Shift** on the Citadel / Kastle 2 while plugging in USB (or powering on) until the **`RPI-RP2`** drive mounts.
3. Copy or drag-and-drop the `.uf2` file onto **`RPI-RP2`**.

### Sleep / Wake LEDs

The **Sleep LEDs / Wake LEDs** button in the top MIDI bar sends a WebMIDI SysEx command to turn the Citadel / Kastle 2's hardware LEDs off (or back on) while audio, CV, and MIDI continue running normally — useful for dark rooms or filming.

- Requires an active WebMIDI + SysEx connection (Chrome / Edge / Brave / Arc, or Firefox with SysEx enabled).
- The sleep state is live/volatile and does not persist across a power cycle.
- If you reload Bunker while the module's LEDs are asleep, the button resets to **Sleep LEDs** — click **Sleep LEDs** once and then **Wake LEDs** (or power-cycle the module) to turn them back on.

## Troubleshooting & Tips

- **MIDI device won't connect / busy:** Close any DAW or other browser tab holding the Citadel / Kastle 2 MIDI port, then refresh Bunker.
- **Old MIDI device name on macOS:** CoreMIDI caches USB MIDI product names by VID/PID — open **Audio MIDI Setup → MIDI Studio**, delete the grayed-out device, and replug.
- **Presets & MIDI mappings:** HUD presets and MIDI CC assignments are stored in browser `localStorage`. Use **Export** in the HUD Presets bar to back them up as `.json` before clearing browser data or switching browsers.
- **Audio Scope:** Use the input dropdown in the HUD scope bar to select your Citadel audio interface, and ensure browser microphone / audio-input permission is allowed.

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
```

## License

MIT — see [LICENSE](LICENSE). Includes prebuilt Kastle 2 firmware binaries and vendored `@bastl-react` components & utilities by Bastl Instruments (MIT).
