const DB_NAME = "nemesis-media";
const DB_VERSION = 1;
const STORE_NAME = "resources";

let dbPromise = null;

function openDatabase() {
  if (!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB no está disponible."));
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("No se pudo abrir IndexedDB."));
  });
  return dbPromise;
}

async function transaction(mode, operation) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    let request;
    try {
      request = operation(store);
    } catch (error) {
      reject(error);
      return;
    }
    if (!request) {
      transaction.oncomplete = () => resolve(undefined);
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error || new Error("Operación cancelada."));
      return;
    }
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("Error de almacenamiento."));
  });
}

export async function putResource(id, category, name, file) {
  if (!(file instanceof Blob)) throw new TypeError("El recurso debe ser un archivo.");
  if (!file.size) throw new Error("El archivo seleccionado está vacío.");
  const record = {
    id,
    category,
    name: name.trim() || file.name,
    fileName: file.name,
    type: file.type || "application/octet-stream",
    size: file.size,
    blob: file,
    updatedAt: Date.now()
  };
  await transaction("readwrite", store => store.put(record));
  return record;
}

export function getResource(id) {
  return transaction("readonly", store => store.get(id));
}

export function listResources(category) {
  return transaction("readonly", store => store.getAll()).then(records =>
    category ? records.filter(record => record.category === category) : records
  );
}

export function deleteResource(id) {
  return transaction("readwrite", store => store.delete(id));
}

export async function clearResources() {
  await transaction("readwrite", store => store.clear());
}

export function createObjectUrl(record) {
  if (!record?.blob) throw new Error("El recurso no existe.");
  return URL.createObjectURL(record.blob);
}

export function revokeObjectUrl(url) {
  if (url) URL.revokeObjectURL(url);
}
