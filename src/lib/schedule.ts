import type { Milestone } from "@/lib/data";
import type { ProgramDates } from "@/lib/university-batches";

function addDays(iso: string, days: number) {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  date.setDate(date.getDate() + days);
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${m}-${d}`;
}

/** Place each milestone on the dates the university set for this class. */
export function scheduleMilestones(list: Milestone[], dates: ProgramDates | null): Milestone[] {
  const start = dates?.program_start;
  if (!start || !/^\d{4}-\d{2}-\d{2}$/.test(start)) return list;

  const deposit = dates.deposit_deadline || addDays(start, -158);
  const housing = dates.housing_deadline || addDays(start, -111);
  const health = dates.health_form_deadline || addDays(start, -50);
  const insurance = dates.insurance_waiver_deadline || addDays(start, -36);
  const orientation = dates.orientation_date || addDays(start, -7);

  const due: Record<string, string> = {
    m1: addDays(deposit, -14),
    m2: deposit,
    m3: addDays(deposit, 15),
    m4: addDays(housing, -21),
    m5: addDays(deposit, 76),
    m6: addDays(deposit, 5),
    m7: addDays(deposit, 15),
    m8: addDays(start, -60),
    m9: addDays(deposit, 16),
    m10: addDays(deposit, 30),
    m11: addDays(start, -110),
    m12: addDays(start, -117),
    m13: addDays(start, -102),
    m14: addDays(orientation, -24),
    m15: insurance,
    m16: health,
    m17: addDays(orientation, -44),
    m18: addDays(orientation, -14),
    m19: addDays(housing, -21),
    m20: addDays(housing, 14),
    m21: housing,
    m22: addDays(orientation, -42),
    m23: addDays(orientation, -28),
    m24: addDays(orientation, -28),
    m25: addDays(orientation, -21),
    m26: addDays(orientation, -60),
    m27: addDays(orientation, -12),
    m28: addDays(orientation, -14),
    m29: addDays(orientation, -14),
    m30: addDays(orientation, -3),
    m31: orientation,
    m32: addDays(start, 14),
    m33: addDays(orientation, -3),
    m34: addDays(orientation, -3),
    m35: addDays(start, 5),
  };

  return list.map((milestone) => (due[milestone.id] ? { ...milestone, due: due[milestone.id] } : milestone));
}
