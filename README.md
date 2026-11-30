# ⚓ NeerVahak (नीरवाहक)

**Real-Time Vessel Stability for Traditional Indian Fishing Craft**

[![Built with React](https://img.shields.io/badge/Built_with-React_18-blue?logo=react)](https://reactjs.org/)
[![Physics Engine](https://img.shields.io/badge/Engine-TypeScript_Physics-green?logo=typescript)](https://www.typescriptlang.org/)
[![PWA Ready](https://img.shields.io/badge/PWA-100%25_Offline-orange?logo=pwa)](https://web.dev/progressive-web-apps/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

NeerVahak is a 100% offline-capable Progressive Web App (PWA) designed to prevent capsizing accidents among small-scale fishermen. By utilizing a custom physics engine and smartphone motion sensors, it provides real-time stability verdicts for traditional Indian vessels that lack formal naval architecture documentation.

---

## 🌊 The Problem
In India, over **400 small-scale fishermen die annually** due to vessel capsizing (CMFRI/NCRB data).

Traditional craft—such as *Kattumarams, Dugout Canoes, and Plank-built Vallams*—are built through oral tradition rather than engineering blueprints. Consequently, they carry **zero stability calculations**. Overloading, uneven catch distribution, or sudden weather changes can lead to instant capsizing with no prior warning.

## 💡 The Solution
NeerVahak brings naval architecture to the entry-level smartphone.
- **Zero Hardware Cost:** Uses the phone's internal accelerometer to measure sea-roll.
- **100% Offline:** Works in "Airplane Mode" miles away from shore.
- **Explainable UI:** Designed for low-literacy users with visual traffic-light verdicts and voice guidance in regional languages.

---

## 🚀 Key Features

### 🛠️ Custom Physics Engine
A built-from-scratch math engine in TypeScript that calculates:
- **Metacentric Height (GM):** `GM = KB + BM - KG`
- **Righting Arm Curve GZ(θ):** Dynamic stability assessment from 0° to 90°.
- **Center of Gravity (KG):** Real-time tracking of catch, crew, fuel, and gear distribution.
- **Theoretical Roll Period (T):** `T = 2π√(k²/g·GM)` used for sensor validation.

### 📱 Sensor Fusion & Calibration
- **Dual-Track Validation:** Fuses calculated static GM with measured GM derived from real-time roll period sampling (50Hz).
- **Butterworth Filter:** Uses a 2nd-order band-pass filter (0.1–1.0 Hz) to strip engine vibration noise from pure wave motion.

### 🗣️ Multilingual Accessibility
- **Voice Guidance:** Web Speech API + MP3 fallbacks for **Tamil, Gujarati, Malayalam, Bengali, Odia, and English**.
- **Sunlight Readable:** High-contrast UI with **64px+ glove-friendly** touch targets.

### 📦 PWA Architecture
- **Offline-First:** Built with `vite-plugin-pwa` and Workbox for total precaching.
- **Local Persistence:** Uses **IndexedDB** to store boat profiles and trip logs locally with zero cloud dependency.

---

## 🏗️ System Architecture

```mermaid
graph TD
    A[Boat Registry - 8+ Traditional Craft] --> E[Physics Engine]
    B[Load Input - Catch/Crew/Fuel] --> E
    C[IMU/Accelerometer API] --> D[Butterworth Band-pass Filter]
    D --> E
    E --> F[Stability Verdict: Green/Amber/Red]
    F --> G[Visual 3D/2.5D Boat Viewer]
    F --> H[Voice Alerts - Web Speech API]
    F --> I[Local Store - IndexedDB]

---

🛠️ Tech Stack

- Framework: React 18 + Vite 5
- Language: TypeScript (Strict)
- Styling: Tailwind CSS 3
- Sensors: DeviceOrientation & Accelerometer API
- Testing: Vitest (Physics Engine) + Playwright (E2E)
- Visualization: HTML5 Canvas / 2.5D Parametric Hull Generator

---

📈 Current Status & Roadmap

As Team Lead, I am currently overseeing the implementation of the following phases:

- [x] Phase 1: Core Physics Engine & Boat Database (8+ Craft Types).
- [x] Phase 2: Sensor integration & Real-time Gauge UI.
- [x] Phase 3: PWA Offline capabilities & Multi-language TTS.
- [x] Phase 4: Explainable 4-Step User Flow & Demo Mode.
