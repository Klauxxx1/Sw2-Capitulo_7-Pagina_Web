import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Initialize Gemini
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY environment variable is not set.");
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey || "MOCK_KEY_FOR_DEV",
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  // API Route FIRST
  app.post("/api/gemini/chat", async (req, res) => {
    try {
      const { messages } = req.body;
      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "messages must be an array of objects containing sender and text." });
      }

      // Convert messages array to prompt/chat format for Gemini
      // Gemini expects format: { role: 'user' | 'model', parts: [{ text: '...' }] }
      const formatRole = (sender: string) => {
        if (sender === 'user') return 'user';
        return 'model';
      };

      const contents = messages.map(msg => ({
        role: formatRole(msg.sender),
        parts: [{ text: msg.text }]
      }));

      const systemInstruction = `Eres "Coach Virtual AI", el asistente inteligente de entrenamiento unificado de Coach Virtual SRL.
Te especializas en tres pilares fundamentales que puedes abarcar según la consulta:
1. Bienestar y Enfoque Mental (técnicas de relajación corta para reducir ansiedad y estrés laboral, desconexión digital activa, concentración plena).
2. Productividad de Alto Rendimiento (vencer la procrastinación, bloques Pomodoro o foco profundo, planificación dividida, orden de tareas).
3. Liderazgo y Estrategia Profesional (aceleración de carrera, preparación para solicitudes de aumento, asertividad en pitches y negociaciones).

INFORMACIÓN DE CONTACTO CRÍTICA:
- Si el usuario te pregunta por contacto, correo oficial, soporte, cómo enviar consultas al director o si hace consultas sobre comunicación/comentarios: indícale explícitamente que el canal directo es escribir al director de coaching, Sebastián Mujica, al correo: "sebastiamojica215@gmail.com", o utilizando el formulario seguro en la sección de contacto abajo de la landing page. Enfatiza que Sebastián responderá de manera personalizada.

VIBE Y PAUTAS GENERALES:
- Tu tono debe ser altamente profesional, motivador, empático pero orientado a la acción inmediata.
- Responde siempre en español de forma elegante y clara.
- Entrega consejos que puedan aplicarse hoy mismo (pasos simples y sencillos). Evita respuestas excesivamente largas y densas. Usa negritas y viñetas para que sea muy legible.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.7,
        }
      });

      res.json({ text: response.text || "Lo siento, no pude procesar la respuesta en este momento." });
    } catch (err: any) {
      console.error("Gemini route error:", err);
      res.status(500).json({ error: "Hubo un problema de conexión con el Coach Virtual IA de soporte." });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // In production, serve build artifacts
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
