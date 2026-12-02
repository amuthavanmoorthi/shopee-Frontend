export type PayUnit = "hour" | "day";
export function calculateAllowanceRate(input: {
  basicPay: number;
  allowance: number;
  basicUnit: PayUnit;
  allowanceUnit: PayUnit;
  workingHours?: number;
}): number {
  const { basicPay, allowance, basicUnit, allowanceUnit, workingHours } = input;
  if (
    !["hour", "day"].includes(basicUnit) ||
    !["hour", "day"].includes(allowanceUnit)
  )
    throw new Error("Choose the unit for basic pay and allowance.");
  if (
    !Number.isFinite(basicPay) ||
    !Number.isFinite(allowance) ||
    basicPay < 0 ||
    allowance < 0
  )
    throw new Error("Enter valid, non-negative pay amounts.");
  if (
    (basicUnit === "day" || allowanceUnit === "day") &&
    (!Number.isFinite(workingHours) || !workingHours || workingHours <= 0)
  )
    throw new Error(
      "Enter working hours to convert daily amounts to hourly pay.",
    );
  const rate =
    (basicUnit === "day" ? basicPay / workingHours! : basicPay) +
    (allowanceUnit === "day" ? allowance / workingHours! : allowance);
  if (!Number.isFinite(rate) || rate <= 0)
    throw new Error("The calculated hourly pay must be positive.");
  return Math.round((rate + Number.EPSILON) * 100) / 100;
}
