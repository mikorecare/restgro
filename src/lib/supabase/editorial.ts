import { publicRows } from "./public-api";
export type FAQ = { answer_list?:unknown; id: string; page_key: string; question: string; answer: string; extra_paragraphs: string[]; sort_order: number };
export type Service = { id: string; key: string; name: string; description: string | null; image_src: string | null; details: unknown; sort_order: number };
export const loadFAQs = () => publicRows<FAQ>("faqs",{select:"id,page_key,question,answer,answer_list,extra_paragraphs,sort_order",is_active:"eq.true",order:"page_key.asc,sort_order.asc,id.asc"});
export const loadServices = () => publicRows<Service>("services",{select:"id,key,name,description,image_src,details,sort_order",publication_status:"eq.published",order:"sort_order.asc,id.asc"});
