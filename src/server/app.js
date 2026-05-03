import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import crypto from "node:crypto";

import { universities, roadmapTemplate } from "../data/universities.js";
import { authRequired, login, register, toPublicUser } from "./auth.js";
import { readDb, updateDb } from "./db.js";
import { buildRecommendations } from "./recommendations.js";
import { generateAssistantReply } from "./assistant.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const clientDir = path.join(__dirname, "../client");

app.use(express.json({ limit: "1mb" }));
app.use(express.static(clientDir));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", now: new Date().toISOString() });
});

app.post("/api/auth/register", register);
app.post("/api/auth/login", login);

app.get("/api/profile", authRequired, (req, res) => {
  res.json({ user: toPublicUser(req.authUser) });
});

app.put("/api/profile", authRequired, (req, res) => {
  const allowedFields = [
    "fullName",
    "city",
    "examScore",
    "preferredSpecialization",
    "budgetUsdPerYear",
    "preferredLanguage",
    "targetDegree",
    "needsDormitory"
  ];

  const updates = req.body || {};

  let updatedUser;
  updateDb((db) => {
    const user = db.users.find((item) => item.id === req.authUser.id);
    if (!user) return db;

    for (const key of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(updates, key)) {
        user.profile[key] = updates[key];
      }
    }

    if (typeof user.profile.examScore === "string") {
      user.profile.examScore = Number(user.profile.examScore || 0);
    }

    if (typeof user.profile.budgetUsdPerYear === "string") {
      user.profile.budgetUsdPerYear = Number(user.profile.budgetUsdPerYear || 0);
    }

    updatedUser = user;
    return db;
  });

  if (!updatedUser) {
    return res.status(404).json({ error: "User not found" });
  }

  return res.json({ user: toPublicUser(updatedUser) });
});

app.get("/api/universities", (req, res) => {
  const { city, specialization, language, maxTuition, examScore } = req.query;
  const db = readDb();

  let filtered = universities.map((university) => withReviews(university, db));

  if (city) {
    filtered = filtered.filter((u) => u.city.toLowerCase() === String(city).toLowerCase());
  }

  if (specialization) {
    const specQuery = String(specialization).toLowerCase();
    filtered = filtered.filter((u) =>
      u.specializations.some((spec) => spec.toLowerCase().includes(specQuery))
    );
  }

  if (language) {
    const langQuery = String(language).toLowerCase();
    filtered = filtered.filter((u) => u.languages.some((lang) => lang.toLowerCase() === langQuery));
  }

  if (maxTuition && Number.isFinite(Number(maxTuition))) {
    const cap = Number(maxTuition);
    filtered = filtered.filter((u) => u.tuitionUsdPerYear <= cap);
  }

  if (examScore && Number.isFinite(Number(examScore))) {
    const score = Number(examScore);
    filtered = filtered.filter((u) => u.minScore <= score + 15);
  }

  res.json({ universities: filtered });
});

app.get("/api/universities/:id", (req, res) => {
  const db = readDb();
  const university = universities.find((item) => item.id === req.params.id);
  if (!university) {
    return res.status(404).json({ error: "University not found" });
  }

  return res.json({ university: withReviews(university, db) });
});

app.get("/api/universities/:id/checklist", authRequired, (req, res) => {
  const university = universities.find((item) => item.id === req.params.id);
  if (!university) {
    return res.status(404).json({ error: "University not found" });
  }

  const db = readDb();
  const user = db.users.find((item) => item.id === req.authUser.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const stored = user.checklistStatus?.[university.id] || {};
  const checklist = generateChecklist(university, user.profile, stored);

  return res.json({ universityId: university.id, checklist });
});

app.put("/api/universities/:id/checklist", authRequired, (req, res) => {
  const university = universities.find((item) => item.id === req.params.id);
  if (!university) {
    return res.status(404).json({ error: "University not found" });
  }

  const statusMap = req.body?.statusMap;
  if (!statusMap || typeof statusMap !== "object") {
    return res.status(400).json({ error: "statusMap object is required" });
  }

  let updatedChecklist;
  updateDb((db) => {
    const user = db.users.find((item) => item.id === req.authUser.id);
    if (!user) return db;

    if (!user.checklistStatus) {
      user.checklistStatus = {};
    }

    user.checklistStatus[university.id] = statusMap;
    updatedChecklist = generateChecklist(university, user.profile, statusMap);
    return db;
  });

  return res.json({ universityId: university.id, checklist: updatedChecklist });
});

app.post("/api/universities/:id/reviews", authRequired, (req, res) => {
  const university = universities.find((item) => item.id === req.params.id);
  if (!university) {
    return res.status(404).json({ error: "University not found" });
  }

  const rating = Number(req.body?.rating);
  const text = String(req.body?.text || "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return res.status(400).json({ error: "rating must be integer between 1 and 5" });
  }

  if (text.length < 10) {
    return res.status(400).json({ error: "Review text should be at least 10 characters" });
  }

  let review;
  updateDb((db) => {
    const user = db.users.find((item) => item.id === req.authUser.id);
    if (!user) return db;

    review = {
      id: crypto.randomUUID(),
      universityId: university.id,
      userId: user.id,
      author: user.profile?.fullName || user.name,
      rating,
      text,
      verified: false,
      date: new Date().toISOString().slice(0, 10)
    };

    db.reviews.push(review);
    return db;
  });

  return res.status(201).json({ review });
});

app.get("/api/recommendations", authRequired, (req, res) => {
  const user = readDb().users.find((item) => item.id === req.authUser.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const recommendations = buildRecommendations(user.profile || {}, universities);
  return res.json({ recommendations });
});

app.get("/api/roadmap", (_req, res) => {
  res.json({ roadmap: roadmapTemplate });
});

app.post("/api/assistant/chat", authRequired, async (req, res) => {
  const message = String(req.body?.message || "");

  if (!message.trim()) {
    return res.status(400).json({ error: "Message is required" });
  }

  const db = readDb();
  const user = db.users.find((item) => item.id === req.authUser.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const reply = await generateAssistantReply({
    message,
    profile: user.profile || {},
    universities,
    roadmap: roadmapTemplate
  });

  updateDb((state) => {
    const currentUser = state.users.find((item) => item.id === req.authUser.id);
    if (!currentUser) return state;

    currentUser.chatHistory = currentUser.chatHistory || [];
    currentUser.chatHistory.push(
      { role: "user", content: message, at: new Date().toISOString() },
      { role: "assistant", content: reply, at: new Date().toISOString() }
    );

    if (currentUser.chatHistory.length > 40) {
      currentUser.chatHistory = currentUser.chatHistory.slice(-40);
    }

    return state;
  });

  return res.json({ reply });
});

app.post("/api/consultant/request", authRequired, (req, res) => {
  const topic = String(req.body?.topic || "").trim();
  const contact = String(req.body?.contact || "").trim();

  if (topic.length < 5) {
    return res.status(400).json({ error: "Please provide request topic" });
  }

  let ticket;
  updateDb((db) => {
    ticket = {
      id: crypto.randomUUID().slice(0, 8).toUpperCase(),
      userId: req.authUser.id,
      topic,
      contact,
      status: "Pending",
      createdAt: new Date().toISOString()
    };

    db.consultantRequests.push(ticket);
    return db;
  });

  return res.status(201).json({ ticket });
});

app.get("/api/consultant/requests", authRequired, (req, res) => {
  const db = readDb();
  const tickets = db.consultantRequests
    .filter((item) => item.userId === req.authUser.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  res.json({ tickets });
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(clientDir, "index.html"));
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Admission platform is running on http://localhost:${PORT}`);
});

function withReviews(university, db) {
  const externalReviews = db.reviews.filter((review) => review.universityId === university.id);
  const reviews = [...university.verifiedReviews, ...externalReviews].sort((a, b) =>
    b.date.localeCompare(a.date)
  );

  const averageRating =
    reviews.length > 0
      ? Math.round((reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length) * 10) / 10
      : 0;

  return {
    ...university,
    reviews,
    averageRating,
    reviewCount: reviews.length
  };
}

function generateChecklist(university, profile, storedStatus) {
  const dynamicItems = [...university.requiredDocuments];

  if ((profile.examScore || 0) < university.minScore) {
    dynamicItems.push("Backup plan: select at least one university with lower score threshold");
  }

  if (profile.preferredLanguage && !university.languages.includes(profile.preferredLanguage)) {
    dynamicItems.push(`Language alignment: confirm ${profile.preferredLanguage} track or alternative`);
  }

  return dynamicItems.map((title) => ({
    id: slug(title),
    title,
    done: Boolean(storedStatus?.[slug(title)])
  }));
}

function slug(value) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
