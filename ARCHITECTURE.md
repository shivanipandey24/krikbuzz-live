# Architecture – Krikbuzz Live

## Day 1 overview

- **React client:** displays the demo score and receives ball events over a browser WebSocket.
- **Express API:** exposes health, authentication, match listing, ball history and an admin-only manual simulation endpoint.
- **MongoDB:** persists users, match scoreboard state and every ball delivery.
- **WebSocket hub (`ws`):** serves `/ws?matchId=<id>&since=<seq>` and fans out ball events to clients subscribed to a match.
- **Simulator:** produces one delivery about every three seconds and writes it before publishing it.

## Ball event flow

1. Simulator reads the current match state to calculate the over and ball label.
2. It atomically increments the match sequence and scoreboard counters.
3. It persists the ball with the assigned sequence.
4. It publishes the stored ball to connected clients.
5. The browser updates the score and prepends the delivery to its feed.

## Reconnection flow

1. Client reconnects with its last processed `seq`.
2. Server registers the socket in replay mode before querying MongoDB.
3. Server queries all stored balls where `seq > since`, sorted ascending.
4. Balls published while the database query is running are queued for that socket.
5. Server sends the replay, then sorts and flushes the pending queue, skipping any sequence already sent.
6. Socket switches to live mode.

This ordering prevents the common replay/live race in a single server process. For multiple server instances, a shared pub/sub layer and stronger distributed sequencing/consumer coordination will be required.

## Score calculation

- `runs` includes batter runs and extras.
- `wickets` increments on a wicket delivery.
- `legalBalls` increments only for legal deliveries.
- Overs are displayed as `floor(legalBalls / 6).(legalBalls % 6)`.
- Run rate is `runs / (legalBalls / 6)`; it is zero before a legal ball is bowled.

## Security baseline

- Passwords are stored as bcrypt hashes.
- JWTs include user ID, role and email.
- Public signup always assigns the `fan` role; admin is provisioned from server environment variables.
- The manual simulation endpoint requires a valid bearer token and the admin role.

## Known Day 1 limitations

- The simulator is a demo generator, not a real cricket data provider.
- Sequence allocation assumes one simulator writer. Multi-process simulation needs a dedicated atomic event allocator/transaction strategy.
- The current client keeps the last 12 deliveries in memory; server history remains persistent.
- WebSocket fan-out is in-process and needs Redis pub/sub for horizontal scaling.
- The API does not yet include predictions, chat, moderation or AI features.
