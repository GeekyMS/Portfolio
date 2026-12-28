import { createContext, useContext, useEffect, useState } from 'react';

export const PaletteContext = createContext({ open: () => {} });
export const usePalette = () => useContext(PaletteContext);

// "⌘K" on Apple devices, "Ctrl K" elsewhere. Starts as ⌘K so server and client markup match.
export function useShortcutLabel() {
    const [label, setLabel] = useState('⌘K');
    useEffect(() => {
        if (!/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)) setLabel('Ctrl K');
    }, []);
    return label;
}
