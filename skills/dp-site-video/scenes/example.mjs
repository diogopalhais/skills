// An example scene: a page arriving, the cursor to its first link and a click, then the next
// page scrolled. Copy it, change the URL and the targets (any CSS selector, or a locator
// from v.page), and record it with record.mjs.
export const options = { url: 'https://example.com' };

export default async function example(v) {
  await v.open('/');
  await v.wait(1);
  await v.moveTo('a', { duration: 1 });
  await v.wait(0.4);
  await v.click();
  await v.wait(1.5);
  await v.scroll(600, { duration: 1.5 });
  await v.wait(1);
}
