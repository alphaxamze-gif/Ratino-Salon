# Google Calendar Setup

Use [google-apps-script/ratino-booking-calendar.gs](</c:/Users/hj/Desktop/Ratino/google-apps-script/ratino-booking-calendar.gs>) to create automatic salon calendar reservations and email alerts.

1. Open `script.google.com` while signed into the salon Google account.
2. Create a new Apps Script project.
3. Paste in the contents of `google-apps-script/ratino-booking-calendar.gs`.
4. If you want a specific Google Calendar, set `CALENDAR_ID`. Leave it empty to use the salon account's primary calendar.
5. Deploy the script as a Web App.
6. Use `Execute as: Me`.
7. Use `Who has access: Anyone with the link`.
8. Copy the deployed Web App URL.
9. Open [script.js](</c:/Users/hj/Desktop/Ratino/script.js>) and paste the URL into `GOOGLE_APPS_SCRIPT_URL`.

After that, every website booking will:

- Save locally in the browser
- Offer Google Calendar, WhatsApp, and email actions
- Send the booking to the salon Google Calendar webhook
- Email `alphaxamze@gmail.com` from Apps Script
