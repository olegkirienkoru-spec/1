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
  includes: string[];
};

export type MarketOrientir = {
  title: string;
  niche: string;
  low: number;
  mid: number;
  high: number;
  position: "ниже рынка" | "около рынка" | "выше рынка";
  notes: string[];
  checklist: string[];
  disclaimer: string;
};

export type PricingResult = {
  billableHours: number;
  costPerHour: number;
  servicesPerMonth: number;
  tiers: PriceTier[];
  storyCaption: string;
  rationale: string[];
  packageIncludes: string[];
  clientMessage: string;
  objectionReply: string;
  monthlyGap: {
    amount: number;
    note: string;
  };
  market: MarketOrientir;
};

function roundMoney(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  if (value < 100) return Math.ceil(value);
  if (value < 1000) return Math.ceil(value / 10) * 10;
  if (value < 10000) return Math.ceil(value / 50) * 50;
  return Math.ceil(value / 100) * 100;
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase();
}

type NicheProfile = {
  label: string;
  keys: string[];
  /** Typical paid price for a ~60 min service across Russia mid-market. */
  hourLow: number;
  hourMid: number;
  hourHigh: number;
};

const niches: NicheProfile[] = [
  {
    label: "бьюти",
    keys: ["маникюр", "педикюр", "брови", "ресниц", "парик", "стрижк", "окраш", "макияж", "депил", "ламинир"],
    hourLow: 1200,
    hourMid: 2200,
    hourHigh: 4200,
  },
  {
    label: "репетиторство",
    keys: ["репетитор", "урок", "егэ", "огэ", "английск", "математик", "подготов"],
    hourLow: 900,
    hourMid: 1800,
    hourHigh: 3500,
  },
  {
    label: "консультации",
    keys: ["консульт", "коуч", "психолог", "юрист", "бухгалтер", "ментор"],
    hourLow: 1500,
    hourMid: 3000,
    hourHigh: 6000,
  },
  {
    label: "фото/видео",
    keys: ["фото", "видео", "съёмк", "съемк", "рилс", "контент"],
    hourLow: 1800,
    hourMid: 3500,
    hourHigh: 7000,
  },
  {
    label: "ремонт/мастер",
    keys: ["ремонт", "сантех", "электрик", "мастер", "уборк", "клининг"],
    hourLow: 1000,
    hourMid: 2000,
    hourHigh: 4000,
  },
];

function detectNiche(serviceName: string): NicheProfile {
  const text = normalizeText(serviceName);
  for (const niche of niches) {
    if (niche.keys.some((key) => text.includes(key))) return niche;
  }
  return {
    label: "услуга",
    keys: [],
    hourLow: 1000,
    hourMid: 2200,
    hourHigh: 4500,
  };
}

function locationFactor(location?: string): { title: string; factor: number; kind: "capital" | "russia" | "region" } {
  const place = location?.trim() || "Россия";
  const text = normalizeText(place);

  if (text.includes("моск")) return { title: place, factor: 1.35, kind: "capital" };
  if (text.includes("петербург") || text === "спб" || text.includes("санкт")) {
    return { title: place, factor: 1.2, kind: "capital" };
  }
  if (
    text.includes("екатеринбург") ||
    text.includes("новосибирск") ||
    text.includes("казан") ||
    text.includes("краснодар") ||
    text.includes("сочи") ||
    text.includes("нижний новгород") ||
    text.includes("самар") ||
    text.includes("ростов")
  ) {
    return { title: place, factor: 1.08, kind: "region" };
  }
  if (text.includes("росси") || text === "рф") {
    return { title: "Россия", factor: 1, kind: "russia" };
  }
  return { title: place, factor: 0.9, kind: "region" };
}

function buildMarket(input: CalculatorInput, comfortService: number): MarketOrientir {
  const niche = detectNiche(input.serviceName);
  const place = locationFactor(input.location);
  const minutes = Math.max(15, input.serviceMinutes);
  const scale = minutes / 60;

  const low = roundMoney(niche.hourLow * place.factor * scale);
  const mid = roundMoney(niche.hourMid * place.factor * scale);
  const high = roundMoney(niche.hourHigh * place.factor * scale);

  let position: MarketOrientir["position"] = "около рынка";
  if (comfortService < mid * 0.85) position = "ниже рынка";
  if (comfortService > mid * 1.15) position = "выше рынка";

  const notes =
    place.kind === "russia"
      ? [
          `Для ниши «${niche.label}» по России ориентир на ${minutes} мин: ${low.toLocaleString("ru-RU")}–${high.toLocaleString("ru-RU")} ₽.`,
          "Это не средняя из объявлений, а рабочий коридор для сравнения вашей цены.",
        ]
      : place.kind === "capital"
        ? [
            `Для «${niche.label}» в локации «${place.title}» ориентир на ${minutes} мин: ${low.toLocaleString("ru-RU")}–${high.toLocaleString("ru-RU")} ₽.`,
            "В крупных городах низ цены часто занижен рекламой. Смотрите середину и занятых специалистов.",
          ]
        : [
            `Для «${niche.label}» в локации «${place.title}» ориентир на ${minutes} мин: ${low.toLocaleString("ru-RU")}–${high.toLocaleString("ru-RU")} ₽.`,
            "Если рынок ниже вашей рабочей цены, лучше менять формат услуги, а не сразу резать прайс.",
          ];

  return {
    title: place.title,
    niche: niche.label,
    low,
    mid,
    high,
    position,
    notes,
    checklist: [
      "Соберите 7–10 похожих цен в городе или онлайн.",
      "Уберите самые дешёвые объявления без записи.",
      "Сравните свою рабочую цену с серединой этого списка.",
    ],
    disclaimer:
      "Рыночный ориентир построен по типовым коридорам ниши и поправке на город. Это не парсинг объявлений и не гарантия спроса.",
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
  const servicesPerMonth = billableHours / (serviceMinutes / 60);

  const packageIncludes = [
    "время самой услуги",
    "подготовка и переписка",
    "окна и отмены из вашей формы",
    "налоги и расходы",
  ];

  const multipliers = [
    {
      id: "survive" as const,
      label: "Нижняя",
      factor: 1,
      blurb: "Дешевле уже не сходится по времени",
      includes: ["базовое выполнение работы", "без запаса на отмены", "минимум для цели дохода"],
    },
    {
      id: "comfort" as const,
      label: "Рабочая",
      factor: 1.35,
      blurb: "С этой цены остаётся запас",
      includes: ["услуга целиком", "подготовка", "запас на простой"],
    },
    {
      id: "premium" as const,
      label: "Смелая",
      factor: 1.8,
      blurb: "Для клиентов, которым важен результат, а не скидка",
      includes: ["приоритет в записи", "больше внимания", "меньше торга"],
    },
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
      includes: tier.includes,
    };
  });

  const survive = tiers[0];
  const comfort = tiers[1];
  const name = input.serviceName.trim() || "услуга";
  const storyCaption = `Цена за «${name}» — от ${comfort.service.toLocaleString("ru-RU")} ₽. Ниже её съедают налоги, окна между клиентами и время работы.`;
  const monthlyGapAmount = roundMoney((comfort.service - survive.service) * servicesPerMonth);
  const rationale = [
    `В месяц у вас примерно ${billableHours.toFixed(1)} оплачиваемых часов.`,
    `Чтобы выйти на цель, час должен стоить от ${roundMoney(costPerHour).toLocaleString("ru-RU")} ₽.`,
    `Для услуги на ${serviceMinutes} мин рабочая цена получается ${comfort.service.toLocaleString("ru-RU")} ₽.`,
  ];
  const clientMessage = `«${name}» стоит ${comfort.service.toLocaleString("ru-RU")} ₽. В цену входит время работы, подготовка и окна между записями.`;
  const objectionReply =
    "Если клиент говорит «дорого», не снижайте цену сразу. Предложите короткий формат или уберите часть работы из услуги.";

  return {
    billableHours,
    costPerHour,
    servicesPerMonth,
    tiers,
    storyCaption,
    rationale,
    packageIncludes,
    clientMessage,
    objectionReply,
    monthlyGap: {
      amount: monthlyGapAmount,
      note: `Если брать нижнюю цену вместо рабочей, в месяц недобор около ${monthlyGapAmount.toLocaleString("ru-RU")} ₽.`,
    },
    market: buildMarket(input, comfort.service),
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
