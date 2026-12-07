declare module "jpeg-js" {
  const jpeg: {
    decode(
      data: Uint8Array,
      opts?: { useTArray?: boolean; maxMemoryUsageInMB?: number },
    ): { width: number; height: number; data: Uint8Array };
  };
  export default jpeg;
}
declare function atob(data: string): string;
