// SPDX-License-Identifier: MIT

import HudTab from '../components/tabs/HudTab';
import MainTab from '../components/tabs/MainTab';
import ScalesRhythmsTab from '../components/tabs/ScalesRhythmsTab';
import PanelMapTab from '../components/tabs/PanelMapTab';

/**
 * Firmware target registry + per-target tabs.
 */
export const firmwareTargets = [
    {
        id: 'fx-wizard',
        label: 'FX Wizard',
        description: '9-slot stereo FX processor with CV out quantizer',
        tabs: [
            { id: 'hud', label: 'HUD', Component: HudTab },
            { id: 'main', label: 'Main', Component: MainTab },
            { id: 'scales-rhythms', label: 'Scales & Rhythms', Component: ScalesRhythmsTab },
            { id: 'panel-map', label: 'Panel Map', Component: PanelMapTab }
        ]
    },
    {
        id: 'wave-bard',
        label: 'Wave Bard',
        description: 'Sample player & recorder (Main tab placeholder)',
        tabs: [
            { id: 'hud', label: 'HUD', Component: HudTab },
            { id: 'main', label: 'Main', Component: MainTab },
            { id: 'scales-rhythms', label: 'Scales & Rhythms', Component: ScalesRhythmsTab },
            { id: 'panel-map', label: 'Panel Map', Component: PanelMapTab }
        ]
    },
    {
        id: 'custom-synth',
        label: 'Custom Synth',
        description: 'Swappable synth engines based on ExampleSynth',
        tabs: [
            { id: 'hud', label: 'HUD', Component: HudTab },
            { id: 'main', label: 'Main', Component: MainTab },
            { id: 'scales-rhythms', label: 'Scales & Rhythms', Component: ScalesRhythmsTab },
            { id: 'panel-map', label: 'Panel Map', Component: PanelMapTab }
        ]
    }
];
