import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  LayoutDashboard, BookOpen, Brain, FileText, BarChart3, Calendar,
  Upload, Search, Plus, Trash2, Check, X, ChevronLeft, ChevronRight,
  Calculator, Atom, FlaskConical, Zap, Award, RotateCcw, AlertTriangle,
  Lightbulb, Clock, Sparkles, Loader2, Edit2, Save, Filter, TrendingUp,
  TrendingDown, PlayCircle
} from "lucide-react";

// ---------------- STATIC SUBJECT META + SEED STUDY CONTENT ----------------
const SUBJECTS = {
  maths: { key: "maths", name: "Mathematics", icon: Calculator, solid: "bg-blue-500", text: "text-blue-400", border: "border-blue-500",
    topics: ["Differential Calculus", "Integral Calculus", "Matrices", "Probability", "Coordinate Geometry", "Algebra", "Trigonometry", "Permutation & Combination"] },
  physics: { key: "physics", name: "Physics", icon: Atom, solid: "bg-purple-500", text: "text-purple-400", border: "border-purple-500",
    topics: ["Electrostatics", "Current Electricity", "Optics", "Modern Physics", "Mechanics", "Thermodynamics", "Units & Measurement"] },
  chemistry: { key: "chemistry", name: "Chemistry", icon: FlaskConical, solid: "bg-green-500", text: "text-green-400", border: "border-green-500",
    topics: ["Periodic Table", "Chemical Bonding", "Organic Basics", "Chemical Reactions", "Physical Chemistry"] },
  feee: { key: "feee", name: "FEEE", icon: Zap, solid: "bg-orange-500", text: "text-orange-400", border: "border-orange-500",
    topics: ["Basic Circuit Laws", "AC Fundamentals", "Electrical Machines", "Measuring Instruments", "Semiconductors"] },
};
const SUBJECT_LIST = Object.values(SUBJECTS);

const STUDY_CONTENT = {
  "Differential Calculus": {
    revision: "Differentiation measures instantaneous rate of change. Master limits first, then standard derivative rules (power, product, quotient, chain).",
    formulas: ["d/dx(xⁿ) = nxⁿ⁻¹", "d/dx(sin x) = cos x", "d/dx(eˣ) = eˣ", "d/dx(ln x) = 1/x", "Chain rule: dy/dx = dy/du · du/dx"],
    memory: ["LIATE rule for integration by parts (reverse-think for recognizing derivative patterns)", "sin→cos→-sin→-cos cycle for repeated differentiation"],
  },
  "Permutation & Combination": {
    revision: "Counting problems split into: arrangements (order matters → permutations) vs selections (order doesn't matter → combinations). For 'distribute N identical/extra units among k boxes with a minimum each', shift each box down by its minimum and use stars-and-bars: C(n+k-1, k-1). For 'no box empty' with distinct objects into distinct boxes, use inclusion-exclusion (surjections).",
    formulas: ["nPr = n!/(n-r)!", "nCr = n!/(r!(n-r)!)", "Stars and bars: C(n+k-1,k-1)", "Trailing zeros in n! = Σ⌊n/5^i⌋", "Onto functions A→B (|A|=n,|B|=k): Σ(-1)^i C(k,i)(k-i)^n"],
    memory: ["'At least one of each' → subtract the minimum first, then distribute the rest freely", "Trailing zeros only count factors of 5 (2s are never the bottleneck)"],
  },
  "Units & Measurement": {
    revision: "Combine percentage/relative errors by adding them according to the powers in the formula — multiply each variable's % error by its exponent (ignore the sign of the exponent) and add. For dimensional analysis, match each side of an equation power-by-power.",
    formulas: ["Z = AᵃBᵇ/Cᶜ ⟹ ΔZ/Z = a(ΔA/A) + b(ΔB/B) + c(ΔC/C)", "Significant figures: leading zeros never count; trailing zeros after a decimal point do"],
    memory: ["Errors always ADD (never subtract), even when the formula has division", "'0.0650 m' — only count digits from the first non-zero digit onward"],
  },
  "Electrostatics": {
    revision: "Electrostatics deals with charges at rest. Core ideas: Coulomb's law, electric field, potential, and Gauss's law.",
    formulas: ["F = kq₁q₂/r²", "E = F/q", "V = kq/r", "Gauss's Law: ∮E·dA = Q/ε₀"],
    memory: ["Field lines never cross — like one-way streets for charge", "Potential decreases in direction of E field — 'downhill' analogy"],
  },
  "Basic Circuit Laws": {
    revision: "KCL and KVL are the two pillars of circuit analysis — conservation of charge and energy respectively.",
    formulas: ["KCL: ΣI(in) = ΣI(out)", "KVL: ΣV(drops) = 0 around a loop", "V = IR (Ohm's Law)"],
    memory: ["KCL = traffic at a junction (cars in = cars out)", "KVL = round trip — you end up back where you started, net change = 0"],
  },
  "Periodic Table": {
    revision: "Properties repeat periodically with atomic number. Know trends: atomic size, electronegativity, ionization energy, and common oxidation states of f-block elements.",
    formulas: ["Atomic size: decreases across period, increases down group", "Electronegativity: increases across period, decreases down group"],
    memory: ["'Fr is the largest, F is the most electronegative' — opposite corners of the table", "Most lanthanides default to +3; a few (Eu, Yb, Sm) can also show +2"],
  },
};
const defaultContent = (topic) => ({
  revision: `Quick revision notes for ${topic} haven't been added yet. Use Import to pull content from your books, or add notes manually.`,
  formulas: [],
  memory: [],
});

// ---------------- STORAGE HELPERS ----------------
const KEYS = { PYQS: "jelet:pyqs", TASKS: "jelet:tasks", RESULTS: "jelet:results", PROG: "jelet:progress" };

async function loadKey(key, fallback) {
  try {
    const r = await window.storage.get(key);
    return r ? JSON.parse(r.value) : fallback;
  } catch { return fallback; }
}
async function saveKey(key, value) {
  try { await window.storage.set(key, JSON.stringify(value)); } catch (e) { console.error("save failed", key, e); }
}

// ---------------- WBJEE PYQ BANK (2021-2025) ----------------
// Curated from the official WBJEE 2021-2025 PCM question papers + answer keys.
// Note: many Mathematics options in the source PDFs are rendered as un-OCR-able
// symbol/fraction images, so the Maths set here is intentionally smaller —
// every item below has a fully legible question, options, and a verified answer.
const WBJEE_PYQS = [
  // ===== 2021 =====
  { id: "w21-m1", subject: "maths", topic: "Permutation & Combination", year: "2021",
    question: "What is the number of ways in which an examiner can assign 10 marks to 4 questions, giving not less than 2 marks to any question?",
    options: ["4", "6", "10", "16"], answer: 2,
    explanation: "Let extra marks beyond the minimum 2 be x1+x2+x3+x4 = 2, xi ≥ 0. Number of solutions = C(2+3,3) = 10.",
    attempted: false, correct: null, marked: false },
  { id: "w21-m2", subject: "maths", topic: "Permutation & Combination", year: "2021",
    question: "Five-letter words with distinct letters are formed from the word 'EQUATION' so that each word has exactly three vowels and two consonants. How many such words have all three vowels together?",
    options: ["3600", "1800", "1080", "900"], answer: 2,
    explanation: "Choose 3 of 5 vowels (10 ways) and 2 of 3 consonants (3 ways); arrange the vowel-block with the 2 consonants in 3! ways and the vowels within the block in 3! ways: 10×3×6×6 = 1080.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p1", subject: "physics", topic: "Mechanics", year: "2021",
    question: "A simple pendulum, consisting of a small ball of mass m attached to a massless string, oscillates with an amplitude such that T_max = 2T_min, where T_max and T_min are the maximum and minimum tension in the string. The maximum tension is:",
    options: ["3mg/2", "mg", "3mg/4", "3mg"], answer: 0,
    explanation: "Using energy conservation between the extreme and lowest points together with the tension equations, T_max = 2T_min leads to T_max = 3mg/2.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p2", subject: "physics", topic: "Mechanics", year: "2021",
    question: "Three blocks of mass m, 2m and 3m (left to right) are pushed across a frictionless table by a force F applied to the leftmost block. If N1 is the contact force between the first two blocks and N2 between the last two, then:",
    options: ["F > N1 > N2", "F > N2 > N1", "F > N1 = N2", "F = N1 = N2"], answer: 0,
    explanation: "Common acceleration a = F/6m. N1 pushes the remaining 5m: N1 = 5F/6. N2 pushes only 3m: N2 = F/2. So F > N1 > N2.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p3", subject: "physics", topic: "Mechanics", year: "2021",
    question: "A body of density 1.2×10³ kg/m³ is dropped from rest from a height of 1 m into a liquid of density 2.4×10³ kg/m³. Neglecting dissipative effects, the maximum depth to which the body sinks before returning to float is:",
    options: ["0.1 m", "1 m", "0.01 m", "2 m"], answer: 1,
    explanation: "The buoyant force inside the liquid is twice the body's weight, giving a net retarding deceleration equal to g — symmetric to the fall — so the body sinks to the same depth as the fall height, 1 m.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p4", subject: "physics", topic: "Mechanics", year: "2021",
    question: "A block of mass m sliding with speed v on a frictionless table collides with a stationary block of mass m fitted with a spring of constant k. The maximum compression of the spring is:",
    options: ["√(m/k)·v", "√(m/2k)·v", "√(k/m)·v", "√(k/2m)·v"], answer: 1,
    explanation: "At maximum compression both blocks move with common velocity v/2. Energy conservation: ½mv² − ½(2m)(v/2)² = ½kx², giving x = v√(m/2k).",
    attempted: false, correct: null, marked: false },
  { id: "w21-p5", subject: "physics", topic: "Mechanics", year: "2021",
    question: "Centre of mass of three particles of mass 1 kg, 2 kg and 3 kg lies at (1, 2, 3). The centre of mass of another system of particles of mass 3 kg and 2 kg lies at (−1, 3, −2). Where should a 5 kg particle be placed so that the centre of mass of the entire system lies at the centre of mass of the first system?",
    options: ["(3, 1, 8)", "(0, 0, 0)", "(1, 3, 2)", "(−1, 2, 3)"], answer: 0,
    explanation: "First system: 6 kg at (1,2,3) → moment (6,12,18). Adding the 5 kg mass to the 5 kg second system (10 kg total) must give the same moment: 5P + 5(−1,3,−2) = (10,20,30) ⟹ P = (3,1,8).",
    attempted: false, correct: null, marked: false },
  { id: "w21-p6", subject: "physics", topic: "Mechanics", year: "2021",
    question: "Two solid spheres S1 and S2 of the same density fall from rest under gravity through a viscous medium and reach terminal velocities v1 and v2. If the ratio of their masses m1/m2 = 8, then v1/v2 equals:",
    options: ["2", "4", "1/2", "1/4"], answer: 1,
    explanation: "Same density ⟹ m ∝ r³, so r1/r2 = 2. Terminal velocity ∝ r², so v1/v2 = (r1/r2)² = 4.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p7", subject: "physics", topic: "Thermodynamics", year: "2021",
    question: "300 g of water at 25°C is added to 100 g of ice at 0°C. The final temperature of the mixture is:",
    options: ["12.5°C", "0°C", "25°C", "50°C"], answer: 1,
    explanation: "Heat released by the water cooling to 0°C (300×25 = 7500 cal) is less than the heat needed to melt all the ice (100×80 = 8000 cal), so not all ice melts and the mixture stays at 0°C.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p8", subject: "physics", topic: "Current Electricity", year: "2021",
    question: "A carbon resistor shows the colour code Red–Yellow–Orange with no fourth band. Its resistance is:",
    options: ["24 MΩ ± 20%", "14 kΩ ± 5%", "24 kΩ ± 20%", "34 kΩ ± 10%"], answer: 2,
    explanation: "Red = 2, Yellow = 4 → 24; Orange multiplier = 10³; no fourth band means tolerance ±20%. So R = 24 kΩ ± 20%.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p9", subject: "physics", topic: "Optics", year: "2021",
    question: "In Young's double-slit experiment, light of wavelength λ forms fringes on a screen 1.2 m away. The separation between the 3rd order maximum and 3rd order minimum is 0.18 cm, and the slits are 0.02 cm apart. The value of λ is:",
    options: ["1200 nm", "450 nm", "600 nm", "300 nm"], answer: 2,
    explanation: "The gap between the 3rd maximum (3λD/d) and 3rd minimum (2.5λD/d) is 0.5λD/d = 0.18 cm. Solving with D = 1.2 m, d = 0.02 cm gives λ = 600 nm.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p10", subject: "physics", topic: "Modern Physics", year: "2021",
    question: "A 12.5 eV electron beam bombards ground-state hydrogen gas. Up to which energy level will the hydrogen atoms be excited?",
    options: ["n = 2", "n = 3", "n = 4", "n = 1"], answer: 1,
    explanation: "Energy for n=1→3 is 13.6(1−1/9) ≈ 12.09 eV, which fits within 12.5 eV; n=1→4 needs 12.75 eV, which doesn't. So atoms are excited up to n = 3.",
    attempted: false, correct: null, marked: false },
  { id: "w21-p11", subject: "physics", topic: "Current Electricity", year: "2021",
    question: "In a circuit with a 9 V source, a diode, a 1 kΩ resistor, and a 10 V battery connected so as to reverse-bias the diode, the current through the diode is:",
    options: ["0 mA", "1 mA", "19 mA", "9 mA"], answer: 0,
    explanation: "The net effect of the two sources reverse-biases the diode, so it doesn't conduct and the current through it is 0 mA.",
    attempted: false, correct: null, marked: false },
  { id: "w21-c1", subject: "chemistry", topic: "Physical Chemistry", year: "2021",
    question: "For a spontaneous reaction at all temperatures, which of the following is correct?",
    options: ["Both ΔH and ΔS are positive", "ΔH is positive and ΔS is negative", "ΔH is negative and ΔS is positive", "Both ΔH and ΔS are negative"], answer: 2,
    explanation: "ΔG = ΔH − TΔS must stay negative at every temperature, which is guaranteed only when ΔH < 0 and ΔS > 0.",
    attempted: false, correct: null, marked: false },
  { id: "w21-c2", subject: "chemistry", topic: "Physical Chemistry", year: "2021",
    question: "Solubility products (Ksp) of salts of type MX, MX2 and M3X at temperature T are 4.0×10⁻⁸, 3.2×10⁻¹⁴ and 2.7×10⁻¹⁵ respectively. The solubilities of the salts at this temperature are in the order:",
    options: ["MX > MX2 > M3X", "M3X > MX2 > MX", "MX2 > M3X > MX", "MX > M3X > MX2"], answer: 3,
    explanation: "s = √Ksp for MX (2×10⁻⁴), s = (Ksp/4)^⅓ for MX2 (2×10⁻⁵), and s = (Ksp/27)^¼ for M3X (1×10⁻⁴) — so MX > M3X > MX2.",
    attempted: false, correct: null, marked: false },
  { id: "w21-c3", subject: "chemistry", topic: "Physical Chemistry", year: "2021",
    question: "2.5 mL of 0.4 M weak monoacidic base (Kb = 1×10⁻¹² at 25°C) is titrated with (2/15) M HCl in water at 25°C. The concentration of H⁺ at the equivalence point is (Kw = 1×10⁻¹⁴):",
    options: ["3.7×10⁻¹³ M", "3.2×10⁻⁷ M", "3.2×10⁻² M", "2.7×10⁻² M"], answer: 2,
    explanation: "At the equivalence point only the conjugate acid of a very weak base remains, which is strongly hydrolysed, giving [H⁺] ≈ 3.2×10⁻² M.",
    attempted: false, correct: null, marked: false },
  { id: "w21-c4", subject: "chemistry", topic: "Physical Chemistry", year: "2021",
    question: "Which one of the following 0.1 M solutions will have the highest conductivity?",
    options: ["CH3COOH", "NaCl", "KNO3", "HCl"], answer: 3,
    explanation: "HCl is a strong acid that fully ionises, and H⁺ has an exceptionally high ionic mobility, giving HCl the highest molar conductivity among these.",
    attempted: false, correct: null, marked: false },
  { id: "w21-c5", subject: "chemistry", topic: "Chemical Bonding", year: "2021",
    question: "Cyclo[18]carbon is an allotrope of carbon with molecular formula C18 — a ring of 18 carbon atoms connected by alternating single and triple bonds. The total number of triple bonds present is:",
    options: ["9", "10", "12", "6"], answer: 0,
    explanation: "Alternating single and triple bonds around an 18-membered ring give 9 single bonds and 9 triple bonds.",
    attempted: false, correct: null, marked: false },
  { id: "w21-c6", subject: "chemistry", topic: "Organic Basics", year: "2021",
    question: "The correct order of boiling points of n-pentane, isopentane, butanone and 1-butanol is:",
    options: ["n-pentane < isopentane < butanone < 1-butanol", "isopentane < n-pentane < butanone < 1-butanol", "butanone < n-pentane < isopentane < 1-butanol", "1-butanol < butanone < n-pentane < isopentane"], answer: 1,
    explanation: "Among the alkanes, the more branched isopentane boils lower than n-pentane; the polar ketone butanone boils higher than both, and the hydrogen-bonded alcohol 1-butanol boils highest.",
    attempted: false, correct: null, marked: false },
  { id: "w21-c7", subject: "chemistry", topic: "Physical Chemistry", year: "2021",
    question: "An element crystallises in a body-centred cubic lattice with edge length 200 pm and density 5.0 g/cm³. The number of atoms in 100 g of this element is:",
    options: ["2.5×10²³", "2.5×10²⁴", "5.0×10²³", "5.0×10²⁴"], answer: 3,
    explanation: "Volume of 100 g = 100/5.0 = 20 cm³. Each BCC unit cell (volume (200 pm)³) holds 2 atoms; dividing total volume by cell volume and multiplying by 2 gives ≈ 5.0×10²⁴ atoms.",
    attempted: false, correct: null, marked: false },

  // ===== 2022 =====
  { id: "w22-m1", subject: "maths", topic: "Permutation & Combination", year: "2022",
    question: "The number of zeros at the end of 100! is:",
    options: ["21", "22", "23", "24"], answer: 3,
    explanation: "Number of trailing zeros = ⌊100/5⌋ + ⌊100/25⌋ = 20 + 4 = 24.",
    attempted: false, correct: null, marked: false },
  { id: "w22-p1", subject: "physics", topic: "Units & Measurement", year: "2022",
    question: "The percentage errors in the measurements of A, B, C and D are respectively 4%, 2%, 3% and 1%. The relative error in Z = A⁴B^(1/3)/(CD^(3/2)) is:",
    options: ["127/2 %", "127/5 %", "127/6 %", "127/7 %"], answer: 2,
    explanation: "Relative error = 4(4%) + (1/3)(2%) + 1(3%) + (3/2)(1%) = 16 + 0.667 + 3 + 1.5 = 21.17% = 127/6 %.",
    attempted: false, correct: null, marked: false },
  { id: "w22-p2", subject: "physics", topic: "Mechanics", year: "2022",
    question: "A golf ball of mass 50 g, placed on a tee, is struck by a golf club so that it leaves the tee with speed 100 m/s. If the time of contact is 0.02 s and the force decreases linearly to zero over this time, the force at the beginning of contact is:",
    options: ["100 N", "200 N", "250 N", "500 N"], answer: 3,
    explanation: "Impulse = average force × time = (F0/2)×0.02 must equal mΔv = 0.05×100 = 5 kg·m/s, giving F0 = 500 N.",
    attempted: false, correct: null, marked: false },
  { id: "w22-p3", subject: "physics", topic: "Mechanics", year: "2022",
    question: "27 identical drops of mercury coalesce to form a bigger drop. What is the relative change in surface energy?",
    options: ["3/2", "2/3", "−2/3", "8"], answer: 2,
    explanation: "Since R = n^(1/3)r = 3r, the ratio of initial to final surface area is n^(1/3) = 3, so surface energy drops to 1/3 of its initial value — a relative change of −2/3.",
    attempted: false, correct: null, marked: false },
  { id: "w22-p4", subject: "physics", topic: "Mechanics", year: "2022",
    question: "A particle undergoes two simple harmonic motions of equal amplitude and frequency in the same direction. If the resultant amplitude equals the amplitude of each individual motion, the phase difference between them is:",
    options: ["π/3", "2π/3", "π", "π/2"], answer: 1,
    explanation: "Resultant amplitude A_r = 2A cos(δ/2). Setting A_r = A gives cos(δ/2) = 1/2, so δ = 2π/3.",
    attempted: false, correct: null, marked: false },
  { id: "w22-p5", subject: "physics", topic: "Optics", year: "2022",
    question: "The human eye has an angular resolution of about 5.8×10⁻⁴ rad and a typical photo printer prints at 300 dpi (1 inch = 2.54 cm). At what minimum distance should a printed page be held so that individual dots are not seen?",
    options: ["20.32 cm", "29.50 cm", "14.59 cm", "6.85 cm"], answer: 2,
    explanation: "Dot spacing = 2.54/300 cm ≈ 8.47×10⁻³ cm. Distance = dot spacing/θ ≈ 0.00847/5.8×10⁻⁴ ≈ 14.6 cm.",
    attempted: false, correct: null, marked: false },
  { id: "w22-p6", subject: "physics", topic: "Modern Physics", year: "2022",
    question: "If the kinetic energies of an electron, an alpha particle and a proton having the same de Broglie wavelength are ε1, ε2 and ε3 respectively, then:",
    options: ["ε1 > ε3 > ε2", "ε1 = ε2 = ε3", "ε1 < ε3 < ε2", "ε1 > ε2 > ε3"], answer: 0,
    explanation: "For the same wavelength λ, KE = h²/(2mλ²), so a smaller mass gives a larger KE. Since m(electron) < m(proton) < m(alpha), ε1 > ε3 > ε2.",
    attempted: false, correct: null, marked: false },
  { id: "w22-c1", subject: "chemistry", topic: "Physical Chemistry", year: "2022",
    question: "Benzene burns as C6H6(l) + 15/2 O2(g) → 6CO2(g) + 3H2O(l). What volume of oxygen (at STP) is needed for complete combustion of 39 g of liquid benzene?",
    options: ["11.2 litre", "22.4 litre", "84 litre", "168 litre"], answer: 2,
    explanation: "39 g benzene = 0.5 mol, needing 0.5×15/2 = 3.75 mol O2, which occupies 3.75×22.4 = 84 litre at STP.",
    attempted: false, correct: null, marked: false },
  { id: "w22-c2", subject: "chemistry", topic: "Physical Chemistry", year: "2022",
    question: "1 mL of water has 25 drops. Let N0 be Avogadro's number. The number of molecules present in 1 drop of water (density 1 g/mL) is:",
    options: ["(0.02/9) N0", "(18/25) N0", "(25/18) N0", "(0.04/25) N0"], answer: 0,
    explanation: "1 drop = 1/25 mL = 1/25 g of water = (1/25)/18 mol = 0.02/9 mol, so molecules = (0.02/9) N0.",
    attempted: false, correct: null, marked: false },
  { id: "w22-c3", subject: "chemistry", topic: "Physical Chemistry", year: "2022",
    question: "How much solid oxalic acid (molecular weight 126) must be weighed to prepare exactly 100 mL of 0.1 N oxalic acid solution in water?",
    options: ["1.26 g", "0.126 g", "0.63 g", "0.063 g"], answer: 2,
    explanation: "Equivalent weight of oxalic acid (diprotic) = 126/2 = 63. Mass = normality × equiv. weight × volume(L) = 0.1×63×0.1 = 0.63 g.",
    attempted: false, correct: null, marked: false },
  { id: "w22-c4", subject: "chemistry", topic: "Periodic Table", year: "2022",
    question: "Which of the following hydrogen isotopes is radioactive?",
    options: ["Hydrogen (¹H)", "Deuterium (²H)", "Tritium (³H)", "None of these"], answer: 2,
    explanation: "Tritium (³H) has an unstable nucleus and undergoes beta decay, unlike the stable isotopes protium and deuterium.",
    attempted: false, correct: null, marked: false },
  { id: "w22-c5", subject: "chemistry", topic: "Physical Chemistry", year: "2022",
    question: "The number of atoms present in a body-centred cubic and a face-centred cubic unit cell respectively are:",
    options: ["2 and 4", "4 and 3", "1 and 2", "4 and 6"], answer: 0,
    explanation: "A BCC cell has 1 (corner contributions) + 1 (body centre) = 2 atoms; an FCC cell has 1 (corners) + 3 (face centres) = 4 atoms.",
    attempted: false, correct: null, marked: false },

  // ===== 2023 =====
  { id: "w23-p1", subject: "physics", topic: "Units & Measurement", year: "2023",
    question: "In an experiment, the length of an object is measured to be 6.50 cm. This value is written as 0.0650 m. The number of significant figures in 0.0650 m is:",
    options: ["3", "4", "2", "5"], answer: 0,
    explanation: "Leading zeros are never significant; only 6, 5 and the trailing measured zero count, giving 3 significant figures.",
    attempted: false, correct: null, marked: false },
  { id: "w23-p2", subject: "physics", topic: "Mechanics", year: "2023",
    question: "A uniform rope of length 4 m and mass 0.4 kg lies on a frictionless table with 0.6 m hanging over the edge. The work done to pull the hanging part back onto the table is (g = 10 m/s²):",
    options: ["0.36 J", "0.24 J", "0.12 J", "0.18 J"], answer: 3,
    explanation: "Mass of hanging part = (0.6/4)×0.4 = 0.06 kg, with its centre of mass 0.3 m below the table edge. Work = mgh = 0.06×10×0.3 = 0.18 J.",
    attempted: false, correct: null, marked: false },
  { id: "w23-p3", subject: "physics", topic: "Mechanics", year: "2023",
    question: "An earth's satellite near the surface of the earth takes about 90 minutes per revolution. A satellite orbiting near the moon's surface also takes about 90 minutes per revolution. Then:",
    options: ["ρ_moon < ρ_earth", "ρ_moon > ρ_earth", "ρ_moon = ρ_earth", "No conclusion can be made about the densities"], answer: 2,
    explanation: "For a satellite skimming a body's surface, the orbital period depends only on the body's average density (T ∝ 1/√ρ). Equal periods imply equal average densities.",
    attempted: false, correct: null, marked: false },
  { id: "w23-p4", subject: "physics", topic: "Electrostatics", year: "2023",
    question: "An electric dipole of dipole moment p is placed at the origin along the z-axis. The work required to move a charge q from the point (a,0,0) to the point (0,0,a) is:",
    options: ["pq/(4πε0a)", "0", "−pq/(4πε0a²)", "pq/(4πε0a²)"], answer: 3,
    explanation: "(a,0,0) lies on the equatorial line (V=0); (0,0,a) lies on the axial line at V = p/(4πε0a²). Work = q(V_final − V_initial) = pq/(4πε0a²).",
    attempted: false, correct: null, marked: false },
  { id: "w23-p5", subject: "physics", topic: "Current Electricity", year: "2023",
    question: "In a circuit, a voltmeter reads 8 V across a network containing a 160 Ω resistor in series with a 20 Ω resistor, driven by a 10 V source. The resistance of the voltmeter is:",
    options: ["20 Ω", "320 Ω", "160 Ω", "1.44 kΩ"], answer: 1,
    explanation: "The non-ideal voltmeter draws extra current through the branch it is connected across; solving the loop equations for an 8 V reading (instead of the ideal value) gives a voltmeter resistance of 320 Ω.",
    attempted: false, correct: null, marked: false },
  { id: "w23-p6", subject: "physics", topic: "Modern Physics", year: "2023",
    question: "If the potential energy of a hydrogen atom in the first excited state (n=2) is taken as zero, then the total energy of the n=∞ state is:",
    options: ["3.4 eV", "6.8 eV", "0", "∞"], answer: 1,
    explanation: "Normally E2 = −3.4 eV with PE2 = −6.8 eV. Shifting the reference so PE2 = 0 adds +6.8 eV to every energy; since E∞ was originally 0, the new total energy at n=∞ becomes 6.8 eV.",
    attempted: false, correct: null, marked: false },
  { id: "w23-c1", subject: "chemistry", topic: "Physical Chemistry", year: "2023",
    question: "63 g of a compound (molecular weight 126) is dissolved in 500 g distilled water. The density of the resultant solution is 1.126 g/mL. The molarity of the solution is:",
    options: ["1.25 M", "1.0 M", "0.75 M", "1.1 M"], answer: 1,
    explanation: "Moles of solute = 63/126 = 0.5. Total solution mass = 563 g, volume = 563/1.126 ≈ 500 mL = 0.5 L. Molarity = 0.5/0.5 = 1.0 M.",
    attempted: false, correct: null, marked: false },
  { id: "w23-c2", subject: "chemistry", topic: "Physical Chemistry", year: "2023",
    question: "In the reaction 2Cr(OH)3 + 4OH⁻ + KIO3 → 2CrO4²⁻ + 5H2O + KI, the equivalent weight of KIO3 (M = molecular mass) is:",
    options: ["M", "M/2", "M/6", "M/8"], answer: 2,
    explanation: "Iodine goes from +5 in IO3⁻ to −1 in I⁻, a 6-electron change, so the equivalent weight of KIO3 is M/6.",
    attempted: false, correct: null, marked: false },
  { id: "w23-c3", subject: "chemistry", topic: "Physical Chemistry", year: "2023",
    question: "What is the edge length of the unit cell of a body-centred cubic crystal of an element whose atomic radius is 75 pm?",
    options: ["170 pm", "175 pm", "178 pm", "173.2 pm"], answer: 3,
    explanation: "For a BCC lattice, 4r = √3·a, so a = 4×75/√3 ≈ 173.2 pm.",
    attempted: false, correct: null, marked: false },
  { id: "w23-c4", subject: "chemistry", topic: "Physical Chemistry", year: "2023",
    question: "A solution containing 4 g of a polymer in 4.0 litre solution at 27°C shows an osmotic pressure of 3.0×10⁻⁴ atm. The molar mass of the polymer (g/mol) is:",
    options: ["820000", "82000", "8200", "820"], answer: 1,
    explanation: "π = (n/V)RT ⟹ M = (mass×R×T)/(π×V) = (4×0.0821×300)/(3.0×10⁻⁴×4) ≈ 82000 g/mol.",
    attempted: false, correct: null, marked: false },

  // ===== 2024 =====
  { id: "w24-p1", subject: "physics", topic: "Units & Measurement", year: "2024",
    question: "If the energy E = G^p h^q c^r, where G is the universal gravitational constant, h is Planck's constant and c is the velocity of light, then the values of p, q and r are respectively:",
    options: ["−1/2, 1/2, 5/2", "1/2, −1/2, −5/2", "−1/2, 1/2, 3/2", "1/2, −1/2, −3/2"], answer: 0,
    explanation: "Matching the dimensions of G, h and c to energy [ML²T⁻²] by solving the simultaneous dimensional equations gives p = −1/2, q = 1/2, r = 5/2.",
    attempted: false, correct: null, marked: false },
  { id: "w24-p2", subject: "physics", topic: "Units & Measurement", year: "2024",
    question: "The power P radiated from an accelerated charged particle is given by P ∝ (qa)^m/c^n, where q is the charge, a is the acceleration and c is the speed of light. From dimensional analysis, the values of m and n respectively are:",
    options: ["m=2, n=2", "m=2, n=3", "m=3, n=2", "m=0, n=1"], answer: 1,
    explanation: "Matching dimensions of charge, acceleration and speed of light to power requires m=2 and n=3 (consistent with the Larmor formula P ∝ q²a²/c³).",
    attempted: false, correct: null, marked: false },
  { id: "w24-p3", subject: "physics", topic: "Modern Physics", year: "2024",
    question: "Which of the following statements about nuclear binding energy are true? (i) The mass-energy of a nucleus is larger than the total mass-energy of its individual nucleons. (ii) Separating a nucleus into nucleons requires transferring energy equal to the binding energy. (iii) Binding energy measures how strongly nucleons are held together. (iv) Nuclear fission is related to acquiring higher binding energy per nucleon.",
    options: ["Statements (i), (ii) and (iii) are true", "Statements (ii), (iii) and (iv) are true", "Statements (ii) and (iii) are true", "All four statements are true"], answer: 1,
    explanation: "Statement (i) is false — a nucleus has LESS mass-energy than its separated nucleons (this mass defect is the source of binding energy); (ii), (iii) and (iv) correctly describe binding energy and fission.",
    attempted: false, correct: null, marked: false },
  { id: "w24-p4", subject: "physics", topic: "Current Electricity", year: "2024",
    question: "A 2 V cell is connected across points A and B of a circuit containing two diodes and resistors of 10 Ω and 20 Ω. Assuming each diode has zero resistance when forward-biased and infinite resistance when reverse-biased, the current supplied by the cell is:",
    options: ["0.5 A", "0.2 A", "0.1 A", "0.25 A"], answer: 1,
    explanation: "Only the forward-biased diode's branch conducts; analysing that single conducting path against the cell's 2 V gives a current of 0.2 A.",
    attempted: false, correct: null, marked: false },
  { id: "w24-c1", subject: "chemistry", topic: "Physical Chemistry", year: "2024",
    question: "What is the pH of a 10⁻⁸ M HCl solution?",
    options: ["8", "Greater than 7, less than 8", "Greater than 8", "Greater than 6, less than 7"], answer: 3,
    explanation: "At such low concentration, H⁺ from water's self-ionisation can't be ignored. Solving [H⁺]² − 10⁻⁸[H⁺] − 10⁻¹⁴ = 0 gives [H⁺] just above 10⁻⁷ M, so pH is just under 7 — between 6 and 7.",
    attempted: false, correct: null, marked: false },
  { id: "w24-c2", subject: "chemistry", topic: "Physical Chemistry", year: "2024",
    question: "At 25°C, the ionic product of water is 10⁻¹⁴. The standard free energy change for the self-ionisation of water (in kcal/mol) is close to:",
    options: ["20.5", "14.0", "19.1", "25.3"], answer: 2,
    explanation: "ΔG° = −2.303 RT log Kw = 2.303×0.001987×298×14 ≈ 19.1 kcal/mol.",
    attempted: false, correct: null, marked: false },
  { id: "w24-c3", subject: "chemistry", topic: "Physical Chemistry", year: "2024",
    question: "For a first-order reaction with rate constant k, the slope of the plot of log(reactant concentration) against time is:",
    options: ["k/2.303", "k", "−k/2.303", "−k"], answer: 2,
    explanation: "Integrated first-order rate law: log[A] = log[A]0 − (k/2.303)t, so the slope is −k/2.303.",
    attempted: false, correct: null, marked: false },
  { id: "w24-c4", subject: "chemistry", topic: "Chemical Bonding", year: "2024",
    question: "How many P–O–P linkages are there in P4O10?",
    options: ["Six", "Four", "Five", "One"], answer: 0,
    explanation: "P4O10 is a cage of four PO4 tetrahedra joined by six bridging oxygen atoms, giving six P–O–P linkages, plus four terminal P=O bonds.",
    attempted: false, correct: null, marked: false },

  // ===== 2025 =====
  { id: "w25-p1", subject: "physics", topic: "Units & Measurement", year: "2025",
    question: "The resistance R = V/I where V = (25 ± 0.4) volt and I = (200 ± 3) ampere. The percentage error in R is:",
    options: ["1.5%", "1.6%", "3.1%", "0.1%"], answer: 2,
    explanation: "Percentage error in R = (ΔV/V + ΔI/I)×100 = (0.4/25 + 3/200)×100 = 1.6% + 1.5% = 3.1%.",
    attempted: false, correct: null, marked: false },
  { id: "w25-p2", subject: "physics", topic: "Mechanics", year: "2025",
    question: "A ball falls from a height h onto a fixed horizontal floor. The coefficient of restitution for the collision is e. Neglecting air resistance, the total distance covered by the ball before it comes to rest is:",
    options: ["[(1−e²)/(1+e²)]·h", "[(1+e²)/(1−e²)]·h", "[(1−2e²)/(1+e²)]·h", "[(1+2e²)/(1−2e²)]·h"], answer: 1,
    explanation: "Each bounce rises to e² times the previous height. Summing the infinite geometric series of rise-and-fall distances gives total distance = h(1+e²)/(1−e²).",
    attempted: false, correct: null, marked: false },
  { id: "w25-p3", subject: "physics", topic: "Mechanics", year: "2025",
    question: "A simple pendulum of string length 4.0 m is taken to a place where its distance from the earth's surface equals the radius of the earth. Taking g = π² m/s² at the surface, the time period of small oscillations is:",
    options: ["4 s", "6 s", "8 s", "2 s"], answer: 2,
    explanation: "At a height R above the surface (distance 2R from the centre), g' = g/4. T = 2π√(L/g') = 2π√(4L/g) = 8 s.",
    attempted: false, correct: null, marked: false },
  { id: "w25-p4", subject: "physics", topic: "Current Electricity", year: "2025",
    question: "For a domestic AC supply of 220 V (rms) at 50 cycles per second, the potential difference at the terminals of a two-pin electric outlet is given by:",
    options: ["V(t) = 220√2 cos(100πt)", "V(t) = 220 sin(50t)", "V(t) = 220 cos(100πt)", "V(t) = 220√2 cos(50t)"], answer: 0,
    explanation: "Peak voltage = rms × √2 = 220√2 V; angular frequency = 2π×50 = 100π rad/s, giving V(t) = 220√2 cos(100πt).",
    attempted: false, correct: null, marked: false },
  { id: "w25-p5", subject: "physics", topic: "Optics", year: "2025",
    question: "A graph of deviation δ versus angle of incidence i for a light ray striking a prism shows a minimum deviation of 30°, between incidence angles of 15° and 60°. The prism angle is:",
    options: ["30°", "45°", "60°", "75°"], answer: 1,
    explanation: "Using the geometric relation between the minimum-deviation angle and the symmetric incidence/emergence angles shown on the graph, the prism angle works out to 45°.",
    attempted: false, correct: null, marked: false },
  { id: "w25-p6", subject: "physics", topic: "Modern Physics", year: "2025",
    question: "An electron in a hydrogen atom jumps from the second Bohr orbit to the ground state, and the energy difference is radiated as a photon. This photon strikes a material with work function 4.2 eV. The stopping potential is (energy in n-th orbit = −13.6/n² eV):",
    options: ["2 V", "4 V", "6 V", "8 V"], answer: 2,
    explanation: "Energy released = 13.6(1 − 1/4) = 10.2 eV. Max KE of photoelectrons = 10.2 − 4.2 = 6.0 eV, so the stopping potential is 6 V.",
    attempted: false, correct: null, marked: false },
  { id: "w25-c1", subject: "chemistry", topic: "Physical Chemistry", year: "2025",
    question: "Adiabatic free expansion of an ideal gas must be:",
    options: ["Isobaric", "Isochoric", "Isothermal", "Isoentropic"], answer: 2,
    explanation: "In free (Joule) expansion no work is done and no heat is exchanged, so ΔU = 0; for an ideal gas this means temperature is unchanged — the process is isothermal (entropy actually increases, since it's irreversible, ruling out 'isoentropic').",
    attempted: false, correct: null, marked: false },
  { id: "w25-c2", subject: "chemistry", topic: "Chemical Reactions", year: "2025",
    question: "What is the four-electron reduced form of O2?",
    options: ["Superoxide", "Peroxide", "Oxide", "Ozone"], answer: 2,
    explanation: "O2 + 4e⁻ → 2O²⁻; the oxide ion (O²⁻) is the fully four-electron-reduced form of molecular oxygen.",
    attempted: false, correct: null, marked: false },
  { id: "w25-c3", subject: "chemistry", topic: "Physical Chemistry", year: "2025",
    question: "An egg takes 4.0 minutes to boil at sea level (boiling point T1 K) and 8.0 minutes on a mountain top (boiling point T2 K). The activation energy for the cooking reaction is:",
    options: ["0.693(T1−T2)/(T1T2)", "0.693(T2−T1)/(T1T2)", "0.693R·T1T2/(T2−T1)", "0.693R·T1T2/(T1−T2)"], answer: 3,
    explanation: "Doubling the cooking time means the rate constant halves, so ln2 = (Ea/R)(1/T2 − 1/T1). Solving gives Ea = 0.693R·T1T2/(T1−T2).",
    attempted: false, correct: null, marked: false },
  { id: "w25-c4", subject: "chemistry", topic: "Physical Chemistry", year: "2025",
    question: "For a chemical reaction, the half-life is 10 minutes. Starting with 100 moles of reactant, how much will be left after 20 minutes if the reaction is (i) zero order, (ii) first order, and (iii) second order?",
    options: ["0, 25, 33.33", "25, 0, 33.33", "33.33, 25, 0", "25, 33.33, 0"], answer: 0,
    explanation: "Zero order: a constant amount is consumed each half-life, so after two half-lives all 100 moles are gone. First order: after 2 half-lives, 100×(1/2)² = 25 left. Second order's half-life lengthens as concentration falls, so after 20 minutes about 33.33 moles remain.",
    attempted: false, correct: null, marked: false },
  { id: "w25-c5", subject: "chemistry", topic: "Periodic Table", year: "2025",
    question: "The common stable oxidation states of europium (Eu) and gadolinium (Gd) are respectively:",
    options: ["+3 and +3", "+3 and +2", "+2 and +3", "+2 and +2"], answer: 0,
    explanation: "Both Eu and Gd, like most lanthanides, are predominantly stable in the +3 oxidation state (Eu can also show a less common +2 state, but its principal stable state, like Gd's, is +3).",
    attempted: false, correct: null, marked: false },
];

// ---------------- SMALL UI HELPERS ----------------
function ProgressBar({ pct, color = "bg-indigo-500" }) {
  return <div className="w-full h-2 bg-slate-700/60 rounded-full overflow-hidden"><div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${Math.min(100, pct)}%` }} /></div>;
}
function NavItem({ icon: Icon, label, active, onClick }) {
  return (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active ? "bg-indigo-600/20 text-indigo-300" : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"}`}>
      <Icon size={18} /><span className="flex-1 text-left">{label}</span>
    </button>
  );
}
function StatCard({ label, value, sub, color }) {
  return (
    <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
      <div className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">{label}</div>
      <div className={`text-2xl font-bold mt-1 ${color || ""}`}>{value}</div>
      {sub && <div className="text-[11px] text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

// ---------------- PDF.JS LOADER ----------------
let pdfjsPromise = null;
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfjsPromise) return pdfjsPromise;
  pdfjsPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      resolve(window.pdfjsLib);
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
  return pdfjsPromise;
}
async function extractPdfText(file) {
  const pdfjsLib = await loadPdfJs();
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  let text = "";
  const maxPages = Math.min(pdf.numPages, 15);
  for (let i = 1; i <= maxPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it) => it.str).join(" ") + "\n";
  }
  return text;
}

// ---------------- AI CLASSIFY CALL ----------------
async function classifyWithAI(rawText) {
  const sys = `You extract multiple-choice questions from messy exam-prep text and classify each one.
Return ONLY a raw JSON array, no markdown fences, no commentary. Each item must have exactly these fields:
{"subject":"maths|physics|chemistry|feee","topic":"short topic name","year":"4-digit year or Unknown","question":"...","options":["a","b","c","d"],"answer":0,"explanation":"short 1-2 line explanation"}
If you cannot find 4 options, still do your best with however many are present, padding with plausible distractors only if necessary.
Extract at most 6 questions — pick the clearest, most complete ones if there are more. If no valid MCQs are found, return [].`;

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system: sys,
      messages: [{ role: "user", content: rawText.slice(0, 6000) }],
    }),
  });
  const data = await res.json();
  const textBlock = (data.content || []).find((c) => c.type === "text");
  if (!textBlock) throw new Error("No response from classifier");
  const cleaned = textBlock.text.replace(/```json|```/g, "").trim();
  return JSON.parse(cleaned);
}

// ================= MAIN APP =================
export default function App() {
  const [view, setView] = useState("dashboard");
  const [loading, setLoading] = useState(true);
  const [pyqs, setPyqs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [results, setResults] = useState([]);
  const [activeSubject, setActiveSubject] = useState(null);
  const [activeTopic, setActiveTopic] = useState(null);

  useEffect(() => {
    (async () => {
      const [p, t, r] = await Promise.all([
        loadKey(KEYS.PYQS, WBJEE_PYQS),
        loadKey(KEYS.TASKS, []),
        loadKey(KEYS.RESULTS, []),
      ]);
      setPyqs(p); setTasks(t); setResults(r);
      setLoading(false);
    })();
  }, []);

  const updatePyqs = useCallback((next) => { setPyqs(next); saveKey(KEYS.PYQS, next); }, []);
  const updateTasks = useCallback((next) => { setTasks(next); saveKey(KEYS.TASKS, next); }, []);
  const updateResults = useCallback((next) => { setResults(next); saveKey(KEYS.RESULTS, next); }, []);

  const stats = useMemo(() => {
    const bySubject = {};
    SUBJECT_LIST.forEach((s) => (bySubject[s.key] = { attempted: 0, correct: 0 }));
    pyqs.forEach((q) => {
      if (q.attempted) {
        bySubject[q.subject].attempted++;
        if (q.correct) bySubject[q.subject].correct++;
      }
    });
    const totalAttempted = pyqs.filter((q) => q.attempted).length;
    const totalCorrect = pyqs.filter((q) => q.correct).length;
    return { bySubject, totalAttempted, totalCorrect, avgAcc: totalAttempted ? Math.round((totalCorrect / totalAttempted) * 100) : null };
  }, [pyqs]);

  const goTopic = (subject, topic) => { setActiveSubject(subject); setActiveTopic(topic); setView("topic"); };

  if (loading) {
    return <div className="h-full min-h-[500px] flex items-center justify-center bg-slate-950 rounded-xl text-slate-400 gap-2"><Loader2 className="animate-spin" size={18} /> Loading your data...</div>;
  }

  return (
    <div className="flex h-full min-h-[700px] bg-slate-950 text-slate-200 rounded-xl overflow-hidden border border-slate-800">
      <aside className="w-60 bg-slate-900/80 border-r border-slate-800 flex flex-col p-4 gap-1 shrink-0">
        <div className="flex items-center gap-2 px-2 pb-4 mb-2 border-b border-slate-800">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center"><BookOpen size={18} /></div>
          <div>
            <div className="font-bold text-sm leading-tight">JELET Exam Engine</div>
            <div className="text-[10px] text-slate-500 tracking-wide">WBJEE 2021–25 PYQ BANK</div>
          </div>
        </div>
        <NavItem icon={LayoutDashboard} label="Dashboard" active={view === "dashboard"} onClick={() => setView("dashboard")} />
        <NavItem icon={Calendar} label="Daily Planner" active={view === "planner"} onClick={() => setView("planner")} />
        <NavItem icon={BarChart3} label="Subjects" active={view === "subjects"} onClick={() => setView("subjects")} />
        <NavItem icon={PlayCircle} label="Mock Tests" active={view === "mock"} onClick={() => setView("mock")} />
        <NavItem icon={TrendingUp} label="Analytics" active={view === "analytics"} onClick={() => setView("analytics")} />
        <NavItem icon={Sparkles} label="Exam Insights" active={view === "insights"} onClick={() => setView("insights")} />
        <NavItem icon={Upload} label="Import & Auto-Classify" active={view === "import"} onClick={() => setView("import")} />
        <div className="mt-auto pt-3 border-t border-slate-800 text-[10px] text-slate-500 px-2">
          Data saved to your account · {pyqs.length} PYQs in bank
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto p-6">
        {view === "dashboard" && <Dashboard pyqs={pyqs} tasks={tasks} results={results} stats={stats} onGoTopic={goTopic} setView={setView} />}
        {view === "planner" && <Planner tasks={tasks} setTasks={updateTasks} />}
        {view === "subjects" && !activeSubject && <SubjectsList pyqs={pyqs} stats={stats} onOpenSubject={(s) => { setActiveSubject(s); setView("subjectPage"); }} />}
        {view === "subjectPage" && activeSubject && <SubjectPage subjectKey={activeSubject} pyqs={pyqs} onBack={() => setView("subjects")} onOpenTopic={(t) => goTopic(activeSubject, t)} />}
        {view === "topic" && activeSubject && activeTopic && (
          <TopicPage subjectKey={activeSubject} topic={activeTopic} pyqs={pyqs} setPyqs={updatePyqs} onBack={() => setView("subjectPage")} />
        )}
        {view === "mock" && <MockTests pyqs={pyqs} setPyqs={updatePyqs} results={results} setResults={updateResults} />}
        {view === "analytics" && <Analytics pyqs={pyqs} stats={stats} />}
        {view === "insights" && <Insights pyqs={pyqs} />}
        {view === "import" && <ImportClassify pyqs={pyqs} setPyqs={updatePyqs} />}
      </main>
    </div>
  );
}

// ================= DASHBOARD =================
function Dashboard({ pyqs, tasks, results, stats, onGoTopic, setView }) {
  const [query, setQuery] = useState("");
  const matches = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return pyqs.filter((p) => p.topic.toLowerCase().includes(q) || p.subject.toLowerCase().includes(q) || p.question.toLowerCase().includes(q) || String(p.year).includes(q)).slice(0, 6);
  }, [query, pyqs]);

  const masteredCount = SUBJECT_LIST.flatMap((s) => s.topics).filter((t) => {
    const topicQs = pyqs.filter((q) => q.topic === t && q.attempted);
    if (topicQs.length < 3) return false;
    return topicQs.filter((q) => q.correct).length / topicQs.length >= 0.75;
  }).length;

  const weakCount = SUBJECT_LIST.flatMap((s) => s.topics).filter((t) => {
    const topicQs = pyqs.filter((q) => q.topic === t && q.attempted);
    if (topicQs.length < 2) return false;
    return topicQs.filter((q) => q.correct).length / topicQs.length < 0.5;
  }).length;

  const recentlyAttempted = pyqs.filter((q) => q.attempted).slice(-5).reverse();
  const years = useMemo(() => [...new Set(pyqs.map((q) => q.year))].sort(), [pyqs]);

  return (
    <div className="space-y-6">
      <div className="flex items-center bg-slate-800/60 rounded-lg px-3 py-2 max-w-md">
        <Search size={14} className="text-slate-500 mr-2" />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search subject, topic, year, formula, PYQ..." className="bg-transparent outline-none text-xs flex-1 placeholder:text-slate-500" />
      </div>
      {matches.length > 0 && (
        <div className="rounded-lg bg-slate-900 border border-slate-800 p-2 -mt-3 max-w-md">
          {matches.map((m) => (
            <button key={m.id} onClick={() => onGoTopic(m.subject, m.topic)} className="w-full text-left text-xs px-2 py-1.5 rounded hover:bg-slate-800 flex justify-between">
              <span>{m.question.slice(0, 40)}...</span><span className="text-slate-500">{m.topic} · {m.year}</span>
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <StatCard label="PYQs Solved" value={stats.totalAttempted} />
        <StatCard label="Mock Tests" value={results.length} />
        <StatCard label="Avg Accuracy" value={stats.avgAcc !== null ? `${stats.avgAcc}%` : "—"} color={stats.avgAcc >= 70 ? "text-emerald-400" : stats.avgAcc !== null ? "text-orange-400" : ""} />
        <StatCard label="Topics Mastered" value={masteredCount} color="text-emerald-400" />
        <StatCard label="Needs Revision" value={weakCount} color="text-red-400" />
      </div>

      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
        <div className="font-semibold text-sm mb-2">PYQ Bank Coverage by Year</div>
        <div className="flex gap-4">
          {years.map((y) => (
            <div key={y} className="text-center">
              <div className="text-lg font-bold text-indigo-300">{pyqs.filter((q) => q.year === y).length}</div>
              <div className="text-[11px] text-slate-500">{y}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <button onClick={() => setView("import")} className="text-left rounded-xl p-4 bg-fuchsia-600/20 border border-fuchsia-600/40 hover:bg-fuchsia-600/30 transition-colors">
          <Upload size={20} className="mb-2 text-fuchsia-300" /><div className="font-semibold text-sm">Import PYQs</div>
          <div className="text-xs text-slate-400">Drop a PDF — AI sorts it by subject/topic/year</div>
        </button>
        <button onClick={() => setView("mock")} className="text-left rounded-xl p-4 bg-cyan-600/20 border border-cyan-600/40 hover:bg-cyan-600/30 transition-colors">
          <PlayCircle size={20} className="mb-2 text-cyan-300" /><div className="font-semibold text-sm">Take a Mock Test</div>
          <div className="text-xs text-slate-400">Full, subject, topic, or custom</div>
        </button>
        <button onClick={() => setView("analytics")} className="text-left rounded-xl p-4 bg-emerald-600/20 border border-emerald-600/40 hover:bg-emerald-600/30 transition-colors">
          <BarChart3 size={20} className="mb-2 text-emerald-300" /><div className="font-semibold text-sm">View Analytics</div>
          <div className="text-xs text-slate-400">See where you actually stand</div>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
          <div className="font-semibold text-sm mb-3">Recently Attempted</div>
          {recentlyAttempted.length === 0 ? <div className="text-xs text-slate-500">Nothing attempted yet — start a mock or topic practice.</div> : (
            <div className="space-y-2">
              {recentlyAttempted.map((q) => (
                <div key={q.id} className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 truncate max-w-[180px]">{q.question}</span>
                  {q.correct ? <Check size={14} className="text-emerald-400" /> : <X size={14} className="text-red-400" />}
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
          <div className="font-semibold text-sm mb-3">Today's Tasks</div>
          {tasks.length === 0 ? <div className="text-xs text-slate-500">No tasks yet — add some in Daily Planner.</div> : (
            <div className="space-y-1.5">
              {tasks.slice(0, 5).map((t) => (
                <div key={t.id} className="text-xs flex items-center gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full ${t.done ? "bg-emerald-400" : "bg-slate-500"}`} />
                  <span className={t.done ? "line-through text-slate-500" : "text-slate-300"}>{t.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ================= DAILY PLANNER =================
function Planner({ tasks, setTasks }) {
  const [input, setInput] = useState("");
  const add = () => { if (!input.trim()) return; setTasks([...tasks, { id: Date.now().toString(), text: input.trim(), done: false }]); setInput(""); };
  const toggle = (id) => setTasks(tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  const remove = (id) => setTasks(tasks.filter((t) => t.id !== id));
  const completed = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;

  return (
    <div className="max-w-xl space-y-5">
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
        <div className="flex justify-between text-xs text-slate-400 mb-2">
          <span>{completed} / {tasks.length} completed</span><span>{pct}%</span>
        </div>
        <ProgressBar pct={pct} color="bg-emerald-500" />
      </div>
      <div className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()}
          placeholder="e.g. Solve 20 PYQs from Electrostatics" className="flex-1 bg-slate-800/60 rounded-lg px-3 py-2 text-sm outline-none placeholder:text-slate-500" />
        <button onClick={add} className="bg-indigo-600 hover:bg-indigo-500 rounded-lg px-3 flex items-center justify-center"><Plus size={16} /></button>
      </div>
      <div className="space-y-2">
        {tasks.map((t) => (
          <div key={t.id} className="flex items-center gap-3 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2.5">
            <button onClick={() => toggle(t.id)} className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 ${t.done ? "bg-emerald-500 border-emerald-500" : "border-slate-600"}`}>
              {t.done && <Check size={12} />}
            </button>
            <span className={`flex-1 text-sm ${t.done ? "line-through text-slate-500" : "text-slate-200"}`}>{t.text}</span>
            <button onClick={() => remove(t.id)} className="text-slate-500 hover:text-red-400"><Trash2 size={14} /></button>
          </div>
        ))}
        {tasks.length === 0 && <div className="text-sm text-slate-500 text-center py-6">No tasks yet. Add your first study goal above.</div>}
      </div>
    </div>
  );
}

// ================= SUBJECTS LIST =================
function SubjectsList({ pyqs, stats, onOpenSubject }) {
  return (
    <div className="grid grid-cols-2 gap-4">
      {SUBJECT_LIST.map((s) => {
        const Icon = s.icon;
        const subjPyqs = pyqs.filter((q) => q.subject === s.key);
        const st = stats.bySubject[s.key];
        const acc = st.attempted ? Math.round((st.correct / st.attempted) * 100) : null;
        return (
          <button key={s.key} onClick={() => onOpenSubject(s.key)} className="text-left rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-600 p-5 transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <div className={`w-10 h-10 rounded-lg ${s.solid} flex items-center justify-center`}><Icon size={18} /></div>
              <div>
                <div className="font-semibold">{s.name}</div>
                <div className="text-xs text-slate-500">{s.topics.length} topics · {subjPyqs.length} PYQs</div>
              </div>
            </div>
            <div className="text-xs text-slate-400">{acc !== null ? `${acc}% accuracy` : "Not attempted yet"}</div>
          </button>
        );
      })}
    </div>
  );
}

// ================= SUBJECT PAGE =================
function SubjectPage({ subjectKey, pyqs, onBack, onOpenTopic }) {
  const subject = SUBJECTS[subjectKey];
  const Icon = subject.icon;
  return (
    <div className="space-y-4 max-w-2xl">
      <button onClick={onBack} className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1"><ChevronLeft size={14} /> All Subjects</button>
      <div className="flex items-center gap-2"><Icon size={20} className={subject.text} /><div className="text-lg font-bold">{subject.name}</div></div>
      <div className="space-y-2">
        {subject.topics.map((t) => {
          const topicQs = pyqs.filter((q) => q.subject === subjectKey && q.topic === t);
          const attempted = topicQs.filter((q) => q.attempted);
          const acc = attempted.length ? Math.round((attempted.filter((q) => q.correct).length / attempted.length) * 100) : null;
          const yearsCovered = [...new Set(topicQs.map((q) => q.year))].sort();
          return (
            <button key={t} onClick={() => onOpenTopic(t)} className="w-full flex items-center justify-between bg-slate-900/60 border border-slate-800 hover:border-slate-600 rounded-lg px-4 py-3 transition-colors text-left">
              <div>
                <div className="text-sm font-medium">{t}</div>
                <div className="text-[11px] text-slate-500">{topicQs.length} PYQs{yearsCovered.length ? ` · ${yearsCovered.join(", ")}` : ""}</div>
              </div>
              <div className="flex items-center gap-3">
                {acc !== null && <span className={`text-xs font-semibold ${acc >= 70 ? "text-emerald-400" : acc >= 50 ? "text-orange-400" : "text-red-400"}`}>{acc}%</span>}
                <ChevronRight size={14} className="text-slate-500" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ================= TOPIC STUDY CENTER =================
function TopicPage({ subjectKey, topic, pyqs, setPyqs, onBack }) {
  const [tab, setTab] = useState("revision");
  const content = STUDY_CONTENT[topic] || defaultContent(topic);
  const topicQs = pyqs.filter((q) => q.subject === subjectKey && q.topic === topic);
  const [yearFilter, setYearFilter] = useState("all");
  const years = useMemo(() => ["all", ...new Set(topicQs.map((q) => q.year))].sort(), [topicQs]);
  const filtered = yearFilter === "all" ? topicQs : topicQs.filter((q) => q.year === yearFilter);

  const [qIdx, setQIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const q = filtered[qIdx];

  const choose = (i) => {
    if (selected !== null || !q) return;
    setSelected(i);
    const correct = i === q.answer;
    setPyqs(pyqs.map((item) => (item.id === q.id ? { ...item, attempted: true, correct } : item)));
  };
  const toggleMark = () => { if (!q) return; setPyqs(pyqs.map((item) => (item.id === q.id ? { ...item, marked: !item.marked } : item))); };
  const next = () => { setSelected(null); setQIdx((i) => Math.min(i + 1, filtered.length - 1)); };
  const prev = () => { setSelected(null); setQIdx((i) => Math.max(i - 1, 0)); };

  const attempted = topicQs.filter((q) => q.attempted);
  const correctCount = attempted.filter((q) => q.correct).length;

  return (
    <div className="max-w-2xl space-y-4">
      <button onClick={onBack} className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1"><ChevronLeft size={14} /> {SUBJECTS[subjectKey].name}</button>
      <div className="text-lg font-bold">{topic}</div>

      <div className="flex gap-2 flex-wrap">
        {[["revision", "Quick Revision", Lightbulb], ["formulas", "Formula Sheet", FileText], ["memory", "Memory & Recall", Brain], ["pyq", "PYQs", Award]].map(([id, label, Ic]) => (
          <button key={id} onClick={() => setTab(id)} className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${tab === id ? "bg-indigo-600 text-white" : "bg-slate-800/60 text-slate-400 hover:bg-slate-800"}`}>
            <Ic size={13} /> {label}
          </button>
        ))}
      </div>

      {tab === "revision" && (
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 text-sm text-slate-300 leading-relaxed">{content.revision}</div>
      )}

      {tab === "formulas" && (
        <div className="grid grid-cols-2 gap-2">
          {content.formulas.length === 0 && <div className="text-sm text-slate-500 col-span-2">No formulas added yet for this topic.</div>}
          {content.formulas.map((f, i) => (
            <div key={i} className="rounded-lg bg-gradient-to-br from-indigo-600/20 to-violet-600/20 border border-indigo-600/30 p-3 text-sm font-mono text-indigo-200">{f}</div>
          ))}
        </div>
      )}

      {tab === "memory" && (
        <div className="space-y-2">
          {content.memory.length === 0 && <div className="text-sm text-slate-500">No memory tricks added yet.</div>}
          {content.memory.map((m, i) => (
            <div key={i} className="flex gap-2 rounded-lg bg-slate-900/60 border border-slate-800 p-3 text-sm text-slate-300">
              <Brain size={14} className="text-violet-400 shrink-0 mt-0.5" /> {m}
            </div>
          ))}
        </div>
      )}

      {tab === "pyq" && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex gap-1.5 flex-wrap">
              {years.map((y) => (
                <button key={y} onClick={() => { setYearFilter(y); setQIdx(0); setSelected(null); }} className={`text-[11px] px-2 py-1 rounded ${y === yearFilter ? "bg-indigo-600 text-white" : "bg-slate-800/60 text-slate-400"}`}>{y === "all" ? "All Years" : y}</button>
              ))}
            </div>
            <div className="text-xs text-slate-500">{attempted.length ? `${correctCount}/${attempted.length} correct` : "No attempts yet"}</div>
          </div>

          {filtered.length === 0 ? (
            <div className="text-sm text-slate-500 rounded-xl bg-slate-900/60 border border-slate-800 p-6 text-center">No PYQs for this topic yet. Use Import to add some.</div>
          ) : (
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
              <div className="flex items-center justify-between text-xs text-slate-500 mb-3">
                <span>Question {qIdx + 1} / {filtered.length} · WBJEE {q?.year}</span>
                <button onClick={toggleMark} className={`flex items-center gap-1 ${q?.marked ? "text-yellow-400" : "text-slate-500 hover:text-slate-300"}`}>
                  <Award size={12} /> {q?.marked ? "Marked" : "Mark"}
                </button>
              </div>
              <div className="font-medium mb-4 text-sm">{q?.question}</div>
              <div className="space-y-2">
                {q?.options.map((opt, i) => {
                  let style = "border-slate-700 hover:border-slate-500";
                  if (selected !== null) {
                    if (i === q.answer) style = "border-emerald-500 bg-emerald-500/10";
                    else if (i === selected) style = "border-red-500 bg-red-500/10";
                  }
                  return (
                    <button key={i} onClick={() => choose(i)} className={`w-full text-left text-sm px-4 py-2.5 rounded-lg border ${style} flex justify-between transition-colors`}>
                      {opt}
                      {selected !== null && i === q.answer && <Check size={14} className="text-emerald-400" />}
                      {selected !== null && i === selected && i !== q.answer && <X size={14} className="text-red-400" />}
                    </button>
                  );
                })}
              </div>
              {selected !== null && <div className="mt-3 text-xs text-slate-400 bg-slate-800/50 rounded-lg p-3"><span className="font-semibold text-slate-300">Explanation: </span>{q.explanation}</div>}
              <div className="flex gap-2 mt-4">
                <button onClick={prev} disabled={qIdx === 0} className="flex-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-lg py-2 text-sm flex items-center justify-center gap-1"><ChevronLeft size={14} /> Prev</button>
                <button onClick={next} disabled={qIdx >= filtered.length - 1} className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 rounded-lg py-2 text-sm flex items-center justify-center gap-1">Next <ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ================= MOCK TESTS =================
function MockTests({ pyqs, setPyqs, results, setResults }) {
  const [mode, setMode] = useState(null); // 'full'|'subject'|'topic'|'year'|'custom'
  const [config, setConfig] = useState({ subject: "maths", topic: null, year: null, count: 10, subjectsSel: ["maths", "physics", "chemistry", "feee"] });
  const [session, setSession] = useState(null); // { questions, idx, answers, startedAt }
  const years = useMemo(() => [...new Set(pyqs.map((q) => q.year))].sort(), [pyqs]);

  const buildPool = () => {
    if (mode === "full") return pyqs.filter((q) => config.subjectsSel.includes(q.subject));
    if (mode === "subject") return pyqs.filter((q) => q.subject === config.subject);
    if (mode === "topic") return pyqs.filter((q) => q.subject === config.subject && q.topic === config.topic);
    if (mode === "year") return pyqs.filter((q) => q.year === config.year);
    if (mode === "custom") return pyqs.filter((q) => config.subjectsSel.includes(q.subject));
    return [];
  };

  const start = () => {
    const pool = [...buildPool()].sort(() => Math.random() - 0.5).slice(0, mode === "custom" ? config.count : mode === "full" ? Math.min(20, pyqs.length) : 10);
    if (pool.length === 0) { alert("No PYQs available for this selection yet — import or add some first."); return; }
    setSession({ questions: pool, idx: 0, answers: {}, startedAt: Date.now() });
  };

  const choose = (i) => {
    if (!session) return;
    if (session.answers[session.idx] !== undefined) return;
    setSession({ ...session, answers: { ...session.answers, [session.idx]: i } });
  };
  const next = () => setSession({ ...session, idx: Math.min(session.idx + 1, session.questions.length - 1) });
  const finish = () => {
    const correct = session.questions.filter((q, i) => session.answers[i] === q.answer).length;
    const updated = pyqs.map((p) => {
      const i = session.questions.findIndex((q) => q.id === p.id);
      if (i === -1) return p;
      return { ...p, attempted: true, correct: session.answers[i] === p.answer };
    });
    setPyqs(updated);
    setResults([...results, { id: Date.now().toString(), type: mode, date: new Date().toISOString(), score: correct, total: session.questions.length }]);
    setSession({ ...session, done: true });
  };

  if (session) {
    if (session.done) {
      const correct = session.questions.filter((q, i) => session.answers[i] === q.answer).length;
      return (
        <div className="max-w-md mx-auto rounded-xl bg-slate-900/60 border border-slate-800 p-8 text-center">
          <Award size={32} className="mx-auto mb-3 text-yellow-400" />
          <div className="text-2xl font-bold">{correct} / {session.questions.length}</div>
          <div className="text-sm text-slate-400 mb-5">{Math.round((correct / session.questions.length) * 100)}% accuracy</div>
          <button onClick={() => { setSession(null); setMode(null); }} className="bg-indigo-600 hover:bg-indigo-500 rounded-lg px-4 py-2 text-sm">Back to Mock Tests</button>
        </div>
      );
    }
    const q = session.questions[session.idx];
    const selected = session.answers[session.idx];
    return (
      <div className="max-w-2xl space-y-3">
        <div className="flex justify-between text-xs text-slate-500"><span>Question {session.idx + 1} / {session.questions.length}</span><span>{q.subject} · {q.topic} · {q.year}</span></div>
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-5">
          <div className="font-medium mb-4 text-sm">{q.question}</div>
          <div className="space-y-2">
            {q.options.map((opt, i) => {
              let style = "border-slate-700 hover:border-slate-500";
              if (selected !== undefined) {
                if (i === q.answer) style = "border-emerald-500 bg-emerald-500/10";
                else if (i === selected) style = "border-red-500 bg-red-500/10";
              }
              return <button key={i} onClick={() => choose(i)} className={`w-full text-left text-sm px-4 py-2.5 rounded-lg border ${style}`}>{opt}</button>;
            })}
          </div>
          {selected !== undefined && (
            <button onClick={session.idx >= session.questions.length - 1 ? finish : next} className="mt-4 w-full bg-indigo-600 hover:bg-indigo-500 rounded-lg py-2 text-sm font-medium">
              {session.idx >= session.questions.length - 1 ? "Submit Test" : "Next Question"}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="grid grid-cols-2 gap-3">
        {[["full", "Full JELET Mock", "Mixed, timed-style, all subjects"], ["subject", "Subject Mock", "Pick one subject"], ["topic", "Topic Mock", "Pick one topic"], ["year", "Year-wise Mock", "Resit one WBJEE year"], ["custom", "Custom Mock", "Choose subjects + count"]].map(([id, label, desc]) => (
          <button key={id} onClick={() => setMode(id)} className={`text-left rounded-xl p-4 border ${mode === id ? "border-indigo-500 bg-indigo-600/10" : "border-slate-800 bg-slate-900/60 hover:border-slate-600"}`}>
            <div className="font-semibold text-sm">{label}</div><div className="text-xs text-slate-500">{desc}</div>
          </button>
        ))}
      </div>

      {mode && (
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-3">
          {(mode === "subject" || mode === "topic") && (
            <div className="flex gap-2 flex-wrap">
              {SUBJECT_LIST.map((s) => (
                <button key={s.key} onClick={() => setConfig({ ...config, subject: s.key, topic: null })} className={`text-xs px-3 py-1.5 rounded-full ${config.subject === s.key ? s.solid : "bg-slate-800 text-slate-400"}`}>{s.name}</button>
              ))}
            </div>
          )}
          {mode === "topic" && (
            <div className="flex gap-2 flex-wrap">
              {SUBJECTS[config.subject].topics.map((t) => (
                <button key={t} onClick={() => setConfig({ ...config, topic: t })} className={`text-[11px] px-2.5 py-1 rounded ${config.topic === t ? "bg-indigo-600 text-white" : "bg-slate-800/60 text-slate-400"}`}>{t}</button>
              ))}
            </div>
          )}
          {mode === "year" && (
            <div className="flex gap-2 flex-wrap">
              {years.map((y) => (
                <button key={y} onClick={() => setConfig({ ...config, year: y })} className={`text-xs px-3 py-1.5 rounded-full ${config.year === y ? "bg-indigo-600 text-white" : "bg-slate-800 text-slate-400"}`}>WBJEE {y}</button>
              ))}
            </div>
          )}
          {mode === "custom" && (
            <>
              <div className="flex gap-2 flex-wrap">
                {SUBJECT_LIST.map((s) => {
                  const sel = config.subjectsSel.includes(s.key);
                  return (
                    <button key={s.key} onClick={() => setConfig({ ...config, subjectsSel: sel ? config.subjectsSel.filter((k) => k !== s.key) : [...config.subjectsSel, s.key] })}
                      className={`text-xs px-3 py-1.5 rounded-full ${sel ? s.solid : "bg-slate-800 text-slate-500"}`}>{s.name}</button>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-400">Questions:</span>
                <input type="number" min={1} max={50} value={config.count} onChange={(e) => setConfig({ ...config, count: Number(e.target.value) })} className="w-20 bg-slate-800 rounded px-2 py-1 text-sm outline-none" />
              </div>
            </>
          )}
          <button onClick={start} className="w-full bg-indigo-600 hover:bg-indigo-500 rounded-lg py-2 text-sm font-medium flex items-center justify-center gap-2"><PlayCircle size={16} /> Start Test</button>
        </div>
      )}

      {results.length > 0 && (
        <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
          <div className="font-semibold text-sm mb-2">Past Results</div>
          <div className="space-y-1.5">
            {results.slice().reverse().slice(0, 8).map((r) => (
              <div key={r.id} className="flex justify-between text-xs text-slate-400">
                <span className="capitalize">{r.type} mock · {new Date(r.date).toLocaleDateString()}</span>
                <span className="text-slate-300">{r.score}/{r.total}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ================= ANALYTICS =================
function Analytics({ pyqs, stats }) {
  const topicRank = useMemo(() => {
    const map = {};
    pyqs.forEach((q) => {
      if (!q.attempted) return;
      map[q.topic] = map[q.topic] || { attempted: 0, correct: 0, subject: q.subject };
      map[q.topic].attempted++;
      if (q.correct) map[q.topic].correct++;
    });
    return Object.entries(map).map(([topic, v]) => ({ topic, ...v, acc: Math.round((v.correct / v.attempted) * 100) })).sort((a, b) => b.acc - a.acc);
  }, [pyqs]);

  const yearMap = useMemo(() => {
    const map = {};
    pyqs.forEach((q) => { if (q.attempted) { map[q.year] = map[q.year] || { attempted: 0, correct: 0 }; map[q.year].attempted++; if (q.correct) map[q.year].correct++; } });
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [pyqs]);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="grid grid-cols-4 gap-3">
        {SUBJECT_LIST.map((s) => {
          const st = stats.bySubject[s.key];
          const acc = st.attempted ? Math.round((st.correct / st.attempted) * 100) : null;
          return (
            <div key={s.key} className="rounded-xl bg-slate-900/60 border border-slate-800 p-3">
              <div className={`text-xs font-semibold ${s.text}`}>{s.name}</div>
              <div className="text-xl font-bold mt-1">{acc !== null ? `${acc}%` : "—"}</div>
              <div className="text-[10px] text-slate-500">{st.attempted} attempted</div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
        <div className="font-semibold text-sm mb-3">Topic Performance (strongest → weakest)</div>
        {topicRank.length === 0 ? <div className="text-xs text-slate-500">Attempt some PYQs to see topic rankings.</div> : (
          <div className="space-y-2">
            {topicRank.map((t) => (
              <div key={t.topic} className="flex items-center gap-3">
                <div className="w-40 text-xs truncate">{t.topic}</div>
                <ProgressBar pct={t.acc} color={t.acc >= 70 ? "bg-emerald-500" : t.acc >= 50 ? "bg-orange-500" : "bg-red-500"} />
                <div className="w-10 text-xs text-right">{t.acc}%</div>
                {t.acc < 50 ? <TrendingDown size={13} className="text-red-400" /> : <TrendingUp size={13} className="text-emerald-400" />}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
        <div className="font-semibold text-sm mb-3">Year-Wise Performance</div>
        {yearMap.length === 0 ? <div className="text-xs text-slate-500">No data yet.</div> : (
          <div className="space-y-2">
            {yearMap.map(([year, v]) => (
              <div key={year} className="flex items-center gap-3">
                <div className="w-16 text-xs">{year}</div>
                <ProgressBar pct={Math.round((v.correct / v.attempted) * 100)} />
                <div className="w-20 text-xs text-slate-500">{v.correct}/{v.attempted}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ================= EXAM INSIGHTS =================
function Insights({ pyqs }) {
  const topicCounts = useMemo(() => {
    const map = {};
    pyqs.forEach((q) => { map[q.topic] = (map[q.topic] || 0) + 1; });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [pyqs]);

  const subjectCounts = useMemo(() => {
    const map = {};
    pyqs.forEach((q) => { map[q.subject] = (map[q.subject] || 0) + 1; });
    return map;
  }, [pyqs]);

  const yearCounts = useMemo(() => {
    const map = {};
    pyqs.forEach((q) => { map[q.year] = (map[q.year] || 0) + 1; });
    return Object.entries(map).sort((a, b) => a[0].localeCompare(b[0]));
  }, [pyqs]);

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
        <div className="font-semibold text-sm mb-3">Most Asked Topics (in your bank)</div>
        <div className="space-y-2">
          {topicCounts.slice(0, 8).map(([topic, count]) => (
            <div key={topic} className="flex justify-between text-xs">
              <span>{topic}</span><span className="text-slate-500">{count} PYQs</span>
            </div>
          ))}
          {topicCounts.length === 0 && <div className="text-xs text-slate-500">Import PYQs to see topic frequency.</div>}
        </div>
      </div>
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
        <div className="font-semibold text-sm mb-3">Question Distribution by Subject</div>
        <div className="space-y-2">
          {SUBJECT_LIST.map((s) => (
            <div key={s.key} className="flex items-center gap-3">
              <div className="w-24 text-xs">{s.name}</div>
              <ProgressBar pct={pyqs.length ? ((subjectCounts[s.key] || 0) / pyqs.length) * 100 : 0} color={s.solid} />
              <div className="w-10 text-xs text-right">{subjectCounts[s.key] || 0}</div>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-4">
        <div className="font-semibold text-sm mb-3">Questions per WBJEE Year</div>
        <div className="space-y-2">
          {yearCounts.map(([year, count]) => (
            <div key={year} className="flex items-center gap-3">
              <div className="w-16 text-xs">{year}</div>
              <ProgressBar pct={pyqs.length ? (count / pyqs.length) * 100 : 0} color="bg-cyan-500" />
              <div className="w-10 text-xs text-right">{count}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ================= IMPORT & AI CLASSIFY =================
function ImportClassify({ pyqs, setPyqs }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle"); // idle | extracting | classifying | review | error
  const [extracted, setExtracted] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const fileRef = useRef(null);

  const handleFile = async (file) => {
    setStatus("extracting"); setErrorMsg("");
    try {
      let raw = "";
      if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
        raw = await extractPdfText(file);
      } else {
        raw = await file.text();
      }
      setText(raw);
      await runClassify(raw);
    } catch (e) {
      setStatus("error"); setErrorMsg("Couldn't read that file. Try pasting the text directly instead.");
    }
  };

  const runClassify = async (raw) => {
    setStatus("classifying"); setErrorMsg("");
    try {
      const items = await classifyWithAI(raw);
      setExtracted(items.map((it, i) => ({
        ...it,
        id: "import-" + Date.now() + "-" + i,
        attempted: false, correct: null, marked: false,
        options: Array.isArray(it.options) ? it.options : [],
        answer: typeof it.answer === "number" ? it.answer : 0,
        subject: SUBJECTS[it.subject] ? it.subject : "maths",
      })));
      setStatus("review");
    } catch (e) {
      setStatus("error"); setErrorMsg("AI classification failed — try again, or paste a shorter chunk of text.");
    }
  };

  const updateExtracted = (id, field, value) => setExtracted(extracted.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  const removeExtracted = (id) => setExtracted(extracted.filter((it) => it.id !== id));

  const saveAll = () => {
    setPyqs([...pyqs, ...extracted]);
    setExtracted([]); setText(""); setStatus("idle");
  };

  return (
    <div className="max-w-2xl space-y-5">
      <div className="text-sm text-slate-400">Drop a PDF or paste text from your JEE/WBJEE/FEEE books or PYQ sets. Claude will read it and sort questions into subject, topic, and year for you to review before saving.</div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) handleFile(f); }}
        onClick={() => fileRef.current?.click()}
        className="border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-xl p-8 text-center cursor-pointer transition-colors"
      >
        <Upload size={24} className="mx-auto mb-2 text-slate-500" />
        <div className="text-sm text-slate-400">Drag & drop a PDF/TXT file here, or click to browse</div>
        <input ref={fileRef} type="file" accept=".pdf,.txt" className="hidden" onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])} />
      </div>

      <div className="text-center text-xs text-slate-500">— or paste text directly —</div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6}
        placeholder="Paste PYQ text here (question + options + answer if available)..."
        className="w-full bg-slate-800/60 rounded-lg p-3 text-sm outline-none placeholder:text-slate-500 resize-none" />
      <button onClick={() => text.trim() && runClassify(text)} disabled={!text.trim() || status === "classifying"}
        className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 rounded-lg py-2 text-sm font-medium flex items-center justify-center gap-2">
        {status === "classifying" ? <><Loader2 size={14} className="animate-spin" /> Classifying with AI...</> : <><Sparkles size={14} /> Classify with AI</>}
      </button>

      {status === "extracting" && <div className="text-xs text-slate-400 flex items-center gap-2"><Loader2 size={12} className="animate-spin" /> Extracting text from PDF...</div>}
      {status === "error" && <div className="text-xs text-red-400 flex items-center gap-2"><AlertTriangle size={12} /> {errorMsg}</div>}

      {status === "review" && (
        <div className="space-y-3">
          <div className="text-sm font-semibold flex items-center justify-between">
            <span>{extracted.length} questions found — review before saving</span>
            <button onClick={saveAll} disabled={extracted.length === 0} className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 rounded-lg px-3 py-1.5 text-xs flex items-center gap-1"><Save size={12} /> Save All to Bank</button>
          </div>
          {extracted.map((it) => (
            <div key={it.id} className="rounded-lg bg-slate-900/60 border border-slate-800 p-3 space-y-2">
              <div className="flex gap-2 items-center">
                <select value={it.subject} onChange={(e) => updateExtracted(it.id, "subject", e.target.value)} className="bg-slate-800 text-xs rounded px-2 py-1 outline-none">
                  {SUBJECT_LIST.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
                </select>
                <input value={it.topic} onChange={(e) => updateExtracted(it.id, "topic", e.target.value)} className="bg-slate-800 text-xs rounded px-2 py-1 outline-none flex-1" placeholder="Topic" />
                <input value={it.year} onChange={(e) => updateExtracted(it.id, "year", e.target.value)} className="bg-slate-800 text-xs rounded px-2 py-1 outline-none w-20" placeholder="Year" />
                <button onClick={() => removeExtracted(it.id)} className="text-slate-500 hover:text-red-400"><Trash2 size={14} /></button>
              </div>
              <div className="text-sm text-slate-200">{it.question}</div>
              <div className="text-xs text-slate-500">{it.options.map((o, i) => `${i === it.answer ? "✓ " : ""}${o}`).join("  ·  ")}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
