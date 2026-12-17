// SPDX-License-Identifier: MIT

// Effects built into the FX Wizard firmware, with deep parameter descriptors
// and starter print presets for the Deep Parameters tab.
export const effects = [
    {
        index: 0,
        name: 'Delay',
        color: '#00ff00',
        mainLabels: { time: 'Delay Time', feedback: 'Feedback', amount: 'Dry / Wet' },
        params: [
            { id: 'feedbackLimit', label: 'Feedback Ceiling', min: 10, max: 100, step: 1, unit: '%', default: 92 },
            { id: 'clipDrive', label: 'Feedback Clip Drive', min: 20, max: 250, step: 5, unit: '', default: 120 },
            { id: 'stereoSpread', label: 'Stereo Offset Max', min: 0, max: 5000, step: 100, unit: 'smp', default: 2000 },
            { id: 'syncLock', label: 'Clock Sync Tolerance', min: 10, max: 100, step: 5, unit: '%', default: 50 }
        ]
    },
    {
        index: 1,
        name: 'Flanger',
        color: '#00ffff',
        mainLabels: { time: 'LFO Rate', feedback: 'Feedback', amount: 'Flanger Depth' },
        params: [
            { id: 'depthMax', label: 'Modulation Depth Max', min: 10, max: 100, step: 1, unit: '%', default: 80 },
            { id: 'lfoMaxHz', label: 'LFO Rate Max', min: 1, max: 30, step: 0.5, unit: 'Hz', default: 12 },
            { id: 'stereoDetune', label: 'Stereo LFO Detune', min: 0, max: 100, step: 1, unit: '%', default: 35 },
            { id: 'feedbackMix', label: 'Feedback Ceiling', min: 0, max: 100, step: 1, unit: '%', default: 65 }
        ]
    },
    {
        index: 2,
        name: 'Freezer',
        color: '#0000ff',
        mainLabels: { time: 'Grain Size', feedback: 'Overdub', amount: 'Freeze / Mix' },
        params: [
            { id: 'sampleThreshold', label: 'Continuous Threshold', min: 1, max: 50, step: 1, unit: '%', default: 12 },
            { id: 'feedbackDry', label: 'Overdub Ceiling', min: 0, max: 100, step: 1, unit: '%', default: 85 },
            { id: 'stereoOffset', label: 'Stereo Grain Offset', min: 0, max: 2000, step: 50, unit: 'smp', default: 400 }
        ]
    },
    {
        index: 3,
        name: 'Panner',
        color: '#558899',
        mainLabels: { time: 'Pan Rate', feedback: 'Feedback', amount: 'Pan Depth / Mix' },
        params: [
            { id: 'depthMax', label: 'Pan Depth Max', min: 10, max: 100, step: 1, unit: '%', default: 95 },
            { id: 'lfoMaxHz', label: 'Pan Rate Max', min: 1, max: 40, step: 1, unit: 'Hz', default: 18 },
            { id: 'distortion', label: 'LFO Saturation Drive', min: 0, max: 100, step: 1, unit: '%', default: 40 },
            { id: 'stereoMix', label: 'Stereo Phase Spread', min: 0, max: 100, step: 1, unit: '%', default: 50 }
        ]
    },
    {
        index: 4,
        name: 'Crusher',
        color: '#66aa11',
        mainLabels: { time: 'Sample Rate', feedback: 'Feedback', amount: 'XOR / Mix' },
        params: [
            { id: 'freqMax', label: 'Sample Rate Max', min: 200, max: 22000, step: 200, unit: 'Hz', default: 16000 },
            { id: 'xorAmount', label: 'XOR Bit-Mangle Max', min: 0, max: 32767, step: 256, unit: '', default: 4096 },
            { id: 'envMod', label: 'Trigger Env Depth', min: 0, max: 100, step: 1, unit: '%', default: 75 },
            { id: 'envDecay', label: 'Trigger Env Decay', min: 20, max: 2000, step: 20, unit: 'ms', default: 450 }
        ]
    },
    {
        index: 5,
        name: 'Slicer',
        color: '#88ffaa',
        mainLabels: { time: 'Time (Unused)', feedback: 'Flip Chance', amount: 'Gate Decay / Mix' },
        params: [
            { id: 'decayMax', label: 'Gate Decay Max', min: 10, max: 1000, step: 10, unit: 'ms', default: 320 },
            { id: 'chanceMax', label: 'Flip Chance Max', min: 0, max: 100, step: 1, unit: '%', default: 50 },
            { id: 'stereoPattern', label: 'Stereo Pattern Offset', min: 0, max: 8, step: 1, unit: 'st', default: 2 }
        ]
    },
    {
        index: 6,
        name: 'Pitcher',
        color: '#770022',
        mainLabels: { time: 'Mod Rate', feedback: 'Feedback', amount: 'Pitch Depth / Mix' },
        params: [
            { id: 'depthMax', label: 'Pitch Depth Max', min: 10, max: 100, step: 1, unit: '%', default: 80 },
            { id: 'lfoMaxHz', label: 'Mod Rate Max', min: 1, max: 30, step: 0.5, unit: 'Hz', default: 10 },
            { id: 'envDepth', label: 'Trigger Env Depth', min: 0, max: 100, step: 1, unit: '%', default: 60 },
            { id: 'stereoMix', label: 'Stereo Detune', min: 0, max: 100, step: 1, unit: '%', default: 35 }
        ]
    },
    {
        index: 7,
        name: 'Replayer',
        color: '#ffa500',
        mainLabels: { time: 'Speed / Pitch', feedback: 'Feedback', amount: 'Freeze / Mix' },
        params: [
            { id: 'holdThreshold', label: 'Freeze Hold Threshold', min: 50, max: 100, step: 1, unit: '%', default: 92 },
            { id: 'oversampleMax', label: 'Speed / Pitch Max', min: 1, max: 4, step: 0.25, unit: 'x', default: 2 },
            { id: 'stereoSpeed', label: 'Stereo Speed Offset', min: 0, max: 100, step: 1, unit: '%', default: 25 }
        ]
    },
    {
        index: 8,
        name: 'Shifter',
        color: '#dd55cc',
        mainLabels: { time: 'Shift Rate', feedback: 'Feedback', amount: 'Dry / Wet' },
        params: [
            { id: 'freqMax', label: 'Shift Rate Max', min: 1, max: 40, step: 1, unit: 'Hz', default: 15 },
            { id: 'envMod', label: 'Trigger Env Mod', min: 0, max: 100, step: 1, unit: '%', default: 70 },
            { id: 'stereoDetune', label: 'Stereo Detune', min: 0, max: 100, step: 1, unit: '%', default: 40 }
        ]
    },
    {
        index: 9,
        name: 'Gloomclock',
        color: '#8833ff',
        mainLabels: { time: 'Clock / Time', feedback: 'Fb / Gloom', amount: 'Mix' },
        params: [
            { id: 'crushBits', label: 'Crush / Bits', min: 0, max: 100, step: 1, unit: '%', default: 34 },
            { id: 'toneLpf', label: 'Tone LPF', min: 0, max: 100, step: 1, unit: '%', default: 52 },
            { id: 'diffuse', label: 'Diffuse', min: 0, max: 100, step: 1, unit: '%', default: 58 },
            { id: 'pitchMode', label: 'Pitch (0=Sub-12, 1=4th-5, 2=5th+7, 3=Oct+12)', min: 0, max: 3, step: 1, unit: '', default: 0 }
        ]
    },
    {
        index: 10,
        name: 'Dark Reverb',
        color: '#2288ff',
        mainLabels: { time: 'Size', feedback: 'Decay', amount: 'Mix' },
        params: [
            { id: 'damping', label: 'Damping', min: 0, max: 100, step: 1, unit: '%', default: 67 },
            { id: 'modSag', label: 'Mod / Sag', min: 0, max: 100, step: 1, unit: '%', default: 45 },
            { id: 'tankGrit', label: 'Tank Grit', min: 0, max: 100, step: 1, unit: '%', default: 24 },
            { id: 'loCut', label: 'Lo-Cut', min: 0, max: 100, step: 1, unit: '%', default: 24 }
        ]
    },
    {
        index: 11,
        name: 'Tape Delay',
        color: '#ff9933',
        mainLabels: { time: 'Tape Time', feedback: 'Feedback', amount: 'Mix' },
        params: [
            { id: 'wowFlut', label: 'Wow / Flutter', min: 0, max: 100, step: 1, unit: '%', default: 31 },
            { id: 'tapeTone', label: 'Tape Tone', min: 0, max: 100, step: 1, unit: '%', default: 55 },
            { id: 'spread', label: 'Stereo / Ping-Pong', min: 0, max: 100, step: 1, unit: '%', default: 50 },
            { id: 'crush', label: 'Tape Crush', min: 0, max: 100, step: 1, unit: '%', default: 12 }
        ]
    },
    {
        index: 12,
        name: 'June 60 Chorus',
        color: '#ff4499',
        mainLabels: { time: 'Rate', feedback: 'Depth', amount: 'Mix' },
        params: [
            { id: 'ensemble', label: 'Ensemble (2→3 Voice)', min: 0, max: 100, step: 1, unit: '%', default: 31 },
            { id: 'bbdTone', label: 'BBD Tone', min: 0, max: 100, step: 1, unit: '%', default: 58 },
            { id: 'feedback', label: 'BBD Feedback', min: 0, max: 100, step: 1, unit: '%', default: 12 },
            { id: 'drift', label: 'Analog Drift', min: 0, max: 100, step: 1, unit: '%', default: 31 }
        ]
    }
];

export const slotCount = 9;
export const defaultSlots = effects.slice(0, slotCount).map((e) => ({ effect: e.index, color: null }));

export const defaultDeepPresets = effects.flatMap((fx) => {
    const defaults = Object.fromEntries(fx.params.map((p) => [p.id, p.default]));
    return [
        {
            id: `factory-${fx.index}`,
            effectIndex: fx.index,
            name: `${fx.name} Stock`,
            values: defaults
        }
    ];
});

export const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// 9 scales matching Base.cpp CC 36 (7 built-in + Whole Tone + Blues)
export const apc64Scales = [
    { name: 'Minor Chord', mask: 0b000010001001 },
    { name: 'Minor Pentatonic', mask: 0b010010101001 },
    { name: 'Minor Diatonic', mask: 0b010110101101 },
    { name: 'Chromatic', mask: 0b111111111111 },
    { name: 'Major Diatonic', mask: 0b101010110101 },
    { name: 'Major Pentatonic', mask: 0b001010010101 },
    { name: 'Major Chord', mask: 0b000010010001 },
    { name: 'Whole Tone', mask: 0b010101010101 },
    { name: 'Blues', mask: 0b010011101001 }
];

export const cvScales = [
    ...apc64Scales,
    { name: 'Dorian', mask: 0b011010101101 },
    { name: 'Phrygian', mask: 0b010110101011 },
    { name: 'Octaves only', mask: 0b000000000001 }
];

export const defaultQuantizer = {
    enabled: false,
    mode: 0,
    root: 0,
    scaleMask: 0b111111111111,
    steps: 220
};

export const filterModels = [
    { index: 0, name: 'Disabled (Bypass / Open)', description: 'Pre-FX global filter bypassed (wide open).' },
    { index: 1, name: 'SVF', description: 'Clean 2-pole Chamberlin State Variable Filter.' },
    { index: 2, name: '24dB Ladder', description: '4-pole transistor/diode ladder with warm feedback saturation.' },
    { index: 3, name: 'Wasp', description: 'Sallen-Key style filter with asymmetric diode clipping.' },
    { index: 4, name: 'Formant', description: 'Dual-peak vocal formant bandpass resonator.' },
    { index: 5, name: 'Steiner-Parker', description: 'Aggressive resonant multimode diode filter.' }
];

export const defaultGlobalFilter = {
    model: 0,
    resonance: 31,
    drive: 0,
    knobBehavior: 0
};

export function paramToMidi(param, value) {
    if (!param || param.max === param.min) {
        return 64;
    }
    const norm = (Number(value) - param.min) / (param.max - param.min);
    return Math.max(0, Math.min(127, Math.round(norm * 127)));
}
