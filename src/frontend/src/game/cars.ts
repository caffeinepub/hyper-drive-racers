import type { CarDefinition, CarType } from "./types";

export const CAR_DEFINITIONS: Record<CarType, CarDefinition> = {
  rocket: {
    type: "rocket",
    name: "Carro Foguete",
    description: "Velocidade máxima, difícil de controlar",
    coinCost: 0,
    powerName: "Turbo Foguete",
    powerDescription: "Acelera MUITO por 3 segundos",
    stats: {
      maxSpeed: 320,
      acceleration: 280,
      handling: 0.045,
      armor: 0.5,
      powerType: "turbo",
      color: "#FF4400",
      bodyColor: "#CC3300",
      accentColor: "#FF8800",
    },
  },
  tank: {
    type: "tank",
    name: "Carro Tanque",
    description: "Lento mas invencível com escudo",
    coinCost: 100,
    powerName: "Escudo Blindado",
    powerDescription: "Protege de todos os ataques por 5s",
    stats: {
      maxSpeed: 210,
      acceleration: 160,
      handling: 0.032,
      armor: 1.0,
      powerType: "shield",
      color: "#44AA44",
      bodyColor: "#226622",
      accentColor: "#88FF88",
    },
  },
  flying: {
    type: "flying",
    name: "Carro Voador",
    description: "Ágil e rápido, poder elétrico",
    coinCost: 200,
    powerName: "Raio Elétrico",
    powerDescription: "Paralisa o inimigo mais próximo por 2s",
    stats: {
      maxSpeed: 270,
      acceleration: 230,
      handling: 0.065,
      armor: 0.6,
      powerType: "lightning",
      color: "#4488FF",
      bodyColor: "#2266CC",
      accentColor: "#88CCFF",
    },
  },
  robot: {
    type: "robot",
    name: "Carro Robô",
    description: "Equilibrado, deixa armadilhas de gelo",
    coinCost: 300,
    powerName: "Gelo na Pista",
    powerDescription: "Coloca armadilha de gelo atrás do carro",
    stats: {
      maxSpeed: 250,
      acceleration: 210,
      handling: 0.055,
      armor: 0.75,
      powerType: "ice",
      color: "#AA44FF",
      bodyColor: "#7722CC",
      accentColor: "#DD88FF",
    },
  },
};

export const CAR_ORDER: CarType[] = ["rocket", "tank", "flying", "robot"];

export function getCarDef(type: CarType): CarDefinition {
  return CAR_DEFINITIONS[type];
}
