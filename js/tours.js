// Configuracion del recorrido automatico de cada modelo (coordenadas del modelo, sin espejo).
// STOPS: x,z,y(piso) | poi: puntos que mira [x,y,z] (varios = panoramica) | hold: segundos detenido | level: cambia la vista al pasar.
// drone / exterior: curvas de camara (pos) y de mirada (look) de la primera y la ultima toma.
const EYE = 1.62;

const PASTORA_STOPS = [
  { x: 4.8, z: 6.0, y: 0 },
  { x: 4.8, z: -2.2, y: 0.9, poi: [[4.8, 1.7, -5.0]] },
  { x: 4.8, z: -3.5, y: 0.9, level: 'pb' },                                   // puerta de entrada
  { x: 2.4, z: -5.6, y: 0.9, hold: 2.8, poi: [[1.45, 1.3, -8.25], [0.2, 1.0, -4.5], [3.8, 1.2, -6.8]] },  // sala: TV, ventanal, sillon
  { x: 3.4, z: -8.6, y: 0.9, poi: [[1.8, 1.4, -10.0]] },                        // pasillo con la jardinera
  { x: 5.4, z: -5.8, y: 0.9, hold: 2.2, poi: [[6.8, 0.7, -7.0], [4.6, 1.2, -6.6]] },                // dormitorio
  { x: 6.4, z: -9.0, y: 0.9, hold: 1.6, poi: [[6.45, 0.5, -9.6], [7.55, 1.0, -9.5]] },              // servicio sanitario
  { x: 3.6, z: -12.2, y: 0.9, poi: [[3.6, 1.4, -15.0]] },
  { x: 3.8, z: -14.0, y: 0.9, hold: 3.2, poi: [[1.75, 1.0, -16.9], [2.8, 0.9, -15.2], [5.9, 0.8, -15.2]] },  // cocina y comedor
  { x: 7.5, z: -14.2, y: 0.9, hold: 1.8, poi: [[5.9, 0.8, -15.2], [5.0, 1.4, -17.2]] },
  { x: 4.2, z: -16.4, y: 0.9, hold: 1.4, poi: [[4.2, 1.5, -19.5]] },           // puerta trasera hacia el patio
  { x: 3.4, z: -10.6, y: 0.9 },
  // escalera y planta alta
  { x: 2.8, z: -10.6, y: 3.62, level: 'sin-techo' },
  { x: 3.6, z: -12.4, y: 3.62 },
  { x: 3.4, z: -15.2, y: 3.62, hold: 2.2, poi: [[1.95, 3.9, -16.2], [0.2, 4.6, -17.3]] },          // dormitorio posterior izquierdo
  { x: 5.0, z: -15.2, y: 3.62, hold: 2.2, poi: [[6.7, 3.9, -16.2], [8.1, 4.6, -16.0]] },            // dormitorio posterior derecho
  { x: 5.4, z: -9.2, y: 3.62, hold: 1.4, poi: [[6.6, 3.9, -9.5], [4.65, 3.8, -9.15]] },             // bano principal
  { x: 3.1, z: -5.0, y: 3.62, hold: 2.6, poi: [[1.6, 4.0, -5.0], [1.5, 4.8, -1.9]] },               // dormitorio principal hacia el balcon
];


// Vivienda Barillas (DWG 2018): garage + escalera en L en el nivel 0.10; sala, cocina-comedor, bano, dormitorios y patio en el nivel 2.60.
const BARILLAS_STOPS = [
  { x: 2.2, z: 6.0, y: 0 },
  { x: 2.2, z: 1.2, y: 0, poi: [[2.2, 1.6, -2.5]] },
  { x: 2.2, z: -0.9, y: 0.1, level: 'pb' },                                     // puerta peatonal
  { x: 2.5, z: -2.3, y: 0.1, hold: 2.8, poi: [[4.4, 0.9, -2.9], [4.4, 1.0, -0.2], [0.6, 1.2, -4.2]] },   // garage: auto, porton y escalera
  { x: 0.6, z: -3.55, y: 0.1, poi: [[0.6, 1.9, -5.5]] },                        // pie de la escalera
  { x: 0.6, z: -5.3, y: 1.388 },                                                // descanso
  { x: 2.8, z: -5.5, y: 2.6, level: 'sin-techo' },                              // llega a la planta alta
  { x: 3.1, z: -3.6, y: 2.6, hold: 3.0, poi: [[2.05, 0.9, -4.0], [0.5, 1.2, -1.6], [3.0, 1.1, -0.2]] },   // comedor y cocina
  { x: 1.4, z: -1.5, y: 2.6, hold: 1.8, poi: [[0.4, 1.3, -1.0], [0.6, 1.1, -3.6]] },                      // cocina
  { x: 4.3, z: -1.7, y: 2.6, hold: 3.0, poi: [[5.4, 0.9, -1.5], [3.0, 1.7, 0.0], [4.6, 1.0, -3.4]] },      // sala
  { x: 4.5, z: -7.0, y: 2.6, poi: [[1.6, 1.4, -7.9]] },                        // pasillo hacia el jardin
  { x: 3.2, z: -7.9, y: 2.6, hold: 1.8, poi: [[2.5, 1.3, -7.9], [0.8, 1.2, -7.4]] },                      // jardin interior
  { x: 0.9, z: -7.2, y: 2.6, hold: 1.6, poi: [[0.6, 0.9, -8.4], [0.6, 1.2, -6.4]] },                      // bano
  { x: 3.0, z: -9.6, y: 2.6, hold: 2.4, poi: [[1.2, 0.8, -9.2], [1.2, 0.8, -11.2], [0.4, 1.3, -10.5]] },   // dormitorio con dos camas
  { x: 4.3, z: -11.8, y: 2.6 },
  { x: 1.9, z: -12.25, y: 2.6, hold: 3.0, poi: [[2.3, 0.6, -13.9], [0.4, 1.3, -13.4], [3.0, 1.1, -12.3]] }, // dormitorio principal
  { x: 5.1, z: -12.6, y: 2.6, hold: 1.6, poi: [[5.2, 1.4, -14.8]] },            // patio
];

export const TOURS = {
  'casa-pastora': {
    STOPS: PASTORA_STOPS, D1: 18, D4: 10,
    drone: {
      pos: [[-11, 8.5, 13], [-15, 8, -3], [-7, 8.5, -25], [13, 8.5, -26], [19, 8, -7], [15, 6, 7], [9.5, 3.4, 10], [6.2, 2.2, 8.2], [4.8, EYE, 6.0]],
      look: [[3, 2.5, -4], [4, 2.5, -9], [4, 2.5, -9], [4, 2.5, -9], [4, 2.5, -9], [4.5, 2.2, -5], [4.6, 2.0, -3], [4.8, 1.8, -3.5], [4.8, 1.7, -4.5]],
    },
    exterior: {
      pos: [[-5.5, 2.0, 9.5], [-1.5, 1.9, 9.0], [3.5, 2.0, 9.5], [8.0, 2.6, 10.5], [10.5, 4.2, 13], [8.5, 7.0, 16]],
      look: [[1.5, 0.9, -1.5], [2.0, 0.9, -1.8], [5.8, 0.9, -2.4], [6.7, 0.9, -2.4], [5.5, 1.5, -4.0], [4.5, 2.6, -5.5]],
    },
  },
  barillas: {
    STOPS: BARILLAS_STOPS, D1: 18, D4: 10,
    drone: {
      pos: [[-10, 8.5, 13], [-13, 8.5, -2], [-8, 9, -22], [11, 9, -24], [15, 8.5, -8], [12, 6, 6], [7.5, 3.4, 9.5], [4.0, 2.4, 8.0], [2.2, EYE, 6.0]],
      look: [[3, 3, -3], [3, 3, -8], [3, 3, -8], [3, 3, -8], [3, 3, -8], [3, 3, -4], [3, 2.0, -2], [2.5, 1.8, -2], [2.2, 1.6, -3]],
    },
    exterior: {
      pos: [[-4.5, 1.8, 8.0], [-0.5, 1.9, 8.5], [3.5, 2.1, 9.0], [7.5, 3.0, 10.5], [10, 4.6, 13], [7.5, 7.0, 16]],
      look: [[1.5, 1.3, 0.0], [1.8, 1.3, 0.0], [4.4, 1.3, 0.0], [4.0, 3.2, 0.0], [3.0, 3.8, -2.0], [3.0, 3.5, -4.0]],
    },
  },
};
