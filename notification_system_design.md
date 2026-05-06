# Notification System Design

## Stage 1 - REST API Design and Contracts

### Core actions
- Create notification
- Fetch notification feed
- Mark one notification as read
- Mark all notifications as read
- Send channel specific notifications (`email`, `sms`, `push`)

### Common headers
- `Content-Type: application/json`
- `Authorization: Bearer <access_token>`
- `x-request-id: <uuid>`

### Endpoints
- `POST /api/notify/email`
- `POST /api/notify/sms`
- `POST /api/notify/push`
- `GET /api/notifications?studentId=1042&unreadOnly=true&page=1&limit=20`
- `PATCH /api/notifications/:id/read`
- `PATCH /api/notifications/read-all`

### Example request and response
`POST /api/notify/email`

Request:
```json
{
  "studentId": 1042,
  "message": "Placement drive starts at 9:00 AM",
  "type": "Placement",
  "metadata": {
    "priority": "high"
  }
}
```

Response:
```json
{
  "success": true,
  "channel": "email",
  "message": "email notification queued",
  "timestamp": "2026-05-06T05:30:00.000Z"
}
```

### Realtime mechanism
- Use WebSocket or Server-Sent Events for in-app realtime updates.
- API writes notification to DB, publishes to message broker, realtime gateway pushes to connected student clients.

## Stage 2 - Storage Choice, Schema, and Scaling

### DB choice
Use PostgreSQL because:
- Strong consistency for notification state (`is_read`)
- Rich indexing and partitioning support
- Good query performance for ordered timelines

### Suggested schema
```sql
CREATE TYPE notification_type AS ENUM ('Event', 'Result', 'Placement');

CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  student_id BIGINT NOT NULL,
  notification_type notification_type NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### Queries
```sql
-- unread feed
SELECT id, notification_type, message, is_read, created_at
FROM notifications
WHERE student_id = $1 AND is_read = FALSE
ORDER BY created_at DESC
LIMIT $2 OFFSET $3;

-- mark one as read
UPDATE notifications
SET is_read = TRUE
WHERE id = $1 AND student_id = $2;
```

### Growth problems and fixes
- Heavy read load -> add Redis cache for first page of unread feed.
- Large table scans -> add composite index and table partitioning by month.
- Write spikes -> batch inserts through queue workers.

## Stage 3 - Slow Query Analysis

Query:
```sql
SELECT * FROM notifications
WHERE studentID = 1042 AND isRead = false
ORDER BY createdAt DESC;
```

### Is it accurate?
Yes, logically it returns unread notifications for a student sorted by latest first.

### Why slow?
- No `LIMIT`, so it may sort a huge result set.
- Missing index on `(student_id, is_read, created_at DESC)`.
- `SELECT *` pulls unnecessary columns.

### Better query
```sql
SELECT id, notification_type, message, created_at
FROM notifications
WHERE student_id = 1042 AND is_read = FALSE
ORDER BY created_at DESC
LIMIT 50;
```

### Recommended index
```sql
CREATE INDEX idx_notifications_student_unread_created
ON notifications (student_id, is_read, created_at DESC);
```

### Computation cost
- Without index: near full scan + sort (`O(N log N)`).
- With composite index and limit: index range scan (`~O(log N + K)`).

### "Index every column" advice
Not effective. Too many indexes increase write latency, storage, and vacuum overhead. Index only query-critical access paths.

### Placement notifications in last 7 days
```sql
SELECT DISTINCT student_id
FROM notifications
WHERE notification_type = 'Placement'
  AND created_at >= NOW() - INTERVAL '7 days';
```

## Stage 4 - Reducing DB Overload

### Suggested strategy
- Use cache-aside (Redis) for unread feed first page.
- Push updates via WebSocket instead of polling on every page load.
- Add pagination and "since timestamp" incremental fetches.
- Move expensive fanout operations to asynchronous queue workers.

### Tradeoffs
- Cache: improves read latency, adds cache invalidation complexity.
- WebSocket: reduces repeated reads, needs connection/state management.
- Queue: smooths burst traffic, introduces eventual consistency.
- Read replica: scales reads, but replication lag can show stale data.

## Stage 5 - Reliable Bulk Notify Design

### Shortcomings of synchronous loop
- Slow and fragile for 50,000 users.
- Single failure path can break flow.
- No retry, idempotency, or failure recovery.

### If `send_email` fails for 200 students
- Keep failed delivery records.
- Retry with exponential backoff.
- Move unrecoverable messages to dead-letter queue.

### Should DB save and email happen together?
Use transactional outbox approach:
- Save notification event + outbox entry in one DB transaction.
- Worker reads outbox, sends email/push, updates delivery state.
- This avoids losing notifications and supports retries safely.

### Revised pseudocode
```text
function notify_all(student_ids, message):
  job_id = create_bulk_job(student_ids, message)
  enqueue("bulk_notification_jobs", job_id)

worker process_bulk_job(job_id):
  for student_id in job.student_ids:
    begin_transaction()
      notification_id = insert_notification(student_id, message, status="pending")
      insert_outbox(notification_id, channel="email")
      insert_outbox(notification_id, channel="push")
    commit()
    enqueue("delivery_jobs", notification_id)

worker deliver(notification_id):
  for channel in ["email", "push"]:
    try send(channel)
      mark_delivery_success(notification_id, channel)
    catch:
      retry_with_backoff(notification_id, channel)
      if retries_exhausted: move_to_dlq(notification_id, channel)
```

## Stage 6 - Priority Inbox (Top 10)

### Approach
- Score by type weight (`Placement > Result > Event`) and recency.
- Return top 10 by descending score.
- Current implementation exists in `notification_app_be/services/priorityInbox.js`.
- Runnable script for screenshots: `notification_app_be/scripts/top10Notifications.js`.

### Efficient maintenance when new notifications arrive
- Keep a min-heap of size 10 in memory per user.
- For each new notification, compute score and:
  - push if heap size < 10
  - else replace root if new score > min score
- Complexity per new item: `O(log 10)` (effectively constant).
