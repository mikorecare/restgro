import { test, expect } from "@playwright/test";

test("Support Center groups published FAQs, opens answers and preserves lists", async ({page}) => {
  await page.route("**/rest/v1/faqs?*", route => {
    const url = new URL(route.request().url());
    expect(url.searchParams.get("is_active")).toBe("eq.true");
    return route.fulfill({json: url.searchParams.get("offset") === "0" ? [
      {id:"1",page_key:"frequently-asked-questions",question:"Do you ship nationwide?",answer:"Review shipping",sort_order:1,extra_paragraphs:[]},
      {id:"2",page_key:"frequently-asked-questions/checkout",question:"Fixture checkout question",answer:"Fixture answer",sort_order:2,extra_paragraphs:["Additional paragraph"],answer_list:{ordered:false,items:[{text:"List item"}]}},
      {id:"3",page_key:"home",question:"Home only",answer:"Home only",sort_order:0,extra_paragraphs:[]},
    ] : []});
  });
  await page.goto("/frequently-asked-questions/");
  await expect(page.getByRole("heading",{name:"Support Center"})).toBeVisible();
  await expect(page.getByText("Review shipping")).toBeVisible();
  await expect(page.getByText("Home only")).toHaveCount(0);
  if (await page.getByRole("button",{name:"Checkout",exact:true}).isVisible())
    await page.getByRole("button",{name:"Checkout",exact:true}).click();
  else await page.getByLabel("FAQ topic",{exact:true}).selectOption("checkout");
  await expect(page.getByText("Fixture answer")).toBeVisible();
  await expect(page.getByText("Additional paragraph")).toBeVisible();
  await expect(page.getByText("List item",{exact:true})).toBeVisible();
  await expect(page.getByRole("heading",{name:"Subscribe to Our Newsletter"})).toBeVisible();
});
