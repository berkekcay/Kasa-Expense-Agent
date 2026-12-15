import { beforeEach, expect, it } from "vitest";
import { BOOT_SCRIPT, LOCALE_KEY, THEME_KEY } from "./boot";

const run = () => new Function(BOOT_SCRIPT)();

beforeEach(() => {
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

it("is plain script text that applies the saved theme and language", () => {
  localStorage.setItem(THEME_KEY, "dark");
  localStorage.setItem(LOCALE_KEY, "tr");
  run();
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(document.documentElement.lang).toBe("tr");
});

it("leaves the theme to the system when nothing valid is saved", () => {
  localStorage.setItem(THEME_KEY, "sepia");
  run();
  expect(document.documentElement.dataset.theme).toBeUndefined();
});
