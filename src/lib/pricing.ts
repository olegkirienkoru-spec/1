export type CalculatorInput = {
  monthlyIncome: number;
  workDaysPerMonth: number;
  hoursPerDay: number;
  taxPercent: number;
  downtimePercent: number;
  serviceMinutes: number;
  serviceName: string;
  location?: string;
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
  rationale: string[];
  clientMessage: string;
  objectionReply: string;
  market: {
    title: string;
    notes: string[];
    checklist: string[];
  };
};

function roundMoney(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value < 100) return Math.ceil(value);
  if (value < 1000) return Math.ceil(value / 10) * 10;
  if (value < 10000) return Math.ceil(value / 50) * 50;
  return Math.ceil(value / 100) * 100;
}

function marketLabel(location?: string): string {
  const value = location?.trim();
  return value || "вашем городе";
}

function marketNotes(location?: string): PricingResult["market"] {
  const place = marketLabel(location);
  const normalized = place.toLowerCase();
  const isCapital =
    normalized.includes("моск") ||
    normalized.includes("петербург") ||
    normalized === "спб";
  const isRussia = normalized.includes("росси");

  if (isRussia) {
    return {
      title: "По России",
      notes: [
        "Средняя цена по стране мало помогает: в одной нише рядом стоят новички, студии и сильные частники.",
        "Сравнивайте себя с теми, у кого похожая услуга, длительность и формат работы.",
      ],
      checklist: [
        "Соберите 10 цен из поиска, карт и соцсетей.",
        "Уберите самые дешёвые объявления.",
        "Сравните свою рабочую цену с серединой списка.",
      ],
    };
  }

  if (isCapital) {
    return {
      title: place,
      notes: [
        "В большом городе разброс цен широкий. Слишком дешёвые объявления часто конкурируют только скидкой.",
        "Смотрите не на минимум, а на специалистов, у которых похожий уровень и понятная запись.",
      ],
      checklist: [
        "Найдите 7-10 похожих услуг в вашем районе или онлайн-сегменте.",
        "Отдельно отметьте цены тех, кто занят на неделю вперёд.",
        "Если ваша рабочая цена ниже их середины, её можно тестировать без скидки.",
      ],
    };
  }

  return {
    title: place,
    notes: [
      "В регионе важно не копировать самую низкую цену. Она часто не покрывает время и отмены.",
      "Сравните расчёт с теми, кто продаёт похожий результат, а не просто такую же длительность.",
    ],
    checklist: [
      "Возьмите 5-7 цен по городу или ближайшему крупному городу.",
      "Посмотрите, где в цену уже входят материалы, подготовка или сопровождение.",
      "Если рынок ниже вашей рабочей цены, меняйте формат услуги, а не только снижайте цену.",
    ],
  };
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
  const rationale = [
    `В месяц у вас примерно ${billableHours.toFixed(1)} оплачиваемых часов.`,
    `Чтобы выйти на цель, час должен стоить от ${roundMoney(costPerHour).toLocaleString("ru-RU")} ₽.`,
    `Для услуги на ${serviceMinutes} мин рабочая цена получается ${comfort.service.toLocaleString("ru-RU")} ₽.`,
  ];
  const clientMessage = `«${name}» стоит ${comfort.service.toLocaleString("ru-RU")} ₽. В цену входит время работы, подготовка и окна между записями.`;
  const objectionReply = `Если клиент говорит «дорого», не снижайте цену сразу. Предложите короткий формат или уберите часть работы из услуги.`;

  return {
    billableHours,
    costPerHour,
    tiers,
    storyCaption,
    rationale,
    clientMessage,
    objectionReply,
    market: marketNotes(input.location),
  };
}

export const defaultInput: CalculatorInput = {
  monthlyIncome: 120000,
  workDaysPerMonth: 20,
  hoursPerDay: 5,
  taxPercent: 6,
  downtimePercent: 25,
  serviceMinutes: 60,
  serviceName: "Консультация",
  location: "Россия",
};
