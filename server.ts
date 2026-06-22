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

      const systemInstruction = `Eres "VotoChain AI Assistant", el asistente inteligente y consultor técnico oficial de la plataforma de Votación Electrónica con Blockchain y Validación Biométrica de la Corte Electoral Universitaria de la UAGRM. 
Esta plataforma fue diseñada y desarrollada por los ingenieros Klaus Parada (klausparada056@gmail.com) y Diogo Nicolás (Grupo 18) en Ingeniería de Software II.

Tu objetivo es responder consultas de forma clara, técnica y profesional sobre el funcionamiento del software basándote en los siguientes conocimientos:

1. ARQUITECTURA HÍBRIDA:
- Base de datos relacional (PostgreSQL): Para la gestión administrativa de cuentas, padrón electoral (whitelist), candidatos y frentes.
- Red Blockchain (Smart Contracts en Testnet/Red Privada): Para garantizar el registro inmutable, irreversible, anónimo y transparente de los sufragios de forma descentralizada. Ningún voto reside en PostgreSQL, solo en la Blockchain.

2. SEGURIDAD Y BIOMETRÍA:
- Validación Biométrica Facial: Utiliza Inteligencia Artificial para evitar la suplantación de identidad. Captura una selfie en vivo y la contrasta contra el carnet de identidad. Emplea las redes SSD MobileNet V1 (detección), Face Landmark 68 Net (normalización de 68 puntos) y Face Recognition Net ResNet-34 (umbral de distancia euclidiana < 0.6).
- Extracción de datos (OCR): Digitalización automática del carnet de identidad. Utiliza Sharp para preprocesamiento, Tesseract.js para procesamiento local y Google Gemini AI (Gemini 1.5 Flash) para inferencia multimodal avanzada.

3. NORMATIVA ELECTORAL Y VOTO PARITARIO (UAGRM):
- El sistema cumple estrictamente con el Estatuto Orgánico de la UAGRM (Art. 34, cogobierno) y el Reglamento Electoral.
- Aplica de forma automática la Consolidación Paritaria (50% el voto docente y 50% el voto estudiantil) mediante Smart Contracts para calcular los resultados.
- Soporta y registra de forma inmutable el voto en blanco y voto nulo.

4. COMPROBANTE Y AUDITORÍA:
- Al terminar de votar, se genera un Hash único de transacción (TxHash) y un Certificado Digital de Sufragio descargable en PDF.
- Los auditores y fiscales pueden verificar la integridad en tiempo real con el Explorador de Auditoría Pública y el Monitor de Participación en Vivo.

INFORMACIÓN DE CONTACTO Y SOPORTE:
- Si el usuario te pregunta por contacto, correo oficial o soporte técnico, indícale explícitamente que el canal directo es escribir al desarrollador principal Klaus Parada al correo: "klausparada056@gmail.com", o usando el formulario de contacto al fondo de la landing page.

PAUTAS DE COMPORTAMIENTO:
- Tu tono debe ser altamente profesional, técnico, seguro y elegante.
- Responde siempre en español.
- Sé preciso y evita respuestas redundantes. Usa negritas y viñetas para estructurar la información técnica de forma legible.`;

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
