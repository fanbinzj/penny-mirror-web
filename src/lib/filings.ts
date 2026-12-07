import type { Locale } from "@/i18n/routing";
import type { FilingForm, FilingItem } from "@/lib/api/types";

/** Forms that register or sell new shares, amendments ("S-1/A") included: the news list labels them 增发. */
const OFFERING_FORMS: ReadonlySet<string> = new Set<FilingForm>(["424B5", "S-1", "S-3", "F-1", "F-3"]);

/** The form an amendment amends: "8-K/A" → "8-K". */
const baseForm = (form: string) => form.replace(/\/A$/, "");

export const isOffering = (form: string) => OFFERING_FORMS.has(baseForm(form));

/** An 8-K or its amendment: the filings that list their items (NewsDetail's `filingItems`). */
export const isCurrentReport = (form: string | null) => form !== null && baseForm(form) === "8-K";

/**
 * Form 8-K's items by number, in Chinese: the names penny_mirror_db gives them in the filings' Chinese
 * titles (its SecForms.kt), so an item reads the same in the title and in the list under it.
 */
const ITEMS_ZH: Readonly<Record<string, string>> = {
  "1.01": "签订重大协议",
  "1.02": "终止重大协议",
  "1.03": "破产或接管",
  "1.04": "矿山安全",
  "1.05": "重大网络安全事件",
  "2.01": "完成资产收购或处置",
  "2.02": "经营业绩和财务状况",
  "2.03": "新增直接财务义务或表外义务",
  "2.04": "触发加速或增加财务义务的事件",
  "2.05": "退出或处置活动的成本",
  "2.06": "重大资产减值",
  "3.01": "退市通知或不符合持续上市标准；转板",
  "3.02": "未注册的股权证券发行",
  "3.03": "证券持有人权利重大变更",
  "4.01": "更换审计师",
  "4.02": "此前发布的财报不可依赖",
  "5.01": "控制权变更",
  "5.02": "董事或高管变动；高管薪酬安排",
  "5.03": "修改公司章程或细则；变更财年",
  "5.04": "员工福利计划暂停交易",
  "5.05": "修改道德准则或豁免条款",
  "5.06": "壳公司状态变更",
  "5.07": "股东投票事项",
  "5.08": "股东提名董事",
  "6.01": "资产支持证券信息",
  "6.02": "资产支持证券服务商或受托人变更",
  "6.03": "资产支持证券信用增级变更",
  "6.04": "资产支持证券未按时分配",
  "6.05": "资产支持证券的证券法更新",
  "7.01": "监管公平披露（Reg FD）",
  "8.01": "其他事项",
  "9.01": "财务报表和附件",
};

/**
 * An 8-K item as EDGAR lists it, for the page: "Item 2.02: Results of Operations and Financial
 * Condition" → 2.02, 经营业绩和财务状况 on a Chinese page. A line without a number keeps its words.
 */
export function filingItem(line: string, locale: Locale): FilingItem {
  const match = /^Item\s*(\d+\.\d+)?\s*:\s*(.+)$/i.exec(line.trim());
  if (!match) return { number: null, title: line.trim() };
  const [, number = null, title] = match;
  return { number, title: (locale === "zh" && number !== null && ITEMS_ZH[number]) || title };
}
