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

The extension defaults to the current 75 voices and `chunk_chars = 80`.
Version 1.0.3 adds 16 male voices (`bass_s0067`, `bass_s0036`, `dark_s0068`,
`dark_s0084`, `bass_s0008`, `dark_s0092`, `bass_graham`, `bass_danielan`,
`bass_00`, `bass_aaaming`, `bass_shiroro`, `dark_gaofa`, `velvet_basilisker`,
`cold_wilson`, `bright_apple`, `smoky_ken`) and appends them once to existing
installs.
Version 1.0.4 adds automatic emotion conditioning: the provider reads recent
chat context and sends it as `emotion_text` to the local API.

## Install in SillyTavern

The same repository can be installed from the SillyTavern **Extensions → Install extension** dialog. It requires a SillyTavern build whose TTS extension supports `registerTtsProvider` and async-generator providers.

## Settings

- **Provider Endpoint**: IndexTTS2.5 API `/v1/audio/speech` URL.
- **Model**: passed through, normally `tts-1`.
- **Available Voices**: comma-separated names from `/v1/voices`.
- **Speed**: 0.25–4.0. The API uses IndexTTS2.5 native `duration_scale`.
- **Chunk size (characters)**: default 80. Smaller chunks start sooner but break prosody more; larger chunks sound more continuous but wait longer.
- **Automatic emotion (emotion_text)**: on by default. Before synthesis the
  provider reads the last **4** chat messages (configurable) plus the current
  message, trims to **800** characters (configurable), and sends that text as
  `emotion_text` with `emotion_alpha = 0.8` (configurable). The model uses its
  text emotion classifier to derive the emotion vector. This adds a small
  Qwen-3-0.6B classification pass on cache misses; the main GPT/S2Mel work is
  unchanged.
- **Per-sentence emotion**: off by default. When on, every TTS chunk gets its
  own `emotion_text` (previous messages + earlier chunks + current chunk),
  which is more responsive but slower. With it off, all chunks of one message
  share the same `emotion_text`, so later chunks hit the emotion-text cache.
- The provider tries to call the provider endpoint directly so `emotion_text`
  reaches the proxy. TauriTavern's `/api/openai/custom/generate-voice` route
  only forwards `model/input/voice/response_format/speed`, so the provider
  falls back to packing the emotion data into the `model` field. The local
  `audio_cpp_proxy.py` supports both forms.

## Existing TTS settings

- Installing the extension does **not** modify or delete the existing TTS settings. It only adds a new provider to the provider list.
- Global TTS settings (enabled, auto generation, narrate by paragraphs, playback rate, multi-voice, regex, etc.) are shared and stay as they are.
- The old provider's settings (for example `OpenAI Compatible`) are stored separately and are kept; switching back restores them.
- Voice maps are stored per provider. On first use, this extension copies `voiceMap`, `model`, `speed`, `available_voices`, and `provider_endpoint` from the existing `OpenAI Compatible` provider, so you do not need to re-map characters.
- If you used a different provider name, configure the new provider once manually.

## Troubleshooting

- **Provider is not in the TTS dropdown**
  1. Open the Extensions panel and confirm **IndexTTS2.5 (chunked)** is installed and the enable switch is on.
  2. Update the extension from GitHub (latest version `1.0.4`). Earlier versions had relative import paths that were one directory too shallow for a third-party extension: `script.js` must be four levels up and `extensions.js` three levels up. Those 404s prevented the extension module from loading, which in turn left the provider unregistered.
  3. Fully restart TauriTavern after installing or enabling the extension. The TTS provider list may not refresh in an already-open panel.
  4. The new provider is appended at the bottom of the TTS provider dropdown; scroll the dropdown.
  5. Open TauriTavern's **Frontend Logs** (developer logs) and search for `IndexTTS2.5`. The extension logs:
     - `[IndexTTS2.5 (chunked)] extension module loaded`
     - `[IndexTTS2.5 (chunked)] provider registered`
     If the first line is missing, the extension module failed to load (for example a 404 or import error); send that log line.
- **Provider appears but TTS fails**
  - Check the Provider Endpoint. It must be reachable from the machine running TauriTavern; `127.0.0.1:8008` only works when the API is on the same machine.
  - Make sure TauriTavern's TTS extension itself is enabled.

## Notes

- This is a client-side extension only. The API and model settings stay unchanged.
- If the API is on this machine, `127.0.0.1:8008` is correct. If TauriTavern is running in a container or on another machine, use a reachable address.
- The extension calls TauriTavern/SillyTavern's existing `/api/openai/custom/generate-voice` route, which proxies to the configured endpoint.
- If you want no extension at all, TauriTavern's built-in TTS settings also have **Narrate by paragraphs (when not streaming)** / **Narrate by paragraphs (when streaming)**, which split on newlines rather than sentences.
- This repository is a thin provider wrapper around the IndexTTS2.5 API; it contains no model weights and no API keys.
