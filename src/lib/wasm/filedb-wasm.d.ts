export interface FileDBModule {
  FS: {
    mkdir: (path: string) => void;
    writeFile: (path: string, data: Uint8Array | string) => void;
    readFile: (path: string, opts?: { encoding: string }) => Uint8Array | string;
    unlink: (path: string) => void;
  };
  ccall: (
    ident: string,
    returnType: string | null,
    argTypes: string[],
    args: any[]
  ) => any;
  _db_open: (pathPtr: number) => number;
  _db_import_csv: (csvPathPtr: number, tableNamePtr: number) => number;
  _db_execute: (sqlPtr: number) => number;
  _db_query: (sqlPtr: number) => number;
}

declare function createModule(options?: any): Promise<FileDBModule>;
export default createModule;
