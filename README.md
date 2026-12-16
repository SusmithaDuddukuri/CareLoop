# CareLoop v3 (roles + sign in/out)
Static, dependency-free. Unzip and open index.html (or `python3 -m http.server`).

## Demo accounts
| Role    | Email            | Password  |
|---------|------------------|-----------|
| Patient | asha@demo.com    | demo123   |
| Patient | ravi@demo.com    | demo123   |
| Doctor  | ananya@demo.com  | doctor123 |
| Admin   | admin@demo.com   | admin123  |
New patients can self-register. Only admins can assign doctor/admin roles.

## Access by role
- Patient: doctors, book/reschedule, own appointments, medicines, health check, video call (own visits)
- Doctor: own schedule, join own visits, write notes/complete visits, pause bookings
- Admin: users and roles, doctor fees/availability, all appointments, stats

## Important
All data and sign-in live in the browser (localStorage). This demonstrates role-based UI and
access rules, but it is NOT real security: anyone with the browser can edit stored data.
A production app needs a server for authentication, authorization and a database.
