import { Router } from "express";
import OpenAI from "openai";
import Anthropic from "@anthropic-ai/sdk";
import { openrouter } from "@workspace/integrations-openrouter-ai";
import { logger } from "../lib/logger.js";
import { getSettings } from "../lib/settings";

const router = Router();

const OPENAI_MODELS = ["gpt-5.2", "gpt-5-mini", "gpt-5-nano", "o4-mini", "o3"];
const ANTHROPIC_DIRECT_MODELS = ["claude-opus-4-7", "claude-opus-4-6", "claude-opus-4-5", "claude-opus-4-1", "claude-sonnet-4-6", "claude-sonnet-4-5", "claude-haiku-4-5"];
const ANTHROPIC_MODELS = [...ANTHROPIC_DIRECT_MODELS];
const OPENROUTER_EXTRA_MODELS: string[] = [];
const MODEL_EXECUTION_ALIASES: Record<string, string> = {};
const ALL_MODELS = [...OPENAI_MODELS, ...ANTHROPIC_MODELS, ...OPENROUTER_EXTRA_MODELS];
const OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models";
const MODEL_CACHE_TTL_MS = 5 * 60 * 1000;

type ProxyModel = {
  id: string;
  object: "model";
  created: number;
  owned_by: string;
  name?: string;
  context_length?: number;
};

let cachedModels: { expiresAt: number; models: ProxyModel[] } | null = null;

function getOpenAIClient() {
  return new OpenAI({
    baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
    apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY ?? "dummy",
  });
}

function getAnthropicClient() {
  return new Anthropic({
    baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
    apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY ?? "dummy",
  });
}

async function fetchOpenRouterModels(): Promise<ProxyModel[]> {
  const now = Date.now();

  if (cachedModels && cachedModels.expiresAt > now) {
    return cachedModels.models;
  }

  const response = await fetch(OPENROUTER_MODELS_URL);

  if (!response.ok) {
    throw new Error(`OpenRouter models request failed with status ${response.status}`);
  }

  const data = (await response.json()) as {
    data?: Array<{
      id: string;
      name?: string;
      created?: number;
      context_length?: number;
    }>;
  };

  const models = (data.data ?? [])
    .filter((model) => typeof model.id === "string")
    .map((model) => ({
      id: model.id,
      object: "model" as const,
      created: model.created ?? 0,
      owned_by: model.id.includes("/") ? model.id.split("/")[0] : "openrouter",
      name: model.name,
      context_length: model.context_length,
    }));

  cachedModels = {
    expiresAt: now + MODEL_CACHE_TTL_MS,
    models,
  };

  return models;
}

export function verifyBearerToken(req: any, res: any): boolean {
  const authHeader = req.headers["authorization"] as string | undefined;
  const xApiKey = req.headers["x-api-key"] as string | undefined;
  const proxyKey = process.env.PROXY_API_KEY;
  if (!proxyKey) {
    res.status(401).json({ error: { message: "Unauthorized", type: "authentication_error" } });
    return false;
  }
  let token: string | undefined;
  if (authHeader) {
    token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
  } else if (xApiKey) {
    token = xApiKey;
  }
  if (!token || token !== proxyKey) {
    res.status(401).json({ error: { message: "Invalid API key", type: "authentication_error" } });
    return false;
  }
  return true;
}

function isAnthropicModel(model: string): boolean {
  return ANTHROPIC_DIRECT_MODELS.includes(model);
}

function isOpenAIModel(model: string): boolean {
  return model.startsWith("gpt-") || model.startsWith("o4-") || model.startsWith("o3") || model === "o4-mini" || model === "o3";
}

function isOpenRouterModel(model: string): boolean {
  return !isAnthropicModel(model) && !isOpenAIModel(model);
}

function resolveExecutionModel(model: string): string {
  return MODEL_EXECUTION_ALIASES[model] ?? model;
}

// Convert OpenAI tools format to Anthropic tools format
function openaiToolsToAnthropic(tools: any[]): Anthropic.Tool[] {
  return tools.map((tool: any) => ({
    name: tool.function.name,
    description: tool.function.description,
    input_schema: tool.function.parameters,
  }));
}

// Convert Anthropic tools format to OpenAI tools format
function anthropicToolsToOpenAI(tools: Anthropic.Tool[]): any[] {
  return tools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.input_schema,
    },
  }));
}

// Convert OpenAI tool_choice to Anthropic tool_choice
function openaiToolChoiceToAnthropic(toolChoice: any): any {
  if (!toolChoice) return undefined;
  if (toolChoice === "auto") return { type: "auto" };
  if (toolChoice === "none") return { type: "auto" };
  if (toolChoice === "required") return { type: "any" };
  if (toolChoice.type === "function") return { type: "tool", name: toolChoice.function.name };
  return { type: "auto" };
}

// Convert Anthropic tool_choice to OpenAI tool_choice
function anthropicToolChoiceToOpenAI(toolChoice: any): any {
  if (!toolChoice) return undefined;
  if (toolChoice.type === "auto") return "auto";
  if (toolChoice.type === "any") return "required";
  if (toolChoice.type === "tool") return { type: "function", function: { name: toolChoice.name } };
  return "auto";
}

// Convert OpenAI messages to Anthropic messages format
function openaiMessagesToAnthropic(messages: any[]): { system?: string; messages: Anthropic.MessageParam[] } {
  let system: string | undefined;
  const anthropicMessages: Anthropic.MessageParam[] = [];

  for (const msg of messages) {
    if (msg.role === "system") {
      system = typeof msg.content === "string" ? msg.content : msg.content.map((c: any) => c.text || "").join("");
      continue;
    }

    if (msg.role === "tool") {
      // OpenAI tool role -> Anthropic tool_result content block
      const last = anthropicMessages[anthropicMessages.length - 1];
      if (last && last.role === "user" && Array.isArray(last.content)) {
        (last.content as any[]).push({
          type: "tool_result",
          tool_use_id: msg.tool_call_id,
          content: msg.content,
        });
      } else {
        anthropicMessages.push({
          role: "user",
          content: [{ type: "tool_result", tool_use_id: msg.tool_call_id, content: msg.content }],
        });
      }
      continue;
    }

    if (msg.role === "assistant" && msg.tool_calls) {
      // assistant tool_calls -> tool_use blocks
      const content: any[] = [];
      if (msg.content) {
        content.push({ type: "text", text: msg.content });
      }
      for (const tc of msg.tool_calls) {
        content.push({
          type: "tool_use",
          id: tc.id,
          name: tc.function.name,
          input: JSON.parse(tc.function.arguments || "{}"),
        });
      }
      anthropicMessages.push({ role: "assistant", content });
      continue;
    }

    anthropicMessages.push({
      role: msg.role,
      content: msg.content,
    });
  }

  return { system, messages: anthropicMessages };
}

// Convert Anthropic response to OpenAI format
function anthropicResponseToOpenAI(message: Anthropic.Message, model: string): any {
  const toolCalls: any[] = [];
  let textContent = "";

  for (const block of message.content) {
    if (block.type === "text") {
      textContent += block.text;
    } else if (block.type === "tool_use") {
      toolCalls.push({
        id: block.id,
        type: "function",
        function: {
          name: block.name,
          arguments: JSON.stringify(block.input),
        },
      });
    }
  }

  const finishReason = message.stop_reason === "tool_use" ? "tool_calls" : message.stop_reason === "end_turn" ? "stop" : message.stop_reason;

  return {
    id: `chatcmpl-${message.id}`,
    object: "chat.completion",
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content: textContent || null,
          ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
        },
        finish_reason: finishReason,
      },
    ],
    usage: {
      prompt_tokens: message.usage.input_tokens,
      completion_tokens: message.usage.output_tokens,
      total_tokens: message.usage.input_tokens + message.usage.output_tokens,
    },
  };
}

// GET /v1/models
router.get("/models", async (_req: any, res: any) => {
  try {
    const openRouterModels = await fetchOpenRouterModels();
    const legacyModels = ALL_MODELS.map((id) => ({
      id,
      object: "model" as const,
      created: Math.floor(Date.now() / 1000),
      owned_by: id.startsWith("claude-") ? "anthropic" : id.startsWith("gpt-") || id.startsWith("o") ? "openai" : "openrouter",
    }));

    res.json({ object: "list", data: [...openRouterModels, ...legacyModels] });
  } catch (err: any) {
    logger.error({ err }, "proxy error in /models");
    res.status(502).json({ error: { message: err.message || "Unable to fetch models", type: "server_error" } });
  }
});

// Apply OpenRouter-style prompt caching to the message at the given depth from the end (0 = last).
// Adds cache_control: { type: "ephemeral" } to the last content block of that message.
function applyCacheAtDepth(messages: any[], depth: number): any[] {
  const index = messages.length - 1 - depth;
  if (index < 0 || index >= messages.length) return messages;
  return messages.map((msg, i) => {
    if (i !== index) return msg;
    const content = msg.content;
    if (typeof content === "string") {
      return { ...msg, content: [{ type: "text", text: content, cache_control: { type: "ephemeral" } }] };
    }
    if (Array.isArray(content) && content.length > 0) {
      const newContent = [...content];
      newContent[newContent.length - 1] = { ...newContent[newContent.length - 1], cache_control: { type: "ephemeral" } };
      return { ...msg, content: newContent };
    }
    return msg;
  });
}

// POST /v1/chat/completions - OpenAI-compatible
router.post("/chat/completions", async (req: any, res: any) => {
  if (!verifyBearerToken(req, res)) return;

  const { model, messages: rawMessages, stream, tools, tool_choice, cacheAtDepth, ...rest } = req.body;
  const { cacheAtDepthEnabled } = getSettings();
  const messages = cacheAtDepth !== undefined && cacheAtDepthEnabled ? applyCacheAtDepth(rawMessages, cacheAtDepth) : rawMessages;
  const executionModel = typeof model === "string" ? resolveExecutionModel(model) : model;

  if (!model || !messages) {
    return res.status(400).json({ error: { message: "model and messages are required", type: "invalid_request_error" } });
  }

  try {
    if (isAnthropicModel(model)) {
      // Route to Anthropic with format conversion
      const anthropic = getAnthropicClient();
      const { system, messages: anthropicMessages } = openaiMessagesToAnthropic(messages);

      const anthropicTools = tools ? openaiToolsToAnthropic(tools) : undefined;
      const anthropicToolChoice = tool_choice ? openaiToolChoiceToAnthropic(tool_choice) : undefined;

      const anthropicParams: any = {
        model,
        max_tokens: rest.max_tokens || rest.max_completion_tokens || 8192,
        messages: anthropicMessages,
        ...(system ? { system } : {}),
        ...(anthropicTools ? { tools: anthropicTools } : {}),
        ...(anthropicToolChoice ? { tool_choice: anthropicToolChoice } : {}),
      };

      if (rest.temperature !== undefined) anthropicParams.temperature = rest.temperature;
      if (rest.stop) anthropicParams.stop_sequences = Array.isArray(rest.stop) ? rest.stop : [rest.stop];

      if (stream) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders();

        const keepaliveInterval = setInterval(() => {
          res.write(": keepalive\n\n");
          if ((res as any).flush) (res as any).flush();
        }, 5000);

        req.on("close", () => clearInterval(keepaliveInterval));

        try {
          const streamResp = anthropic.messages.stream(anthropicParams);
          let toolCallAccumulators: Record<string, { id: string; name: string; inputJson: string }> = {};
          let toolUseIndex = 0;

          for await (const event of streamResp) {
            if (event.type === "content_block_start") {
              if (event.content_block.type === "tool_use") {
                const block = event.content_block;
                toolCallAccumulators[event.index] = { id: block.id, name: block.name, inputJson: "" };
                const chunk = {
                  id: `chatcmpl-${Date.now()}`,
                  object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000),
                  model,
                  choices: [{ index: 0, delta: { tool_calls: [{ index: toolUseIndex, id: block.id, type: "function", function: { name: block.name, arguments: "" } }] }, finish_reason: null }],
                };
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
                if ((res as any).flush) (res as any).flush();
                toolUseIndex++;
              } else if (event.content_block.type === "text") {
                // text block start - nothing needed
              }
            } else if (event.type === "content_block_delta") {
              if (event.delta.type === "text_delta") {
                const chunk = {
                  id: `chatcmpl-${Date.now()}`,
                  object: "chat.completion.chunk",
                  created: Math.floor(Date.now() / 1000),
                  model,
                  choices: [{ index: 0, delta: { content: event.delta.text }, finish_reason: null }],
                };
                res.write(`data: ${JSON.stringify(chunk)}\n\n`);
                if ((res as any).flush) (res as any).flush();
              } else if (event.delta.type === "input_json_delta") {
                const acc = toolCallAccumulators[event.index];
                if (acc) {
                  acc.inputJson += event.delta.partial_json;
                  const idx = Object.keys(toolCallAccumulators).indexOf(String(event.index));
                  const chunk = {
                    id: `chatcmpl-${Date.now()}`,
                    object: "chat.completion.chunk",
                    created: Math.floor(Date.now() / 1000),
                    model,
                    choices: [{ index: 0, delta: { tool_calls: [{ index: idx, function: { arguments: event.delta.partial_json } }] }, finish_reason: null }],
                  };
                  res.write(`data: ${JSON.stringify(chunk)}\n\n`);
                  if ((res as any).flush) (res as any).flush();
                }
              }
            } else if (event.type === "message_delta") {
              const finishReason = event.delta.stop_reason === "tool_use" ? "tool_calls" : event.delta.stop_reason === "end_turn" ? "stop" : event.delta.stop_reason;
              const chunk = {
                id: `chatcmpl-${Date.now()}`,
                object: "chat.completion.chunk",
                created: Math.floor(Date.now() / 1000),
                model,
                choices: [{ index: 0, delta: {}, finish_reason: finishReason }],
              };
              res.write(`data: ${JSON.stringify(chunk)}\n\n`);
              if ((res as any).flush) (res as any).flush();
            }
          }

          res.write("data: [DONE]\n\n");
          res.end();
        } finally {
          clearInterval(keepaliveInterval);
        }
      } else {
        // Non-streaming: use stream().finalMessage() to avoid Anthropic 10min timeout
        const finalMessage = await anthropic.messages.stream(anthropicParams).finalMessage();
        res.json(anthropicResponseToOpenAI(finalMessage, model));
      }
    } else {
      // Route to OpenAI
      const useOpenRouter = isOpenRouterModel(model);
      const openai = useOpenRouter ? openrouter : getOpenAIClient();

      // Newer OpenAI models require max_completion_tokens instead of max_tokens
      const { max_tokens: _maxTokens, max_completion_tokens: _maxCompletionTokens, ...restWithoutMaxTokens } = rest;
      const maxCompletionTokens = _maxCompletionTokens ?? _maxTokens;

      const openaiParams: any = {
        model: executionModel,
        messages,
        stream: stream ?? false,
        ...(tools ? { tools, tool_choice: tool_choice ?? "auto" } : {}),
        ...restWithoutMaxTokens,
        ...(useOpenRouter
          ? { max_tokens: maxCompletionTokens ?? 8192 }
          : maxCompletionTokens
            ? { max_completion_tokens: maxCompletionTokens }
            : {}),
      };

      if (stream) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders();

        const keepaliveInterval = setInterval(() => {
          res.write(": keepalive\n\n");
          if ((res as any).flush) (res as any).flush();
        }, 5000);

        req.on("close", () => clearInterval(keepaliveInterval));

        try {
          const streamResp = await openai.chat.completions.create({ ...openaiParams, stream: true });
          for await (const chunk of streamResp) {
            res.write(`data: ${JSON.stringify(chunk)}\n\n`);
            if ((res as any).flush) (res as any).flush();
          }
          res.write("data: [DONE]\n\n");
          res.end();
        } finally {
          clearInterval(keepaliveInterval);
        }
      } else {
        const response = await openai.chat.completions.create({ ...openaiParams, stream: false });
        res.json(response);
      }
    }
  } catch (err: any) {
    logger.error({ err }, "proxy error in /chat/completions");
    if (!res.headersSent) {
      res.status(500).json({ error: { message: err.message || "Internal server error", type: "server_error" } });
    } else {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    }
  }
});

// Strip fields not supported by the backend (e.g. Vertex AI) from cache_control objects
function sanitizeCacheControl(obj: any): any {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeCacheControl);
  const result: any = {};
  for (const [k, v] of Object.entries(obj)) {
    if (k === "cache_control" && v && typeof v === "object" && !Array.isArray(v)) {
      // Strip unsupported fields like "scope" from cache_control
      const { scope: _scope, ...safeCC } = v as any;
      result[k] = safeCC;
    } else if (typeof v === "object") {
      result[k] = sanitizeCacheControl(v);
    } else {
      result[k] = v;
    }
  }
  return result;
}

// POST /v1/messages - Anthropic Messages native interface
router.post("/messages", async (req: any, res: any) => {
  if (!verifyBearerToken(req, res)) return;

  // Destructure output_config, top_p, and top_k to drop them — output_config not supported by Vertex AI backend; top_p/top_k trimmed for /v1/messages
  const { model, system, messages, tools, tool_choice, max_tokens, stream, output_config: _output_config, top_p: _top_p, top_k: _top_k, ...rest } = req.body;
  const executionModel = typeof model === "string" ? resolveExecutionModel(model) : model;

  if (!model || !messages) {
    return res.status(400).json({ error: { message: "model and messages are required" } });
  }

  try {
    if (isAnthropicModel(model)) {
      // Forward directly to Anthropic
      const anthropic = getAnthropicClient();

      const params: any = {
        model,
        max_tokens: max_tokens || 8192,
        messages: sanitizeCacheControl(messages),
        ...(system ? { system: sanitizeCacheControl(system) } : {}),
        ...(tools ? { tools } : {}),
        ...(tool_choice ? { tool_choice } : {}),
        ...rest,
      };

      if (stream) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders();

        const keepaliveInterval = setInterval(() => {
          res.write(": keepalive\n\n");
          if ((res as any).flush) (res as any).flush();
        }, 5000);

        req.on("close", () => clearInterval(keepaliveInterval));

        try {
          const streamResp = anthropic.messages.stream(params);
          for await (const event of streamResp) {
            const eventType = (event as any).type;
            res.write(`event: ${eventType}\ndata: ${JSON.stringify(event)}\n\n`);
            if ((res as any).flush) (res as any).flush();
          }
          res.end();
        } finally {
          clearInterval(keepaliveInterval);
        }
      } else {
        // Use stream().finalMessage() to avoid Anthropic 10min timeout
        const finalMessage = await anthropic.messages.stream(params).finalMessage();
        res.json(finalMessage);
      }
    } else {
      // OpenAI model: convert from Anthropic format to OpenAI format, call OpenAI, convert back
      const useOpenRouter = isOpenRouterModel(model);
      const openai = useOpenRouter ? openrouter : getOpenAIClient();

      // Convert Anthropic messages format to OpenAI messages format
      const openaiMessages: any[] = [];

      if (system) {
        openaiMessages.push({ role: "system", content: typeof system === "string" ? system : system });
      }

      for (const msg of messages) {
        if (msg.role === "user") {
          if (Array.isArray(msg.content)) {
            // Check for tool_result blocks
            const toolResults = msg.content.filter((c: any) => c.type === "tool_result");
            const textBlocks = msg.content.filter((c: any) => c.type === "text");

            for (const tr of toolResults) {
              openaiMessages.push({
                role: "tool",
                tool_call_id: tr.tool_use_id,
                content: typeof tr.content === "string" ? tr.content : JSON.stringify(tr.content),
              });
            }
            if (textBlocks.length > 0) {
              openaiMessages.push({ role: "user", content: textBlocks.map((b: any) => b.text).join("") });
            }
          } else {
            openaiMessages.push({ role: "user", content: msg.content });
          }
        } else if (msg.role === "assistant") {
          if (Array.isArray(msg.content)) {
            const textBlocks = msg.content.filter((c: any) => c.type === "text");
            const toolUseBlocks = msg.content.filter((c: any) => c.type === "tool_use");

            const assistantMsg: any = { role: "assistant" };
            if (textBlocks.length > 0) assistantMsg.content = textBlocks.map((b: any) => b.text).join("");
            if (toolUseBlocks.length > 0) {
              assistantMsg.tool_calls = toolUseBlocks.map((b: any) => ({
                id: b.id,
                type: "function",
                function: { name: b.name, arguments: JSON.stringify(b.input) },
              }));
            }
            openaiMessages.push(assistantMsg);
          } else {
            openaiMessages.push({ role: "assistant", content: msg.content });
          }
        }
      }

      const openaiTools = tools ? anthropicToolsToOpenAI(tools) : undefined;
      const openaiToolChoice = tool_choice ? anthropicToolChoiceToOpenAI(tool_choice) : undefined;

      const openaiParams: any = {
        model: executionModel,
        messages: openaiMessages,
        ...(openaiTools ? { tools: openaiTools, tool_choice: openaiToolChoice ?? "auto" } : {}),
        ...(useOpenRouter ? { max_tokens: max_tokens || 8192 } : { max_completion_tokens: max_tokens || 8192 }),
      };

      if (stream) {
        res.setHeader("Content-Type", "text/event-stream");
        res.setHeader("Cache-Control", "no-cache");
        res.setHeader("X-Accel-Buffering", "no");
        res.flushHeaders();

        const keepaliveInterval = setInterval(() => {
          res.write(": keepalive\n\n");
          if ((res as any).flush) (res as any).flush();
        }, 5000);

        req.on("close", () => clearInterval(keepaliveInterval));

        try {
          // Synthesize Anthropic SSE events from OpenAI stream
          const msgId = `msg_${Date.now()}`;
          let inputTokens = 0;
          let outputTokens = 0;
          let blockIndex = 0;
          let toolCallMap: Record<number, { id: string; name: string; inputJson: string }> = {};

          // Send message_start
          res.write(`event: message_start\ndata: ${JSON.stringify({ type: "message_start", message: { id: msgId, type: "message", role: "assistant", content: [], model, stop_reason: null, usage: { input_tokens: 0, output_tokens: 0 } } })}\n\n`);
          if ((res as any).flush) (res as any).flush();

          const streamResp = await openai.chat.completions.create({ ...openaiParams, stream: true });
          let textStarted = false;

          for await (const chunk of streamResp) {
            const delta = chunk.choices[0]?.delta;
            const finishReason = chunk.choices[0]?.finish_reason;

            if (delta?.content) {
              if (!textStarted) {
                res.write(`event: content_block_start\ndata: ${JSON.stringify({ type: "content_block_start", index: blockIndex, content_block: { type: "text", text: "" } })}\n\n`);
                if ((res as any).flush) (res as any).flush();
                textStarted = true;
              }
              res.write(`event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", index: blockIndex, delta: { type: "text_delta", text: delta.content } })}\n\n`);
              if ((res as any).flush) (res as any).flush();
              outputTokens += Math.ceil(delta.content.length / 4);
            }

            if (delta?.tool_calls) {
              for (const tc of delta.tool_calls) {
                const tcIndex = tc.index ?? 0;
                if (tc.id && tc.function?.name) {
                  if (textStarted) {
                    res.write(`event: content_block_stop\ndata: ${JSON.stringify({ type: "content_block_stop", index: blockIndex })}\n\n`);
                    blockIndex++;
                    textStarted = false;
                  }
                  toolCallMap[tcIndex] = { id: tc.id, name: tc.function.name, inputJson: tc.function.arguments || "" };
                  res.write(`event: content_block_start\ndata: ${JSON.stringify({ type: "content_block_start", index: blockIndex, content_block: { type: "tool_use", id: tc.id, name: tc.function.name, input: {} } })}\n\n`);
                  if ((res as any).flush) (res as any).flush();
                } else if (tc.function?.arguments) {
                  const acc = toolCallMap[tcIndex];
                  if (acc) {
                    acc.inputJson += tc.function.arguments;
                    res.write(`event: content_block_delta\ndata: ${JSON.stringify({ type: "content_block_delta", index: blockIndex, delta: { type: "input_json_delta", partial_json: tc.function.arguments } })}\n\n`);
                    if ((res as any).flush) (res as any).flush();
                  }
                }
              }
            }

            if (finishReason) {
              if (textStarted || Object.keys(toolCallMap).length > 0) {
                res.write(`event: content_block_stop\ndata: ${JSON.stringify({ type: "content_block_stop", index: blockIndex })}\n\n`);
                if ((res as any).flush) (res as any).flush();
              }

              const stopReason = finishReason === "tool_calls" ? "tool_use" : finishReason === "stop" ? "end_turn" : finishReason;
              res.write(`event: message_delta\ndata: ${JSON.stringify({ type: "message_delta", delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: outputTokens } })}\n\n`);
              res.write(`event: message_stop\ndata: ${JSON.stringify({ type: "message_stop" })}\n\n`);
              if ((res as any).flush) (res as any).flush();
            }
          }

          res.end();
        } finally {
          clearInterval(keepaliveInterval);
        }
      } else {
        const response = await openai.chat.completions.create({ ...openaiParams, stream: false });
        const choice = response.choices[0];

        // Convert OpenAI response to Anthropic Message format
        const content: any[] = [];
        if (choice.message.content) {
          content.push({ type: "text", text: choice.message.content });
        }
        if (choice.message.tool_calls) {
          for (const tc of choice.message.tool_calls) {
            content.push({
              type: "tool_use",
              id: tc.id,
              name: tc.function.name,
              input: JSON.parse(tc.function.arguments || "{}"),
            });
          }
        }

        const stopReason = choice.finish_reason === "tool_calls" ? "tool_use" : choice.finish_reason === "stop" ? "end_turn" : choice.finish_reason;

        res.json({
          id: `msg_${response.id}`,
          type: "message",
          role: "assistant",
          content,
          model,
          stop_reason: stopReason,
          stop_sequence: null,
          usage: {
            input_tokens: response.usage?.prompt_tokens ?? 0,
            output_tokens: response.usage?.completion_tokens ?? 0,
          },
        });
      }
    }
  } catch (err: any) {
    logger.error({ err }, "proxy error in /messages");
    if (!res.headersSent) {
      res.status(500).json({ error: { message: err.message || "Internal server error" } });
    } else {
      res.write(`event: error\ndata: ${JSON.stringify({ error: err.message })}\n\n`);
      res.end();
    }
  }
});

export default router;
