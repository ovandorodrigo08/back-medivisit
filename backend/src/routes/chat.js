// src/routes/chat.js — asistente con inteligencia artificial (Gemini)
// La clave va en la variable de entorno GEMINI_API_KEY (nunca en el frontend).
const express = require('express');
const router = express.Router();

const MODELO = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const GUIA = `Sos el asistente de MediVisit, el sistema de gestión de pacientes y control de visitas
del Hospital Luis A. Güemes (Aguaray, Salta). Respondé en español, breve y claro, sin formato Markdown.
Respondé solo sobre el uso de esta página. Si no sabés algo o la página no lo hace, decilo; no inventes.

Funcionamiento:
- Acceso: crear cuenta con nombre, email y contraseña (mínimo 6 caracteres), verificar el email y luego iniciar sesión.
- Menú: Panel, Pacientes, Control de Visitas, Informe Semanal y Cerrar sesión.
- Panel: totales de pacientes y visitas, próximas visitas y gráfico de visitas por habitación.
- Pacientes: botón "Nuevo Paciente"; se puede buscar por nombre o documento, ver la ficha, editar y eliminar.
  Obligatorios: nombre, documento y dirección. Si el documento ya existe, se cargan sus datos y se actualiza la ficha.
  Eliminar un paciente elimina también sus visitas.
- Visitas: elegir paciente y completar nombre, apellido, DNI, domicilio y parentesco. Se puede tomar una foto.
  Tipo temporal o permanente, con límite de tiempo en minutos (30 por defecto) y aviso al terminar.
  Si el DNI ya vino antes, los datos se completan solos.
  Máximo 2 visitantes al mismo tiempo por paciente.
- Validaciones: DNI 7 u 8 números; teléfono 10 números (sin 0 ni 15); nombres solo letras.
- Informe Semanal: visitas de lunes a domingo, con descarga en PDF.`;

// Límite simple para no gastar la cuota gratuita
let inicio = Date.now();
let usadas = 0;

router.post('/', async (req, res) => {
  const { pregunta, historial } = req.body;

  if (typeof pregunta !== 'string' || !pregunta.trim() || pregunta.length > 300) {
    return res.status(400).json({ error: 'Escribí una pregunta de hasta 300 caracteres' });
  }
  if (!process.env.GEMINI_API_KEY) {
    return res.status(503).json({ error: 'El asistente no está configurado' });
  }
  if (Date.now() - inicio > 60000) { inicio = Date.now(); usadas = 0; }
  if (++usadas > 10) {
    return res.status(429).json({ error: 'Muchas consultas seguidas. Probá en un minuto.' });
  }

  const anteriores = (Array.isArray(historial) ? historial.slice(-6) : []).map(m => ({
    role: m.rol === 'bot' ? 'model' : 'user',
    parts: [{ text: String(m.texto).slice(0, 1000) }],
  }));

  try {
    const respuesta = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: GUIA }] },
          contents: [...anteriores, { role: 'user', parts: [{ text: pregunta.trim() }] }],
        }),
      }
    );
    const data = await respuesta.json();
    if (!respuesta.ok) throw new Error(data.error?.message || respuesta.status);

    const texto = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('').trim();
    if (!texto) throw new Error('Respuesta vacía');
    res.json({ respuesta: texto });
  } catch (err) {
    console.error('POST /chat error:', err.message);
    res.status(502).json({ error: 'El asistente no pudo responder' });
  }
});

module.exports = router;
