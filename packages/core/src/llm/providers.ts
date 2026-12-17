import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { generateText, type LanguageModel, type TranscriptionModel } from "ai";
import { getEnv } from "../config.ts";
import { ConfigError } from "../errors.ts";
import type { LlmSettings } from "./settings.ts";

export type ProviderId = LlmSettings["provider"];

export type ProviderInfo = {
  id: ProviderId;
  label: string;
  suggestedModels: string[];
  supportsStructuredOutput: boolean;
  supportsTranscription: boolean;
  requiresKey: boolean;
  experimental?: boolean;
};

export const providers: readonly ProviderInfo[] = [
  {
    id: "groq",
    label: "Groq",
    suggestedModels: ["openai/gpt-oss-120b", "openai/gpt-oss-20b"],
    supportsStructuredOutput: true,
    supportsTranscription: true,
    requiresKey: true,
  },
  {
    id: "openai",
    label: "OpenAI",
    suggestedModels: ["gpt-4.1-mini", "gpt-5-mini"],
    supportsStructuredOutput: true,
    supportsTranscription: true,
    requiresKey: true,
  },
  {
    id: "anthropic",
    label: "Anthropic",
    suggestedModels: ["claude-sonnet-4-5"],
    supportsStructuredOutput: true,
    supportsTranscription: false,
    requiresKey: true,
  },
  {
    id: "google",
    label: "Google",
    suggestedModels: ["gemini-2.5-flash"],
    supportsStructuredOutput: true,
    supportsTranscription: false,
    requiresKey: true,
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    suggestedModels: ["openai/gpt-4.1-mini"],
    supportsStructuredOutput: true,
    supportsTranscription: false,
    requiresKey: true,
  },
  {
    id: "ollama",
    label: "Ollama",
    suggestedModels: ["qwen3:8b", "llama3.3"],
    supportsStructuredOutput: true,
    supportsTranscription: false,
    requiresKey: false,
  },
  {
    id: "chatgpt",
    label: "ChatGPT subscription",
    suggestedModels: [],
    supportsStructuredOutput: false,
    supportsTranscription: false,
    requiresKey: false,
    experimental: true,
  },
];

export function providerInfo(id: ProviderId): ProviderInfo {
  const provider = providers.find((entry) => entry.id === id);
  if (!provider) throw new ConfigError("Unknown LLM provider.");
  return provider;
}

/**
 * Groq credential resolution (AGENTS.md §2 rule 6 exception): a key saved in
 * Settings wins; otherwise fall back to `GROQ_API_KEY` from `.env`.
 * Never returns an empty string.
 */
export function resolveGroqApiKey(settings: LlmSettings): string | undefined {
  const fromSettings = settings.credentials.groq?.apiKey;
  if (fromSettings !== undefined && fromSettings.trim() !== "") return fromSettings.trim();
  return getEnv().groqApiKey;
}

/** True when a Groq key exists in Settings or in `GROQ_API_KEY`. No key value is exposed. */
export function isGroqConfigured(settings: LlmSettings): boolean {
  return resolveGroqApiKey(settings) !== undefined;
}

export function createLanguageModel(
  settings: LlmSettings,
  modelId = settings.model,
): LanguageModel {
  switch (settings.provider) {
    case "groq": {
      const key = resolveGroqApiKey(settings);
      if (!key) throw new ConfigError("Add a Groq API key in Settings to use Groq.");
      return createGroq({ apiKey: key })(modelId);
    }
    case "openai": {
      const key = settings.credentials.openai?.apiKey;
      if (!key) throw new ConfigError("Add an OpenAI API key in Settings to use OpenAI.");
      return createOpenAI({ apiKey: key })(modelId);
    }
    case "anthropic": {
      const key = settings.credentials.anthropic?.apiKey;
      if (!key) throw new ConfigError("Add an Anthropic API key in Settings to use Anthropic.");
      return createAnthropic({ apiKey: key })(modelId);
    }
    case "google": {
      const key = settings.credentials.google?.apiKey;
      if (!key) throw new ConfigError("Add a Google API key in Settings to use Google.");
      return createGoogleGenerativeAI({ apiKey: key })(modelId);
    }
    case "openrouter": {
      const credential = settings.credentials.openrouter;
      // A key from OpenRouter OAuth sign-in (via: "oauth") is a normal API key.
      if (!credential?.apiKey)
        throw new ConfigError("Add an OpenRouter API key in Settings to use OpenRouter.");
      return createOpenRouter({ apiKey: credential.apiKey, compatibility: "strict" })(modelId);
    }
    case "ollama": {
      const baseURL = settings.credentials.ollama?.baseUrl ?? "http://localhost:11434/v1";
      return createOpenAICompatible({ name: "ollama", apiKey: "ollama", baseURL })(modelId);
    }
    case "chatgpt":
      throw new ConfigError(
        "ChatGPT subscription login is experimental and has not been configured.",
      );
  }
}

const DEFAULT_TRANSCRIPTION = {
  groq: "whisper-large-v3-turbo",
  openai: "whisper-1",
} as const;

export function createTranscriptionModel(settings: LlmSettings): TranscriptionModel {
  // No explicit transcription choice: derive one from the configured provider
  // or any saved Groq/OpenAI key, so audio import works out of the box (S4).
  const selection =
    settings.transcription ??
    (settings.provider === "groq" || settings.provider === "openai"
      ? { provider: settings.provider, model: DEFAULT_TRANSCRIPTION[settings.provider] }
      : resolveGroqApiKey(settings)
        ? { provider: "groq" as const, model: DEFAULT_TRANSCRIPTION.groq }
        : settings.credentials.openai?.apiKey
          ? { provider: "openai" as const, model: DEFAULT_TRANSCRIPTION.openai }
          : undefined);
  if (!selection) throw new ConfigError("Add a Groq or OpenAI key in Settings to transcribe audio");
  if (selection.provider === "groq") {
    const key = resolveGroqApiKey(settings);
    if (key) return createGroq({ apiKey: key }).transcription(selection.model);
  }
  if (selection.provider === "openai") {
    const key = settings.credentials.openai?.apiKey;
    if (key) return createOpenAI({ apiKey: key }).transcription(selection.model);
  }
  throw new ConfigError("Add a Groq or OpenAI key in Settings to transcribe audio");
}

export async function testConnection(
  provider: ProviderId,
  settings: LlmSettings,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const model = createLanguageModel({ ...settings, provider });
    await generateText({ model, prompt: "Reply with OK.", maxOutputTokens: 4 });
    return { ok: true };
  } catch (error) {
    if (error instanceof ConfigError) return { ok: false, error: error.message };
    return {
      ok: false,
      error: `Could not connect to ${providerInfo(provider).label}. Check the model and Settings.`,
    };
  }
}
