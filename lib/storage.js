// Chrome Storage Wrapper
// Simplified storage management

class StorageManager {
  async get(key) {
    const result = await chrome.storage.local.get(key);
    return result[key];
  }

  async set(data) {
    return chrome.storage.local.set(data);
  }

  async remove(key) {
    return chrome.storage.local.remove(key);
  }

  async clear() {
    return chrome.storage.local.clear();
  }
}
