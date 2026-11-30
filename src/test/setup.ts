// Vitest test setup file
import '@testing-library/jest-dom'

// Mock Web Speech API
Object.defineProperty(globalThis, 'speechSynthesis', {
  value: {
    speak: () => {},
    getVoices: () => [],
    cancel: () => {},
    pause: () => {},
    resume: () => {},
  },
})

// Mock DeviceOrientationEvent
Object.defineProperty(globalThis, 'DeviceOrientationEvent', {
  value: class {
    static requestPermission() {
      return Promise.resolve('granted')
    }
    constructor() {}
  },
})