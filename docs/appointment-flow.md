# Appointment Flow

## Purpose and MVP status

The appointment flow turns scheduled care into completed follow-through:

```text
Create appointment → prepare and attend → review the visit
                   → create Health Actions → complete the next steps
                   ↘ reschedule → create a replacement appointment
```

For MVP, the frontend supports appointment creation, upcoming and historical
views, editing, deletion, provider scheduling context, device-calendar and maps
integration, post-visit reviews, replacement appointments, and Health Actions.

The source of truth remains the backend. React Query holds the mobile cache and
is invalidated after every mutation that can affect appointments, provider
scheduling, reviews, or Health Actions.

## User lifecycle

### 1. Create an appointment

Users open the Add tab and select **Appointment**. The shared appointment form
collects:

- Appointment title, date, and start time.
- In-person or telehealth visit type.
- A saved provider or manually entered provider name.
- Location for an in-person visit.
- Whether the visit covers an adjacent provider scheduling window.
- Whether the care repeats and, when recurring, its interval and reminder lead
  time.

The device timezone is submitted with the appointment so backend date rules and
notifications use the user's local calendar day.

On success, the app refreshes appointments, providers, and Health Actions. This
keeps provider cadence status and generated scheduling actions synchronized.

### 2. Prepare for an upcoming appointment

Upcoming appointments appear on the dashboard and Appointments screen. The
details screen supports:

- Reviewing date, time, provider, visit type, location, and recurrence.
- Opening an in-person location in the device maps app.
- Adding a 60-minute event to the device calendar with a one-hour reminder.
- Editing or deleting the appointment.

The backend maintains the MyDocDay appointment reminder. It is normally
scheduled three days before the visit; an appointment created inside that
window receives the reminder at the next available processing time.

### 3. Move into history

The Appointments screen divides records using the appointment's local date and
time:

- **Upcoming** contains appointments that have not started.
- **Past** contains appointments whose scheduled time has passed.

Past appointments support year, date, and provider filters. A review-eligible
appointment also displays a **Follow-up needed** callout on its history card.

Appointments entered after their scheduled time are treated as historical
records and do not generate a follow-up review. This prevents imported history
from creating a backlog of irrelevant prompts.

### 4. Become eligible for review

A tracked appointment becomes review eligible 60 minutes after its scheduled
start time. The backend stores when review tracking began; it does not try to
reconstruct that history from the appointment's current date. Therefore:

- Creating an upcoming appointment and later moving it into the past preserves
  review eligibility.
- Moving an unresolved appointment into the future temporarily removes it from
  the queue; it returns after the new scheduled time plus the one-hour delay.
- Entering an appointment directly as history does not create a review backlog.

Eligible reviews appear in two frontend locations:

- The **Follow-up needed** dashboard banner.
- The review queue at `/appointments/reviews`.

Every review surface identifies who the visit belongs to. The queue shows the
active family filter and labels every card as **For [owner]** or **For [family
member]**. The completion screen repeats that identity in its header context,
outcome wording, replacement copy, and each Health Action so assignment remains
clear even when the active filter is **Everyone**.

When notifications are enabled, the backend schedules a one-time review prompt
for the same eligibility time. Opening that notification routes directly to the
appointment review.

### 5. Record the outcome

The review asks whether the appointment:

- **Happened** — the original appointment remains in history.
- **Was cancelled** — the original appointment remains in history with a
  completed review.
- **Was rescheduled** — the original remains historical and the user must select
  a future replacement date and time.

All three outcomes continue to the action-item question. Cancellation or
rescheduling does not imply that there is nothing left to do.

### 6. Create Health Actions

Users explicitly choose either **No action items** or **Add action items**. A
review cannot be submitted until that choice is made.

Each Health Action contains:

- A required title between 2 and 150 characters.
- Optional notes up to 2,000 characters.
- A required due date, defaulting to seven days from creation.

The review supports up to eight actions. Useful examples include scheduling a
test, calling a provider, completing labs, collecting records, following up on
a referral, or preparing for the replacement visit.

Created actions are normal pending care tasks. They appear in Reminders and use
the existing Health Action notification system. When an appointment belongs to
a family member, the backend carries that ownership into review-created tasks.

### 7. Reschedule safely

Choosing **Rescheduled** reveals required replacement date and time fields. The
combined value must be in the future in the device timezone.

Completion is one atomic user operation:

1. Create the replacement appointment with the original visit details.
2. Transfer recurring-care ownership to the replacement when applicable.
3. Preserve a valid provider scheduling-window match when applicable.
4. Complete and permanently link the original review.
5. Create all selected Health Actions.

The original appointment is never moved. This preserves an accurate historical
record and prevents its completed review from becoming attached to a future
visit.

After success, the app removes the review from its cache immediately, refreshes
appointments, Health Actions, and providers, and opens the replacement
appointment. The success message includes both the replacement and action count
when both were created.

Submitting the same completed review again is safe: the backend returns the
existing result rather than creating duplicate appointments or actions.

## Editing and deletion rules

- Editing an unresolved appointment refreshes the review queue.
- Moving an appointment back into the future removes its unresolved review.
- A reviewed appointment's date and time are locked. Rescheduling must use the
  review flow so the historical snapshot remains correct.
- Deleting an appointment refreshes appointments, reviews, providers, and
  Health Actions.
- Deleting an appointment from MyDocDay does not remove a separately created
  event from the device calendar.

## Routes

| Route | Responsibility |
| --- | --- |
| `/addition` | Hosts the appointment creation form under the Appointment tab. |
| `/appointments` | Upcoming timeline, history, filters, and review callouts. |
| `/appointments/[appointmentId]` | Appointment details, maps, calendar, edit, and delete actions. |
| `/appointments/[appointmentId]/edit` | Reuses the appointment form for updates. |
| `/appointments/reviews` | Queue of eligible, unresolved appointment reviews. |
| `/appointments/reviews/[appointmentId]` | Outcome, replacement appointment, and Health Action workflow. |
| `/reminders` | Lists review-created and independently created Health Actions. |

The appointment stack is declared in
`src/app/(app)/appointments/_layout.tsx`. Notification deep links use the same
routes, so route changes must be coordinated with the backend notification
payloads.

## Frontend architecture

### Data flow

```text
Screen or component
  → React Query hook
  → API adapter with bearer token
  → MyDocDay backend
  → typed response
  → cache update/invalidation
  → refreshed dashboard, appointment, provider, and task UI
```

### Main files

| Area | Files |
| --- | --- |
| Appointment screens | `src/app/(app)/appointments/**` |
| Creation and edit form | `src/components/appointments/add-appointment-form.tsx` |
| Cards and dashboard UI | `src/components/appointments/appointment-card.tsx`, `appointment-widget.tsx`, `appointment-review-banner.tsx` |
| Appointment queries and mutations | `src/hooks/useAppointments.ts`, `useCreateAppointment.ts`, `useUpdateAppointment.ts`, `useDeleteAppointment.ts` |
| Review queries and completion | `src/hooks/useAppointmentReviews.ts`, `useCompleteAppointmentReview.ts` |
| HTTP adapters | `src/api/appointments/appointments.ts`, `appointment-reviews.ts` |
| Device integrations | `src/api/appointments/calendar.ts`, `maps.ts` |
| API contracts | `src/types/appointment.ts`, `appointment-review.ts`, `appointment-form.ts` |

### Cache behavior

| Mutation | Cache effects |
| --- | --- |
| Create appointment | Invalidates appointments, providers, and Health Actions. |
| Update appointment | Invalidates appointments, reviews, providers, and Health Actions. |
| Delete appointment | Invalidates appointments, reviews, providers, and Health Actions. |
| Complete review | Removes the completed item immediately, then invalidates appointments, providers, and Health Actions. |

Query keys are scoped by the signed-in user for reads. Broad invalidation by
feature prefix ensures every user-scoped variant refreshes after a mutation.

## API contracts

The frontend uses two authenticated endpoints beneath
`EXPO_PUBLIC_API_BASE_URL`:

- `/api/appointments` — `GET`, `POST`, `PATCH`, and `DELETE`.
- `/api/appointment-reviews` — `GET` pending reviews and `POST` completion.

A rescheduled completion sends:

```json
{
  "appointmentId": 123,
  "outcome": "rescheduled",
  "replacementAppointment": {
    "date": "2026-09-15",
    "startTime": "10:30",
    "timezone": "America/Los_Angeles"
  },
  "actions": [
    {
      "title": "Complete lab work",
      "notes": "Bring the order from the visit",
      "dueDate": "2026-09-10"
    }
  ]
}
```

The response includes `createdTaskIds` and an optional
`replacementAppointmentId`. The frontend uses these values for confirmation
copy and navigation.

## Backend dependencies

The polished frontend assumes the backend includes:

- Appointment reviews and task linkage from migrations `033` and `034`.
- Historical schedule snapshots and replacement linkage from migration `035`.
- Post-appointment notification support from migration `036`.
- Durable review tracking from migration `037`.
- Idempotent review completion and atomic replacement/action creation.
- Notification reconciliation for upcoming appointments, post-visit reviews,
  and Health Action due dates.

Deploy backend behavior and migrations before distributing a mobile build that
depends on the matching API contract.

## Error and recovery behavior

- Validation errors from the API are shown through the shared toast system.
- HTML, empty, or otherwise invalid server responses become a readable service
  error instead of exposing a JSON parsing failure.
- Submit buttons remain disabled until required choices and fields are valid.
- Mutations are disabled while pending to reduce repeated taps.
- Haptic success and error feedback accompanies completion results.
- If a review was already completed elsewhere, refreshed review data removes it
  from the queue.

## MVP regression checklist

### Appointment management

- Create saved-provider and manually named-provider appointments.
- Create in-person and telehealth appointments.
- Verify local date, time, timezone, location, and recurrence display.
- Open maps and device-calendar integrations on physical iOS and Android
  devices.
- Edit an upcoming appointment and confirm every dependent screen refreshes.
- Delete an appointment and confirm it disappears from upcoming/history views.

### Review eligibility

- Confirm a tracked appointment does not enter review before its scheduled time
  plus 60 minutes.
- Confirm it then appears in the dashboard banner, history card, and review
  queue.
- Confirm a historical appointment entered after it occurred does not enter the
  queue.
- Create an appointment in the future, save it, then edit it to yesterday and
  confirm it enters review. This specifically verifies the durable tracking
  marker.
- Move an unresolved appointment into the future and confirm its review is
  removed.

### Outcomes and actions

- Complete happened, cancelled, and rescheduled outcomes with no actions.
- Create one and multiple actions for each outcome.
- Verify title, notes, due-date, and eight-action validation.
- Confirm created actions appear in Reminders and retain the correct provider
  and family-member context.

### Rescheduling

- Reject a replacement date/time in the past.
- Create a future replacement and verify copied visit details.
- Verify the original remains in history and the replacement is upcoming.
- Verify recurring-care and provider-window behavior remains correct.
- Retry a completed request and confirm no duplicate appointment or task.
- Confirm a reviewed historical appointment cannot be moved by normal editing.

### Notifications and failures

- Confirm the post-visit review notification opens the correct review.
- Confirm review completion removes the outstanding review prompt.
- Confirm a created Health Action receives its normal due reminder.
- Test offline, expired-session, validation, and unexpected-server-response
  states.

## Testing the combined family and appointment branch

The family/appointment integration should be tested with backend fixtures rather
than by weakening production eligibility rules. From the backend repository,
after migration `037` is applied, run:

```bash
npm run test-data:appointment-reviews -- --user <test-user-id>
```

Use `--allow-remote` only for a dedicated remote development/test account. The
seed recreates an owner action-item visit, an owner recurring reschedule visit,
and a family action-item visit when an active care member exists. Then verify:

1. **All** shows all fixtures; **Me** shows only owner fixtures; the family-member
   filter shows only that member's fixture.
2. Complete the owner action fixture with zero, one, and multiple Health Actions
   across seed resets.
3. Complete the recurring reschedule fixture and verify the original remains in
   history, the replacement is upcoming, and recurrence follows the replacement.
4. Complete the family fixture with an action and verify its reminder retains the
   family-member scope.
5. Rerun the seed between passes to reset only its tagged fixtures and linked
   Health Actions.
