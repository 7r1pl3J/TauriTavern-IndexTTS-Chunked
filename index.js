import { getRequestHeaders } from '../../../../script.js';
import { extension_settings } from '../../../extensions.js';
import { getPreviewString, registerTtsProvider, saveTtsProviderSettings } from '../../tts/index.js';

export { IndexTtsChunkedProvider };

console.info('[IndexTTS2.5 (chunked)] extension module loaded');

// Voices added in 1.0.3. Existing installs get them appended once.
const VOICE_BATCH_V2 = [
    'bass_s0067', 'bass_s0036', 'dark_s0068', 'dark_s0084', 'bass_s0008', 'dark_s0092',
    'bass_graham', 'bass_danielan', 'bass_00', 'bass_aaaming', 'bass_shiroro',
    'dark_gaofa', 'velvet_basilisker', 'cold_wilson', 'bright_apple', 'smoky_ken',
];

class IndexTtsChunkedProvider {
    settings;
    voices = [];
    separator = ' . ';
    audioElement = document.createElement('audio');

    defaultSettings = {
        voiceMap: {},
        model: 'tts-1',
        speed: 1,
        available_voices: [
            'alloy', 'announcer', 'bad_boy', 'baritone_bro', 'bass_bro', 'boss_guy',
            'bright_boy', 'calm_bro', 'chill_guy', 'coach', 'cocky_guy', 'cool_guy',
            'deep_voice', 'echo', 'energetic_boy', 'fable', 'gentle_senior',
            'handsome_bro', 'humor_guy', 'idol_boy', 'lazy_bro', 'magnetic_guy',
            'mature_bro', 'model_boy', 'neighbor_bro', 'night_bro', 'nova', 'officer',
            'onyx', 'pe_teacher', 'playboy_bro', 'pretty_boy', 'rogue_bro', 'rough_guy',
            'sarcastic_guy', 'shimmer', 'smirk_guy', 'smoky_bro', 'sports_boy',
            'street_boy', 'stubborn_bro', 'suave_guy', 'sunny_guy', 'tough_guy',
            'velvet_bro', 'voice_01', 'voice_02', 'voice_03', 'voice_04', 'voice_05',
            'voice_06', 'voice_07', 'voice_08', 'voice_09', 'voice_11', 'voice_12',
            'warm_guy', 'wild_bro', 'young_boy',
            'bass_s0067', 'bass_s0036', 'dark_s0068', 'dark_s0084', 'bass_s0008', 'dark_s0092',
            'bass_graham', 'bass_danielan', 'bass_00', 'bass_aaaming', 'bass_shiroro',
            'dark_gaofa', 'velvet_basilisker', 'cold_wilson', 'bright_apple', 'smoky_ken',
        ],
        provider_endpoint: 'http://127.0.0.1:8008/v1/audio/speech',
        chunk_chars: 80,
        voices_version: 2,
    };

    get settingsHtml() {
        return `
        <label for="indextts_chunked_endpoint">Provider Endpoint:</label>
        <div class="flex-container alignItemsCenter">
            <div class="flex1">
                <input id="indextts_chunked_endpoint" type="text" class="text_pole" maxlength="500" value="${this.defaultSettings.provider_endpoint}"/>
            </div>
        </div>
        <label for="indextts_chunked_model">Model:</label>
        <input id="indextts_chunked_model" type="text" class="text_pole" maxlength="500" value="${this.defaultSettings.model}"/>
        <label for="indextts_chunked_voices">Available Voices (comma separated):</label>
        <input id="indextts_chunked_voices" type="text" class="text_pole" value="${this.defaultSettings.available_voices.join()}"/>
        <label for="indextts_chunked_speed">Speed: <span id="indextts_chunked_speed_output"></span></label>
        <input type="range" id="indextts_chunked_speed" value="1" min="0.25" max="4" step="0.05">
        <label for="indextts_chunked_chunk_chars">Chunk size (characters):</label>
        <input id="indextts_chunked_chunk_chars" type="number" class="text_pole" value="${this.defaultSettings.chunk_chars}" min="20" max="400" step="10"/>
        `;
    }

    constructor() {}

    dispose() {}

    async loadSettings(settings) {
        const incoming = settings && typeof settings === 'object' ? settings : {};
        const incomingVoicesVersion = Number(incoming.voices_version || 1);
        if (Object.keys(incoming).length === 0) {
            console.info('Using default IndexTTS chunked TTS provider settings');
        }

        this.settings = {
            ...this.defaultSettings,
            voiceMap: { ...this.defaultSettings.voiceMap },
            available_voices: [...this.defaultSettings.available_voices],
        };

        // Voice maps are stored per provider. On first use, inherit the
        // existing OpenAI Compatible configuration so switching providers
        // does not lose the endpoint, speed, voices, or character voice map.
        const migrated = {};
        if (Object.keys(incoming).length === 0) {
            const legacy = extension_settings?.tts?.['OpenAI Compatible'];
            if (legacy && typeof legacy === 'object') {
                for (const key of ['voiceMap', 'model', 'speed', 'available_voices', 'provider_endpoint']) {
                    if (legacy[key] !== undefined) {
                        if (key === 'voiceMap' && (legacy[key] === null || typeof legacy[key] !== 'object')) {
                            continue;
                        }
                        migrated[key] = legacy[key];
                    }
                }
            }
        }

        for (const key in migrated) {
            if (key === 'available_voices' && !Array.isArray(migrated[key])) {
                continue;
            }
            this.settings[key] = migrated[key];
        }

        for (const key in incoming) {
            if (key in this.settings) {
                this.settings[key] = incoming[key];
            } else {
                console.warn(`Ignoring unknown IndexTTS chunked TTS setting: ${key}`);
            }
        }

        if ((Object.keys(incoming).length > 0 || Object.keys(migrated).length > 0) && incomingVoicesVersion < 2) {
            const voices = Array.isArray(this.settings.available_voices)
                ? [...this.settings.available_voices]
                : [...this.defaultSettings.available_voices];
            for (const voice of VOICE_BATCH_V2) {
                if (!voices.includes(voice)) {
                    voices.push(voice);
                }
            }
            this.settings.available_voices = voices;
            this.settings.voices_version = 2;
            saveTtsProviderSettings();
        }

        $('#indextts_chunked_endpoint').val(this.settings.provider_endpoint);
        $('#indextts_chunked_endpoint').on('input', () => this.onSettingsChange());

        $('#indextts_chunked_model').val(this.settings.model);
        $('#indextts_chunked_model').on('input', () => this.onSettingsChange());

        $('#indextts_chunked_voices').val(this.settings.available_voices.join());
        $('#indextts_chunked_voices').on('input', () => this.onSettingsChange());

        $('#indextts_chunked_speed').val(this.settings.speed);
        $('#indextts_chunked_speed').on('input', () => this.onSettingsChange());
        $('#indextts_chunked_speed_output').text(this.settings.speed);

        $('#indextts_chunked_chunk_chars').val(this.settings.chunk_chars);
        $('#indextts_chunked_chunk_chars').on('input', () => this.onSettingsChange());

        if (Object.keys(migrated).length > 0) {
            saveTtsProviderSettings();
        }

        await this.checkReady();
        console.debug('IndexTTS chunked TTS settings loaded');
    }

    onSettingsChange() {
        this.settings.provider_endpoint = String($('#indextts_chunked_endpoint').val());
        this.settings.model = String($('#indextts_chunked_model').val());
        this.settings.available_voices = String($('#indextts_chunked_voices').val())
            .split(',')
            .map(voice => voice.trim())
            .filter(Boolean);
        this.settings.speed = Number($('#indextts_chunked_speed').val());
        $('#indextts_chunked_speed_output').text(this.settings.speed);

        const chunkChars = Number($('#indextts_chunked_chunk_chars').val());
        this.settings.chunk_chars = Number.isFinite(chunkChars)
            ? Math.min(400, Math.max(20, Math.round(chunkChars)))
            : 80;

        saveTtsProviderSettings();
    }

    async checkReady() {
        this.voices = await this.fetchTtsVoiceObjects();
    }

    async onRefreshClick() {
        return;
    }

    async getVoice(voiceName) {
        if (this.voices.length === 0) {
            this.voices = await this.fetchTtsVoiceObjects();
        }
        const match = this.voices.find(voice => voice.name === voiceName);
        if (!match) {
            throw new Error(`TTS Voice name ${voiceName} not found`);
        }
        return match;
    }

    async *generateTts(text, voiceId) {
        // SillyTavern/TauriTavern's TTS extension consumes async generators
        // chunk by chunk, queueing each response while the next one is generated.
        for (const chunk of this.splitTextForTts(text, this.settings.chunk_chars)) {
            yield await this.fetchTtsGeneration(chunk, voiceId);
        }
    }

    splitTextForTts(text, maxChars = 80) {
        const limit = Number.isFinite(Number(maxChars))
            ? Math.min(400, Math.max(20, Math.round(Number(maxChars))))
            : 80;
        const input = String(text ?? '').trim();
        if (!input || input.length <= limit) {
            return [input];
        }

        // Split at sentence punctuation, keeping the punctuation attached.
        const sentences = input.split(/(?<=[。！？!?；;\n])/).filter(Boolean);
        const chunks = [];
        let current = '';

        const pushCurrent = () => {
            if (current) {
                chunks.push(current);
                current = '';
            }
        };

        for (const sentence of sentences) {
            if (sentence.length > limit) {
                pushCurrent();
                // Very long sentence: split at commas, then by hard length.
                const parts = sentence.split(/(?<=[，,、])/).filter(Boolean);
                let long = '';
                for (const part of parts) {
                    if (long && (long + part).length > limit) {
                        chunks.push(long);
                        long = part;
                    } else {
                        long += part;
                    }
                }
                if (long) {
                    for (let i = 0; i < long.length; i += limit) {
                        chunks.push(long.slice(i, i + limit));
                    }
                }
            } else if (current && (current + sentence).length > limit) {
                chunks.push(current);
                current = sentence;
            } else {
                current += sentence;
            }
        }

        pushCurrent();
        return chunks.length ? chunks : [input];
    }

    async fetchTtsVoiceObjects() {
        return this.settings.available_voices.map(voice => ({
            name: voice,
            voice_id: voice,
            lang: 'en-US',
        }));
    }

    async previewTtsVoice(voiceId) {
        this.audioElement.pause();
        this.audioElement.currentTime = 0;

        const text = getPreviewString('en-US');
        const response = await this.fetchTtsGeneration(text, voiceId);
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const audio = await response.blob();
        const url = URL.createObjectURL(audio);
        this.audioElement.src = url;
        this.audioElement.play();
        this.audioElement.onended = () => URL.revokeObjectURL(url);
    }

    async fetchTtsGeneration(inputText, voiceId) {
        console.info(`Generating new IndexTTS chunked TTS for voice_id ${voiceId}`);
        const response = await fetch('/api/openai/custom/generate-voice', {
            method: 'POST',
            headers: getRequestHeaders(),
            body: JSON.stringify({
                provider_endpoint: this.settings.provider_endpoint,
                model: this.settings.model,
                input: inputText,
                voice: voiceId,
                response_format: 'mp3',
                speed: this.settings.speed,
            }),
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${await response.text()}`);
        }

        return response;
    }
}

registerTtsProvider('IndexTTS2.5 (chunked)', IndexTtsChunkedProvider);
console.info('[IndexTTS2.5 (chunked)] provider registered');
