declare module "better-sqlite3" {
  class Database {
    constructor(filename?: string, options?: any);
    pragma(source: string, options?: any): any;
    prepare(sql: string): any;
    exec(sql: string): void;
    close(): void;
    transaction(fn: (...args: any[]) => any): any;
  }
  export = Database;
}
