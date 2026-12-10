// 家庭补贴导航：问卷判断逻辑与四项补贴资料。
// 全部在浏览器里计算，不上传、不保存任何答案。
// 所有数字来自政府官网，核对日期见 CHECKED_ON；每年 4 月 1 日前重查。
// 方案：source/docs/family-benefits-plan.md

export const CHECKED_ON = '2026-12-08';

export type Visa = 'citizen' | 'pr' | 'resident' | 'temporary' | 'unsure';
export type Stay = 'lt6' | '6to12' | 'gt12';
export type Age = 'under3' | '3to5' | 'school';
export type Care = 'ece' | 'oscar' | 'none';
export type Income = 'lt79' | '79to125' | '125to160' | '160to229' | 'gt229' | 'unsure';

export type Answers = {
  visa?: Visa;
  stay?: Stay;
  ages: Age[];
  care: Care[];
  working?: boolean;
  income?: Income;
};

export type Status = 'likely' | 'reduced' | 'check' | 'unlikely';
export type Text = { zh: string; en: string };
export type BenefitId = 'ece20' | 'familyboost' | 'beststart' | 'childcare' | 'oscar';
export type Result = { id: BenefitId; status: Status; reasons: Text[] };

type Option<V> = { value: V; zh: string; en: string };
export type Question =
  | { id: 'visa'; zh: string; en: string; multi: false; options: Option<Visa>[] }
  | { id: 'stay'; zh: string; en: string; multi: false; options: Option<Stay>[] }
  | { id: 'ages'; zh: string; en: string; multi: true; options: Option<Age>[] }
  | { id: 'care'; zh: string; en: string; multi: true; options: Option<Care>[] }
  | { id: 'working'; zh: string; en: string; multi: false; options: Option<'yes' | 'no'>[] }
  | { id: 'income'; zh: string; en: string; multi: false; hintZh: string; hintEn: string; options: Option<Income>[] };

export const QUESTIONS: Question[] = [
  { id: 'visa', zh: '你的签证身份', en: 'Your immigration status', multi: false, options: [
    { value: 'citizen', zh: '新西兰公民', en: 'NZ citizen' },
    { value: 'pr', zh: '永久居民（永久居民签证）', en: 'Permanent resident' },
    { value: 'resident', zh: '居民签证（非永久）', en: 'Resident visa (not permanent)' },
    { value: 'temporary', zh: '工签、学签等临时签证', en: 'Work, student or other temporary visa' },
    { value: 'unsure', zh: '不确定', en: 'Not sure' },
  ] },
  { id: 'stay', zh: '在新西兰住了多久', en: 'How long you have lived in NZ', multi: false, options: [
    { value: 'lt6', zh: '不到 6 个月', en: 'Under 6 months' },
    { value: '6to12', zh: '6–12 个月', en: '6–12 months' },
    { value: 'gt12', zh: '12 个月以上', en: 'Over 12 months' },
  ] },
  { id: 'ages', zh: '孩子的年龄（可多选）', en: "Your children's ages (choose all that apply)", multi: true, options: [
    { value: 'under3', zh: '3 岁以下', en: 'Under 3' },
    { value: '3to5', zh: '3–5 岁', en: '3–5' },
    { value: 'school', zh: '已上学、14 岁以下', en: 'At school, under 14' },
  ] },
  { id: 'care', zh: '孩子上什么（可多选）', en: 'What your children attend (choose all that apply)', multi: true, options: [
    { value: 'ece', zh: '持牌幼儿园或家庭式托儿', en: 'Licensed early learning or home-based care' },
    { value: 'oscar', zh: '课后班或假期班', en: 'Before/after-school or holiday programme' },
    { value: 'none', zh: '都没有', en: 'None of these' },
  ] },
  { id: 'working', zh: '你和伴侣是否都在工作、读书或培训', en: 'Are you (and your partner) working, studying or training?', multi: false, options: [
    { value: 'yes', zh: '是', en: 'Yes' },
    { value: 'no', zh: '否', en: 'No' },
  ] },
  { id: 'income', zh: '家庭税前年收入大概多少', en: 'Rough household income before tax, per year', multi: false,
    hintZh: '只用来粗略判断，答案不会离开你的浏览器。', hintEn: 'Used only for a rough check. Your answer never leaves your browser.', options: [
    { value: 'lt79', zh: '$79,000 以下', en: 'Under $79,000' },
    { value: '79to125', zh: '$79,000–$125,000', en: '$79,000–$125,000' },
    { value: '125to160', zh: '$125,000–$160,000', en: '$125,000–$160,000' },
    { value: '160to229', zh: '$160,000–$229,000', en: '$160,000–$229,000' },
    { value: 'gt229', zh: '$229,000 以上', en: 'Over $229,000' },
    { value: 'unsure', zh: '不确定 / 不想说', en: 'Not sure / prefer not to say' },
  ] },
];

export function isComplete(a: Answers): boolean {
  return !!a.visa && !!a.stay && a.ages.length > 0 && a.care.length > 0 && a.working !== undefined && !!a.income;
}

// 结果从好到差排序；多个条件取最差的那个。
const RANK: Record<Status, number> = { likely: 0, reduced: 1, check: 2, unlikely: 3 };
function worst(a: Status, b: Status): Status { return RANK[b] > RANK[a] ? b : a; }

function judge(id: BenefitId, steps: [Status, Text | null][]): Result {
  const status = steps.reduce<Status>((acc, [s]) => worst(acc, s), 'likely');
  // 「可能不符合」时只列导致不符合的原因，其他提示（例如会减少）此时只会让人糊涂。
  const reasons = steps.filter(([s, r]) => r && (status !== 'unlikely' || s === 'unlikely')).map(([, r]) => r as Text);
  return { id, status, reasons };
}

const INCOME_UNSURE: Text = { zh: '你没有选收入，金额和资格要按官网的收入线自己核对。', en: 'No income given, so check the income limits on the official site.' };

/** 公民 / 永久居民才能领的三项（Best Start、托儿补贴、OSCAR）共用的签证判断。 */
function residentOnly(visa: Visa | undefined): [Status, Text | null] {
  if (visa === 'citizen' || visa === 'pr') return ['likely', null];
  if (visa === 'temporary') return ['unlikely', { zh: '只持临时签证的不能领。', en: 'Not available on a temporary visa only.' }];
  if (visa === 'resident') return ['check', { zh: '持居民签证（非永久）能不能领，官网写得不够清楚，请向官方确认。', en: 'The official pages are unclear for resident visas that are not permanent. Please confirm with them.' }];
  return ['check', { zh: '先确认你的签证身份：这一项要求公民或永久居民。', en: 'Check your status first: this needs citizenship or permanent residence.' }];
}

/** 托儿补贴和 OSCAR 用同一套周收入线：1 个孩子约年 $125,000 停，2 个约 $142,900，3 个及以上约 $160,700。 */
function childcareIncome(income: Income | undefined): [Status, Text | null] {
  if (income === 'lt79' || income === '79to125') return ['likely', null];
  if (income === '125to160') return ['check', { zh: '这个收入段能不能领要看孩子数（2 个孩子约年收入 $142,900 停，3 个及以上约 $160,700 停）。', en: 'In this range it depends on how many children you have (about $142,900 a year for 2 children, $160,700 for 3 or more).' }];
  if (income === '160to229' || income === 'gt229') return ['unlikely', { zh: '收入超过了官网的收入线（3 个及以上孩子约年收入 $160,700 停）。', en: 'Income is above the official limit (about $160,700 a year even with 3 or more children).' }];
  return ['check', INCOME_UNSURE];
}

export function evaluate(a: Answers): Result[] {
  const has = <V,>(list: V[], v: V) => list.includes(v);
  const preschool = has(a.ages, 'under3') || has(a.ages, '3to5');
  const atEce = has(a.care, 'ece');

  const ece20 = judge('ece20', [
    has(a.ages, '3to5') ? ['likely', null] : ['unlikely', { zh: '只给 3、4、5 岁的孩子。', en: 'Only for children aged 3, 4 or 5.' }],
    atEce ? ['likely', null] : ['unlikely', { zh: '孩子要在持牌幼儿园或家庭式托儿报名后才能用。', en: 'Your child needs to be enrolled at a licensed service.' }],
    ['likely', { zh: '官网没有列签证限制，入园前请向幼儿园确认。', en: 'No visa condition is listed officially. Confirm with the centre before enrolling.' }],
  ]);

  const familyboost = judge('familyboost', [
    preschool ? ['likely', null] : ['unlikely', { zh: '只给 5 岁及以下的孩子。', en: 'Only for children aged 5 and under.' }],
    atEce ? ['likely', null] : ['unlikely', { zh: '要有持牌幼儿园的费用才能报。', en: 'You need fees from a licensed early learning service.' }],
    a.stay === 'lt6'
      ? ['check', { zh: '要求是新西兰税务居民：住满 183 天，或在新西兰有常住的家。住不到 6 个月的，先确认自己算不算。', en: 'You must be an NZ tax resident: over 183 days here, or a permanent place of abode. Check whether you qualify yet.' }]
      : ['likely', { zh: '官网只要求是新西兰税务居民，没有列签证要求。', en: 'The only residence test listed is NZ tax residency, not visa type.' }],
    a.income === 'lt79' || a.income === '79to125' ? ['likely', null]
      : a.income === '125to160' || a.income === '160to229' ? ['reduced', { zh: '家庭季度收入超过 $35,000（约年 $140,000）后，金额会减少。', en: 'The amount reduces once household income is over $35,000 a quarter (about $140,000 a year).' }]
      : a.income === 'gt229' ? ['unlikely', { zh: '家庭季度收入到 $57,286（约年 $229,100）就不能领了。', en: 'It stops at $57,286 a quarter (about $229,100 a year).' }]
      : ['check', INCOME_UNSURE],
  ]);

  const beststart = judge('beststart', [
    has(a.ages, 'under3') ? ['likely', null] : ['unlikely', { zh: '只给 3 岁以下的孩子。', en: 'Only for children under 3.' }],
    residentOnly(a.visa),
    a.stay === 'gt12' ? ['likely', null] : ['check', { zh: '要求曾在新西兰连续住满 12 个月（以前住满过也算）。', en: 'You must have lived in NZ for 12 months in a row at some point.' }],
    a.income === 'lt79' ? ['likely', null]
      : a.income === 'unsure' || !a.income ? ['check', INCOME_UNSURE]
      : ['reduced', { zh: '家庭年收入超过 $79,000 会减少（2026-04-01 以前出生的孩子，第一年不看收入）。', en: 'It reduces above $79,000 a year (no income test in the first year for children born before 1 April 2026).' }],
  ]);

  const childcare = judge('childcare', [
    preschool ? ['likely', null] : ['unlikely', { zh: '只给 5 岁以下的孩子。', en: 'Only for children under 5.' }],
    atEce ? ['likely', null] : ['unlikely', { zh: '孩子要上批准的幼儿园或家庭式托儿，每周至少 3 小时。', en: 'Your child must attend an approved service for at least 3 hours a week.' }],
    residentOnly(a.visa),
    childcareIncome(a.income),
    a.working === false ? ['likely', { zh: '不在工作、读书或培训的，一般每周最多补 9 小时。', en: 'If you are not working, studying or training, it usually covers up to 9 hours a week.' }] : ['likely', null],
  ]);

  const oscar = judge('oscar', [
    has(a.ages, 'school') ? ['likely', null] : ['unlikely', { zh: '只给已上学、14 岁以下的孩子。', en: 'Only for school children under 14.' }],
    has(a.care, 'oscar') ? ['likely', null] : ['unlikely', { zh: '孩子要上批准的课后班或假期班。', en: 'Your child must attend an approved OSCAR programme.' }],
    residentOnly(a.visa),
    a.working === false ? ['unlikely', { zh: '家长要在工作、读书或培训（或属于官网列的其他情况）。', en: 'Parents need to be working, studying or training (or in another listed situation).' }] : ['likely', null],
    childcareIncome(a.income),
  ]);

  return [ece20, familyboost, beststart, childcare, oscar];
}

export const STATUS_LABEL: Record<Status, Text> = {
  likely: { zh: '你可能符合', en: 'You may qualify' },
  reduced: { zh: '你可能符合，但金额会减少', en: 'You may qualify, at a reduced rate' },
  check: { zh: '需要确认', en: 'Needs checking' },
  unlikely: { zh: '你可能不符合', en: 'You may not qualify' },
};

export type Source = { label: string; url: string; updated: string };
export type Benefit = {
  id: BenefitId;
  zh: string; en: string;
  agencyZh: string; agencyEn: string;
  whoZh: string; whoEn: string;
  points: Text[];
  steps: Text[];
  watch: Text[];
  sources: Source[];
};

export const BENEFITS: Benefit[] = [
  {
    id: 'ece20', zh: '20 小时免费早教', en: '20 Hours ECE',
    agencyZh: '教育部', agencyEn: 'Ministry of Education',
    whoZh: '3、4、5 岁、在持牌幼儿园或家庭式托儿报名的孩子', whoEn: 'Children aged 3, 4 or 5 enrolled at a licensed service',
    points: [
      { zh: '每周最多 20 小时、每天最多 6 小时由政府出钱，这些时间幼儿园不能收学费。', en: 'Up to 20 hours a week and 6 hours a day are funded; no fees can be charged for those hours.' },
      { zh: '从 3 岁生日当天开始；6 岁生日前一天或入小学前最后一天结束，以先到者为准。', en: 'Starts on the 3rd birthday; ends the day before the 6th birthday or the last day before starting school, whichever is first.' },
      { zh: '超出的时间、报名费和排队费要自己付；optional charges 只有报名时同意了才要付。', en: 'Extra hours, enrolment and waiting-list fees are not covered. Optional charges apply only if you agreed to them.' },
    ],
    steps: [
      { zh: '不用向政府申请，直接在幼儿园报名。', en: 'No government application: enrol with the centre.' },
      { zh: '报名时告诉幼儿园要用 20 小时，签好每周哪几天、几点到几点算免费时间。', en: 'Tell the centre you want 20 Hours ECE and agree which days and times are funded.' },
    ],
    watch: [
      { zh: '官网没有列签证限制，但也没有明说持签证的孩子都能用。入园前请向幼儿园确认。', en: 'No visa condition is listed, but none is ruled out either. Confirm with the centre.' },
    ],
    sources: [
      { label: '教育部 · 20 小时免费早教', url: 'https://www.education.govt.nz/parents-and-caregivers/early-learning/available-assistance/20-hours-funding-early-childhood-education', updated: '2025-10-09' },
      { label: '教育部经费手册 · 4-1 资格', url: 'https://www.education.govt.nz/education-professionals/early-learning/funding-and-financials/chapter-4-20-hours-early-childhood-education/4-1-funding-eligibility', updated: '2025-03-06' },
    ],
  },
  {
    id: 'familyboost', zh: 'FamilyBoost 托儿费返还', en: 'FamilyBoost',
    agencyZh: '税务局（IRD）', agencyEn: 'Inland Revenue (IRD)',
    whoZh: '有 5 岁及以下孩子、付持牌幼儿园费用的家庭', whoEn: 'Families paying licensed early learning fees for children aged 5 and under',
    points: [
      { zh: '家庭季度收入低于 $35,000：返还托儿费的 40%，每季度最多 $1,560。', en: 'Household income under $35,000 a quarter: 40% of fees back, up to $1,560 a quarter.' },
      { zh: '季度收入在 $35,000–$57,286 之间：最高额每超出 $1 减 7 分；到 $57,286 就不能领了。', en: 'Between $35,000 and $57,286 a quarter, the maximum reduces by 7 cents per dollar; it stops at $57,286.' },
      { zh: '官网只要求是新西兰税务居民（12 个月内住满 183 天，或在新西兰有常住的家），没有列签证要求。', en: 'The only residence test listed is NZ tax residency (over 183 days in 12 months, or a permanent place of abode).' },
    ],
    steps: [
      { zh: '在 myIR 注册 FamilyBoost，只需注册一次。', en: 'Register for FamilyBoost in myIR (once only).' },
      { zh: '每个季度结束后，在 myIR 选 Claim FamilyBoost，上传幼儿园的季度账单或发票。', en: 'After each quarter ends, choose Claim FamilyBoost in myIR and upload the quarterly statement or invoices.' },
      { zh: '要准备孩子的姓名、生日、IRD 号码，幼儿园的名称、地址和执照号，以及新西兰银行账户。', en: "Have your children's names, birth dates and IRD numbers, the centre's name, address and licence number, and an NZ bank account." },
    ],
    watch: [
      { zh: '季度没结束不能提前报；每个季度单独报，4 年内都能补报。多数 15 个工作日内到账。', en: 'You cannot claim mid-quarter. Each quarter is claimed separately, up to 4 years back. Most refunds arrive within 15 working days.' },
      { zh: '有工资以外收入的，要先交年度报税表才能报。', en: 'With income other than salary or wages, file your income tax return first.' },
      { zh: '从 Work and Income 领的托儿补贴，不能算进可报的费用里。', en: 'Childcare Subsidy from Work and Income cannot be included in the fees you claim.' },
    ],
    sources: [
      { label: 'IRD · 谁能领 FamilyBoost', url: 'https://www.ird.govt.nz/familyboost/can-you-get-familyboost', updated: '2026-03-02' },
      { label: 'IRD · 能领多少', url: 'https://www.ird.govt.nz/familyboost/how-much-familyboost-can-you-claim', updated: '2026-04-09' },
      { label: 'IRD · 怎么申报', url: 'https://www.ird.govt.nz/familyboost/claim-your-familyboost', updated: '2026-03-02' },
      { label: 'IRD · 税务居民身份', url: 'https://www.ird.govt.nz/international-tax/individuals/tax-residency-status-for-individuals', updated: '2026-06-25' },
    ],
  },
  {
    id: 'beststart', zh: 'Best Start 育儿补贴', en: 'Best Start',
    agencyZh: '税务局（IRD），属于 Working for Families', agencyEn: 'Inland Revenue (IRD), part of Working for Families',
    whoZh: '3 岁以下的孩子，家长是公民或居民', whoEn: 'Children under 3, with a citizen or resident parent',
    points: [
      { zh: '每周最多 $77（一年最多 $4,041），一直领到孩子 3 岁。', en: 'Up to $77 a week ($4,041 a year) until the child turns 3.' },
      { zh: '家庭年收入超过 $79,000 开始减少（官网举例用的减少比例是 21%）。', en: 'It reduces when family income is over $79,000 a year (the official example uses a 21% rate).' },
      { zh: '2026-04-01 及以后出生的孩子，第一年就看收入；这天以前出生的，第一年全额。第二、三年都看收入。', en: 'Children born on or after 1 April 2026 are income-tested from year one; earlier births get the full amount in year one. Years two and three are income-tested.' },
    ],
    steps: [
      { zh: '已经领 Working for Families 的：在 myIR 的 Family and income details 里加孩子就行。', en: 'Already on Working for Families: add your child in myIR under Family and income details.' },
      { zh: '还没领的：先在 myIR 注册 Working for Families（I want to... → Register for Working for Families）。', en: 'Not yet: register for Working for Families in myIR (I want to... → Register for Working for Families).' },
      { zh: '孩子要有 IRD 号码，否则最多只能领 8 周。', en: 'Your child needs an IRD number to be paid for more than 8 weeks.' },
    ],
    watch: [
      { zh: '只持临时签证的不能领；还要求曾在新西兰连续住满 12 个月，孩子也要是居民并在新西兰。', en: 'Not available on a temporary visa only. You must have lived here 12 months in a row, and the child must be resident and in NZ.' },
      { zh: '享受临时免税（TTE）的新移民，一申请 Working for Families，TTE 就没了。', en: 'New migrants on a temporary tax exemption (TTE) lose it when they apply for Working for Families.' },
      { zh: '不能和带薪育儿假同时领。', en: 'You cannot get it at the same time as paid parental leave.' },
    ],
    sources: [
      { label: 'IRD · Best Start', url: 'https://www.ird.govt.nz/working-for-families/types/best-start', updated: '2026-02-25' },
      { label: 'IRD · 2026-04-01 起的变化', url: 'https://www.ird.govt.nz/updates/news-folder/2026/changes-to-best-start-from-1-april-2026', updated: '2026-01-29' },
      { label: 'IRD · 居住条件', url: 'https://www.ird.govt.nz/working-for-families/can-you-get-it/residency', updated: '2025-03-11' },
      { label: 'IRD · 注册 Working for Families', url: 'https://www.ird.govt.nz/working-for-families/apply/register', updated: '2026-04-01' },
    ],
  },
  {
    id: 'childcare', zh: '托儿补贴 Childcare Subsidy', en: 'Childcare Subsidy',
    agencyZh: 'Work and Income', agencyEn: 'Work and Income',
    whoZh: '5 岁以下的孩子，家长是公民或永久居民，中低收入', whoEn: 'Children under 5, citizen or permanent resident parents on low or middle incomes',
    points: [
      { zh: '按家庭周收入和孩子数分档，按小时补，直接付给幼儿园。', en: 'Paid by the hour to the provider, based on weekly family income and number of children.' },
      { zh: '家庭周税前收入到这个数就不能领了：1 个孩子 $2,404，2 个 $2,748，3 个及以上 $3,091（2026-04-01 起）。', en: 'It stops at a weekly gross family income of $2,404 (1 child), $2,748 (2) or $3,091 (3 or more), from 1 April 2026.' },
      { zh: '在工作、读书或培训的，每周最多补 50 小时；不是的，一般最多 9 小时。', en: 'Up to 50 hours a week if working, studying or training; usually up to 9 hours otherwise.' },
    ],
    steps: [
      { zh: '已经是 Work and Income 客户的，可以在 SmartStart 网上申请（要用 RealMe 登录）。', en: 'Existing clients can apply online through SmartStart (RealMe login).' },
      { zh: '新客户填 Childcare Assistance 申请表，请幼儿园填机构那一栏，再寄给 Work and Income 或送到服务中心。', en: 'New clients fill in the Childcare Assistance form, have the provider complete its section, then send it in or take it to a service centre.' },
    ],
    watch: [
      { zh: '建议提前 3–4 周申请；20 个工作日内交齐，才能从第一次联系或开始上课（以较晚者为准）那天起算。', en: 'Apply 3–4 weeks ahead. Complete it within 20 working days to be paid from first contact or the start of care, whichever is later.' },
      { zh: '和 20 小时免费的时间一般不能重叠。', en: 'It usually cannot cover the same hours as 20 Hours ECE.' },
    ],
    sources: [
      { label: 'Work and Income · 托儿补贴资格', url: 'https://www.workandincome.govt.nz/eligibility/children/childcare', updated: '2026-07-22' },
      { label: 'Work and Income · Childcare Subsidy', url: 'https://www.workandincome.govt.nz/products/a-z-benefits/childcare-subsidy.html', updated: '2026-07-24' },
      { label: 'Work and Income · 分档表', url: 'https://map.workandincome.govt.nz/map/deskfile/extra-help-information/childcare-assistance-tables/childcare-subsidy-current.html', updated: '' },
    ],
  },
  {
    id: 'oscar', zh: '课后班补贴 OSCAR', en: 'OSCAR Subsidy',
    agencyZh: 'Work and Income', agencyEn: 'Work and Income',
    whoZh: '已上学、14 岁以下的孩子，家长是公民或永久居民、在工作读书或培训', whoEn: 'School children under 14, with citizen or permanent resident parents who are working, studying or training',
    points: [
      { zh: '补课后班和假期班：上学期间每周最多 20 小时，假期每周最多 50 小时。', en: 'Covers before/after-school and holiday programmes: up to 20 hours a week in term, 50 in holidays.' },
      { zh: '收入线和托儿补贴一样：家庭周税前收入 1 个孩子 $2,404、2 个 $2,748、3 个及以上 $3,091 就不能领了。', en: 'Same income limits as Childcare Subsidy: $2,404 (1 child), $2,748 (2), $3,091 (3 or more) a week.' },
      { zh: '课程必须是经批准的 OSCAR 课程，每周至少 3 小时。', en: 'The programme must be OSCAR-approved, at least 3 hours a week.' },
    ],
    steps: [
      { zh: '填 Childcare Assistance 申请表，请课程机构填机构那一栏，再寄给 Work and Income。', en: 'Fill in the Childcare Assistance form, have the programme complete its section, then send it to Work and Income.' },
    ],
    watch: [
      { zh: '一定要在孩子第一天上课前交申请，才能从第一天起算。学校假期尤其要早交。', en: 'Apply before the first day so it covers day one. This matters most for school holidays.' },
      { zh: '孩子的另一位家长能照顾孩子的，不能领。', en: "Not available if the child's other parent or caregiver can look after them." },
    ],
    sources: [
      { label: 'Work and Income · OSCAR', url: 'https://workandincome.govt.nz/products/a-z-benefits/oscar-subsidy.html', updated: '2026-07-21' },
      { label: 'Work and Income · OSCAR 分档表', url: 'https://map.workandincome.govt.nz/map/deskfile/extra-help-information/childcare-assistance-tables/oscar-subsidy-current.html', updated: '' },
    ],
  },
];
