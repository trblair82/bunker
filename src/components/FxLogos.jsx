// SPDX-License-Identifier: MIT

import { useId } from 'react';
import PropTypes from 'prop-types';

export function PanelScrew({ theme = 'gun', className = '' }) {
    const uid = useId().replace(/:/g, '');
    const stops = theme === 'brass'
        ? (
            <>
                <stop offset="0%" stopColor="#caaf6b" />
                <stop offset="55%" stopColor="#8c7333" />
                <stop offset="100%" stopColor="#3b2d10" />
            </>
        )
        : theme === 'steel'
            ? (
                <>
                    <stop offset="0%" stopColor="#e2e8f0" />
                    <stop offset="55%" stopColor="#64748b" />
                    <stop offset="100%" stopColor="#1e293b" />
                </>
            )
            : (
                <>
                    <stop offset="0%" stopColor="#94a3b8" />
                    <stop offset="55%" stopColor="#475569" />
                    <stop offset="100%" stopColor="#0f172a" />
                </>
            );
    const stroke = theme === 'brass' ? '#120c04' : '#090d14';

    return (
        <svg className={className} viewBox="0 0 16 16" aria-hidden="true">
            <defs>
                <radialGradient id={`scr-${uid}`} cx="35%" cy="30%" r="70%">
                    {stops}
                </radialGradient>
            </defs>
            <circle cx="8" cy="8" r="6.4" fill={`url(#scr-${uid})`} stroke={stroke} strokeWidth="1" />
            <path d="M 4.8 8 L 11.2 8 M 8 4.8 L 8 11.2" stroke={stroke} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
    );
}

PanelScrew.propTypes = {
    theme: PropTypes.oneOf(['gun', 'brass', 'steel']),
    className: PropTypes.string
};

export function getFxThemeKey(name) {
    const lower = (name || '').toLowerCase();
    if (lower.includes('gloom')) return 'gloomclock';
    if (lower.includes('dark reverb') || lower.includes('voidverb')) return 'dark-reverb';
    if (lower.includes('tape delay')) return 'tape-delay';
    if (lower.includes('june') || lower.includes('chorus')) return 'june-chorus';
    return 'default';
}

export function FxHeaderLogo({ name, fallbackColor }) {
    const key = getFxThemeKey(name);

    if (key === 'gloomclock') {
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em' }}>
                <svg width="18" height="18" viewBox="0 0 26 26" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <circle
                        cx="13"
                        cy="13"
                        r="10.5"
                        fill="#080b10"
                        stroke="#f59e0b"
                        strokeWidth="2"
                        strokeDasharray="15 2.6 5 2"
                    />
                    <path
                        d="M 13 7 L 13 13.5 L 18 16"
                        fill="none"
                        stroke="#22d3ee"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                    />
                </svg>
                <span style={{ fontWeight: 800, letterSpacing: '0.05em', color: '#f59e0b' }}>
                    GLOOM<span style={{ color: '#22d3ee' }}>CLOCK</span>
                </span>
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.68em',
                        fontWeight: 700,
                        padding: '0.1em 0.4em',
                        borderRadius: '4px',
                        color: '#f59e0b',
                        border: '1px solid rgba(245, 158, 11, 0.35)',
                        background: 'rgba(245, 158, 11, 0.1)'
                    }}
                >
                    GC-30
                </span>
            </span>
        );
    }

    if (key === 'dark-reverb') {
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em' }}>
                <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <rect x="1.5" y="1.5" width="19" height="19" rx="3" fill="#080510" stroke="#c084fc" strokeWidth="1.6" />
                    <circle cx="6" cy="6" r="1.6" fill="#2dd4bf" />
                    <circle cx="11" cy="6" r="1.6" fill="#c084fc" />
                    <circle cx="16" cy="6" r="1.6" fill="#2dd4bf" />
                    <circle cx="6" cy="11" r="1.6" fill="#c084fc" />
                    <circle cx="11" cy="11" r="1.6" fill="#2dd4bf" />
                    <circle cx="16" cy="11" r="1.6" fill="#c084fc" />
                    <circle cx="6" cy="16" r="1.6" fill="#2dd4bf" />
                    <circle cx="11" cy="16" r="1.6" fill="#c084fc" />
                    <circle cx="16" cy="16" r="1.6" fill="#2dd4bf" />
                </svg>
                <span
                    style={{
                        display: 'inline-block',
                        fontWeight: 800,
                        letterSpacing: '0.06em',
                        backgroundImage: 'linear-gradient(180deg, #c084fc 0%, #9333ea 48%, #2dd4bf 55%, #14b8a6 100%)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        color: 'transparent',
                        WebkitTextFillColor: 'transparent'
                    }}
                >
                    VOIDVERB
                </span>
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.68em',
                        fontWeight: 700,
                        padding: '0.1em 0.4em',
                        borderRadius: '4px',
                        color: '#c084fc',
                        border: '1px solid rgba(192, 132, 252, 0.35)',
                        background: 'rgba(147, 51, 234, 0.14)'
                    }}
                >
                    VV-33
                </span>
            </span>
        );
    }

    if (key === 'tape-delay') {
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <rect x="1.5" y="4" width="21" height="16" rx="3" fill="#0d0a06" stroke="#f59e0b" strokeWidth="1.5" />
                    <circle cx="8" cy="11.5" r="3.2" fill="none" stroke="#fbbf24" strokeWidth="1.5" />
                    <circle cx="16" cy="11.5" r="3.2" fill="none" stroke="#fbbf24" strokeWidth="1.5" />
                    <circle cx="8" cy="11.5" r="1" fill="#f59e0b" />
                    <circle cx="16" cy="11.5" r="1" fill="#f59e0b" />
                    <path d="M 6.5 16.5 L 17.5 16.5" stroke="#fb923c" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
                <span
                    style={{
                        display: 'inline-block',
                        fontWeight: 800,
                        letterSpacing: '0.05em',
                        backgroundImage: 'linear-gradient(90deg, #fbbf24, #f59e0b, #fb923c)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        color: 'transparent',
                        WebkitTextFillColor: 'transparent'
                    }}
                >
                    TAPE DELAY
                </span>
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.68em',
                        fontWeight: 700,
                        padding: '0.1em 0.4em',
                        borderRadius: '4px',
                        color: '#fbbf24',
                        border: '1px solid rgba(251, 191, 36, 0.35)',
                        background: 'rgba(245, 158, 11, 0.12)'
                    }}
                >
                    TD-60
                </span>
            </span>
        );
    }

    if (key === 'june-chorus') {
        return (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                    <rect x="2" y="2" width="20" height="20" rx="4" fill="#090a14" stroke="#a855f7" strokeWidth="1.5" />
                    <path
                        d="M 5 12 Q 8.5 6, 12 12 T 19 12"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                    />
                    <path
                        d="M 5 12 Q 8.5 18, 12 12 T 19 12"
                        fill="none"
                        stroke="#f472b6"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        opacity="0.85"
                    />
                </svg>
                <span
                    style={{
                        display: 'inline-block',
                        fontWeight: 800,
                        letterSpacing: '0.05em',
                        backgroundImage: 'linear-gradient(90deg, #38bdf8, #a855f7, #f472b6)',
                        backgroundClip: 'text',
                        WebkitBackgroundClip: 'text',
                        color: 'transparent',
                        WebkitTextFillColor: 'transparent'
                    }}
                >
                    JUNE 60 CHORUS
                </span>
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.68em',
                        fontWeight: 700,
                        padding: '0.1em 0.4em',
                        borderRadius: '4px',
                        color: '#c084fc',
                        border: '1px solid rgba(168, 85, 247, 0.35)',
                        background: 'rgba(168, 85, 247, 0.14)'
                    }}
                >
                    JC-60
                </span>
            </span>
        );
    }

    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em' }}>
            <span
                style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    background: fallbackColor || 'var(--accent-primary)',
                    boxShadow: `0 0 6px ${fallbackColor || 'var(--accent-primary)'}`,
                    flexShrink: 0
                }}
            />
            <span>{name}</span>
        </span>
    );
}

FxHeaderLogo.propTypes = {
    name: PropTypes.string.isRequired,
    fallbackColor: PropTypes.string
};

const ENGINE_BRANDS = {
    0: {
        tag: 'AC-303',
        c1: '#4ade80',
        c2: '#00ff66',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#06120b" stroke="#00ff66" strokeWidth="1.5" />
                <path d="M 4.5 16 L 9.5 7 L 9.5 16 L 14.5 7 L 14.5 16 L 19.5 7" fill="none" stroke="#4ade80" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        )
    },
    1: {
        tag: 'FM-07',
        c1: '#fbbf24',
        c2: '#ff6600',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#140a04" stroke="#ff6600" strokeWidth="1.5" />
                <rect x="5" y="5.5" width="5.5" height="5.5" rx="1" fill="none" stroke="#fbbf24" strokeWidth="1.4" />
                <rect x="13.5" y="13" width="5.5" height="5.5" rx="1" fill="none" stroke="#ff6600" strokeWidth="1.4" />
                <path d="M 10.5 8.2 L 16.2 8.2 L 16.2 13" fill="none" stroke="#fb923c" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
        )
    },
    2: {
        tag: 'WC-FD',
        c1: '#f472b6',
        c2: '#ff00aa',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#140511" stroke="#ff00aa" strokeWidth="1.5" />
                <path d="M 4 14 L 7.5 6 L 10.5 17 L 13.5 6 L 16.5 17 L 20 9" fill="none" stroke="#f472b6" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        )
    },
    3: {
        tag: 'SS-07',
        c1: '#7dd3fc',
        c2: '#00ccff',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#051118" stroke="#00ccff" strokeWidth="1.5" />
                <path d="M 4.5 15 L 11 7 L 11 15 M 8.5 15 L 15 7 L 15 15 M 12.5 15 L 19 7 L 19 15" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        )
    },
    4: {
        tag: 'KS-64',
        c1: '#6ee7b7',
        c2: '#33ff99',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#05140d" stroke="#33ff99" strokeWidth="1.5" />
                <path d="M 4 12 Q 12 4.5, 20 12 Q 12 19.5, 4 12 Z" fill="none" stroke="#6ee7b7" strokeWidth="1.5" />
                <line x1="4" y1="12" x2="20" y2="12" stroke="#33ff99" strokeWidth="1.2" opacity="0.8" />
            </svg>
        )
    },
    5: {
        tag: 'CZ-PD',
        c1: '#fde047',
        c2: '#ffcc00',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#141004" stroke="#ffcc00" strokeWidth="1.5" />
                <path d="M 4.5 16.5 C 8 16.5, 9 7.5, 12 7.5 C 15 7.5, 16 16.5, 19.5 16.5" fill="none" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" />
                <circle cx="12" cy="7.5" r="1.5" fill="#ffcc00" />
            </svg>
        )
    },
    6: {
        tag: 'MB-04',
        c1: '#d8b4fe',
        c2: '#aa66ff',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#0d0717" stroke="#aa66ff" strokeWidth="1.5" />
                <circle cx="12" cy="12" r="6.5" fill="none" stroke="#c084fc" strokeWidth="1.3" strokeDasharray="3 2" />
                <circle cx="12" cy="12" r="3" fill="none" stroke="#e9d5ff" strokeWidth="1.5" />
            </svg>
        )
    },
    7: {
        tag: 'NP-08',
        c1: '#fda4af',
        c2: '#ff3355',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#16060a" stroke="#ff3355" strokeWidth="1.5" />
                <path d="M 4.5 12 L 7 12 L 8.5 5.5 L 11 18.5 L 13.5 7 L 15.5 15 L 17 12 L 19.5 12" fill="none" stroke="#fb7185" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        )
    },
    11: {
        tag: 'GC-11',
        c1: '#99f6e4',
        c2: '#00ffd5',
        renderIcon: () => (
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#051412" stroke="#00ffd5" strokeWidth="1.5" />
                <circle cx="8" cy="10" r="1.7" fill="#99f6e4" />
                <circle cx="13" cy="8" r="1.3" fill="#00ffd5" />
                <circle cx="16.5" cy="12.5" r="1.8" fill="#2dd4bf" />
                <circle cx="10.5" cy="15" r="1.5" fill="#00ffd5" />
                <circle cx="6.5" cy="15.5" r="1.1" fill="#99f6e4" />
            </svg>
        )
    }
};

export function EngineHeaderLogo({ engineIndex, name, color }) {
    const brand = ENGINE_BRANDS[engineIndex];
    const accent = color || brand?.c2 || 'var(--accent-primary)';
    const light = brand?.c1 || `color-mix(in srgb, ${accent} 45%, #ffffff)`;
    const tag = brand?.tag || `EN-${String(engineIndex).padStart(2, '0')}`;

    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em' }}>
            {brand ? (
                brand.renderIcon()
            ) : (
                <span
                    style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        background: accent,
                        boxShadow: `0 0 6px ${accent}`,
                        flexShrink: 0
                    }}
                />
            )}
            <span
                style={{
                    display: 'inline-block',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    backgroundImage: `linear-gradient(90deg, ${light}, ${accent})`,
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                    WebkitTextFillColor: 'transparent'
                }}
            >
                {name}
            </span>
            <span
                style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68em',
                    fontWeight: 700,
                    padding: '0.1em 0.4em',
                    borderRadius: '4px',
                    color: accent,
                    border: `1px solid color-mix(in srgb, ${accent} 40%, transparent)`,
                    background: `color-mix(in srgb, ${accent} 12%, transparent)`
                }}
            >
                {tag}
            </span>
        </span>
    );
}

EngineHeaderLogo.propTypes = {
    engineIndex: PropTypes.number.isRequired,
    name: PropTypes.string.isRequired,
    color: PropTypes.string
};

export function FilterHeaderLogo({ label = 'PRE-FX & POST-FX FILTERS', subLabel = null }) {
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em', flexWrap: 'wrap' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#061412" stroke="#2dd4bf" strokeWidth="1.5" />
                <path
                    d="M 4.5 16.5 L 10.5 16.5 Q 13 16.5, 14 7.5 Q 15 16.5, 19.5 16.5"
                    fill="none"
                    stroke="#99f6e4"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            <span
                style={{
                    display: 'inline-block',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    backgroundImage: 'linear-gradient(90deg, #ccfbf1, #2dd4bf)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                    WebkitTextFillColor: 'transparent'
                }}
            >
                {label}
            </span>
            <span
                style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68em',
                    fontWeight: 700,
                    padding: '0.1em 0.4em',
                    borderRadius: '4px',
                    color: '#2dd4bf',
                    border: '1px solid rgba(45, 212, 191, 0.4)',
                    background: 'rgba(45, 212, 191, 0.12)'
                }}
            >
                FLT-24
            </span>
            {subLabel && (
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72em',
                        color: 'var(--text-secondary)'
                    }}
                >
                    {subLabel}
                </span>
            )}
        </span>
    );
}

FilterHeaderLogo.propTypes = {
    label: PropTypes.string,
    subLabel: PropTypes.string
};

export function QuantizerHeaderLogo({ label = 'CV & PITCH QUANTIZER', subLabel = null }) {
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em', flexWrap: 'wrap' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#10081a" stroke="#c084fc" strokeWidth="1.5" />
                <path
                    d="M 4.5 16.5 H 8.5 V 13 H 12.5 V 9.5 H 16.5 V 6.5 H 19.5"
                    fill="none"
                    stroke="#f3e8ff"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            <span
                style={{
                    display: 'inline-block',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    backgroundImage: 'linear-gradient(90deg, #f3e8ff, #c084fc)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                    WebkitTextFillColor: 'transparent'
                }}
            >
                {label}
            </span>
            <span
                style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68em',
                    fontWeight: 700,
                    padding: '0.1em 0.4em',
                    borderRadius: '4px',
                    color: '#d8b4fe',
                    border: '1px solid rgba(192, 132, 252, 0.4)',
                    background: 'rgba(192, 132, 252, 0.14)'
                }}
            >
                QNT-24
            </span>
            {subLabel && (
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72em',
                        color: 'var(--text-secondary)'
                    }}
                >
                    {subLabel}
                </span>
            )}
        </span>
    );
}

QuantizerHeaderLogo.propTypes = {
    label: PropTypes.string,
    subLabel: PropTypes.string
};

export function AudioInHeaderLogo({ label = 'AUDIO IN ROUTING', subLabel = null }) {
    return (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45em', flexWrap: 'wrap' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flexShrink: 0 }}>
                <rect x="1.5" y="1.5" width="21" height="21" rx="4" fill="#07131e" stroke="#38bdf8" strokeWidth="1.5" />
                <path
                    d="M 4.5 12 L 13.5 12 M 10.5 8.5 L 14 12 L 10.5 15.5 M 16.5 7.5 L 19.5 7.5 M 16.5 12 L 19.5 12 M 16.5 16.5 L 19.5 16.5"
                    fill="none"
                    stroke="#bae6fd"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            <span
                style={{
                    display: 'inline-block',
                    fontWeight: 800,
                    letterSpacing: '0.05em',
                    textTransform: 'uppercase',
                    backgroundImage: 'linear-gradient(90deg, #e0f2fe, #38bdf8)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    color: 'transparent',
                    WebkitTextFillColor: 'transparent'
                }}
            >
                {label}
            </span>
            <span
                style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68em',
                    fontWeight: 700,
                    padding: '0.1em 0.4em',
                    borderRadius: '4px',
                    color: '#38bdf8',
                    border: '1px solid rgba(56, 189, 248, 0.42)',
                    background: 'rgba(56, 189, 248, 0.12)'
                }}
            >
                EXT-IN
            </span>
            {subLabel && (
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72em',
                        color: 'var(--text-secondary)'
                    }}
                >
                    {subLabel}
                </span>
            )}
        </span>
    );
}

AudioInHeaderLogo.propTypes = {
    label: PropTypes.string,
    subLabel: PropTypes.string
};

export function BunkerBrandHeader() {
    const uid = useId().replace(/:/g, '');
    return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.65em', flexWrap: 'wrap' }}>
            {/* Reinforced Stone-Block Bunker Emblem */}
            <svg width="42" height="36" viewBox="0 0 46 38" aria-hidden="true" style={{ flexShrink: 0 }}>
                <defs>
                    <linearGradient id={`bnk-stone-${uid}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f1f5f9" />
                        <stop offset="45%" stopColor="#94a3b8" />
                        <stop offset="100%" stopColor="#334155" />
                    </linearGradient>
                    <linearGradient id={`bnk-roof-${uid}`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#f8fafc" />
                        <stop offset="100%" stopColor="#64748b" />
                    </linearGradient>
                    <linearGradient id={`bnk-slit-${uid}`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor="#2dd4bf" />
                        <stop offset="55%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                    <mask id={`bnk-ico-mask-${uid}`}>
                        <rect x="0" y="0" width="46" height="38" fill="#ffffff" />
                        <g stroke="#000000" strokeLinecap="round" opacity="0.75">
                            <line x1="11" y1="6" x2="9" y2="14" strokeWidth="0.9" />
                            <line x1="33" y1="7" x2="35" y2="13" strokeWidth="0.85" />
                            <line x1="18" y1="26" x2="16" y2="35" strokeWidth="0.8" />
                        </g>
                    </mask>
                </defs>
                <g mask={`url(#bnk-ico-mask-${uid})`}>
                    {/* Roof stone capstones (3 separate blocks) */}
                    <polygon points="7,5 19,5 18.5,12.5 3,12.5" fill={`url(#bnk-roof-${uid})`} stroke="#090d14" strokeWidth="1" strokeLinejoin="round" />
                    <polygon points="20.4,5 25.6,5 26,12.5 20,12.5" fill={`url(#bnk-roof-${uid})`} stroke="#090d14" strokeWidth="1" strokeLinejoin="round" />
                    <polygon points="27,5 39,5 43,12.5 27.5,12.5" fill={`url(#bnk-roof-${uid})`} stroke="#090d14" strokeWidth="1" strokeLinejoin="round" />
                    {/* Left & right upper wall blocks */}
                    <polygon points="4,14 14.5,14 14.5,22.5 3.2,22.5" fill={`url(#bnk-stone-${uid})`} stroke="#090d14" strokeWidth="1" strokeLinejoin="round" />
                    <polygon points="31.5,14 42,14 42.8,22.5 31.5,22.5" fill={`url(#bnk-stone-${uid})`} stroke="#090d14" strokeWidth="1" strokeLinejoin="round" />
                    {/* Observation slit */}
                    <rect x="15.8" y="14.6" width="14.4" height="7" rx="1" fill="#07090d" stroke="#090d14" strokeWidth="0.9" />
                    <rect x="17.2" y="16.5" width="11.6" height="3.2" rx="0.8" fill={`url(#bnk-slit-${uid})`} />
                    {/* Lower course staggered masonry blocks */}
                    <polygon points="3,24 16,24 16,34 2,34" fill={`url(#bnk-stone-${uid})`} stroke="#090d14" strokeWidth="1" strokeLinejoin="round" />
                    <rect x="17.5" y="24" width="11" height="10" rx="0.8" fill="#0b0f17" stroke="#334155" strokeWidth="1" />
                    <polygon points="30,24 43,24 44,34 30,34" fill={`url(#bnk-stone-${uid})`} stroke="#090d14" strokeWidth="1" strokeLinejoin="round" />
                </g>
            </svg>

            {/* Fractured Stone-Block Vector Wordmark: BUNKER */}
            <svg
                width="178"
                height="30"
                viewBox="0 0 180 30"
                role="img"
                aria-label="BUNKER"
                style={{ display: 'block', overflow: 'visible' }}
            >
                <defs>
                    <linearGradient id={`stone-fill-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#f8fafc" />
                        <stop offset="46%" stopColor="#cbd5e1" />
                        <stop offset="82%" stopColor="#64748b" />
                        <stop offset="100%" stopColor="#334155" />
                    </linearGradient>

                    <mask id={`bnk-wear-mask-${uid}`}>
                        <rect x="0" y="0" width="180" height="30" fill="#ffffff" />
                        <g stroke="#000000" strokeLinecap="round" opacity="0.82">
                            <line x1="15" y1="2" x2="12" y2="14" strokeWidth="1.05" />
                            <line x1="21" y1="16" x2="24" y2="27" strokeWidth="0.95" />
                            <line x1="36" y1="4" x2="34" y2="18" strokeWidth="0.95" />
                            <line x1="51" y1="12" x2="54" y2="25" strokeWidth="0.9" />
                            <line x1="66" y1="3" x2="64" y2="15" strokeWidth="1.0" />
                            <line x1="80" y1="14" x2="83" y2="27" strokeWidth="0.9" />
                            <line x1="96" y1="4" x2="94" y2="17" strokeWidth="0.95" />
                            <line x1="109" y1="17" x2="112" y2="28" strokeWidth="0.9" />
                            <line x1="126" y1="3" x2="124" y2="16" strokeWidth="1.0" />
                            <line x1="138" y1="12" x2="141" y2="27" strokeWidth="0.85" />
                            <line x1="155" y1="3" x2="153" y2="16" strokeWidth="0.95" />
                            <line x1="168" y1="15" x2="171" y2="27" strokeWidth="0.95" />
                        </g>
                        <g fill="#000000" opacity="0.72">
                            <circle cx="8" cy="7" r="0.7" />
                            <circle cx="19" cy="21" r="0.65" />
                            <circle cx="41" cy="25" r="0.7" />
                            <circle cx="72" cy="9" r="0.65" />
                            <circle cx="102" cy="12" r="0.7" />
                            <circle cx="133" cy="5" r="0.65" />
                            <circle cx="163" cy="9" r="0.7" />
                        </g>
                    </mask>

                    <filter id={`stone-shadow-${uid}`} x="-6%" y="-8%" width="112%" height="124%">
                        <feDropShadow dx="0" dy="1.8" stdDeviation="1.1" floodColor="#000000" floodOpacity="0.85" />
                    </filter>
                </defs>

                <g
                    mask={`url(#bnk-wear-mask-${uid})`}
                    fill={`url(#stone-fill-${uid})`}
                    stroke="#090d14"
                    strokeWidth="0.75"
                    strokeLinejoin="round"
                    filter={`url(#stone-shadow-${uid})`}
                >
                    {/* B (4 stone blocks) */}
                    <path d="M 2 2 L 9 2 L 9 13.2 L 2 13.2 Z" />
                    <path d="M 2 15.2 L 9 15.2 L 9 28 L 2 28 Z" />
                    <path d="M 10.6 2 L 21 2 L 24 5.5 L 24 10.5 L 21 13.6 L 10.6 13.6 L 10.6 9.6 L 17.5 9.6 L 17.5 6 L 10.6 6 Z" />
                    <path d="M 10.6 15.2 L 21.5 15.2 L 24.5 18.5 L 24.5 24.5 L 21.5 28 L 10.6 28 L 10.6 23.6 L 18 23.6 L 18 19.2 L 10.6 19.2 Z" />

                    {/* U (4 stone blocks) */}
                    <path d="M 32 2 L 39 2 L 39 14 L 32 14 Z" />
                    <path d="M 32 16 L 39 16 L 39 22.5 L 47 22.5 L 47 28 L 35 28 L 32 24.8 Z" />
                    <path d="M 47 2 L 54 2 L 54 14.5 L 47 14.5 Z" />
                    <path d="M 47 16.5 L 54 16.5 L 54 24.8 L 51 28 L 48.6 28 L 48.6 22.5 L 47 22.5 Z" />

                    {/* N (5 stone blocks) */}
                    <path d="M 62 2 L 69 2 L 69 13.5 L 62 13.5 Z" />
                    <path d="M 62 15.5 L 69 15.5 L 69 28 L 62 28 Z" />
                    <path d="M 70.2 2 L 75 11.5 L 71.2 15 L 69 10.5 L 69 2 Z" />
                    <path d="M 76 13.2 L 79.5 20.5 L 79.5 28 L 76.2 28 L 72 16.8 Z" />
                    <path d="M 77 2 L 84 2 L 84 14.2 L 77 14.2 Z M 77 16.2 L 84 16.2 L 84 28 L 77 28 Z" />

                    {/* K (4 stone blocks) */}
                    <path d="M 92 2 L 99 2 L 99 13.8 L 92 13.8 Z" />
                    <path d="M 92 15.8 L 99 15.8 L 99 28 L 92 28 Z" />
                    <path d="M 106.5 2 L 114.5 2 L 105.5 14 L 100.5 14 L 100.5 10.5 Z" />
                    <path d="M 100.5 15.8 L 106 15.8 L 114.5 28 L 106.5 28 L 100.5 19.2 Z" />

                    {/* E (5 stone blocks) */}
                    <path d="M 122 2 L 129 2 L 129 13.6 L 122 13.6 Z" />
                    <path d="M 122 15.6 L 129 15.6 L 129 28 L 122 28 Z" />
                    <path d="M 130.6 2 L 143 2 L 143 7.5 L 130.6 7.5 Z" />
                    <path d="M 130.6 12.2 L 140.5 12.2 L 140.5 17.4 L 130.6 17.4 Z" />
                    <path d="M 130.6 22.5 L 143 22.5 L 143 28 L 130.6 28 Z" />

                    {/* R (4 stone blocks) */}
                    <path d="M 151 2 L 158 2 L 158 13.6 L 151 13.6 Z" />
                    <path d="M 151 15.6 L 158 15.6 L 158 28 L 151 28 Z" />
                    <path d="M 159.6 2 L 170.5 2 L 173.5 5.2 L 173.5 11.8 L 170.5 14.8 L 159.6 14.8 L 159.6 10.4 L 167 10.4 L 167 6.4 L 159.6 6.4 Z" />
                    <path d="M 160.5 16.4 L 167.2 16.4 L 174 28 L 166.8 28 Z" />
                </g>
            </svg>

            {/* Stacked RP2040 / CITADEL / KASTLE 2 Badge */}
            <div
                style={{
                    display: 'inline-flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    lineHeight: 1.15,
                    padding: '0.26em 0.6em',
                    borderRadius: 'var(--radius-control)',
                    background: 'var(--bg-recessed)',
                    border: '1px solid var(--border-light)',
                    boxShadow: 'var(--shadow-recessed)'
                }}
            >
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.72em',
                        fontWeight: 700,
                        letterSpacing: '0.08em',
                        color: 'var(--accent-secondary)'
                    }}
                >
                    RP2040
                </span>
                <span
                    style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.62em',
                        fontWeight: 600,
                        letterSpacing: '0.07em',
                        color: 'var(--accent-primary)'
                    }}
                >
                    CITADEL / KASTLE 2
                </span>
            </div>
        </div>
    );
}

export function ArtificerHeaderLogo() {
    const uid = useId().replace(/:/g, '');
    return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.7em', flexWrap: 'wrap', justifyContent: 'center' }}>
            {/* Arcane Gear + Prism Core Emblem */}
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" style={{ flexShrink: 0 }}>
                <defs>
                    <linearGradient id={`art-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#2dd4bf" />
                        <stop offset="50%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                </defs>
                <circle cx="18" cy="18" r="15.5" fill="#090d14" stroke={`url(#art-grad-${uid})`} strokeWidth="1.6" strokeDasharray="6 3" />
                <polygon
                    points="18,5.5 28.8,11.75 28.8,24.25 18,30.5 7.2,24.25 7.2,11.75"
                    fill="#0d1420"
                    stroke="#38bdf8"
                    strokeWidth="1.3"
                />
                <polygon
                    points="18,10.5 24.5,22 11.5,22"
                    fill="none"
                    stroke={`url(#art-grad-${uid})`}
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                />
                <circle cx="18" cy="18" r="2.2" fill="#2dd4bf" />
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.15 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5em' }}>
                    <span
                        style={{
                            display: 'inline-block',
                            fontFamily: 'var(--font-display, var(--font-ui))',
                            fontSize: '1.45em',
                            fontWeight: 800,
                            letterSpacing: '0.1em',
                            backgroundImage: 'linear-gradient(90deg, #ccfbf1 0%, #2dd4bf 38%, #38bdf8 70%, #c084fc 100%)',
                            backgroundClip: 'text',
                            WebkitBackgroundClip: 'text',
                            color: 'transparent',
                            WebkitTextFillColor: 'transparent'
                        }}
                    >
                        ARTIFICER
                    </span>
                    <span
                        style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.72em',
                            fontWeight: 700,
                            padding: '0.15em 0.45em',
                            borderRadius: '4px',
                            color: '#2dd4bf',
                            border: '1px solid rgba(45, 212, 191, 0.4)',
                            background: 'rgba(45, 212, 191, 0.12)'
                        }}
                    >
                        SYNTH-9
                    </span>
                </div>
                <span style={{ fontSize: '0.78em', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    9-Slot Synth Engine Rack · Dual FX Chain · Pre/Post Filters
                </span>
            </div>
        </div>
    );
}

export function FxMageHeaderLogo() {
    const uid = useId().replace(/:/g, '');
    return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.7em', flexWrap: 'wrap', justifyContent: 'center' }}>
            {/* Arcane Rune Starburst Emblem */}
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" style={{ flexShrink: 0 }}>
                <defs>
                    <linearGradient id={`fxm-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#fde047" />
                        <stop offset="48%" stopColor="#f59e0b" />
                        <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                </defs>
                <circle cx="18" cy="18" r="15.5" fill="#0d0914" stroke={`url(#fxm-grad-${uid})`} strokeWidth="1.6" />
                <path
                    d="M 18 5 L 21 15 L 31 18 L 21 21 L 18 31 L 15 21 L 5 18 L 15 15 Z"
                    fill="rgba(192, 132, 252, 0.18)"
                    stroke={`url(#fxm-grad-${uid})`}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                />
                <circle cx="18" cy="18" r="2.6" fill="#22d3ee" />
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.15 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5em' }}>
                    <span
                        style={{
                            display: 'inline-block',
                            fontFamily: 'var(--font-display, var(--font-ui))',
                            fontSize: '1.45em',
                            fontWeight: 800,
                            letterSpacing: '0.1em',
                            backgroundImage: 'linear-gradient(90deg, #fde047 0%, #f59e0b 45%, #c084fc 80%, #22d3ee 100%)',
                            backgroundClip: 'text',
                            WebkitBackgroundClip: 'text',
                            color: 'transparent',
                            WebkitTextFillColor: 'transparent'
                        }}
                    >
                        FX MAGE
                    </span>
                    <span
                        style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.72em',
                            fontWeight: 700,
                            padding: '0.15em 0.45em',
                            borderRadius: '4px',
                            color: '#c084fc',
                            border: '1px solid rgba(192, 132, 252, 0.4)',
                            background: 'rgba(192, 132, 252, 0.14)'
                        }}
                    >
                        FX-9
                    </span>
                </div>
                <span style={{ fontSize: '0.78em', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    9-Slot Stereo FX Processor · Deep Params · CV Quantizer
                </span>
            </div>
        </div>
    );
}

export function ScalesRhythmsHeaderLogo() {
    const uid = useId().replace(/:/g, '');
    return (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.7em', flexWrap: 'wrap', justifyContent: 'center' }}>
            {/* Musical Note + Step Sequencer Matrix Emblem */}
            <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" style={{ flexShrink: 0 }}>
                <defs>
                    <linearGradient id={`sr-grad-${uid}`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#2dd4bf" />
                        <stop offset="50%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#c084fc" />
                    </linearGradient>
                </defs>
                <rect x="2" y="2" width="32" height="32" rx="7" fill="#090d14" stroke={`url(#sr-grad-${uid})`} strokeWidth="1.6" />
                {/* Sequencer step bars along bottom */}
                <rect x="6.5" y="24" width="4" height="5" rx="1" fill="#2dd4bf" />
                <rect x="12.5" y="21" width="4" height="8" rx="1" fill="#38bdf8" />
                <rect x="18.5" y="25" width="4" height="4" rx="1" fill="#c084fc" opacity="0.7" />
                <rect x="24.5" y="20" width="4" height="9" rx="1" fill="#c084fc" />
                {/* Beamed eighth-note glyph */}
                <circle cx="12" cy="16.5" r="2.6" fill="#ccfbf1" />
                <circle cx="23" cy="14.5" r="2.6" fill="#e9d5ff" />
                <path
                    d="M 14.3 16.5 L 14.3 8.5 L 25.3 6.8 L 25.3 14.5"
                    fill="none"
                    stroke={`url(#sr-grad-${uid})`}
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.15 }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5em' }}>
                    <span
                        style={{
                            display: 'inline-block',
                            fontFamily: 'var(--font-display, var(--font-ui))',
                            fontSize: '1.45em',
                            fontWeight: 800,
                            letterSpacing: '0.09em',
                            backgroundImage: 'linear-gradient(90deg, #ccfbf1 0%, #2dd4bf 38%, #38bdf8 68%, #c084fc 100%)',
                            backgroundClip: 'text',
                            WebkitBackgroundClip: 'text',
                            color: 'transparent',
                            WebkitTextFillColor: 'transparent'
                        }}
                    >
                        SCALES &amp; RHYTHMS
                    </span>
                    <span
                        style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.72em',
                            fontWeight: 700,
                            padding: '0.15em 0.45em',
                            borderRadius: '4px',
                            color: '#38bdf8',
                            border: '1px solid rgba(56, 189, 248, 0.4)',
                            background: 'rgba(56, 189, 248, 0.12)'
                        }}
                    >
                        SEQ-64
                    </span>
                </div>
                <span style={{ fontSize: '0.78em', color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    Pattern Generator · Custom Scales · MIDI Scale Bank
                </span>
            </div>
        </div>
    );
}
