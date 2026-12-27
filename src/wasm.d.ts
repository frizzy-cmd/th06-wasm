export interface EmModule {
  FS: {
    writeFile(path: string, data: Uint8Array, opts?: { canOwn?: boolean }): void;
    mkdir(path: string): void;
    readdir(path: string): string[];
    readFile(path: string): Uint8Array;
  };
  HEAPU8: Uint8Array;
  _malloc(size: number): number;
  _free(ptr: number): void;
  ccall(
    ident: string,
    ret: string | null,
    argTypes: string[],
    args: unknown[]
  ): unknown;
}

export type Th06Factory = (opts: {
  canvas: HTMLCanvasElement;
  locateFile?: (path: string) => string;
}) => Promise<EmModule>;

declare global {
  interface Window {
    createTh06Module?: Th06Factory;
    Module?: Th06Factory;
  }
}