export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string | Array<MessageContentPart>;
}

export type MessageContentPart = 
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } };

export interface ChatCompletionRequest {
  model: string;
  messages: Message[];
  stream?: boolean;
}

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

export async function createChatCompletion(
  apiKey: string,
  request: ChatCompletionRequest
): Promise<Response> {
  const response = await fetch(OPENROUTER_API_URL, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'HTTP-Referer': window.location.origin, // Required by OpenRouter
      'X-Title': 'Academic GPT Wrapper', // Optional but recommended
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.error?.message || 'Failed to fetch from OpenRouter');
  }

  return response;
}

export async function* streamChatCompletion(
  apiKey: string,
  request: ChatCompletionRequest
): AsyncGenerator<string> {
  const response = await createChatCompletion(apiKey, { ...request, stream: true });
  const reader = response.body?.getReader();
  if (!reader) throw new Error('ReadableStream not supported');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmedLine = line.trim();
      if (trimmedLine === 'data: [DONE]') return;
      if (trimmedLine.startsWith('data: ')) {
        try {
          const data = JSON.parse(trimmedLine.slice(6));
          const content = data.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch (e) {
          console.error('Error parsing stream chunk', e);
        }
      }
    }
  }
}
