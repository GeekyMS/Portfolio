// The arithmetic behind the stride experiment. Nothing here is measured.
//   address(lane) = 4 bytes × (start + lane × stride)
//   region        = floor(address / 32)
export const ROWS = 8;
export const COLS = 8;
export const LANES = 8;
export const FLOAT = 4;
export const REGION = 32;

export function strideAccess(stride, start) {
    const elements = Array.from({ length: LANES }, (_, lane) => start + lane * stride);
    const addresses = elements.map((e) => e * FLOAT);
    const regions = [...new Set(addresses.map((a) => Math.floor(a / REGION)))];
    const moved = regions.length * REGION;
    const used = LANES * FLOAT;
    return { elements, addresses, regions, moved, used, efficiency: used / moved };
}
