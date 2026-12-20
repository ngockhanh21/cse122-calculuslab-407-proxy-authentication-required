window.CLStore = (function () {
  const PREFIX = "calculuslab:";

  function key(name) {
    return PREFIX + name;
  }

  function read(name, fallback) {
    try {
      const raw = localStorage.getItem(key(name));
      if (raw === null) {
        return fallback;
      }
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }

  function write(name, value) {
    try {
      localStorage.setItem(key(name), JSON.stringify(value));
      return true;
    } catch (error) {
      return false;
    }
  }

  function remove(name) {
    try {
      localStorage.removeItem(key(name));
    } catch (error) {
      return false;
    }
    return true;
  }

  function getCollection(name, seed) {
    const existing = read(name, null);
    if (Array.isArray(existing)) {
      return existing;
    }
    const copy = JSON.parse(JSON.stringify(seed || []));
    write(name, copy);
    return copy;
  }

  function setCollection(name, items) {
    return write(name, items);
  }

  function resetAll() {
    try {
      Object.keys(localStorage).forEach(function (storageKey) {
        if (storageKey.indexOf(PREFIX) === 0) {
          localStorage.removeItem(storageKey);
        }
      });
      return true;
    } catch (error) {
      return false;
    }
  }

  return {
    prefix: PREFIX,
    key: key,
    read: read,
    write: write,
    remove: remove,
    getCollection: getCollection,
    setCollection: setCollection,
    resetAll: resetAll
  };
})();
