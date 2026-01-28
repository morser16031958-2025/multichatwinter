// services/aiBridge.ts (НОВЫЙ КОД)
import { Message, MessagePart } from "../types";
// Убираем импорт getUniversalResponse и getGeminiResponse
// import { getUniversalResponse } from "./openai"; // УБРАТЬ
// import { getGeminiResponse } from "./gemini"; // УБРАТЬ
// import { MODELS } from "../constants"; // УБРАТЬ, если не нужен

/**
 * Отправляет запрос на внутренний backend, который сам решает,
 * какой AI использовать и как обработать медиа.
 */
export const getUnifiedAIResponse = async (
  modelId: string, // Передаём modelId backend
  history: Message[], // Передаём историю backend
  currentParts: MessagePart[] // Передаём текущие части backend
  // apiKey больше не передаётся
): Promise<{ text: string; cost: number }> => {

  // Подготовка данных для отправки на backend
  const requestData = {
    modelId: modelId,
    history: history,
    currentParts: currentParts,
    // apiKey не включаем!
  };

  try {
    // Вызываем наш внутренний API маршрут, который проксируется Nginx
    const response = await fetch('/api/chat', { // <-- ВАЖНО: вызов на внутренний сервер
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Authorization заголовок не нужен, если backend сам управляет ключом
      },
      body: JSON.stringify(requestData), // Отправляем подготовленные данные
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      console.error('Error from backend:', errorData.error);
      throw new Error(`Failed to get response from backend: ${errorData.error}`);
    }

    const data = await response.json();
    // Предполагаем, что backend возвращает объект вида { text: "...", cost: number }
    // или { response: "...", cost: number }. Адаптируйте под точный формат ответа backend.
    // В текущем коде backend возвращает { response: aiResponse }
    // Поэтому ожидаем поле 'response' и 'cost'.
    const text = data.response || data.text; // Поддержка обоих вариантов
    const cost = data.cost || 0; // Используем 0, если cost не предоставлен

    if (text === undefined || text === null) {
      throw new Error("Backend returned an empty or invalid response.");
    }

    return { text, cost };
  } catch (error: any) {
    console.error("Internal API Call Error:", error);
    throw error;
  }
};

// Экспортируем функцию, чтобы использовать её в UI-компонентах
// export default { getUnifiedAIResponse }; // Опционально
