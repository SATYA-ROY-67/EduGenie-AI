import { describe, expect, it } from "vitest";
import { readAnswerStream } from "@/lib/chatApi";

const event = (text: string) => `data: ${JSON.stringify({ choices: [{ delta: { content: text } }] })}\n\n`;

/** Send the bytes in pieces of `size`, the way a slow network would. */
const streamOf = (text: string, size: number) => {
  const bytes = new TextEncoder().encode(text);
  return new ReadableStream<Uint8Array>({
    start(c) {
      for (let i = 0; i < bytes.length; i += size) c.enqueue(bytes.slice(i, i + size));
      c.close();
    },
  });
};

const read = async (text: string, size = 1000) => {
  let out = "";
  await readAnswerStream(streamOf(text, size), (t) => (out += t));
  return out;
};

describe("readAnswerStream", () => {
  it("joins the text of every event", async () => {
    expect(await read(event("Hello ") + event("world") + "data: [DONE]\n\n")).toBe("Hello world");
  });

  it("gives the same text wherever the network splits the bytes", async () => {
    const sse = event("नमस्ते ") + event("दुनिया 🙂") + "data: [DONE]\n\n";
    for (const size of [1, 2, 3, 7, 50]) expect(await read(sse, size)).toBe("नमस्ते दुनिया 🙂");
  });

  it("skips comments, blank deltas and broken events", async () => {
    const sse = `: keep-alive\n\ndata: {"choices":[{"delta":{}}]}\n\ndata: {broken\n\n` + event("ok");
    expect(await read(sse)).toBe("ok");
  });

  it("reads Windows line endings and a last line with no newline", async () => {
    expect(await read((event("a") + event("b")).replace(/\n/g, "\r\n").trimEnd())).toBe("ab");
  });
});
