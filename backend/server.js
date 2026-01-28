// server.js (НОВЫЙ КОД)
const express = require('express');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.BACKEND_PORT || 5000;

app.use(express.json());

app.post('/api/chat', async (req, res) => {
  // Извлекаем данные, отправленные фронтендом
  const { modelId, history, currentParts } = req.body;

  // Проверяем наличие обязательных данных
  if (!modelId || !history || !currentParts) {
    return res.status(400).json({ error: 'modelId, history, and currentParts are required' });
  }

  // --- Подготовка сообщений для OpenRouter API ---
  // history содержит предыдущие сообщения
  // currentParts - текущее сообщение пользователя
  // Предполагаем, что структура history и currentParts соответствует формату, ожидаемому далее
  // Пример: history = [{ role: 'user', parts: [...] }, { role: 'model', parts: [...] }]
  //         currentParts = [{ text: "..." }, { inlineData: {...} }]

  // Функция для преобразования одной части сообщения в формат OpenRouter
  const mapPartToOpenRouterFormat = (p) => {
    if (p.text) {
        return { type: 'text', text: p.text };
    }
    if (p.inlineData) {
        // Если планируете поддержку изображений, передавайте base64 и mimeType
        // В противном случае, игнорируйте или выбрасывайте ошибку
        // ВАЖНО: OpenRouter поддерживает base64 изображения в определённых моделях
        // Формат: { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,...' } }
        // Конструируем Data URL из inlineData
        return {
          type: 'image_url',
          image_url: {
            url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`
          }
        };
    }
    // Если тип части неизвестен, возвращаем null или выбрасываем ошибку
    console.warn("Unknown part type:", p);
    return null; // или throw new Error("Unsupported part type");
  };

  // Подготовка массива сообщений для OpenRouter
  const openRouterMessages = [];

  // Обработка истории сообщений
  for (const msg of history) {
    const content = msg.parts.map(mapPartToOpenRouterFormat).filter(Boolean); // Убираем null/undefined
    if (content.length === 0) continue; // Пропускаем сообщения без содержимого

    // Если в сообщении только один текстовый элемент, можно упростить
    if (content.length === 1 && content[0]?.type === 'text') {
      openRouterMessages.push({
        role: msg.role === 'model' ? 'assistant' : msg.role, // Преобразуем 'model' в 'assistant'
        content: content[0].text
      });
    } else {
      // Иначе, передаём массив частей
      openRouterMessages.push({
        role: msg.role === 'model' ? 'assistant' : msg.role,
        content: content
      });
    }
  }

  // Обработка текущего сообщения пользователя
  const currentContent = currentParts.map(mapPartToOpenRouterFormat).filter(Boolean);
  if (currentContent.length > 0) {
    openRouterMessages.push({
      role: 'user', // Текущее сообщение всегда от пользователя
      content: currentContent
    });
  } else {
    // Если currentParts пусты, это ошибка
    return res.status(400).json({ error: 'currentParts cannot be empty' });
  }
  // --- Конец подготовки сообщений ---

  try {
    // Выполняем вызов OpenRouter API
    const response = await axios.post(
      'https://openrouter.ai/api/v1/chat/completions',
      {
        model: modelId, // Используем модель, переданную из фронтенда
        messages: openRouterMessages, // Используем подготовленные сообщения
        temperature: 0.7, // Можно передавать из фронтенда, если нужно
        top_p: 1        // Можно передавать из фронтенда, если нужно
        // Другие параметры можно добавить по необходимости
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.OPENROUTER_API_KEY}`, // Используем ключ из .env
          'Content-Type': 'application/json',
        },
      }
    );

    // Извлекаем ответ от модели и информацию об использовании
    const aiResponse = response.data.choices[0].message.content;
    const usage = response.data.usage; // Данные об использовании (токены, стоимость)

    // --- Расчёт стоимости (по вашему примеру из openai.ts) ---
    let cost = 0;
    if (usage) {
      const inputRate = modelId.includes('gpt-4o') && !modelId.includes('mini') ? 0.005 : 0.00015;
      const outputRate = modelId.includes('gpt-4o') && !modelId.includes('mini') ? 0.015 : 0.0006;
      cost = ((usage.prompt_tokens / 1000) * inputRate) + ((usage.completion_tokens / 1000) * outputRate);
    }
    // --- Конец расчёта стоимости ---

    // Возвращаем ответ и стоимость клиенту
    res.json({ response: aiResponse, cost: cost });

  } catch (error) {
    console.error('Error calling OpenRouter:', error.response?.data || error.message);
    // Возвращаем ошибку клиенту
    res.status(500).json({ error: 'Failed to get response from AI' });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Backend server running on port ${PORT}`);
});

module.exports = app;
