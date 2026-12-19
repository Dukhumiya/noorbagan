/** A small wrapper around IndexedDB: the device's own copy of the family and its progress. */
const DB_NAME = "noor-bagan";
const DB_VERSION = 3;

export type StoreName = "children" | "progress" | "meals" | "familySettings" | "usage" | "device";
const KEY_PATHS: Record<StoreName, string> = {
  children: "id",
  progress: "key",
  meals: "key",
  familySettings: "parentId",
  usage: "key",
  device: "key",
};

let opening: Promise<IDBDatabase> | undefined;

function open(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of Object.keys(KEY_PATHS) as StoreName[]) {
        if (!db.objectStoreNames.contains(name))
          db.createObjectStore(name, { keyPath: KEY_PATHS[name] });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB could not open"));
  });
  opening.catch(() => {
    opening = undefined;
  });
  return opening;
}

async function run<T>(
  store: StoreName,
  mode: IDBTransactionMode,
  work: (objectStore: IDBObjectStore) => IDBRequest<T> | undefined,
): Promise<T | undefined> {
  const db = await open();
  return new Promise<T | undefined>((resolve, reject) => {
    const transaction = db.transaction(store, mode);
    const request = work(transaction.objectStore(store));
    transaction.oncomplete = () => resolve(request?.result);
    transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB write failed"));
    transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB write stopped"));
  });
}

export async function getAllRows<T>(store: StoreName): Promise<T[]> {
  return ((await run(store, "readonly", (s) => s.getAll())) ?? []) as T[];
}

export async function getRow<T>(store: StoreName, key: string): Promise<T | undefined> {
  return (await run(store, "readonly", (s) => s.get(key))) as T | undefined;
}

export async function putRows(store: StoreName, rows: readonly object[]): Promise<void> {
  await run(store, "readwrite", (s) => {
    for (const row of rows) s.put(row);
    return undefined;
  });
}

export async function deleteRows(store: StoreName, keys: readonly string[]): Promise<void> {
  await run(store, "readwrite", (s) => {
    for (const key of keys) s.delete(key);
    return undefined;
  });
}

/** Swaps the whole store for the given rows in one step. */
export async function replaceRows(store: StoreName, rows: readonly object[]): Promise<void> {
  await run(store, "readwrite", (s) => {
    s.clear();
    for (const row of rows) s.put(row);
    return undefined;
  });
}

/** Atomic read/modify/write: multiple open tabs cannot lose each other's usage. */
export async function mutateRow<T extends object>(
  store: StoreName,
  key: string,
  change: (row: T | undefined) => T,
): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, "readwrite");
    const object = tx.objectStore(store);
    const request = object.get(key);
    let result: T;
    request.onsuccess = () => {
      result = change(request.result as T | undefined);
      object.put(result);
    };
    tx.oncomplete = () => resolve(result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}
