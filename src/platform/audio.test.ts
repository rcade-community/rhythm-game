import { describe, it, expect, beforeEach, vi } from "vitest";
import { AudioManager } from "./audio";

// ── Fake Web Audio, with a controllable resume() ─────────────────────────────
// Mirrors the browser behavior that caused the web-demo bug: a suspended
// AudioContext whose resume() promises all resolve at once on the first user
// gesture. Records every source start.

const starts: number[] = [];
let resumeResolvers: Array<() => void> = [];

class FakeAudioContext {
    state = "suspended";
    currentTime = 0;
    destination = {};
    createGain() {
        return { connect: () => {}, gain: { value: 1 } };
    }
    createBufferSource() {
        return {
            buffer: null,
            connect: () => {},
            start: (_when: number, offset = 0) => { starts.push(offset); },
            stop: () => {},
        };
    }
    resume(): Promise<void> {
        if (this.state === "running") return Promise.resolve();
        return new Promise((res) => resumeResolvers.push(res));
    }
    close(): Promise<void> { return Promise.resolve(); }
    decodeAudioData(_b: ArrayBuffer): Promise<{ duration: number }> {
        return Promise.resolve({ duration: 100 });
    }
}

/** The user gesture: every parked resume() resolves. */
async function userGesture(ctx?: FakeAudioContext): Promise<void> {
    if (ctx) ctx.state = "running";
    const pending = resumeResolvers;
    resumeResolvers = [];
    for (const res of pending) res();
    await new Promise((r) => setTimeout(r, 0)); // let the play() continuations run
}

function newManager(): { mgr: AudioManager; ctx: FakeAudioContext } {
    const mgr = new AudioManager();
    const ctx = mgr.context as unknown as FakeAudioContext;
    return { mgr, ctx };
}

beforeEach(() => {
    starts.length = 0;
    resumeResolvers = [];
    vi.stubGlobal("AudioContext", FakeAudioContext);
    vi.stubGlobal("fetch", async () => ({ arrayBuffer: async () => new ArrayBuffer(8) }));
});

describe("AudioManager.play under a suspended context", () => {
    it("plays once when resume resolves", async () => {
        const { mgr, ctx } = newManager();
        await mgr.load("song");
        const p = mgr.play(5);
        await userGesture(ctx);
        await p;
        expect(starts).toEqual([5]);
        expect(mgr.playing).toBe(true);
    });

    it("many parked play() calls start only one source (select-screen preview retries)", async () => {
        const { mgr, ctx } = newManager();
        await mgr.load("song");
        // The select screen retries every frame while !playing.
        const calls = Array.from({ length: 50 }, () => mgr.play(64));
        await userGesture(ctx);
        await Promise.all(calls);
        expect(starts).toEqual([64]);
    });

    it("stop() invalidates parked plays; a later play wins alone", async () => {
        const { mgr, ctx } = newManager();
        await mgr.load("song");
        void mgr.play(64);     // preview, parked on resume
        void mgr.play(64);     // retry, parked
        mgr.stop();            // game start: kill the preview intent…
        const game = mgr.play(0); // …and play from the top
        await userGesture(ctx);
        await game;
        expect(starts).toEqual([0]); // no orphaned preview sources
        expect(mgr.playing).toBe(true);
    });

    it("switching tracks invalidates parked plays for the old track", async () => {
        const { mgr, ctx } = newManager();
        await mgr.load("song-a");
        void mgr.play(64);     // parked
        await mgr.load("song-b"); // switch stops + invalidates
        const p = mgr.play(0);
        await userGesture(ctx);
        await p;
        expect(starts).toEqual([0]);
    });

    it("a running context still plays immediately and refuses double-play", async () => {
        const { mgr, ctx } = newManager();
        ctx.state = "running";
        await mgr.load("song");
        await mgr.play(3);
        await mgr.play(9); // already playing → no-op
        expect(starts).toEqual([3]);
    });
});
