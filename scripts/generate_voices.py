#!/usr/bin/env python3
"""
NeerVahak - Offline Neural MP3 Voice Pack Generator
Generates studio-quality Indian neural voices for all 7 coastal languages
into public/voices/{lang}_{key}.mp3 using Microsoft Edge Neural TTS (free).

Run once in Terminal:
    uvx --with edge-tts python3 scripts/generate_voices.py
"""

import asyncio
import json
import os
import re
import edge_tts

PHRASES_PATH = "src/data/phrases.json"
OUT_DIR = "public/voices"

PREFERRED_VOICES = {
    "en": "en-IN-NeerjaNeural",
    "hi": "hi-IN-SwaraNeural",
    "ta": "ta-IN-PallaviNeural",
    "ml": "ml-IN-SobhanaNeural",
    "gu": "gu-IN-DhwaniNeural",
    "bn": "bn-IN-TanishaaNeural",
    "or": "or-IN-SubhasiniNeural",
}


def clean_text(text: str) -> str:
    return re.sub(r"\s*[—–|•·]\s*", ", ", text).strip()


async def main() -> None:
    os.makedirs(OUT_DIR, exist_ok=True)
    voices_list = await edge_tts.list_voices()
    available = {v["ShortName"] for v in voices_list}

    lang_voices: dict[str, str | None] = {}
    for lang, preferred in PREFERRED_VOICES.items():
        if preferred in available:
            lang_voices[lang] = preferred
        else:
            matches = [v["ShortName"] for v in voices_list if v["Locale"].lower().startswith(f"{lang}-")]
            lang_voices[lang] = matches[0] if matches else None

    print("Selected neural voices:", lang_voices)

    with open(PHRASES_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    sem = asyncio.Semaphore(6)
    tasks = []

    async def gen_one(lang: str, key: str, text: str, voice: str) -> tuple[bool, str]:
        out_path = os.path.join(OUT_DIR, f"{lang}_{key}.mp3")
        async with sem:
            try:
                comm = edge_tts.Communicate(clean_text(text), voice, rate="-4%")
                await comm.save(out_path)
                return True, out_path
            except Exception as exc:
                return False, f"{out_path}: {exc}"

    for key, lang_map in data["phrases"].items():
        # Skip dynamic templates with {period} placeholders
        if any("{" in str(v) for v in lang_map.values()):
            continue
        for lang, text in lang_map.items():
            voice = lang_voices.get(lang)
            if voice:
                tasks.append(gen_one(lang, key, text, voice))

    results = await asyncio.gather(*tasks)
    ok = sum(1 for success, _ in results if success)
    failures = [msg for success, msg in results if not success]
    print(f"Generated {ok}/{len(results)} neural MP3 clips in {OUT_DIR}/")
    if failures:
        print("Failures:", failures[:5])


if __name__ == "__main__":
    asyncio.run(main())
