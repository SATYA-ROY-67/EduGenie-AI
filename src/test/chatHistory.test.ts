import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { useChatHistory } from "@/hooks/useChatHistory";

beforeEach(() => localStorage.clear());

describe("useChatHistory", () => {
  it("writes to a chat created in the same tick (first message is not lost)", () => {
    const { result } = renderHook(() => useChatHistory());
    act(() => {
      const chat = result.current.newChat("notes");
      result.current.setMessagesFor(chat.id, [{ role: "user", content: "Photosynthesis" }]);
    });
    expect(result.current.active).toMatchObject({ title: "Photosynthesis", mode: "notes", messages: [{ role: "user" }] });
  });

  it("brings chats back after a reload", () => {
    const first = renderHook(() => useChatHistory());
    act(() => void first.result.current.newChat());
    act(() => first.result.current.setMessages([{ role: "user", content: "Hello" }]));
    first.unmount();
    const second = renderHook(() => useChatHistory());
    expect(second.result.current.active?.messages).toEqual([{ role: "user", content: "Hello" }]);
  });

  it("starts empty when the saved data is damaged", () => {
    localStorage.setItem("edugenie:conversations:v1", "{broken");
    expect(renderHook(() => useChatHistory()).result.current.conversations).toEqual([]);
  });
});
