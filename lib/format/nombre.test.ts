import { expect, it } from "vitest";
import { nombrePropio } from "./nombre";

it.each([
  ["martina lopez", "Martina Lopez"],
  ["  ángela   de la torre ", "Ángela de la Torre"],
  ["sofía y pablo", "Sofía y Pablo"],
  ["ana garcía-lópez", "Ana García-López"],
  ["Ana McDonald", "Ana McDonald"],
  ["JUAN PÉREZ", "JUAN PÉREZ"],
])("%s → %s", (a, b) => expect(nombrePropio(a)).toBe(b));
