import type { FAQ } from "@/lib/supabase/editorial";
export const supportPageKey = "frequently-asked-questions";
export const supportTopics = [
  {
    "key": "common",
    "label": "Commonly Asked Questions"
  },
  {
    "key": "account",
    "label": "Account Information"
  },
  {
    "key": "checkout",
    "label": "Checkout"
  },
  {
    "key": "company",
    "label": "Company"
  },
  {
    "key": "orders",
    "label": "Orders"
  },
  {
    "key": "payment",
    "label": "Payment"
  },
  {
    "key": "privacy",
    "label": "Privacy"
  },
  {
    "key": "products",
    "label": "Products"
  },
  {
    "key": "returns",
    "label": "Returns"
  },
  {
    "key": "sales-tax",
    "label": "Sales Tax & Exemptions"
  },
  {
    "key": "shipping",
    "label": "Shipping"
  },
  {
    "key": "shopping",
    "label": "Shopping"
  },
  {
    "key": "warranties",
    "label": "Warranties"
  },
  {
    "key": "other",
    "label": "Other questions"
  }
] as const;
export type SupportTopic = (typeof supportTopics)[number]["key"];
const legacyTopics: Record<string, SupportTopic> = {
  "where do i register for a restgro account?": "common",
  "do you ship nationwide?": "common",
  "how long does delivery take?": "common",
  "what is your return policy?": "common",
  "do you sell to businesses and individuals?": "common",
  "how do i create a restgro account?": "account",
  "how do i update my account information?": "account",
  "what are the benefits of creating an account?": "account",
  "how do i view my past orders?": "account",
  "i forgot my password. how can i reset it?": "checkout",
  "how do i place an order?": "checkout",
  "why can’t i proceed through checkout?": "checkout",
  "what is a cart id?": "checkout",
  "why is my shipping address not verified?": "checkout",
  "who is restgro?": "company",
  "do you have a physical store location?": "company",
  "how do i contact customer solutions?": "company",
  "are you hiring or accepting vendors?": "company",
  "can i modify or cancel my order?": "orders",
  "how do i check my order status?": "orders",
  "why is my order on hold?": "orders",
  "will my order ship in multiple packages?": "orders",
  "what if my order is missing or incorrect?": "orders",
  "what payment methods do you accept?": "payment",
  "when will my card be charged?": "payment",
  "is my payment information secure?": "payment",
  "do you offer financing options?": "payment",
  "how does restgro protect my information?": "privacy",
  "is it safe to shop on your website?": "privacy",
  "where can i view your privacy policy?": "privacy",
  "do you sell used equipment?": "products",
  "are products customizable?": "products",
  "how do i find replacement parts?": "products",
  "what does “special order” mean?": "products",
  "how do i return an item?": "returns",
  "do you charge restocking fees?": "returns",
  "are all items returnable?": "returns",
  "why am i being charged sales tax?": "sales-tax",
  "how do i apply for tax exemption?": "sales-tax",
  "how long does tax exemption approval take?": "sales-tax",
  "what shipping methods do you use?": "shipping",
  "how much does shipping cost?": "shipping",
  "what should i do if my order arrives damaged?": "shipping",
  "do you offer promotions or discounts?": "shopping",
  "can i request a quote?": "shopping",
  "do products include a warranty?": "warranties",
  "do you offer extended warranties?": "warranties",
  "how do i file a warranty claim?": "warranties"
};

// Recognize classified rows and the known unclassified legacy questions during rollout.
// New or edited unclassified questions remain visible under Other questions.
export function supportTopic(row: Pick<FAQ,"page_key"|"question">): SupportTopic | null {
  if (row.page_key === supportPageKey) {
    const question = row.question.trim().toLowerCase();
    return Object.hasOwn(legacyTopics, question) ? legacyTopics[question] : "other";
  }
  if (!row.page_key.startsWith(supportPageKey + "/")) return null;
  const key = row.page_key.slice(supportPageKey.length + 1);
  return supportTopics.find(topic => topic.key === key)?.key ?? "other";
}
export function groupSupportFAQs(rows: FAQ[]) {
  return supportTopics.map(topic => ({
    ...topic,
    rows: rows.filter(row => supportTopic(row) === topic.key)
      .sort((a,b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id)),
  })).filter(topic => topic.rows.length > 0);
}
