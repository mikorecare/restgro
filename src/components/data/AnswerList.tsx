import { z } from "zod";
const shape = z.object({
  ordered: z.boolean(),
  items: z
    .array(z.object({ text: z.string(), children: z.unknown().optional() }))
    .max(500),
});
export function AnswerList({
  list,
  depth = 0,
}: {
  list: unknown;
  depth?: number;
}) {
  if (!list || depth >= 8) return null;
  const parsed = shape.safeParse(list);
  if (!parsed.success) return null;
  const Tag = parsed.data.ordered ? "ol" : "ul";
  return (
    <Tag
      style={{
        listStyle: parsed.data.ordered ? "decimal" : "disc",
        paddingInlineStart: "1.6em",
        marginBlock: "0.5em",
      }}
    >
      {parsed.data.items.map((item, i) => (
        <li key={i}>
          {item.text}
          <AnswerList list={item.children} depth={depth + 1} />
        </li>
      ))}
    </Tag>
  );
}
