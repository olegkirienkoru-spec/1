export type CalculatorInput = {
  monthlyIncome: number;
  workDaysPerMonth: number;
  hoursPerDay: number;
  taxPercent: number;
  downtimePercent: number;
  serviceMinutes: number;
  serviceName: string;
};

export type PriceTier = {
  id: "survive" | "comfort" | "premium";
  label: string;
  hourly: number;
  service: number;
  blurb: string;
};

export type PricingResult = {
  billableHours: number;
  costPerHour: number;
  tiers: PriceTier[];
  storyCaption: string;
};

function roundMoney(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value < 100) return Math.ceil(value);
  if (value < 1000) return Math.ceil(value / 10) * 10;
  if (value < 10000) return Math.ceil(value / 50) * 50;
  return Math.ceil(value / 100) * 100;
}

export function calculatePricing(input: CalculatorInput): PricingResult {
  const workDays = Math.max(1, input.workDaysPerMonth);
  const hoursPerDay = Math.max(0.5, input.hoursPerDay);
  const tax = Math.min(90, Math.max(0, input.taxPercent)) / 100;
  const downtime = Math.min(90, Math.max(0, input.downtimePercent)) / 100;
  const serviceMinutes = Math.max(15, input.serviceMinutes);
  const income = Math.max(0, input.monthlyIncome);

  const grossHours = workDays * hoursPerDay;
  const billableHours = Math.max(1, grossHours * (1 - downtime));
  const netNeeded = income / Math.max(0.05, 1 - tax);
  const costPerHour = netNeeded / billableHours;

  const multipliers = [
    { id: "survive" as const, label: "Нижняя", factor: 1, blurb: "Дешевле уже не сходится по времени" },
    { id: "comfort" as const, label: "Рабочая", factor: 1.35, blurb: "С этой цены остаётся запас" },
    { id: "premium" as const, label: "Смелая", factor: 1.8, blurb: "Для клиентов, которым важен результат, а не скидка" },
  ];

  const tiers: PriceTier[] = multipliers.map((tier) => {
    const hourly = roundMoney(costPerHour * tier.factor);
    const service = roundMoney(hourly * (serviceMinutes / 60));
    return {
      id: tier.id,
      label: tier.label,
      hourly,
      service,
      blurb: tier.blurb,
    };
  });

  const comfort = tiers[1];
  const name = input.serviceName.trim() || "услуга";
  const storyCaption = `Цена за «${name}» — от ${comfort.service.toLocaleString("ru-RU")} ₽. Ниже её съедают налоги, окна между клиентами и время работы.`;

  return { billableHours, costPerHour, tiers, storyCaption };
}

export const defaultInput: CalculatorInput = {
  monthlyIncome: 120000,
  workDaysPerMonth: 20,
  hoursPerDay: 5,
  taxPercent: 6,
  downtimePercent: 25,
  serviceMinutes: 60,
  serviceName: "Консультация",
};
