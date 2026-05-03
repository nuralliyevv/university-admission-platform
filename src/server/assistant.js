export async function generateAssistantReply({ message, profile, universities, roadmap }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return localAssistantReply(message, profile, universities, roadmap);
  }

  try {
    const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
    const systemPrompt = [
      "You are an admission support assistant for Kazakhstan applicants.",
      "Be concise, practical, and action-oriented.",
      "If user asks for deadlines or documents, provide concrete next steps.",
      "Use only platform scope: university search, comparison, document checklist, and roadmap guidance."
    ].join(" ");

    const context = buildContext(profile, universities, roadmap);

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        input: [
          {
            role: "system",
            content: [
              {
                type: "input_text",
                text: `${systemPrompt}\n\nPlatform context:\n${context}`
              }
            ]
          },
          {
            role: "user",
            content: [{ type: "input_text", text: message }]
          }
        ]
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI request failed with status ${response.status}`);
    }

    const payload = await response.json();
    const text = extractText(payload);
    if (!text) {
      throw new Error("Empty response from model");
    }

    return text;
  } catch {
    return localAssistantReply(message, profile, universities, roadmap);
  }
}

function buildContext(profile, universities, roadmap) {
  const profileSnapshot = {
    city: profile.city || "",
    examScore: profile.examScore || 0,
    preferredSpecialization: profile.preferredSpecialization || "",
    budgetUsdPerYear: profile.budgetUsdPerYear || 0,
    preferredLanguage: profile.preferredLanguage || ""
  };

  const universitySummary = universities
    .map((u) => `${u.name} (${u.city}) min score ${u.minScore}, tuition ${u.tuitionUsdPerYear} USD`) 
    .join("; ");

  const roadmapSummary = roadmap.map((step) => `${step.step}: ${step.deadline}`).join("; ");

  return `Profile: ${JSON.stringify(profileSnapshot)}\nUniversities: ${universitySummary}\nRoadmap: ${roadmapSummary}`;
}

function extractText(payload) {
  if (typeof payload?.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }

  const outputs = payload?.output || [];
  const chunks = [];

  for (const item of outputs) {
    const content = item?.content || [];
    for (const part of content) {
      if (part?.type === "output_text" && part.text) {
        chunks.push(part.text);
      }
    }
  }

  return chunks.join("\n").trim();
}

function localAssistantReply(message, profile, universities, roadmap) {
  const query = (message || "").toLowerCase();

  if (!query.trim()) {
    return "Напишите вопрос, например: какие документы нужны для KBTU или какой университет лучше для Computer Science.";
  }

  if (query.includes("документ") || query.includes("чеклист")) {
    return "Откройте блок Document Checklist, выберите университет и отметьте готовность каждого документа. Начните с ID, UNT, transcript и медформы.";
  }

  if (query.includes("дедлайн") || query.includes("roadmap") || query.includes("этап")) {
    const nextTwo = roadmap
      .slice(0, 2)
      .map((step) => `${step.step} (до ${step.deadline})`)
      .join("; ");
    return `Ближайшие шаги: ${nextTwo}. Полный план смотрите в разделе Admission Roadmap.`;
  }

  if (query.includes("рекомен") || query.includes("подойдет") || query.includes("лучше")) {
    const preferred = (profile.preferredSpecialization || "").toLowerCase();
    const matches = universities.filter((u) =>
      preferred ? u.specializations.some((spec) => spec.toLowerCase().includes(preferred)) : true
    );

    const top = matches.slice(0, 3).map((u) => `${u.name} (${u.city})`).join(", ");
    return `По вашему профилю стоит начать с: ${top || "университетов из каталога"}. Затем сравните их в University Comparison.`;
  }

  if (query.includes("сравн")) {
    return "Выберите до 3 университетов в каталоге и нажмите Compare. Система покажет score, стоимость, язык и ключевые специализации в одной таблице.";
  }

  return "Я могу помочь с выбором университета, дедлайнами, документами и стратегией поступления. Сформулируйте цель и текущие ограничения (балл, бюджет, город).";
}
