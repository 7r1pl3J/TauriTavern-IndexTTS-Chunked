# IndexTTS2.5 Chunked TTS for TauriTavern / SillyTavern

A third-party TTS provider that talks to the local IndexTTS2.5 OpenAI-compatible API (`http://127.0.0.1:8008/v1/audio/speech`) and **splits long text into sentence-sized chunks**. The TTS extension plays the first chunk while later chunks are still being generated.

This is a real TauriTavern / SillyTavern extension: it registers a new provider, so you do **not** need to replace the built-in `openai-compatible.js` file.

## Install in TauriTavern

1. Open **Extensions** (扩展) in TauriTavern.
2. Choose **Install from GitHub / Git URL** and paste:

   ```text
   https://github.com/7r1pl3J/TauriTavern-IndexTTS-Chunked
   ```

3. Enable the extension named **IndexTTS2.5 (chunked)**.
4. Open **TTS** settings and choose the provider **IndexTTS2.5 (chunked)**.
5. Set **Provider Endpoint** to your API, normally:

   ```text
   http://127.0.0.1:8008/v1/audio/speech
   ```

   If TauriTavern runs on a different machine than the API, use that machine's LAN address, for example `http://192.168.0.115:8008/v1/audio/speech`.
6. Click **Reload** / **Available Voices** and make sure the voice names are the same as `/v1/voices`.
7. Pick a voice in Voice Map and start a chat.

The extension defaults to the current 59 voices and `chunk_chars = 80`.

## Install in SillyTavern

The same repository can be installed from the SillyTavern **Extensions → Install extension** dialog. It requires a SillyTavern build whose TTS extension supports `registerTtsProvider` and async-generator providers.

## Settings

- **Provider Endpoint**: IndexTTS2.5 API `/v1/audio/speech` URL.
- **Model**: passed through, normally `tts-1`.
- **Available Voices**: comma-separated names from `/v1/voices`.
- **Speed**: 0.25–4.0. The API uses IndexTTS2.5 native `duration_scale`.
- **Chunk size (characters)**: default 80. Smaller chunks start sooner but break prosody more; larger chunks sound more continuous but wait longer.

## Existing TTS settings

- Installing the extension does **not** modify or delete the existing TTS settings. It only adds a new provider to the provider list.
- Global TTS settings (enabled, auto generation, narrate by paragraphs, playback rate, multi-voice, regex, etc.) are shared and stay as they are.
- The old provider's settings (for example `OpenAI Compatible`) are stored separately and are kept; switching back restores them.
- Voice maps are stored per provider. On first use, this extension copies `voiceMap`, `model`, `speed`, `available_voices`, and `provider_endpoint` from the existing `OpenAI Compatible` provider, so you do not need to re-map characters.
- If you used a different provider name, configure the new provider once manually.

## Notes

- This is a client-side extension only. The API and model settings stay unchanged.
- If the API is on this machine, `127.0.0.1:8008` is correct. If TauriTavern is running in a container or on another machine, use a reachable address.
- The extension calls TauriTavern/SillyTavern's existing `/api/openai/custom/generate-voice` route, which proxies to the configured endpoint.
- If you want no extension at all, TauriTavern's built-in TTS settings also have **Narrate by paragraphs (when not streaming)** / **Narrate by paragraphs (when streaming)**, which split on newlines rather than sentences.
- This repository is a thin provider wrapper around the IndexTTS2.5 API; it contains no model weights and no API keys.
