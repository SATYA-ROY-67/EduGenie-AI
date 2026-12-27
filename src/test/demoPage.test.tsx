import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_ANSWER_KEY, DEMO_QUIZ } from "@/lib/demo";
import Demo from "@/pages/Demo";

const fetchMock = vi.fn();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("scrollTo", vi.fn());
  render(<MemoryRouter><Demo /></MemoryRouter>);
});

const askOwn = (text: string) => {
  fireEvent.change(screen.getByRole("textbox"), { target: { value: text } });
  fireEvent.click(screen.getByLabelText("Send message"));
};
const refuse = (status: number, error: string) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ error }), { status }));

describe("demo chat", () => {
  it("shows a live answer without a note", async () => {
    fetchMock.mockResolvedValue(new Response('data: {"choices":[{"delta":{"content":"Live jawab"}}]}\n\n'));
    askOwn("Gravity kya hai?");
    expect(await screen.findByText("Live jawab")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("textbox")).toBeEnabled());
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("falls back to a saved answer, and says so, when live AI is down", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    fireEvent.click(screen.getByText("Ask in Hinglish"));
    expect(await screen.findByText("Recursion kya hai?")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/saved sample answer/i);
  });

  it("asks the visitor to sign up when their questions are used up", async () => {
    refuse(429, "visitor_limit");
    askOwn("One more question");
    expect(await screen.findByRole("status")).toHaveTextContent(/create a free account/i);
    expect(screen.queryByText("One more question")).toBeNull();
  });
});

describe("demo quiz", () => {
  it("grades the ready-made quiz without calling the server", () => {
    fireEvent.click(screen.getByText("Take a quiz"));
    DEMO_QUIZ.questions.forEach((q, i) => {
      const pick = i === 0 ? (DEMO_ANSWER_KEY[i].correct + 1) % 4 : DEMO_ANSWER_KEY[i].correct;
      fireEvent.click(screen.getByText(q.options[pick]));
      fireEvent.click(screen.getByText(i === DEMO_QUIZ.total - 1 ? "Submit quiz" : "Next"));
    });
    expect(screen.getByText("4/5")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
