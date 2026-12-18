// SPDX-License-Identifier: MIT

export const synthEngines = [
    {
        index: 0,
        name: 'TB-303 Acid',
        color: '#00ff66',
        params: [
            { id: 'resonance', label: 'Resonance', min: 0, max: 100, step: 1, unit: '%', default: 64 },
            { id: 'envMod', label: 'Env Mod', min: 0, max: 100, step: 1, unit: '%', default: 67 },
            { id: 'waveform', label: 'Waveform', min: 0, max: 100, step: 1, unit: '%', default: 0, kind: 'waveform303' },
            { id: 'accentSub', label: 'Accent / Sub', min: 0, max: 100, step: 1, unit: '%', default: 30 }
        ]
    },
    {
        index: 1,
        name: 'DX7 FM',
        color: '#ff6600',
        params: [
            { id: 'ratio', label: 'Ratio (0..7)', min: 0, max: 7, step: 1, unit: '', default: 1 },
            { id: 'opFb', label: 'Op Feedback', min: 0, max: 100, step: 1, unit: '%', default: 28 },
            { id: 'modDecay', label: 'Mod Decay', min: 0, max: 100, step: 1, unit: '%', default: 58 },
            { id: 'algo', label: 'Algorithm', min: 0, max: 3, step: 1, unit: '', default: 0, valueLabels: ['2-Op', '3-Op', 'Dual', 'EP'] }
        ]
    },
    {
        index: 2,
        name: 'West Coast Fold',
        color: '#ff00aa',
        params: [
            { id: 'symmetry', label: 'Symmetry / Even', min: 0, max: 100, step: 1, unit: '%', default: 0 },
            { id: 'subOct', label: 'Sub Octave', min: 0, max: 100, step: 1, unit: '%', default: 25 },
            { id: 'foldMode', label: 'Fold Mode', min: 0, max: 3, step: 1, unit: '', default: 1, valueLabels: ['1-Stage', '2-Stage', '3-Stage', 'Asym'] },
            { id: 'lpgMod', label: 'LPG Mod Depth', min: 0, max: 100, step: 1, unit: '%', default: 49 }
        ]
    },
    {
        index: 3,
        name: 'Supersaw Chord',
        color: '#00ccff',
        params: [
            { id: 'chordMode', label: 'Chord Mode', min: 0, max: 5, step: 1, unit: '', default: 0, valueLabels: ['Unison', '5th', 'Octave', 'Minor', 'Major', 'Sus4'] },
            { id: 'chordMix', label: 'Chord Mix', min: 0, max: 100, step: 1, unit: '%', default: 49 },
            { id: 'toneLp', label: 'Tone LP', min: 0, max: 100, step: 1, unit: '%', default: 70 },
            { id: 'drift', label: 'Osc Drift', min: 0, max: 100, step: 1, unit: '%', default: 24 }
        ]
    },
    {
        index: 4,
        name: 'Plucked String',
        color: '#33ff99',
        params: [
            { id: 'decay', label: 'String Decay', min: 0, max: 100, step: 1, unit: '%', default: 85 },
            { id: 'hardness', label: 'Pluck Hardness', min: 0, max: 100, step: 1, unit: '%', default: 61 },
            { id: 'dispersion', label: 'Body Dispersion', min: 0, max: 100, step: 1, unit: '%', default: 24 },
            { id: 'pickup', label: 'Pickup Position', min: 0, max: 100, step: 1, unit: '%', default: 34 }
        ]
    },
    {
        index: 5,
        name: 'CZ Phase Dist',
        color: '#ffcc00',
        params: [
            { id: 'wave', label: 'PD Wave', min: 0, max: 4, step: 1, unit: '', default: 0, valueLabels: ['Saw', 'Square', 'Pulse', 'Double', 'Reso'] },
            { id: 'resonance', label: 'CZ Resonance', min: 0, max: 100, step: 1, unit: '%', default: 37 },
            { id: 'envPd', label: 'Env -> PD', min: 0, max: 100, step: 1, unit: '%', default: 49 },
            { id: 'subOct', label: 'Sub Octave', min: 0, max: 100, step: 1, unit: '%', default: 24 }
        ]
    },
    {
        index: 6,
        name: 'Modal Bell',
        color: '#aa66ff',
        params: [
            { id: 'material', label: 'Material / Sustain', min: 0, max: 100, step: 1, unit: '%', default: 64 },
            { id: 'exciter', label: 'Mallet Exciter', min: 0, max: 100, step: 1, unit: '%', default: 37 },
            { id: 'brightness', label: 'Brightness', min: 0, max: 100, step: 1, unit: '%', default: 55 },
            { id: 'model', label: 'Bell Model', min: 0, max: 3, step: 1, unit: '', default: 1, valueLabels: ['Marimba', 'Bell', 'Gong', 'Glass'] }
        ]
    },
    {
        index: 7,
        name: 'Noise Perc',
        color: '#ff3355',
        params: [
            { id: 'voiceMode', label: 'Voice Mode', min: 0, max: 3, step: 1, unit: '', default: 0, valueLabels: ['FM Kick', 'Snare', 'Metal Hat', 'Glitch'] },
            { id: 'sweep', label: 'Pitch Sweep', min: 0, max: 100, step: 1, unit: '%', default: 55 },
            { id: 'crunch', label: 'Sample Crunch', min: 0, max: 100, step: 1, unit: '%', default: 18 },
            { id: 'snap', label: 'Transient Snap', min: 0, max: 100, step: 1, unit: '%', default: 43 }
        ]
    },
    {
        index: 11,
        name: 'Granular Cloud',
        ccBase: 114,
        color: '#00ffd5',
        params: [
            {
                id: 'sourceMode',
                label: 'Source Mode',
                min: 0,
                max: 8,
                step: 1,
                unit: '',
                default: 0,
                valueLabels: ['Chime', 'Waterphone', 'Choir', 'Glitch', 'Tri Swarm', 'Tape Organ', 'Glass Harp', 'Whistle', 'Alien']
            },
            {
                id: 'pitchSpread',
                label: 'Pitch Spread',
                min: 0,
                max: 4,
                step: 1,
                unit: '',
                default: 1,
                valueLabels: ['Unison', 'Octave', 'Fifths', 'Sub & 5th', 'Chaos']
            },
            { id: 'grainSize', label: 'Grain Size', min: 0, max: 100, step: 1, unit: '%', default: 52 },
            { id: 'sprayDrift', label: 'Spray / Drift', min: 0, max: 100, step: 1, unit: '%', default: 37 },
            { id: 'direction', label: 'Direction', min: 0, max: 100, step: 1, unit: '%', default: 50, kind: 'granularDir' },
            { id: 'grainCount', label: 'Grain Count', min: 0, max: 100, step: 1, unit: '%', default: 0, kind: 'granularCount' },
            { id: 'toneTilt', label: 'Tone Tilt', min: 0, max: 100, step: 1, unit: '%', default: 70 },
            { id: 'driftVib', label: 'Drift / Vib', min: 0, max: 100, step: 1, unit: '%', default: 25 }
        ]
    }
];

export const synthFxOptions = [
    { index: 0, name: 'Thru', color: '#666666', ramBytes: 0, params: [] },
    {
        index: 2,
        name: 'Gloomclock',
        color: '#8833ff',
        ramBytes: 65536,
        params: [
            { id: 'clockTime', label: 'Clock / Time', min: 0, max: 100, step: 1, unit: '%', default: 43, cc: 125 },
            { id: 'fbGloom', label: 'Fb / Gloom', min: 0, max: 100, step: 1, unit: '%', default: 58, cc: 126 },
            { id: 'mix', label: 'Mix', min: 0, max: 100, step: 1, unit: '%', default: 50, cc: 127 },
            { id: 'crush', label: 'Crush / Bits', min: 0, max: 100, step: 1, unit: '%', default: 34, cc: 56 },
            { id: 'toneLpf', label: 'Tone LPF', min: 0, max: 100, step: 1, unit: '%', default: 52, cc: 57 },
            { id: 'diffuse', label: 'Diffuse', min: 0, max: 100, step: 1, unit: '%', default: 58, cc: 58 },
            { id: 'pitch', label: 'Gloom Pitch', min: 0, max: 3, step: 1, unit: '', default: 0, cc: 59, valueLabels: ['Sub -12', '4th -5', '5th +7', 'Oct +12'] }
        ]
    },
    {
        index: 3,
        name: 'Voidverb',
        color: '#2288ff',
        ramBytes: 26000,
        params: [
            { id: 'size', label: 'Size', min: 0, max: 100, step: 1, unit: '%', default: 52, cc: 54 },
            { id: 'decay', label: 'Decay', min: 0, max: 100, step: 1, unit: '%', default: 64, cc: 55 },
            { id: 'damping', label: 'Damping', min: 0, max: 100, step: 1, unit: '%', default: 67, cc: 48 },
            { id: 'modSag', label: 'Mod / Sag', min: 0, max: 100, step: 1, unit: '%', default: 45, cc: 49 },
            { id: 'tankGrit', label: 'Tank Grit', min: 0, max: 100, step: 1, unit: '%', default: 24, cc: 50 },
            { id: 'loCut', label: 'Lo-Cut', min: 0, max: 100, step: 1, unit: '%', default: 24, cc: 51 },
            { id: 'mix', label: 'Mix', min: 0, max: 100, step: 1, unit: '%', default: 37, cc: 53 }
        ]
    },
    {
        index: 4,
        name: 'Tape Delay',
        color: '#ff9933',
        ramBytes: 65536,
        params: [
            { id: 'time', label: 'Tape Time', min: 0, max: 100, step: 1, unit: '%', default: 43, cc: 74 },
            { id: 'feedback', label: 'Feedback', min: 0, max: 100, step: 1, unit: '%', default: 55, cc: 75 },
            { id: 'mix', label: 'Mix', min: 0, max: 100, step: 1, unit: '%', default: 50, cc: 76 },
            { id: 'wowFlut', label: 'Wow / Flutter', min: 0, max: 100, step: 1, unit: '%', default: 31, cc: 77 },
            { id: 'tapeTone', label: 'Tape Tone', min: 0, max: 100, step: 1, unit: '%', default: 55, cc: 78 },
            { id: 'spread', label: 'Stereo / Ping-Pong', min: 0, max: 100, step: 1, unit: '%', default: 50, cc: 79 },
            { id: 'crush', label: 'Tape Crush', min: 0, max: 100, step: 1, unit: '%', default: 12, cc: 80 }
        ]
    },
    {
        index: 5,
        name: 'June 60 Chorus',
        color: '#ff4499',
        ramBytes: 2048,
        params: [
            { id: 'rate', label: 'Rate', min: 0, max: 100, step: 1, unit: '%', default: 34, cc: 81 },
            { id: 'depth', label: 'Depth', min: 0, max: 100, step: 1, unit: '%', default: 52, cc: 82 },
            { id: 'mix', label: 'Mix', min: 0, max: 100, step: 1, unit: '%', default: 50, cc: 83 },
            { id: 'ensemble', label: 'Ensemble (2→3 Voice)', min: 0, max: 100, step: 1, unit: '%', default: 31, cc: 84 },
            { id: 'bbdTone', label: 'BBD Tone', min: 0, max: 100, step: 1, unit: '%', default: 58, cc: 85 },
            { id: 'feedback', label: 'BBD Feedback', min: 0, max: 100, step: 1, unit: '%', default: 12, cc: 86 },
            { id: 'drift', label: 'Analog Drift', min: 0, max: 100, step: 1, unit: '%', default: 31, cc: 87 }
        ]
    }
];

export const fxRoutingOptions = [
    { value: 0, label: 'Series: FX 1 → FX 2' },
    { value: 1, label: 'Series: FX 2 → FX 1' }
];

export const audioInRoutingOptions = [
    { value: 0, shortLabel: 'POST-FX', title: 'Post-FX (Thru): Ext In sums at output after FX & DJ filter', flow: 'Ext In → Out (Thru)' },
    { value: 1, shortLabel: 'PRE-FX', title: 'Pre-FX: Ext In feeds FX 1 / FX 2 + DJ filter', flow: 'Ext In → FX 1/2 → DJ Flt' },
    { value: 2, shortLabel: 'PRE-FLT', title: 'Pre-Filter: Ext In feeds Pre-Filter → FX 1 / FX 2 + DJ filter', flow: 'Ext In → Pre-Flt → FX 1/2' },
    { value: 3, shortLabel: 'MUTE', title: 'Mute: External Audio In muted', flow: 'Ext In Muted' }
];

export const maxSynthSlots = 9;

export const knobTargets = [
    { id: 0, label: 'Unassigned', group: 'None' },
    { id: 1, label: 'Pitch', group: 'Synth & Mod' },
    { id: 2, label: 'Pitch Mod (Attenuverter)', group: 'Synth & Mod' },
    { id: 3, label: 'Timbre', group: 'Synth & Mod' },
    { id: 4, label: 'Timbre Mod (Attenuverter)', group: 'Synth & Mod' },
    { id: 5, label: 'Env / Decay', group: 'Synth & Mod' },
    { id: 6, label: 'Env Mod (Attenuverter)', group: 'Synth & Mod' },
    { id: 7, label: 'Engine Deep 1 (Res / Ratio)', group: 'Engine Deep' },
    { id: 8, label: 'Engine Deep 2 (EnvMod / OpFb)', group: 'Engine Deep' },
    { id: 9, label: 'Engine Deep 3 (Wave / ModDec)', group: 'Engine Deep' },
    { id: 10, label: 'Engine Deep 4 (AccSub / Algo)', group: 'Engine Deep' },
    { id: 11, label: 'Pre-Filter Cutoff', group: 'Filters' },
    { id: 12, label: 'Pre-Filter Resonance', group: 'Filters' },
    { id: 13, label: 'Pre-Filter Drive', group: 'Filters' },
    { id: 36, label: 'DJ Filter Cutoff (Post-FX)', group: 'Filters' },
    { id: 37, label: 'DJ Filter Resonance (Post-FX)', group: 'Filters' },
    { id: 14, label: 'FX Mix (All)', group: 'FX' },
    { id: 15, label: 'Delay Mix', group: 'FX' },
    { id: 16, label: 'Delay Feedback', group: 'FX' },
    { id: 24, label: 'Delay Time Scale', group: 'FX' },
    { id: 25, label: 'Delay Stereo Spread', group: 'FX' },
    { id: 26, label: 'Delay Filter Tone', group: 'FX' },
    { id: 27, label: 'Delay Filter Resonance', group: 'FX' },
    { id: 17, label: 'Reverb Mix', group: 'FX' },
    { id: 18, label: 'Reverb Size', group: 'FX' },
    { id: 19, label: 'Reverb Decay', group: 'FX' },
    { id: 20, label: 'Reverb Damping', group: 'FX' },
    { id: 21, label: 'Reverb Mod / Sag', group: 'FX' },
    { id: 22, label: 'Reverb Tank Grit', group: 'FX' },
    { id: 23, label: 'Reverb Lo-Cut', group: 'FX' },
    { id: 28, label: 'FX1 Time / Speed (Stock FX)', group: 'FX' },
    { id: 29, label: 'FX1 Feedback (Stock FX)', group: 'FX' },
    { id: 30, label: 'FX1 Stereo / Mod (Stock FX)', group: 'FX' },
    { id: 31, label: 'FX1 Mix (Stock FX)', group: 'FX' },
    { id: 32, label: 'FX2 Time / Speed (Stock FX)', group: 'FX' },
    { id: 33, label: 'FX2 Feedback (Stock FX)', group: 'FX' },
    { id: 34, label: 'FX2 Stereo / Mod (Stock FX)', group: 'FX' },
    { id: 35, label: 'FX2 Mix (Stock FX)', group: 'FX' }
];

// [0..4]=Normal(POT_1,2,4,5,6), [5..7]=Shift(POT_2,4,6)
export const defaultKnobMap = [2, 4, 5, 1, 3, 14, 6, 36];

export const defaultSynthConfig = {
    slotCount: 9,
    slots: Array.from({ length: maxSynthSlots }, (_, i) => ({
        engine: synthEngines[i % synthEngines.length].index,
        color: null
    })),
    fx1: 4, // Tape Delay
    fx2: 3, // Voidverb
    granularFx1: 4, // Granular Cloud override: Tape Delay
    granularFx2: 3, // Granular Cloud override: Voidverb
    fxRouting: 0, // 0=1->2, 1=2->1
    fx1Bypass: true,
    fx2Bypass: true,
    djFilterEnabled: true,
    djFilterCutoff: 50,
    djFilterResonance: 0,
    audioInRouting: 0, // 0=Post-FX, 1=Pre-FX, 2=Pre-Filter, 3=Mute
    audioInLevel: 100,
    knobMap: [...defaultKnobMap]
};
