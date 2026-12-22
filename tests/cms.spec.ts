import { test, expect, type Page } from "@playwright/test";
async function mock(page: Page) {
  await page.route("**/rest/v1/**", (route) => {
    const r = route.request(),
      url = new URL(r.url()),
      table = url.pathname.split("/").pop()!;
    expect(r.method()).toBe("GET");
    expect(r.headers().authorization).toBeUndefined();
    expect([
      "vendors",
      "inventory_items",
      "staff_members",
      "audit_logs",
    ]).not.toContain(table);
    const html =
      '<p onclick="alert(1)"><strong>Approved text</strong><a href="javascript:alert(1)">Unsafe</a><img src="https://evil.invalid/x.png"></p>';
    const rows: Record<string, object[]> = {
      products: [
        {
          id: "a",
          name: "Updated oven",
          key: "oven",
          rich_html: html,
          catalog_group: "equipment",
          product_images: [],
          product_placements: [{ placement: "shop-equipment", sort_order: 1 }],
          product_tag_assignments: [],
          product_category_assignments: [],
        },
      ],
      services: [
        {
          id: "s",
          name: "Kitchen audit",
          key: "audit",
          details: [],
          description: "Design review",
        },
      ],
      faqs: [
        {
          id: "f",
          page_key: "services/audit",
          question: "Kitchen FAQ",
          answer: "Start here",
          extra_paragraphs: ["Existing text"],
          answer_list: {
            ordered: true,
            items: [
              {
                text: "Parent",
                children: { ordered: false, items: [{ text: "Child" }] },
              },
            ],
          },
        },
      ],
      team_members: [{ id: "a", name: "Team fixture", position: "Designer" }],
      job_listings: [
        { key: "job", title: "New role", qualifications: ["Experience"] },
      ],
      testimonials: [{ author_name: "Customer", quote: "Excellent work" }],
      blog_posts: [
        {
          key: "new",
          title: "A new post",
          article_body: [],
          rich_html: html,
          published_at: "2026-12-22T10:00:00Z",
        },
      ],
    };
    return route.fulfill({
      json: url.searchParams.get("offset") === "0" ? (rows[table] ?? []) : [],
    });
  });
}
test("public product preview reconstructs only approved markup", async ({
  page,
}) => {
  await mock(page);
  await page.goto("/shop/");
  await page.getByRole("button", { name: "Preview Updated oven" }).click();
  await expect(page.locator(".rg-rich strong")).toHaveText("Approved text");
  await expect(
    page.locator(".rg-rich [onclick],.rg-rich img,.rg-rich a[href]"),
  ).toHaveCount(0);
});
test("new service routes render legacy text and nested FAQ lists", async ({
  page,
}) => {
  await mock(page);
  await page.goto("/service-detail/?service=audit");
  await expect(
    page.getByRole("heading", { level: 1, name: "Kitchen audit" }),
  ).toBeVisible();
  await expect(page.locator("details ol ul li")).toHaveText("Child");
  await expect(page.getByText("Existing text")).toHaveCount(1);
});
test("opted-in static sections consume approved rows", async ({ page }) => {
  test.skip(
    process.env.NEXT_PUBLIC_CMS_SECTIONS !== "blogs,team,jobs,testimonials",
  );
  await mock(page);
  for (const [route, copy] of [
    ["/blog/", "A new post"],
    ["/blog/?post=new", "Approved text"],
    ["/about-us/", "Team fixture"],
    ["/careers/", "New role"],
    ["/careers/?job=job", "Experience"],
    ["/", "Excellent work"],
  ]) {
    await page.goto(route);
    await expect(page.getByText(copy, { exact: true }).first()).toBeVisible();
    if (route === "/blog/") {
      await page.locator(".rg-blog-card h3 a").first().click();
      await expect(page.locator(".rg-rich strong")).toHaveText("Approved text");
      await page
        .getByRole("link", { name: "Back to RestGro Insights" })
        .click();
      await expect(page.locator(".rg-blog-card h3")).toHaveText("A new post");
    }
  }
});
