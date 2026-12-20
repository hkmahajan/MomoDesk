let connection: Promise<IDBDatabase> | undefined

function openDatabase() {
  if (connection) return connection
  connection = new Promise<IDBDatabase>((resolve, reject) => {
    let blocked = false
    const request = indexedDB.open('momos-desk', 2)
    request.onupgradeneeded = () => {
      const database = request.result
      if (!database.objectStoreNames.contains('orders')) {
        const orders = database.createObjectStore('orders', { keyPath: 'id', autoIncrement: true })
        orders.createIndex('orderNumber', 'orderNumber', { unique: true })
      }
      if (!database.objectStoreNames.contains('accounts')) database.createObjectStore('accounts')
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => {
      blocked = true
      reject(new Error('Close other MomosDesk tabs and retry.'))
    }
    request.onsuccess = () => {
      const database = request.result
      if (blocked) {
        database.close()
        return
      }
      database.onversionchange = () => {
        database.close()
        connection = undefined
      }
      database.onclose = () => { connection = undefined }
      resolve(database)
    }
  }).catch((error: unknown) => {
    connection = undefined
    throw error
  })
  return connection
}

export async function transact<T>(
  storeName: 'orders' | 'accounts',
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore, result: (value: T) => void, fail: (error: Error) => void) => void,
): Promise<T> {
  const database = await openDatabase()
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode)
    let value: T
    transaction.oncomplete = () => resolve(value)
    transaction.onabort = () => reject(transaction.error ?? new Error('The storage operation was interrupted.'))
    const fail = (error: Error) => {
      reject(error)
      transaction.abort()
    }
    try {
      operation(transaction.objectStore(storeName), (result) => { value = result }, fail)
    } catch (error) {
      fail(error instanceof Error ? error : new Error('Storage operation failed.'))
    }
  })
}
