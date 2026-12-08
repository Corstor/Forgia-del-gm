/**
 * Test setup (Vitest). jsdom has no ResizeObserver, which the interface uses to measure the header.
 */
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// jsdom does not implement scrolling; the router asks for it after every navigation.
window.scrollTo = () => {};

// jsdom has no Blob.text() / File.text(); browsers do. Same result, built on FileReader.
if (!Blob.prototype.text) {
  Blob.prototype.text = function text() {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsText(this);
    });
  };
}

// jsdom has no matchMedia; the Reference tab asks whether the user prefers reduced motion.
window.matchMedia = window.matchMedia || (() => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
