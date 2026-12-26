export const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };
