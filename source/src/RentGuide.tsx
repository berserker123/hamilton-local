import React from 'react';
import { BilingualTitle } from './BilingualTitle';
import { DirectoryTable } from './DirectoryTable';
import RENT from './data/rent-sa2.json';

type T = (zh: string, en: string) => string;

// Median weekly rent by Stats NZ area (SA2 2019), all dwelling types, from MBIE's quarterly bond data.
// Areas with fewer than RENT.minBonds new bonds in the quarter are left out. Bedroom splits are too thin per area to show.
export function RentGuide({ t }: { t: T }) {
  const head = [t('分区', 'Area'), t('周租中位数（纽币）', 'Median weekly rent ($)'), t('中间一半租金（纽币）', 'Middle half ($)'), t('新登记租约', 'New bonds')];
  const rows = RENT.areas.map(a => [a.name, String(a.median), a.lq + '–' + a.uq, String(a.bonds)]);
  const labels = {
    table: t('汉密尔顿各区租金', 'Hamilton rents by area'),
    search: t('搜索分区，如 Flagstaff', 'Search an area, e.g. Flagstaff'),
    all: t('全部', 'All'),
    note: t('2026 年第三季度（7 至 9 月）新登记的租约，含全部房型。点表头可排序。', 'Bonds lodged in the September 2026 quarter, all dwelling types. Tap a heading to sort.'),
    shown: (n: number, total: number) => t(`显示 ${n} / ${total} 个分区`, `Showing ${n} of ${total} areas`),
    sortBy: (name: string) => t('按' + name + '排序', 'Sort by ' + name),
    empty: t('没有找到这个分区。分区用的是统计局的名字，可以试试只输入前几个字母。', 'No matching area. Areas use Stats NZ names; try the first few letters.'),
    show: t('显示', 'Show'), details: t('详情', 'Details'),
    viewLabel: t('显示方式', 'View'), viewTable: t('表格', 'Table'), viewCards: t('卡片', 'Cards'),
  };
  return <section id="rent" className="v25-directory v25-directory-group">
    <div className="v25-directory-heading">
      <BilingualTitle as="h2" zh="各区租金参考" en="Rents by area" t={t} />
      <p>{t('看看汉密尔顿各区一般租多少。数字是政府押金登记里的周租金中位数，比挂牌价更接近实际签约的租金。', 'What renting usually costs across Hamilton: median weekly rents from government bond records, closer to agreed rents than advertised prices.')}</p>
    </div>
    <DirectoryTable head={head} rows={rows} labels={labels} />
    <div className="v25-directory-heading">
      <h3>{t('怎么看这张表', 'Reading this table')}</h3>
      <p>{t('· 包含独立屋、公寓、单间等全部房型，所以小户型多的区（例如大学附近的 Greensboro）中位数会偏低，不代表整套房便宜。', '· All dwelling types are included, so areas with many rooms and small units (such as Greensboro near the university) show lower medians.')}</p>
      <p>{t(`· 一个季度新登记少于 ${RENT.minBonds} 份租约的分区没有列出，数字太少不可靠。`, `· Areas with fewer than ${RENT.minBonds} new bonds in the quarter are left out as too few to rely on.`)}</p>
      <p>{t('· 分区是统计局的划分，和平时说的区名不完全一样，例如 Flagstaff、Rototuna 都拆成了几块。', '· Areas are Stats NZ divisions and do not always match everyday suburb names; Flagstaff and Rototuna are split into several parts.')}</p>
      <p>{t('· 想按几房、房型查，或看更新的数据，请用 Tenancy Services 的市场租金查询。', '· For rents by bedrooms or dwelling type, or newer figures, use the Tenancy Services market rent tool.')}</p>
      <p><a className="sb-action" href="https://www.tenancy.govt.nz/rent-bond-and-bills/market-rent/" target="_blank" rel="noopener noreferrer">{t('市场租金查询', 'Market rent tool')}</a> <a className="sb-action" href={RENT.sourceUrl} target="_blank" rel="noopener noreferrer">{t('原始押金数据', 'Original bond data')}</a></p>
      <p className="hl-table-note">{t('数据来源：新西兰商业、创新与就业部（MBIE）Tenancy Services 押金数据，按 CC BY 3.0 NZ 许可使用；本站按分区整理，未改动数值。', 'Source: Ministry of Business, Innovation and Employment (MBIE), Tenancy Services rental bond data, used under CC BY 3.0 NZ. Arranged by area by Hamilton Local; figures unchanged.')}</p>
    </div>
  </section>;
}
