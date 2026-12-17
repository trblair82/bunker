// SPDX-License-Identifier: MIT

import { useMemo, useContext } from 'react';
import config from '../config';
import { StudioContext } from '../StudioContext';

export default function useStats() {
    const { rhythms } = useContext(StudioContext);

    return useMemo(() => {
        const rhythmsError = rhythms.some((rhythm) => rhythm.steps === 0);
        const minimalRhythmsError = rhythms.length < config.minRhythms;
        const maximalRhythmsError = rhythms.length > config.maxRhythms;

        return {
            generateDisabled: rhythmsError || minimalRhythmsError || maximalRhythmsError,
            rhythmsError,
            minimalRhythmsError,
            maximalRhythmsError
        };
    }, [rhythms]);
}
