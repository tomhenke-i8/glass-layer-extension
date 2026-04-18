/**
 * Shared embedding generator — uses text-embedding-3-small (1536d)
 * via OpenRouter, same model as PortalHub for cross-app compatibility.
 */

const OPENROUTER_URL = "https://openrouter.ai/api/v1/embeddings";
const MODEL = "openai/text-embedding-3-small";
const MAX_INPUT_CHARS = 8000;

export async function generateEmbedding(text: string): Promise<number[] | null> {
  const apiKey = Deno.env.get("OPENROUTER_API_KEY");
  if (!apiKey || !text || text.trim().length === 0) return null;

  const truncated = text.substring(0, MAX_INPUT_CHARS);

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: MODEL,
        input: truncated,
      }),
    });

    if (!response.ok) {
      console.warn(`Embedding API error: ${response.status}`);
      return null;
    }

    const result = await response.json();
    return result?.data?.[0]?.embedding || null;
  } catch (err) {
    console.warn("Embedding generation failed:", err);
    return null;
  }
}

/**
 * Build embedding text from a shared_memory payload.
 * Consistent format ensures same content = same vector across surfaces.
 */
export function buildEmbeddingText(payload: Record<string, unknown>, eventType?: string): string {
  const parts = [
    eventType || "",
    (payload.title as string) || "",
    (payload.description as string) || "",
    (payload.content_full as string) || "",
    (payload.summary as string) || "",
    (payload.project_name as string) || "",
  ].filter(Boolean);

  return parts.join(" | ");
}
