import React from 'react';
import { ArrowRight, ArrowUpRight, Car, Bus, TrainFront, Plane, Users } from 'lucide-react';
import { GOSPLIT_GO_PATH, GOSPLIT_EXTRA } from './gosplit-config.mjs';
import { TRAVEL_PATH, TRAVEL_CHECKED } from './travel-data.mjs';

type T = (zh: string, en: string) => string;
/** Language pick without the site's place-name expansion (the copy already names places). */
const plain = (t: T): T => (zh, en) => (t('中', 'en') === 'en' ? en : zh);

/** Marks a fact that still needs checking. Kept visible on purpose until Frank confirms each one. */
function Todo({ t, note }: { t: T; note?: [string, string] }) {
  return <span className="hl-travel-todo" data-todo="">{t('TODO: 待核实', 'TODO: to be checked')}{note ? ' · ' + t(note[0], note[1]) : ''}</span>;
}

/**
 * Reusable GoSplit recommendation. Every link goes through /go/gosplit/ so clicks are counted.
 * `compact` is for dropping into other articles (airport, international students…).
 */
export function GoSplitCard({ t, compact = false }: { t: T; compact?: boolean }) {
  t = plain(t);
  return <aside className={'hl-gosplit' + (compact ? ' hl-gosplit-compact' : '')} aria-label={t('GoSplit 拼车（合作推荐）', 'GoSplit carpooling (partner)')} data-testid="gosplit-card">
    <p className="hl-gosplit-label">{t('合作推荐', 'Partner pick')}</p>
    <h3>{t('GoSplit 拼车', 'GoSplit carpooling')}</h3>
    <p>{t('新西兰的拼车 App，支持中文和英文。有车的人发布行程，顺路的人一起坐车、分摊油费。有汉密尔顿 ⇄ 奥克兰的线路。', 'A New Zealand carpooling app in Chinese and English. Drivers post trips; people heading the same way ride along and share fuel costs. Hamilton ⇄ Auckland trips are on it.')}</p>
    {!compact && <ul>
      <li>{t('适合：没车、一个人出行、想和别人分摊路费的人。', 'Good for: no car, travelling alone, or happy to share costs.')}</li>
      <li>{t('怎么用：点下面的按钮打开 GoSplit 网页版（手机、电脑都能用）→ 搜出发地和目的地 → 注册后选行程预订，和司机约好上车地点。车费在线上用信用卡付，不收现金。', 'How: tap the button below to open GoSplit on the web (phone or computer), search your route, sign up, book a trip and agree the pick-up spot with the driver. You pay by card online, no cash.')}</li>
      <li>{t('价格：只分摊成本，不是商业载客。GoSplit 规定司机每公里最多收 0.73 纽币，由同车乘客分摊，另可能有预订费；App 会按距离和油价给建议价。', 'Price: cost sharing, not a commercial ride. GoSplit caps driver payments at $0.73 per km, shared by the passengers, and a booking fee may apply; the app suggests a fare from distance and fuel cost.')}</li>
      <li>{t('安全：司机要上传驾照和车辆信息，乘客也要验证身份；上车前可以看对方的评分和评价。', 'Safety: drivers upload their licence and vehicle details and passengers verify their identity; you can see ratings and reviews before you accept a ride.')}</li>
    </ul>}
    <a className="hl-gosplit-cta" href={GOSPLIT_GO_PATH} data-gosplit-link="">{t('打开 GoSplit', 'Open GoSplit')}<ArrowUpRight aria-hidden="true" /></a>
    {!compact && <p className="hl-gosplit-links" data-testid="gosplit-links">
      <a href={GOSPLIT_EXTRA.site.path} data-gosplit-link="site">{t('GoSplit 官网', 'GoSplit website')}<ArrowUpRight aria-hidden="true" /></a>
      <a href={GOSPLIT_EXTRA.ios.path} data-gosplit-link="ios">{t('iPhone 下载（App Store）', 'iPhone (App Store)')}<ArrowUpRight aria-hidden="true" /></a>
      <a href={GOSPLIT_EXTRA.android.path} data-gosplit-link="android">{t('安卓下载（Google Play）', 'Android (Google Play)')}<ArrowUpRight aria-hidden="true" /></a>
    </p>}
    {compact && <a className="hl-gosplit-more" href={TRAVEL_PATH}>{t('对比各种去奥克兰的方式', 'Compare ways to get to Auckland')}<ArrowRight aria-hidden="true" /></a>}
  </aside>;
}

/** Homepage: a full-width travel-guide card. Weekend events keeps the compact text link. */
export function TravelLink({ t, variant = 'default' }: { t: T; variant?: 'default' | 'events' }) {
  t = plain(t);
  if (variant === 'events') {
    return <p className="hl-travel-link" data-testid="travel-link"><a href={TRAVEL_PATH}><Car aria-hidden="true" />{t('去奥克兰看活动？开车、拼车、大巴、火车怎么选', 'Going to an Auckland event? Driving, carpool, bus or train')}<ArrowRight aria-hidden="true" /></a></p>;
  }
  return <a className="sb-card hl-travel-home" href={TRAVEL_PATH} data-testid="travel-link">
    <span className="hl-travel-home-icon" aria-hidden="true"><Bus /></span>
    <span className="hl-travel-home-copy">
      <strong>{t('去奥克兰怎么走？', 'Getting to Auckland?')}</strong>
      <span>{t('大巴、火车、拼车怎么选', 'Coach, train or carpool — how to choose')}</span>
    </span>
    <ArrowRight aria-hidden="true" />
  </a>;
}

/**
 * 本地生活 › 出行 (Frank 2026-12-01). One card per destination guide; Auckland is the lead.
 * Add Rotorua, Tauranga, Taupō here as their guides are written. No "coming soon" cards.
 */
export function TravelHub({ t }: { t: T }) {
  t = plain(t);
  return <div data-testid="travel-hub">
    <div className="v25-directory-heading"><h2>{t('出行', 'Getting around')}</h2><p>{t('从汉密尔顿出发，去周边城市怎么走、花多少钱。', 'Getting from Hamilton to nearby cities: how to go and what it costs.')}</p></div>
    <a className="sb-card hl-travel-hub-lead" href={TRAVEL_PATH} data-testid="travel-hub-auckland">
      <span className="hl-travel-hub-kicker">{t('汉密尔顿 → 奥克兰', 'Hamilton → Auckland')}</span>
      <h3>{t('去奥克兰怎么走？交通方式全攻略', 'Hamilton to Auckland: every way to get there')}</h3>
      <p>{t('开车、拼车、大巴、火车、机场接送，花费和时间放在一张表里比；赶飞机、去领馆、看演出各怎么走。', 'Driving, carpool, coach, train and airport shuttles compared on cost and time, plus what suits flights, the consulate and late events.')}</p>
      <span className="hl-travel-hub-more">{t('看攻略', 'Read the guide')}<ArrowRight aria-hidden="true" /></span>
    </a>
  </div>;
}

type Row = { id: string; Icon: typeof Car; name: [string, string]; cost: React.ReactNode; time: React.ReactNode; ease: [string, string]; who: [string, string] };

export function TravelAuckland({ t }: { t: T }) {
  t = plain(t);
  const rows: Row[] = [
    { id: 'drive', Icon: Car, name: ['自己开车', 'Drive yourself'],
      cost: <>{t('单程油费约 29 纽币（按 112 公里、百公里 8 升、全国平均 91 号汽油 3.24 纽币/升估算，油价为 MBIE 11 月 20 日当周数据），另加停车费：机场停车按天数和停车场不同收费，在机场官网 ParkAKL 输入日期查价', 'About $29 fuel one way (112 km at 8 L/100 km and the national average regular petrol price of $3.24/L, MBIE week to 20 Nov), plus parking: airport parking depends on days and car park; check prices on ParkAKL')}</>,
      time: <>{t('到机场约 112 公里，Google 地图估算一般 1 小时 15 分–1 小时 40 分，堵车会更久', 'About 112 km to the airport; Google Maps usually estimates 1 h 15 min–1 h 40 min, longer in heavy traffic')}</>,
      ease: ['最自由，时间自己定；高峰期容易堵', 'Most flexible; peak traffic can be slow'],
      who: ['有车、一家人出行、要拉很多东西', 'Families, big shops, anyone with a car'] },
    { id: 'carpool', Icon: Users, name: ['拼车（GoSplit）', 'Carpool (GoSplit)'],
      cost: <>{t('和司机分摊成本，按行程定；司机每公里最多收 0.73 纽币，由同车乘客分摊，另可能有预订费', 'Share costs with the driver, set per trip; drivers can take at most $0.73 per km, shared by the passengers, plus a possible booking fee')}</>,
      time: <>{t('和开车差不多', 'About the same as driving')}</>,
      ease: ['时间、上车地点和司机约；要提前预订', 'Time and pick-up agreed with the driver; book ahead'],
      who: ['没车、一个人出行、想省路费', 'No car, solo trips, sharing costs'] },
    { id: 'bus', Icon: Bus, name: ['InterCity 大巴', 'InterCity coach'],
      cost: <>{t('到市区单程约 22–51 纽币，GOLD 座更贵；票价随日期和余票变（以 2026-12-08 周二为例）', 'About $22–$51 one way to the city, GOLD seats more; fares vary by day and seats left (example: Tue 8 Dec 2026)')}</>,
      time: <>{t('到奥克兰市区约 1 小时 35 分–2 小时 35 分，看班次；直达机场约 1 小时 45 分（官网）', 'About 1 h 35 min–2 h 35 min to the city depending on the service; about 1 h 45 min direct to the airport (InterCity)')}</>,
      ease: ['每天多班（例：12-08 共 9 个出发时间，最早 4:20，最晚 19:20）；汉密尔顿 Transport Centre（Bryce St 与 Anglesea St 路口）上车；市区终点 SkyCity（102 Hobson St）', 'Many a day (e.g. 9 departures on 8 Dec, 4:20 am to 7:20 pm); board at Hamilton Transport Centre (Bryce & Anglesea St); city stop SkyCity, 102 Hobson St'],
      who: ['一个人赶飞机、进城，行李不多不少', 'Solo trips to the airport or city'] },
    { id: 'train', Icon: TrainFront, name: ['Te Huia 火车', 'Te Huia train'],
      cost: <>{t('成人单程汉密尔顿到 The Strand：Bee Card 30 纽币，车上付现金或刷卡 50 纽币；到 Puhinui 分别是 25 / 41.50 纽币。不能提前订座，不能用 AT HOP 卡', 'Adult one way Hamilton to The Strand: $30 on Bee Card, $50 paid on board; to Puhinui $25 / $41.50. No advance seat booking; AT HOP not accepted')}</>,
      time: <>{t('Frankton 到 The Strand 约 2 小时 30 分（官网）', 'About 2 h 30 min Frankton to The Strand (Te Huia)')}</>,
      ease: ['每天都开，但班次少：以 12 月第一周为例，北上周一至周三 2 班（Frankton 6:05、14:05 开），周四周五 3 班（加 9:35），周六 2 班（7:35、9:05），周日 1 班（14:35）。回程最晚一班傍晚就开（例：周五、周六 17:40，周日 18:10 从 The Strand 开）。汉密尔顿在 Frankton、Rotokauri 上车。12-25 至 1-10 停运检修', 'Runs daily but few services: e.g. first week of December northbound Mon–Wed 2 (Frankton 6:05 am, 2:05 pm), Thu–Fri 3 (adds 9:35 am), Sat 2 (7:35, 9:05 am), Sun 1 (2:35 pm). Last train back leaves early evening (e.g. Fri and Sat 5:40 pm, Sun 6:10 pm from The Strand). Board at Frankton or Rotokauri. No service 25 Dec–10 Jan for maintenance'],
      who: ['不赶时间、想在车上坐得舒服、去市区', 'Unhurried trips into the city'] },
    { id: 'shuttle', Icon: Plane, name: ['机场接送 shuttle', 'Airport shuttle'],
      cost: <>{t('官网不公开标价，按距离、车型、时间报价；汉密尔顿到机场要在官网填表询价', 'No published price; quoted by distance, vehicle and time. For Hamilton to the airport, request a quote on their site')}</>,
      time: <>{t('门到门，和开车差不多', 'Door to door, about the same as driving')}</>,
      ease: ['在家门口上车，不用自己停车', 'Picked up at your door; no parking'],
      who: ['早班机、一家人行李多、长辈出行', 'Early flights, families with luggage, older travellers'] },
  ];
  const scenes: Array<[string, string, string, string]> = [
    ['赶飞机（奥克兰机场）', 'Catching a flight', 'InterCity 建议到机场的时间比值机时间至少早 90 分钟。早班机可以考虑机场接送或拼车。', 'InterCity suggests arriving at least 90 minutes before check-in. For early flights consider a shuttle or carpool.'],
    ['去中国驻奥克兰总领馆办证件', 'Chinese Consulate-General', '护照、旅行证要先在「中国领事」App 提交并预约，本人到场办理。领侨处在 630 Great South Road, Ellerslie。', 'Passports and travel documents need an application and booking in the 中国领事 app first, then an in-person visit. The office is at 630 Great South Road, Ellerslie.'],
    ['逛大型华人超市、购物', 'Big shops and Asian supermarkets', '东西多就开车或拼车，后备箱放得下。拼车要提前和司机说清楚会带多少东西回来。', 'Lots to carry? Drive or carpool, and tell the driver how much you will bring back.'],
    ['看专科医生', 'Specialist appointments', '预约时间是死的，按最慢的路况留出余量。', 'Appointment times are fixed, so allow for slow traffic.'],
    ['看演唱会和球赛', 'Concerts and games', '散场晚，回程先确认还有没有车：Te Huia 回程傍晚就收车，InterCity 最晚的班次也要看当天。拼车同去同回比较省心。', 'Events finish late, so check your ride home first: the last Te Huia back leaves early evening, and late InterCity services vary by day. A shared car both ways is easiest.'],
    ['接送留学生', 'International students', '开学和放假时行李多，选能放大箱子的方式，提前说好件数。', 'Term start and end mean big suitcases: choose a ride with room, and say how many bags.'],
  ];
  const tips: Array<[string, string]> = [
    ['约在好找、能停车的公共地方上车，比如商场或加油站，把时间和地点在 App 里写清楚。', 'Meet somewhere public and easy to stop, such as a mall or petrol station, and confirm the time and place in the app.'],
    ['几件行李、多大，提前告诉司机。', 'Tell the driver how many bags and how big, in advance.'],
    ['上车前核对车牌和司机信息，和 App 里的一致再上车。', 'Check the number plate and driver details match the app before you get in.'],
    ['把行程（车牌、出发时间、预计到达时间）发给家人或朋友。', 'Send your trip (plate, departure and arrival time) to family or a friend.'],
    ['预订前看清费用和取消规则。', 'Read the cost and cancellation rules before you book.'],
  ];
  const sources: Array<[string, string, string]> = [
    ['InterCity · 汉密尔顿到奥克兰机场', 'InterCity · Hamilton to Auckland Airport', 'https://www.intercity.co.nz/north-island-buses/bus-hamilton-to-auckland-airport'],
    ['InterCity · 汉密尔顿到奥克兰', 'InterCity · Hamilton to Auckland', 'https://www.intercity.co.nz/north-island-buses/bus-hamilton-to-auckland'],
    ['InterCity · 查班次和票价', 'InterCity · Timetables and fares', 'https://www.intercity.co.nz/book-a-trip'],
    ['怀卡托区议会 · Te Huia 涨价 25%（2026-06-03）', 'Waikato Regional Council · Te Huia fares up 25% (3 June 2026)', 'https://waikatoregion.govt.nz/community/whats-happening/news/regional-council-increases-te-huia-fares-25-per-cent-amid-surge-in-passenger-numbers/'],
    ['Te Huia 火车（Auckland Transport）', 'Te Huia train (Auckland Transport)', 'https://at.govt.nz/bus-train-ferry/train-services/te-huia-regional-train-service'],
    ['Te Huia 官网 · 票价', 'Te Huia · Fares', 'https://www.tehuiatrain.co.nz/fares/'],
    ['Te Huia 官网 · 时刻表与停运日期', 'Te Huia · Timetable and closures', 'https://www.tehuiatrain.co.nz/timetables/'],
    ['中国驻奥克兰总领馆 · 护照与旅行证', 'Chinese Consulate-General in Auckland · Passports', 'http://auckland.china-consulate.gov.cn/lsfw/zjfw/hzlxz_1/'],
    ['Luxury Airport Shuttles · 机场接送', 'Luxury Airport Shuttles · Airport transfers', 'https://www.luxuryairportshuttles.co.nz/services/airport-shuttles'],
    ['中国驻奥克兰总领馆 · 联系我们（地址与办公时间）', 'Chinese Consulate-General in Auckland · Contact and hours', 'https://auckland.china-consulate.gov.cn/lxwm/'],
    ['中国驻奥克兰总领馆 · 2026 年假期安排', 'Chinese Consulate-General in Auckland · 2026 closures', 'https://auckland.china-consulate.gov.cn/zytz/202512/t20251229_11788815.htm'],
    ['中国驻奥克兰总领馆 · 汉密尔顿现场办公通知（2026-10-27）', 'Chinese Consulate-General in Auckland · Hamilton service day notice', 'https://auckland.china-consulate.gov.cn/zytz/202610/t20261027_12047482.htm'],
    ['MBIE · 每周油价监测', 'MBIE · Weekly fuel price monitoring', 'https://www.mbie.govt.nz/building-and-energy/energy-and-natural-resources/energy-statistics-and-modelling/energy-statistics/weekly-fuel-price-monitoring'],
    ['ParkAKL · 奥克兰机场官方停车', 'ParkAKL · Auckland Airport parking', 'https://www.aucklandairport.co.nz/parking'],
  ];
  return <section className="hl-news-page hl-travel-page" aria-labelledby="hl-travel-title" data-testid="travel-page">
    <div className="sb-container"><article className="hl-brief-card hl-news-card hl-travel">
      <div className="hl-news-crumb"><a href="/">{t('首页', 'Home')}</a><span>/</span><a href="/living/travel/">{t('本地生活 · 出行', 'Local Living · Getting around')}</a></div>
      <h1 id="hl-travel-title" className="hl-news-title" tabIndex={-1}>{t('汉密尔顿去奥克兰怎么走？交通方式全攻略', 'Hamilton to Auckland: every way to get there')}</h1>
      <p className="hl-news-date">{t('资料核对于 ', 'Checked ')}{TRAVEL_CHECKED}{t('。班次、票价会变，出发前请以官网为准。', '. Timetables and fares change; check the operator before you go.')}</p>
      <p className="hl-travel-lead">{t('一句话：一个人去机场或市区，大巴最省心；不赶时间、想舒服点，坐火车；没车又想灵活，拼车；一家人行李多，开车或叫机场接送。', 'In short: solo to the airport or city, take the coach; unhurried, the train; no car but flexible, carpool; family with luggage, drive or book a shuttle.')}</p>

      <h2>{t('交通方式对比', 'Compare the options')}</h2>
      <div className="hl-travel-table-wrap"><table className="hl-travel-table">
        <thead><tr><th scope="col">{t('方式', 'Option')}</th><th scope="col">{t('大概花费', 'Cost')}</th><th scope="col">{t('时间', 'Time')}</th><th scope="col">{t('方便程度', 'Convenience')}</th><th scope="col">{t('适合谁', 'Best for')}</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id} data-travel-row={row.id}>
          <th scope="row"><row.Icon aria-hidden="true" />{t(...row.name)}</th>
          <td data-label={t('大概花费', 'Cost')}>{row.cost}</td>
          <td data-label={t('时间', 'Time')}>{row.time}</td>
          <td data-label={t('方便程度', 'Convenience')}>{t(...row.ease)}</td>
          <td data-label={t('适合谁', 'Best for')}>{t(...row.who)}</td>
        </tr>)}</tbody>
      </table></div>
      <p className="hl-travel-note">{t('InterCity 去机场的车停国内和国际航站楼；也可以在 Manukau 换 AT 380 Airporter 机场巴士（官网说换乘费用含在车票里）。坐 Te Huia 的话，在 Puhinui 下车可以换 AirportLink 巴士去机场，也可以换奥克兰的火车（奥克兰这段用 AT HOP 卡或银行卡感应付款）。', 'InterCity airport coaches stop at both terminals; you can also change at Manukau to the AT 380 Airporter (InterCity says the transfer is included). On Te Huia, change at Puhinui for the AirportLink bus to the airport or for Auckland trains (pay with AT HOP or contactless there).')}</p>

      <h2>{t('拼车', 'Carpooling')}</h2>
      <GoSplitCard t={t} />

      <h2>{t('拼车小贴士', 'Carpool tips')}</h2>
      <ul className="hl-travel-tips">{tips.map(([zh, en]) => <li key={en}>{t(zh, en)}</li>)}</ul>

      <h2>{t('常见出行场景', 'Common trips')}</h2>
      <div className="hl-travel-scenes">{scenes.map(([zh, en, tipZh, tipEn]) => <div className="hl-travel-scene" key={en}><h3>{t(zh, en)}</h3><p>{t(tipZh, tipEn)}</p></div>)}</div>
      <p className="hl-travel-note">{t('总领馆领侨处（护照、签证、公证）：工作日上午 9:00–11:30 只收件，下午 2:00–4:00 只取证；2026 年 12 月 25 日、28 日闭馆。总领馆有时会来汉密尔顿现场办公（最近一次是 2026 年 11 月 21 日，在 Claudelands 的 The Settlement Centre Waikato），出发前先看官网「重要通知」，也许不用跑奥克兰。', 'Consulate passport, visa and notary office: weekdays 9:00–11:30 am applications only, 2:00–4:00 pm collection only; closed 25 and 28 December 2026. The consulate sometimes holds service days in Hamilton (most recently 21 November 2026 at The Settlement Centre Waikato, Claudelands), so check its notices before driving up.')}</p>

      <div className="hl-talk-source"><p>{t('资料来源', 'Sources')}</p>{sources.map(([zh, en, url]) => <p key={url}><a href={url} target="_blank" rel="noopener noreferrer">{t(zh, en)}</a></p>)}<p>{t('Hamilton Local 与 GoSplit 有推广合作，GoSplit 区块标为「合作推荐」。其他交通方式没有合作关系。', 'Hamilton Local has a promotional partnership with GoSplit, marked “Partner pick”. We have no partnership with the other options.')}</p><p>{t('GoSplit 的价格、安全和下载信息来自 GoSplit 官网的介绍和常见问题（2026-12-01 查看）。', 'GoSplit pricing, safety and download details are from the GoSplit website and FAQ (checked 1 Dec 2026).')}</p></div>
    </article></div>
  </section>;
}
