// SPDX-License-Identifier: MIT

import HudTab from '../components/tabs/HudTab';
import MainTab from '../components/tabs/MainTab';
import ScalesRhythmsTab from '../components/tabs/ScalesRhythmsTab';
import LocalUf2Tab from '../components/tabs/LocalUf2Tab';

/**
 * Firmware target registry + per-target tabs.
 */
export const firmwareTargets = [
    {
        id: 'fx-wizard',
        label: 'FX Mage',
        description: '9-slot stereo FX processor with CV out quantizer',
        tabs: [
            { id: 'hud', label: 'HUD', Component: HudTab },
            { id: 'main', label: 'Main', Component: MainTab },
            { id: 'scales-rhythms', label: 'Scales & Rhythms', Component: ScalesRhythmsTab }
        ]
    },
    {
        id: 'custom-synth',
        label: 'Artificer',
        description: '9-slot swappable synth engines, dual FX chain & pre/post filters',
        tabs: [
            { id: 'hud', label: 'HUD', Component: HudTab },
            { id: 'main', label: 'Main', Component: MainTab },
            { id: 'scales-rhythms', label: 'Scales & Rhythms', Component: ScalesRhythmsTab }
        ]
    },
    {
        id: 'wave-bard',
        label: 'Wave Bard',
        description: 'Bastl Wave Bard MIDI HUD + local UF2 flasher',
        tabs: [
            { id: 'hud', label: 'HUD', Component: HudTab },
            { id: 'flash-uf2', label: 'Flash Local UF2', Component: LocalUf2Tab }
        ]
    },
    {
        id: 'alchemist',
        label: 'Alchemist',
        description: 'Bastl Alchemist MIDI HUD + local UF2 flasher',
        tabs: [
            { id: 'hud', label: 'HUD', Component: HudTab },
            { id: 'flash-uf2', label: 'Flash Local UF2', Component: LocalUf2Tab }
        ]
    }
];
