import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini clients initialized at module scope with required User-Agent
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);

interface ParsedAudioChunk {
  pcm: Buffer;
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
}

function parseAudioToPcm(buf: Buffer, mimeType: string): ParsedAudioChunk {
  // Parse standard RIFF/WAVE header by scanning subchunks cleanly
  if (
    buf.length >= 44 &&
    buf.toString('ascii', 0, 4) === 'RIFF' &&
    buf.toString('ascii', 8, 12) === 'WAVE'
  ) {
    let numChannels = 1;
    let sampleRate = 24000;
    let bitsPerSample = 16;
    let offset = 12;

    while (offset + 8 <= buf.length) {
      const chunkId = buf.toString('ascii', offset, offset + 4);
      const chunkSize = buf.readUInt32LE(offset + 4);
      const dataStart = offset + 8;

      if (chunkId === 'fmt ' && dataStart + 16 <= buf.length) {
        numChannels = buf.readUInt16LE(dataStart + 2) || 1;
        sampleRate = buf.readUInt32LE(dataStart + 4) || 24000;
        bitsPerSample = buf.readUInt16LE(dataStart + 14) || 16;
      } else if (chunkId === 'data') {
        const end = Math.min(buf.length, dataStart + chunkSize);
        return {
          pcm: buf.subarray(dataStart, end),
          sampleRate,
          numChannels,
          bitsPerSample,
        };
      }

      offset = dataStart + chunkSize + (chunkSize % 2);
    }
  }

  // Fallback for raw L16 / PCM stream (default Gemini TTS rate 24kHz mono 16-bit)
  const rateMatch = /rate=(\d+)/i.exec(mimeType);
  const sampleRate = rateMatch ? Number(rateMatch[1]) || 24000 : 24000;
  return {
    pcm: buf,
    sampleRate,
    numChannels: 1,
    bitsPerSample: 16,
  };
}

function buildWavBuffer(
  pcmData: Buffer,
  sampleRate: number,
  numChannels: number,
  bitsPerSample: number,
): Buffer {
  const blockAlign = numChannels * (bitsPerSample / 8);
  const byteRate = sampleRate * blockAlign;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM fmt chunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmData.length, 40);

  return Buffer.concat([header, pcmData]);
}

async function synthesizeSingleTtsClip(params: {
  text: string;
  voiceName: string;
  styleInstruction: string;
}): Promise<{ base64Audio: string; mimeType: string }> {
  const safeVoice = ALLOWED_VOICES.has(params.voiceName) ? params.voiceName : 'Kore';
  const response = await withRetry503(() =>
    ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: params.text.trim(),
              speechMetadata: {
                style: params.styleInstruction,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: safeVoice },
          },
        },
      },
    }),
  );

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return {
        base64Audio: part.inlineData.data,
        mimeType: part.inlineData.mimeType || 'audio/wav',
      };
    }
  }
  throw new Error('TTS model returned no audio data.');
}

async function synthesizeMultiSpeakerTtsClip(params: {
  turns: Array<{ speakerRole: 'hero' | 'npc'; speakerName: string; voiceName: string; text: string }>;
  language: string;
  tone: string;
}): Promise<{ base64Audio: string; mimeType: string }> {
  const heroTurn = params.turns.find((t) => t.speakerRole === 'hero');
  const npcTurn = params.turns.find((t) => t.speakerRole === 'npc');
  const heroVoice =
    heroTurn && ALLOWED_VOICES.has(heroTurn.voiceName) ? heroTurn.voiceName : 'Puck';
  const npcVoice =
    npcTurn && ALLOWED_VOICES.has(npcTurn.voiceName)
      ? npcTurn.voiceName
      : heroVoice === 'Kore'
        ? 'Charon'
        : 'Kore';

  const heroAlias = (heroTurn?.speakerName || 'Hero').replace(/[^a-zA-Z0-9]/g, '') || 'Hero';
  let npcAlias = (npcTurn?.speakerName || 'Companion').replace(/[^a-zA-Z0-9]/g, '') || 'Companion';
  if (npcAlias.toLowerCase() === heroAlias.toLowerCase()) {
    npcAlias = `${npcAlias}Two`;
  }

  const scriptLines = params.turns
    .map((t) => `${t.speakerRole === 'hero' ? heroAlias : npcAlias}: ${t.text}`)
    .join('\n');
  const promptText =
    params.language === 'id'
      ? `Bacakan dialog kartun berbahasa Indonesia berikut secara ekspresif dan natural dengan nada ${params.tone}:\n${scriptLines}`
      : `Perform the following animated cartoon dialogue naturally with an expressive ${params.tone} tone:\n${scriptLines}`;

  const response = await withRetry503(() =>
    ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [{ role: 'user', parts: [{ text: promptText }] }],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          multiSpeakerVoiceConfig: {
            speakerVoiceConfigs: [
              {
                speaker: heroAlias,
                voiceConfig: { prebuiltVoiceConfig: { voiceName: heroVoice } },
              },
              {
                speaker: npcAlias,
                voiceConfig: { prebuiltVoiceConfig: { voiceName: npcVoice } },
              },
            ],
          },
        },
      },
    }),
  );

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    if (part.inlineData?.data) {
      return {
        base64Audio: part.inlineData.data,
        mimeType: part.inlineData.mimeType || 'audio/wav',
      };
    }
  }
  throw new Error('Multi-speaker TTS returned no audio data.');
}

function ensureApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(500).json({
      error: 'GEMINI_API_KEY is not configured in the server environment.',
    });
    return false;
  }
  return true;
}

function getErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Unexpected server error';
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'Free-tier AI voice/generation quota reached momentarily. Please wait a few minutes and click Regenerate.';
  }
  if (raw.includes('503') || raw.includes('UNAVAILABLE')) {
    return 'AI service is momentarily busy (503). Please click generate again in a moment.';
  }
  return raw;
}

async function withRetry503<T>(fn: () => Promise<T>): Promise<T> {
  const delays = [1400, 2600];
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      const isTransient = msg.includes('503') || msg.includes('UNAVAILABLE');
      if (isTransient && attempt < delays.length) {
        await new Promise((r) => setTimeout(r, delays[attempt]));
        continue;
      }
      throw err;
    }
  }
  throw new Error('Service temporarily unavailable');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Generate consistent multi-scene cartoon episode storyboard from prompt
  app.post('/api/storyboard/generate', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const {
      prompt,
      language = 'id',
      characterName = 'Bima',
      characterRole = 'Curious young village inventor',
      characterSpecies = 'boy',
      characterAccessory = 'glasses',
      heroVoice = 'Puck',
      stylePreset = 'storybook-cel',
      sceneCount = 4,
      episodeNumber = 1,
      previousEpisodeSummary = '',
      seriesBible,
    } = req.body ?? {};

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Prompt is required.' });
      return;
    }

    const clampedCount = Math.min(6, Math.max(3, Number(sceneCount) || 4));
    const safeHeroVoice = ALLOWED_VOICES.has(heroVoice) ? heroVoice : 'Puck';
    const langLabel = language === 'id' ? 'Indonesian (Bahasa Indonesia)' : 'English';
    const knownLocationsText =
      seriesBible && Array.isArray(seriesBible.knownLocations) && seriesBible.knownLocations.length > 0
        ? `\nKNOWN 3D LOCATIONS REGISTRY (REUSE these exact locationName + environmentType + colors whenever a scene returns here):\n${JSON.stringify(
            seriesBible.knownLocations,
          )}`
        : '';
    const prevStoryText =
      seriesBible && typeof seriesBible.previousStoryText === 'string' && seriesBible.previousStoryText.trim()
        ? seriesBible.previousStoryText.trim()
        : typeof previousEpisodeSummary === 'string'
          ? previousEpisodeSummary.trim()
          : '';
    const continuityNote = prevStoryText
      ? `\nSERIES CONTINUITY DATA (Episode ${episodeNumber} — MUST continue directly from this prior story & keep the exact same character):\n"""\n${prevStoryText}\n"""${knownLocationsText}`
      : knownLocationsText;

    try {
      const response = await withRetry503(() =>
        ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a ${clampedCount}-scene consistent cartoon video episode (Episode ${episodeNumber}) for the prompt: "${prompt.trim()}".${continuityNote}
LOCKED LEAD CHARACTER (MUST NEVER CHANGE NAME, SPECIES, OR ROLE): ${characterName} (${characterRole}, species=${characterSpecies}, accessory=${characterAccessory}, voiceActor=${safeHeroVoice}).
Visual style preset: ${stylePreset}.
Target narration and subtitle language: ${langLabel}.

Rules:
- STRICT CHARACTER LOCK: Keep the exact same lead character (${characterName}) consistent across every scene and across episodes. Do NOT rename or swap the hero.
- Write engaging episodic storytelling (hook -> exploration/conflict -> climax/discovery -> resolution/cliffhanger) in ${langLabel}.
- Write concise, natural spoken narration (1-2 sentences per scene, ~4-7 seconds when read aloud) in ${langLabel}.
- Write a punchy short subtitle caption (<= 14 words) in ${langLabel}.
- MULTI-CHARACTER VOICEOVER & DIALOGUE RULES (NO NARRATOR-ONLY MONOLOGUES!):
  - Available voices: Kore (Warm female/elder/teacher/doctor), Puck (Playful youth), Charon (Calm elder male/wise/narrator), Fenrir (Bold mechanic/merchant/adventurer), Zephyr (Gentle/bot).
  - Hero ${characterName}'s voiceActor is ${safeHeroVoice}. Pick a DIFFERENT narrator voice (e.g., ${safeHeroVoice === 'Charon' ? 'Kore' : 'Charon'}) when adding a brief narrator line!
  - ALWAYS populate "dialogueLines" with lively spoken lines so characters ACTUALLY SPEAK in their own voices instead of narrator-only!
    * When an NPC is present (npcCast.role !== "none"): include 2-3 dialogue turns using speakerRole="hero" (${characterName}, voiceActor="${safeHeroVoice}") and speakerRole="npc" (npcCast.label, distinct voiceActor) — optionally led by 1 short speakerRole="narrator" intro line.
    * Even when solo (npcCast.role === "none"): include 1-2 lines mixing a quick speakerRole="narrator" setup and ${characterName} speaking directly with speakerRole="hero" (voiceActor="${safeHeroVoice}")!
- For each scene's setting:
  - CRITICAL PERSISTENT WORLD RULE: Keep the episode inside 1-3 reusable persistent locations rather than creating a new map for every scene! Reuse the EXACT SAME backdropId, townBuildingId, AND customBackdrop.locationName + environmentType whenever returning to the same place.
  - townBuildingId: optionally pick one of the 15 living town buildings ("house-bima", "house-nenek", "house-kakek", "house-sari", "house-andi", "house-pak-rt", "school", "library-hall", "hospital", "cafe-kedai", "bakery", "market-shop", "moto-workshop", "car-garage", "tech-lab") when the scene takes place at or inside a house, school, hospital, motorcycle workshop, car garage, cafe, bakery, market, or lab (otherwise "").
  - Set sceneTransition to "continuous" when staying in or walking back to a place; set "fade" when cutting abruptly to a distant/indoor location.
  - Use backdropId="custom_scene" (or "folk_village", "cyber_lab", "cosmic_space", "forest_camp" when matching), always filling customBackdrop completely with rich hex colors (#RRGGBB).
  - environmentType must be one of: "house" (cozy indoor room with furniture), "village", "lab", "space", "forest", "park", "city", "beach", "market", "classroom", "station", "mountain", "cafe".
  - timeOfDay must be one of: "morning", "noon", "sunset", "night".
  - weatherEffect must be one of: "none", "rain", "fireflies", "snow", "stars", "petals".
- Character choreography & CINEMATIC CAMERA:
  - action: "idle", "wave", "walk", "run", "jump", "point", "talk", "angry_yell" (shouting angrily!), "fight" (dynamic sparring/scuffle!), "argue" (heated argument gestures!), "laugh", "cry_sad", "read_letter", "use_phone", "sip_tea", "read_map", "work_repair" (fixing/wrenching!), "cook_stir", or "sit".
  - expression: "happy", "excited", "curious", "surprised", "calm", "thinking", "angry", "sad", "laughing", or "scared".
  - camera: vary cinematically across scenes ("wide", "medium", "closeup", "zoom-in", "pan-left", "pan-right"). Avoid repeating the same camera three times in a row!
  - startX & endX: normalized horizontal positions (0.25 to 0.75).
  - facing: "front", "left", or "right".
  - interactObject: "house", "npc", "landmark", "workstation", "beacon", "crate", "seating", or "none".
  - npcCast: match supporting character mentioned in scene (elder_woman="Nenek Sari", elder_man="Kakek Darma", vendor="Pedagang Yanto", child="Teman Kecil", teacher="Ibu Guru Ratna", doctor="dr. Hendra", mechanic="Bang Tono Montir", cat_companion="Kucing Nusa", robot_companion="Koko-Bot", otherwise "none").
  - sensoryEffect: "aroma_steam", "flower_scent", "sparkle_magic", "musical_notes", "ember_glow", or "none".
  - storyPropType: "pot_steam", "tea_table", "food_stall", "flower_cart", "compass_pedestal", "bookshelf", "guitar_stage", "desk_reading", or "none".
  - propLabel: always set to "none" so the hero keeps natural, free expressive hands.
  - CLOSE-UP READING / CHAT INSERT DETAIL ("insertDetail"): Whenever the scene involves reading/checking a phone or chat ("use_phone"), reading a letter/note/recipe ("read_letter"), reading a map ("read_map"), or reading a book:
    * Set insertDetail.kind to "phone_chat" | "letter" | "map" | "book" (otherwise "none").
    * Set insertDetail.appOrHeader and insertDetail.senderOrTitle.
    * Fill messages for "phone_chat" or bodyLines for "letter" | "map" | "book", plus highlightClue.
- Set durationSec between 4 and 9.
- Also output "seriesRecap": a concise 2-3 sentence text recap in ${langLabel} of what happened in this episode (locations visited, characters met, key item/clue) so the NEXT episode AI has full story context.`,
        config: {
          systemInstruction:
            'You are an episodic 3D animation showrunner, director, and bilingual scriptwriter for stylized 3D cartoon video series in Indonesian and English.',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            required: ['title', 'summary', 'seriesRecap', 'scenes'],
            properties: {
              title: { type: Type.STRING, description: 'Catchy episode title in the requested language.' },
              summary: { type: Type.STRING, description: 'One sentence summary of the episode plot.' },
              seriesRecap: {
                type: Type.STRING,
                description: 'Detailed narrative recap text (locations, NPCs, key events) to carry into the next episode.',
              },
              scenes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  required: [
                    'title',
                    'action',
                    'expression',
                    'camera',
                    'backdropId',
                    'customBackdrop',
                    'startX',
                    'endX',
                    'facing',
                    'interactObject',
                    'npcCast',
                    'npcVoiceActor',
                    'dialogueLines',
                    'sensoryEffect',
                    'storyPropType',
                    'propLabel',
                    'narration',
                    'subtitle',
                    'durationSec',
                  ],
                  properties: {
                    title: { type: Type.STRING },
                    action: { type: Type.STRING },
                    expression: { type: Type.STRING },
                    camera: { type: Type.STRING },
                    backdropId: { type: Type.STRING },
                    customBackdrop: {
                      type: Type.OBJECT,
                      required: [
                        'locationName',
                        'environmentType',
                        'timeOfDay',
                        'skyTop',
                        'skyBottom',
                        'groundColor',
                        'accentColor',
                        'weatherEffect',
                      ],
                      properties: {
                        locationName: { type: Type.STRING },
                        environmentType: { type: Type.STRING },
                        timeOfDay: { type: Type.STRING },
                        skyTop: { type: Type.STRING },
                        skyBottom: { type: Type.STRING },
                        groundColor: { type: Type.STRING },
                        accentColor: { type: Type.STRING },
                        weatherEffect: { type: Type.STRING },
                      },
                    },
                    startX: { type: Type.NUMBER },
                    endX: { type: Type.NUMBER },
                    facing: { type: Type.STRING },
                    interactObject: { type: Type.STRING },
                    npcCast: {
                      type: Type.OBJECT,
                      required: ['role', 'label'],
                      properties: {
                        role: { type: Type.STRING },
                        label: { type: Type.STRING },
                      },
                    },
                    npcVoiceActor: { type: Type.STRING },
                    dialogueLines: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        required: ['speakerRole', 'speakerName', 'voiceActor', 'text'],
                        properties: {
                          speakerRole: { type: Type.STRING },
                          speakerName: { type: Type.STRING },
                          voiceActor: { type: Type.STRING },
                          text: { type: Type.STRING },
                        },
                      },
                    },
                    sensoryEffect: { type: Type.STRING },
                    storyPropType: { type: Type.STRING },
                    sceneTransition: { type: Type.STRING },
                    townBuildingId: { type: Type.STRING },
                    propLabel: { type: Type.STRING },
                    insertDetail: {
                      type: Type.OBJECT,
                      required: ['kind', 'appOrHeader', 'senderOrTitle', 'messages'],
                      properties: {
                        kind: { type: Type.STRING },
                        appOrHeader: { type: Type.STRING },
                        senderOrTitle: { type: Type.STRING },
                        messages: {
                          type: Type.ARRAY,
                          items: {
                            type: Type.OBJECT,
                            required: ['from', 'senderName', 'text', 'time'],
                            properties: {
                              from: { type: Type.STRING },
                              senderName: { type: Type.STRING },
                              text: { type: Type.STRING },
                              time: { type: Type.STRING },
                            },
                          },
                        },
                        bodyLines: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        highlightClue: { type: Type.STRING },
                      },
                    },
                    narration: { type: Type.STRING },
                    subtitle: { type: Type.STRING },
                    durationSec: { type: Type.NUMBER },
                  },
                },
              },
            },
          },
        },
      }));

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json(parsed);
    } catch (err) {
      console.error('Storyboard generation error:', err);
      res.status(502).json({ error: getErrorMessage(err) });
    }
  });

  // Translate & adapt existing storyboard scenes between Indonesian and English
  app.post('/api/storyboard/translate', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const { targetLanguage, title, scenes } = req.body ?? {};
    if (!Array.isArray(scenes) || scenes.length === 0) {
      res.status(400).json({ error: 'Scenes array is required.' });
      return;
    }

    const langLabel = targetLanguage === 'id' ? 'Indonesian (Bahasa Indonesia)' : 'English';

    try {
      const response = await withRetry503(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Translate and naturally adapt this cartoon video storyboard (including narration, subtitle, dialogueLines texts, and any insertDetail texts) into ${langLabel}, keeping exact scene IDs, speakerRoles/voiceActors, and insertDetail.kind/from/time unchanged:\n${JSON.stringify(
            { title, scenes },
          )}`,
          config: {
            systemInstruction:
              'You are a bilingual Indonesian-English animation localization writer. Keep voiceover lines crisp, expressive, and natural to read aloud.',
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              required: ['title', 'scenes'],
              properties: {
                title: { type: Type.STRING },
                scenes: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    required: ['id', 'title', 'narration', 'subtitle'],
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      narration: { type: Type.STRING },
                      subtitle: { type: Type.STRING },
                      dialogueLines: {
                        type: Type.ARRAY,
                        items: {
                          type: Type.OBJECT,
                          required: ['speakerRole', 'speakerName', 'voiceActor', 'text'],
                          properties: {
                            speakerRole: { type: Type.STRING },
                            speakerName: { type: Type.STRING },
                            voiceActor: { type: Type.STRING },
                            text: { type: Type.STRING },
                          },
                        },
                      },
                      insertDetail: {
                        type: Type.OBJECT,
                        required: ['kind', 'appOrHeader', 'senderOrTitle', 'messages'],
                        properties: {
                          kind: { type: Type.STRING },
                          appOrHeader: { type: Type.STRING },
                          senderOrTitle: { type: Type.STRING },
                          messages: {
                            type: Type.ARRAY,
                            items: {
                              type: Type.OBJECT,
                              required: ['from', 'senderName', 'text', 'time'],
                              properties: {
                                from: { type: Type.STRING },
                                senderName: { type: Type.STRING },
                                text: { type: Type.STRING },
                                time: { type: Type.STRING },
                              },
                            },
                          },
                          bodyLines: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING },
                          },
                          highlightClue: { type: Type.STRING },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        }),
      );

      const raw = (response.text ?? '{}').trim();
      res.json(JSON.parse(raw));
    } catch (err) {
      console.error('Storyboard translation error:', err);
      res.status(502).json({ error: getErrorMessage(err) });
    }
  });

  // Generate Indonesian or English voiceover WAV (single narrator OR multi-character stitched dialogue)
  app.post('/api/tts/generate', async (req: Request, res: Response) => {
    if (!ensureApiKey(res)) return;

    const {
      text,
      dialogueLines,
      language = 'id',
      voiceName = 'Kore',
      tone = 'cheerful',
    } = req.body ?? {};

    const validTurns: Array<{
      speakerRole: 'narrator' | 'hero' | 'npc';
      speakerName: string;
      voiceName: string;
      text: string;
    }> = Array.isArray(dialogueLines)
      ? dialogueLines
          .filter(
            (d: unknown): d is Record<string, unknown> =>
              Boolean(d && typeof d === 'object' && typeof (d as Record<string, unknown>).text === 'string' && String((d as Record<string, unknown>).text).trim()),
          )
          .map((d) => {
            const role: 'narrator' | 'hero' | 'npc' =
              d.speakerRole === 'narrator'
                ? 'narrator'
                : d.speakerRole === 'npc'
                  ? 'npc'
                  : 'hero';
            return {
              speakerRole: role,
              speakerName:
                typeof d.speakerName === 'string' && d.speakerName.trim()
                  ? d.speakerName.trim()
                  : role === 'narrator'
                    ? 'Narator'
                    : role === 'npc'
                      ? 'Character'
                      : 'Hero',
              voiceName:
                typeof d.voiceName === 'string' && ALLOWED_VOICES.has(d.voiceName)
                  ? d.voiceName
                  : typeof d.voiceActor === 'string' && ALLOWED_VOICES.has(d.voiceActor)
                    ? d.voiceActor
                    : ALLOWED_VOICES.has(voiceName)
                      ? voiceName
                      : 'Kore',
              text: String(d.text).trim(),
            };
          })
      : [];

    if (validTurns.length === 0 && (!text || typeof text !== 'string' || !text.trim())) {
      res.status(400).json({ error: 'Voiceover text or dialogue lines are required.' });
      return;
    }

    try {
      // Multi-role (narrator + character / hero + npc) voiceover synthesis
      if (validTurns.length > 0) {
        const distinctVoices = new Set(validTurns.map((t) => t.voiceName));
        const hasNarrator = validTurns.some((t) => t.speakerRole === 'narrator');
        const hasHeroAndNpcOnly =
          !hasNarrator &&
          distinctVoices.size <= 2 &&
          validTurns.some((t) => t.speakerRole === 'hero') &&
          validTurns.some((t) => t.speakerRole === 'npc');

        if (hasHeroAndNpcOnly) {
          try {
            const multiClip = await synthesizeMultiSpeakerTtsClip({
              turns: validTurns.map((t) => ({
                speakerRole: t.speakerRole === 'npc' ? 'npc' : 'hero',
                speakerName: t.speakerName,
                voiceName: t.voiceName,
                text: t.text,
              })),
              language,
              tone,
            });
            const parsed = parseAudioToPcm(
              Buffer.from(multiClip.base64Audio, 'base64'),
              multiClip.mimeType,
            );
            const bytesPerSec = Math.max(
              1,
              parsed.sampleRate * parsed.numChannels * (parsed.bitsPerSample / 8),
            );
            const totalDur = parsed.pcm.length / bytesPerSec;
            const totalChars = Math.max(
              1,
              validTurns.reduce((sum, t) => sum + Math.max(8, t.text.length), 0),
            );
            let cursor = 0;
            const speakerTimings = validTurns.map((t) => {
              const segDur = (Math.max(8, t.text.length) / totalChars) * totalDur;
              const entry = {
                speakerRole: t.speakerRole,
                speakerName: t.speakerName,
                startSec: Number(cursor.toFixed(3)),
                endSec: Number((cursor + segDur).toFixed(3)),
              };
              cursor += segDur;
              return entry;
            });

            const finalWav = buildWavBuffer(
              parsed.pcm,
              parsed.sampleRate,
              parsed.numChannels,
              parsed.bitsPerSample,
            );
            res.json({
              audioDataUrl: `data:audio/wav;base64,${finalWav.toString('base64')}`,
              mimeType: 'audio/wav',
              speakerTimings,
            });
            return;
          } catch (multiErr) {
            const multiMsg = multiErr instanceof Error ? multiErr.message : '';
            if (multiMsg.includes('429') || multiMsg.includes('RESOURCE_EXHAUSTED')) {
              throw multiErr;
            }
          }
        }

        const clips: Array<{
          turn: (typeof validTurns)[number];
          parsed: ParsedAudioChunk;
        }> = [];
        for (const turn of validTurns) {
          const roleDesc =
            turn.speakerRole === 'narrator'
              ? 'Warm, engaging storybook cartoon narrator'
              : turn.speakerRole === 'npc'
                ? `${turn.speakerName}, an expressive supporting cartoon character`
                : `${turn.speakerName}, the lively cartoon protagonist`;
          const styleInstruction =
            language === 'id'
              ? `${roleDesc} speaking natural Bahasa Indonesia in a ${tone} cartoon tone with clear diction.`
              : `${roleDesc} speaking natural English in a ${tone} cartoon tone with clear diction.`;

          const clip = await synthesizeSingleTtsClip({
            text: turn.text,
            voiceName: turn.voiceName,
            styleInstruction,
          });
          const parsed = parseAudioToPcm(
            Buffer.from(clip.base64Audio, 'base64'),
            clip.mimeType,
          );
          clips.push({ turn, parsed });
        }

        const baseRate = clips[0].parsed.sampleRate || 24000;
        const baseChannels = clips[0].parsed.numChannels || 1;
        const baseBits = clips[0].parsed.bitsPerSample || 16;
        const blockAlign = baseChannels * (baseBits / 8);
        const bytesPerSec = Math.max(1, baseRate * blockAlign);
        const pauseBytes = Math.round(baseRate * 0.16) * blockAlign;
        const pauseBuf = Buffer.alloc(pauseBytes);

        const pcmParts: Buffer[] = [];
        const speakerTimings: Array<{
          speakerRole: 'narrator' | 'hero' | 'npc';
          speakerName: string;
          startSec: number;
          endSec: number;
        }> = [];
        let cursorSec = 0;

        clips.forEach(({ turn, parsed }, idx) => {
          const clipDur = parsed.pcm.length / bytesPerSec;
          speakerTimings.push({
            speakerRole: turn.speakerRole,
            speakerName: turn.speakerName,
            startSec: Number(cursorSec.toFixed(3)),
            endSec: Number((cursorSec + clipDur).toFixed(3)),
          });
          pcmParts.push(parsed.pcm);
          cursorSec += clipDur;
          if (idx < clips.length - 1) {
            pcmParts.push(pauseBuf);
            cursorSec += pauseBytes / bytesPerSec;
          }
        });

        const finalWav = buildWavBuffer(
          Buffer.concat(pcmParts),
          baseRate,
          baseChannels,
          baseBits,
        );

        res.json({
          audioDataUrl: `data:audio/wav;base64,${finalWav.toString('base64')}`,
          mimeType: 'audio/wav',
          speakerTimings,
        });
        return;
      }

      // Single-narrator fallback when no dialogueLines are supplied
      const safeVoice = ALLOWED_VOICES.has(voiceName) ? voiceName : 'Charon';
      const styleInstruction =
        language === 'id'
          ? `Expressive, ${tone} Indonesian cartoon narrator speaking natural Bahasa Indonesia with clear diction and lively pacing.`
          : `Expressive, ${tone} animated cartoon narrator speaking natural English with clear diction and lively pacing.`;

      const clip = await synthesizeSingleTtsClip({
        text: String(text).trim(),
        voiceName: safeVoice,
        styleInstruction,
      });

      const parsed = parseAudioToPcm(
        Buffer.from(clip.base64Audio, 'base64'),
        clip.mimeType,
      );
      const bytesPerSec = Math.max(
        1,
        parsed.sampleRate * parsed.numChannels * (parsed.bitsPerSample / 8),
      );
      const clipDur = parsed.pcm.length / bytesPerSec;
      const wavBuf = buildWavBuffer(
        parsed.pcm,
        parsed.sampleRate,
        parsed.numChannels,
        parsed.bitsPerSample,
      );

      res.json({
        audioDataUrl: `data:audio/wav;base64,${wavBuf.toString('base64')}`,
        mimeType: 'audio/wav',
        speakerTimings: [
          {
            speakerRole: 'narrator',
            speakerName: 'Narator',
            startSec: 0,
            endSec: Number(clipDur.toFixed(3)),
          },
        ],
      });
    } catch (err) {
      console.error('TTS generation error:', err);
      res.status(502).json({ error: getErrorMessage(err) });
    }
  });

  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`KartoFlow server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
