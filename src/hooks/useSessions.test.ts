import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { createSupabaseMock } from "@/test/supabaseMock";

const mocks = vi.hoisted(() => ({
  db: null as unknown as ReturnType<typeof import("@/test/supabaseMock").createSupabaseMock>,
  toast: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (table: string) => mocks.db.from(table) },
}));
vi.mock("@/hooks/use-toast", () => ({ toast: mocks.toast }));
vi.mock("@/lib/errorLog", () => ({ logError: vi.fn() }));

import { useSessions } from "./useSessions";

beforeEach(() => {
  mocks.db = createSupabaseMock();
  mocks.toast.mockReset();
});

async function loaded() {
  const { result } = renderHook(() => useSessions("h1"));
  await waitFor(() => expect(mocks.db.pending()).toHaveLength(1));
  await act(async () =>
    mocks.db.pending()[0].resolve({ data: [{ id: "s1", is_settled: false }], error: null }),
  );
  return result;
}

// RLS doesn't raise an error when the caller isn't allowed: it just changes no rows.
describe("useSessions when the database changes no rows", () => {
  it("doesn't pretend the session was deleted", async () => {
    const result = await loaded();
    let outcome: Promise<{ error: unknown }>;
    act(() => void (outcome = result.current.deleteSession("s1")));
    await waitFor(() => expect(mocks.db.pending()).toHaveLength(1));
    await act(async () => mocks.db.pending()[0].resolve({ data: [], error: null }));

    expect((await outcome!).error).toBeTruthy();
    expect(result.current.sessions).toHaveLength(1);
    expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
  });

  it("doesn't pretend the session was settled", async () => {
    const result = await loaded();
    let outcome: Promise<{ error: unknown }>;
    act(() => void (outcome = result.current.markSettled("s1", true)));
    await waitFor(() => expect(mocks.db.pending()).toHaveLength(1));
    await act(async () => mocks.db.pending()[0].resolve({ data: [], error: null }));

    expect((await outcome!).error).toBeTruthy();
    expect(result.current.sessions[0].is_settled).toBe(false);
    expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
  });
});

describe("useSessions when the change goes through", () => {
  it("removes a deleted session and marks a settled one", async () => {
    const result = await loaded();
    act(() => void result.current.markSettled("s1", true));
    await waitFor(() => expect(mocks.db.pending()).toHaveLength(1));
    await act(async () => mocks.db.pending()[0].resolve({ data: [{ id: "s1" }], error: null }));
    expect(result.current.sessions[0].is_settled).toBe(true);

    act(() => void result.current.deleteSession("s1"));
    await waitFor(() => expect(mocks.db.pending()).toHaveLength(1));
    await act(async () => mocks.db.pending()[0].resolve({ data: [{ id: "s1" }], error: null }));
    expect(result.current.sessions).toHaveLength(0);
  });
});
