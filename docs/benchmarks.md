# Benchmark Baseline

This is a reproducible local smoke benchmark, not a production capacity claim. Repeat it after material transport, actor, or deployment changes and include system-level CPU and memory collection before making capacity decisions.

## 2026-08-03: 100 rooms × 10 players

| Metric | Result |
| --- | ---: |
| Successful WebSocket connections | 1,000 / 1,000 |
| Failed connections | 0 |
| Connection p50 | 5.62 ms |
| Connection p95 | 111.72 ms |
| Concurrent rooms | 100 |
| Clients per room | 10 |
| Connection workers | 100 |
| Steady hold | 5 s |

The harness sent one `presence` event and one `chat` event from each connected client. The reported latency measures the WebSocket dial/upgrade path, not end-to-end game-event latency.

### Environment

- Linux `x86_64`, Intel Xeon W-2255 (20 logical CPUs), 125 GiB memory (87 GiB available at collection).
- Go `1.26.4` (historical baseline; current development should use Go `1.26.9` or newer).
- Local server on `127.0.0.1:18081`.
- Server settings: `MAX_ROOMS=120`, `WS_MAX_CONNECTIONS_PER_IP=1200`, `WS_CONNECTIONS_PER_SECOND=1000`, `WS_CONNECTION_BURST=1200`, `WS_ROOM_CREATIONS_PER_SECOND=100`, `WS_ROOM_CREATION_BURST=120`.
- Command: `go run ./cmd/loadtest -target ws://127.0.0.1:18081 -rooms 100 -players 10 -workers 100 -hold 5s`.

The raised admission limits are for this test only. For public deployment, keep the stricter container defaults and add reverse-proxy limits.

## Mobile invitation and room admission checks

Three alternating runs per server on the same Linux amd64 host (16 logical CPUs,
Go 1.26.12, CGO disabled). Each run started a fresh server with the limits
and command above. The updated client checked the first room state, write
errors, and disconnections observed before shutdown on **both** versions.
Earlier results based only on successful upgrades cannot be compared directly.

| Server | Failed clients per 1,000 | Dial p95 (ms) | Server CPU time (s) | Peak RSS (KiB) |
| --- | --- | --- | --- | --- |
| 09c0672 | 208 / 337 / 339 | 52.8 / 42.6 / 67.5 | 2.08 / 2.78 / 1.85 | 66048 / 63616 / 65920 |
| Updated | 0 / 0 / 0 | 52.7 / 75.9 / 52.6 | 1.45 / 1.51 / 1.65 | 61312 / 62080 / 57600 |

CPU time is user plus system time from the server process. Peak RSS is
Linux VmHWM. Both were sampled immediately after the client exited. The
largest improvement was keeping guests connected during simultaneous
joins. Dial latency varied. This short exercise did not measure reconnect
success, message delivery latency or sustained play.

Run `go test ./internal/room -run '^$' -bench UnchangedPresence -benchmem -count 3 -benchtime 500ms`
to measure a repeated unchanged AFK update in a ten-player room. The
median fell from 2,130 to 72 ns per call, from 1,952 bytes to zero allocated
per call. The event still consumes a valid sequence number.
