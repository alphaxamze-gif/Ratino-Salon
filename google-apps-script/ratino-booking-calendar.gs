const SALON_NAME = "Ratino Dreadlocks Salon";
const SALON_EMAIL = "alphaxamze@gmail.com";
const SALON_LOCATION = "2nd Floor, City Center Beauty Arcade, Nairobi";
const CALENDAR_ID = "";
const DEFAULT_DURATION_MINUTES = 90;
const SERVICE_DURATIONS = {
  "Starter Locs": 90,
  "Retwist & Styling": 75,
  "Braiding & Protective Styling": 180,
  "Loc Repair & Reconstruction": 80,
  "Scalp Detox & Treatment": 50,
};

function doGet() {
  return jsonResponse({
    ok: true,
    message: "Ratino booking calendar webhook is live.",
  });
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents || "{}");
    validatePayload(payload);

    const startTime = buildDateTime(payload.date, payload.time);
    const durationMinutes = Number(payload.durationMinutes) || getServiceDurationMinutes(payload.service);
    const endTime = new Date(startTime.getTime() + durationMinutes * 60000);

    const calendar = getCalendar();
    const title = `${payload.service} - ${payload.name}`;
    const description = buildBookingDescription(payload);

    const event = calendar.createEvent(title, startTime, endTime, {
      description,
      location: payload.location || SALON_LOCATION,
    });

    event.addPopupReminder(24 * 60);
    event.addPopupReminder(60);

    MailApp.sendEmail({
      to: SALON_EMAIL,
      subject: `New Ratino booking: ${payload.service} for ${payload.name}`,
      body: `${description}\n\nGoogle Calendar event created successfully.`,
    });

    return jsonResponse({
      ok: true,
      eventId: event.getId(),
      message: "Booking saved to Google Calendar and email sent.",
    });
  } catch (error) {
    return jsonResponse({
      ok: false,
      message: error.message,
    });
  }
}

function getCalendar() {
  if (!CALENDAR_ID) {
    return CalendarApp.getDefaultCalendar();
  }

  const calendar = CalendarApp.getCalendarById(CALENDAR_ID);

  if (!calendar) {
    throw new Error("Calendar not found. Update CALENDAR_ID in the Apps Script file.");
  }

  return calendar;
}

function getServiceDurationMinutes(service) {
  return SERVICE_DURATIONS[service] || DEFAULT_DURATION_MINUTES;
}

function buildDateTime(dateValue, timeValue) {
  if (!dateValue || !timeValue) {
    throw new Error("Missing booking date or time.");
  }

  const [year, month, day] = dateValue.split("-").map(Number);
  const [hours, minutes] = timeValue.split(":").map(Number);

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

function buildBookingDescription(payload) {
  return [
    `Salon: ${SALON_NAME}`,
    `Client name: ${payload.name}`,
    `Client phone: ${payload.phone}`,
    `Service: ${payload.service}`,
    `Preferred date: ${payload.date}`,
    `Preferred time: ${payload.time}`,
    `Location: ${payload.location || SALON_LOCATION}`,
    `Source: ${payload.source || "website"}`,
    `Created at: ${payload.createdAt || new Date().toISOString()}`,
  ].join("\n");
}

function validatePayload(payload) {
  const requiredFields = ["name", "phone", "service", "date", "time"];

  requiredFields.forEach((fieldName) => {
    if (!payload[fieldName]) {
      throw new Error(`Missing required field: ${fieldName}`);
    }
  });
}

function jsonResponse(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}
