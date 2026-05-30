import express from "express";
import cors from "cors";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { z } from "zod";
import dotenv from "dotenv";

import fs from "fs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { initializeApp, getApps } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

// Initialize Firebase Admin
let db: any;
let lastError: string = "None";

async function initFirebase() {
  try {
    const firebaseConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
    let projectId: string | undefined;
    let dbId: string | undefined;

    if (fs.existsSync(firebaseConfigPath)) {
      const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8"));
      projectId = firebaseConfig.projectId;
      dbId = firebaseConfig.firestoreDatabaseId;
    }
    
    if (getApps().length === 0) {
      initializeApp();
      console.log("Firebase Admin App initialized with ambient credentials.");
    }
    
    // Log project ID for debugging
    const app = getApps()[0];
    console.log("Effective Project ID:", (app as any).options_.projectId || "Unknown");

    const tryInitDb = async (databaseId?: string) => {
      const fsDb = databaseId ? getFirestore(databaseId) : getFirestore();
      console.log(`Testing Firestore connection with databaseId: ${databaseId || "(default)"}`);
      await fsDb.collection("health_check").limit(1).get();
      return fsDb;
    };

    try {
      // Prioritize the default database if the custom one is failing with PERMISSION_DENIED
      // because custom databases often have different IAM requirements
      try {
        db = await tryInitDb();
        console.log("Successfully connected to default database.");
      } catch (defaultError: any) {
        console.warn("Default database connection failed:", defaultError.message);
        if (dbId) {
          console.log("Trying custom databaseId:", dbId);
          db = await tryInitDb(dbId);
          console.log("Successfully connected to custom database:", dbId);
        } else {
          throw defaultError;
        }
      }
      lastError = "None";
    } catch (e: any) {
      console.error("All Firebase initialization attempts failed:", e.message);
      lastError = e.message;
      db = getFirestore(); // Final fallback to avoid undefined
    }

  } catch (error) {
    lastError = (error as Error).message;
    console.error("Firebase Admin initialization error:", error);
  }
}

const app = express();
const PORT = 3000;
const JWT_SECRET = process.env.JWT_SECRET || "agentmind-secret-key";

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Middleware for auth
const authenticate = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: "No token provided" });
  
  const token = authHeader.split(" ")[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    req.userId = payload.userId;
    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid token" });
  }
};

// --- API ROUTES ---

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", db: !!db, error: lastError });
});

// Auth
app.post("/api/auth/register", async (req, res) => {
  const { email, password, name: reqName } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Missing fields" });
  
  if (!db) return res.status(500).json({ error: "Database not initialized" });

  console.log(`Attempting to register user: ${email}`);
  try {
    const userRef = db.collection("users").where("email", "==", email);
    console.log("Checking for existing user...");
    const existing = await userRef.get();
    if (!existing.empty) return res.status(400).json({ error: "User exists" });
    
    console.log("Hashing password...");
    const name = reqName || email.split("@")[0];
    const hashedPassword = await bcrypt.hash(password, 10);
    
    console.log("Adding user to collection 'users'...");
    const newUser = await db.collection("users").add({
      email,
      password: hashedPassword,
      name,
      createdAt: FieldValue.serverTimestamp(),
    });
    
    console.log(`User created with ID: ${newUser.id}`);
    const token = jwt.sign({ userId: newUser.id }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: newUser.id, email, name } });
  } catch (error) {
    console.error("Registration error details:", error);
    res.status(500).json({ error: (error as Error).message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!db) return res.status(500).json({ error: "Database not initialized" });

  try {
    const snapshot = await db.collection("users").where("email", "==", email).limit(1).get();
    if (snapshot.empty) return res.status(400).json({ error: "User not found" });
    
    const user = snapshot.docs[0].data();
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return res.status(400).json({ error: "Invalid password" });
    
    const token = jwt.sign({ userId: snapshot.docs[0].id }, JWT_SECRET, { expiresIn: "7d" });
    res.json({ token, user: { id: snapshot.docs[0].id, email, name: user.name } });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

app.get("/api/auth/me", authenticate, async (req: any, res) => {
  try {
    const userDoc = await db.collection("users").doc(req.userId).get();
    if (!userDoc.exists) return res.status(404).json({ error: "User not found" });
    const user = userDoc.data()!;
    res.json({ id: userDoc.id, email: user.email, name: user.name });
  } catch (error) {
    res.status(500).json({ error: (error as Error).message });
  }
});

// CRUD for Projects, Agents, Tasks, etc.
app.get("/api/projects", authenticate, async (req: any, res) => {
  const snapshot = await db.collection("projects").where("userId", "==", req.userId).get();
  res.json(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
});

app.post("/api/projects", authenticate, async (req: any, res) => {
  const { name } = req.body;
  const doc = await db.collection("projects").add({
    name,
    userId: req.userId,
    createdAt: FieldValue.serverTimestamp(),
  });
  res.json({ id: doc.id, name });
});

app.get("/api/agents", authenticate, async (req: any, res) => {
  const snapshot = await db.collection("agents").where("userId", "==", req.userId).get();
  res.json(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
});

app.post("/api/agents", authenticate, async (req: any, res) => {
  const { name, role, description, promptId } = req.body;
  const doc = await db.collection("agents").add({
    name,
    role,
    description,
    promptId: promptId || null,
    userId: req.userId,
    createdAt: FieldValue.serverTimestamp(),
  });
  res.json({ id: doc.id, name, role });
});

// SSE for logs (Placeholder - Firestore onSnapshot is better for this environment)
app.get("/api/executions/:id/stream", authenticate, (req: any, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  
  const executionId = req.params.id;
  
  const unsubscribe = db.collection(`executions/${executionId}/logs`)
    .orderBy("createdAt", "asc")
    .onSnapshot(snapshot => {
      snapshot.docChanges().forEach(change => {
        if (change.type === "added") {
          res.write(`data: ${JSON.stringify(change.doc.data())}\n\n`);
        }
      });
    });
    
  req.on("close", () => {
    unsubscribe();
  });
});

// --- VITE MIDDLEWARE ---
async function startServer() {
  // Initialize Firebase before starting the server
  await initFirebase();

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
