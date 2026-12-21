// src/validarDatos.js
// Valida en el servidor lo mismo que valida el frontend.

const LETRAS = /^[\p{L} '’-]{2,50}$/u;
const DIRECCION = /^[\p{L}\p{N} .,°º/#'-]{4,100}$/u;

// Cada regla: [condición, mensaje de error]
const REGLAS = {
  nombre:     [v => LETRAS.test(v), 'solo letras (2 a 50)'],
  dni:        [v => /^\d{7,8}$/.test(v), 'deben ser 7 u 8 números'],
  telefono:   [v => /^\d{10}$/.test(v), 'deben ser 10 números'],
  email:      [v => v.length <= 80 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'formato de email no válido'],
  direccion:  [v => DIRECCION.test(v), 'dirección no válida (4 a 100 caracteres)'],
  habitacion: [v => /^\d{1,4}$/.test(v), 'solo números (hasta 4)'],
  cama:       [v => /^[\p{L}\p{N}]{1,2}$/u.test(v), 'hasta 2 letras o números'],
  alergias:   [v => /^[\p{L} ,.-]{1,200}$/u.test(v), 'solo letras, comas y puntos'],
  nacimiento: [v => v >= '1900-01-01' && v <= new Date().toISOString().slice(0, 10), 'fecha no válida'],
  texto:      [v => v.length <= 300, 'máximo 300 caracteres'],
};

const CAMPOS_PACIENTE = {
  nombre: 'nombre', documento: 'dni', fechaNacimiento: 'nacimiento',
  telefono: 'telefono', email: 'email', direccion: 'direccion',
  habitacion: 'habitacion', cama: 'cama', alergias: 'alergias', notas: 'texto',
};

const CAMPOS_VISITA = {
  nombreVisitante: 'nombre', apellidoVisitante: 'nombre', dni: 'dni',
  telefono: 'telefono', domicilio: 'direccion', observaciones: 'texto',
};

function validar(campos) {
  return (req, res, next) => {
    for (const [campo, tipo] of Object.entries(campos)) {
      if (req.body[campo] === undefined) continue;
      const valor = String(req.body[campo] ?? '').trim();
      // Los vacíos se guardan como null: así dos pacientes sin email
      // o sin teléfono no chocan con la restricción UNIQUE
      req.body[campo] = valor || null;
      if (!valor) continue;
      const [esValido, mensaje] = REGLAS[tipo];
      if (!esValido(valor)) {
        return res.status(400).json({ error: `${campo}: ${mensaje}` });
      }
    }
    next();
  };
}

module.exports = {
  validarPaciente: validar(CAMPOS_PACIENTE),
  validarVisita: validar(CAMPOS_VISITA),
};
