import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { usePolling } from "./hooks";

vi.mock("@/lib/user", () => ({ useUserId: () => "test-user" }));

let hidden = false;
beforeEach(() => {
  vi.useFakeTimers();
  hidden = false;
  vi.spyOn(document, "hidden", "get").mockImplementation(() => hidden);
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("checks again and again while the page is visible, and survives a failed check", async () => {
  const check = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
  const { unmount } = renderHook(() => usePolling(check, 4));
  await vi.advanceTimersByTimeAsync(8000);
  expect(check).toHaveBeenCalledTimes(2);
  unmount();
  await vi.advanceTimersByTimeAsync(8000);
  expect(check).toHaveBeenCalledTimes(2);
});

it("waits while the page is hidden and checks as soon as it is back", async () => {
  hidden = true;
  const check = vi.fn().mockResolvedValue(undefined);
  renderHook(() => usePolling(check, 4));
  await vi.advanceTimersByTimeAsync(12000);
  expect(check).not.toHaveBeenCalled();
  hidden = false;
  document.dispatchEvent(new Event("visibilitychange"));
  expect(check).toHaveBeenCalledTimes(1);
});
