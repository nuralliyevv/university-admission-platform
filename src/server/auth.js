import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { readDb, updateDb } from "./db.js";

const JWT_SECRET = process.env.JWT_SECRET || "local-dev-secret-change-me";
const JWT_TTL = "7d";

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, originalHash] = storedHash.split(":");
  if (!salt || !originalHash) return false;
  const checkHash = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(originalHash, "hex"), Buffer.from(checkHash, "hex"));
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    profile: user.profile
  };
}

function defaultProfile(name) {
  return {
    fullName: name,
    city: "",
    examScore: 0,
    preferredSpecialization: "",
    budgetUsdPerYear: 0,
    preferredLanguage: "",
    targetDegree: "Bachelor",
    needsDormitory: false
  };
}

function tokenForUser(user) {
  return jwt.sign({ sub: user.id, email: user.email }, JWT_SECRET, { expiresIn: JWT_TTL });
}

export function register(req, res) {
  const { name, email, password } = req.body || {};

  if (!name || !email || !password) {
    return res.status(400).json({ error: "name, email, and password are required" });
  }

  if (password.length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = readDb().users.find((user) => user.email === normalizedEmail);
  if (existing) {
    return res.status(409).json({ error: "User with this email already exists" });
  }

  let createdUser;
  updateDb((db) => {
    const user = {
      id: crypto.randomUUID(),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      createdAt: new Date().toISOString(),
      profile: defaultProfile(name.trim()),
      checklistStatus: {},
      chatHistory: []
    };
    db.users.push(user);
    createdUser = user;
    return db;
  });

  return res.status(201).json({
    token: tokenForUser(createdUser),
    user: publicUser(createdUser)
  });
}

export function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "email and password are required" });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = readDb().users.find((item) => item.email === normalizedEmail);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  return res.json({ token: tokenForUser(user), user: publicUser(user) });
}

export function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Missing bearer token" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = readDb().users.find((item) => item.id === payload.sub);
    if (!user) {
      return res.status(401).json({ error: "User not found" });
    }
    req.authUser = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid token" });
  }
}

export function toPublicUser(user) {
  return publicUser(user);
}
