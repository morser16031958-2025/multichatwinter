// services/openai.ts (НОВЫЙ КОД)
import { Message, MessagePart } from "../types";

// Вспомогательная функция для преобразования MessagePart в формат, понятный backend
const mapPartToBackendFormat = (p: MessagePart) => {
  if (p.text) return { type: 'text', text: p.text };
  if (p.inlineData) {
    // Если планируете поддержку изображений, передавайте base64 и mimeType
    // В противном случае, игнорируйте или выбрасывайте ошибку
    return {
      type: 'image_url',
      image_url: {
        url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`
      }
    };
  }
  return null; // Или throw new Error("Unsupported part type");
};

/**
 * Отправляет историю и текущие части сообщения на внутренний backend.
 * Backend отвечает за вызов OpenRouter API.
 */
export const getUniversalResponse = async (
  modelId: string, // Модель всё ещё передаётся, если backend будет её использовать
  history: Message[],
  currentParts: MessagePart[]
  // apiKey больше не передаётся
): Promise<{ text: string; cost: number }> => {

  // Подготовка сообщений из истории
  const messages = history.map(msg => {
    const content = msg.parts.map(mapPartToBackendFormat).filter(Boolean);
    // Если контент состоит из одного текстового элемента, можно упростить
    if (content.length === 1 && content[0]?.type === 'text') {
      return {
        role: msg.role === 'model' ? 'assistant' : 'user',
        content: content[0].text
      };
    }
    // В противном случае, передаём массив частей
    return {
      role: msg.role === 'model' ? 'assistant' : 'user',
      content: content
    };
  });

  // Добавляем текущие части как последнее сообщение пользователя
  const currentContent = currentParts.map(mapPartToBackendFormat).filter(Boolean);
  messages.push({
    role: 'user',
    content: currentContent
  });

  try {
    // Вызываем наш внутренний API маршрут, который проксируется Nginx
    const response = await fetch('/api/chat', { // <-- ВАЖНО: вызов на внутренний сервер
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Authorization заголовок не нужен, если backend сам управляет ключом
      },
      body: JSON.stringify({
        // Передаём данные, которые backend может использовать
        modelId: modelId, // Backend может использовать это, если нужно
        messages: messages, // История и текущее сообщение
        // Можно добавить и другие параметры, если backend их поддерживает
        // temperature: 0.7,
        // top_p: 1
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      console.error('Error from backend:', errorData.error);
      throw new Error(`Failed to get response from backend: ${errorData.error}`);
    }

    const data = await response.json();
    // Предполагаем, что backend возвращает объект вида { response: "ответ AI", cost: число }
    // или { text: "ответ AI", cost: число }. Адаптируйте под точный формат ответа backend.
    // В текущем backend коде мы возвращаем { response: aiResponse }
    // Поэтому ожидаем поле 'response'.
    const text = data.response; // или data.text, если вы измените backend

    // Если backend возвращает стоимость, используем её.
    // Если нет, придётся рассчитывать на клиенте или вообще не считать.
    // В данном примере, предположим, что backend не возвращает cost, и мы возвращаем 0.
    // Или, если вы хотите, чтобы backend возвращал и cost, измените его логику.
    // const cost = data.cost || 0; // Раскомментируйте, если backend возвращает cost
    const cost = 0; // Пока что фиктивная стоимость, если backend не предоставляет

    if (text === undefined || text === null) {
      throw new Error("Backend returned an empty response.");
    }

    return { text, cost };
  } catch (error: any) {
    console.error("Internal API Call Error:", error);
    throw error;
  }
};

// Экспортируем функцию, чтобы использовать её в компоненте
// export default { getUniversalResponse }; // Опционально, если вы хотите экспортировать объект
