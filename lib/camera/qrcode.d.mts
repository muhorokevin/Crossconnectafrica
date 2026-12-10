declare const qrcode: (type: number, level: 'L' | 'M' | 'Q' | 'H') => { addData(s: string): void; make(): void; getModuleCount(): number; isDark(r: number, c: number): boolean };
export default qrcode;
