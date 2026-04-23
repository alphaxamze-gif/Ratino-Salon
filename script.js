const STORAGE_KEY = "ratinoDreadlocksBookings";
const SALON_NAME = "Ratino Dreadlocks Salon";
const PHONE_NUMBER = "254757886373";
const SALON_PHONE_DISPLAY = "+254 757 886 373";
const SALON_EMAIL = "alphaxamze@gmail.com";
const SALON_LOCATION = "2nd Floor, City Center Beauty Arcade, Nairobi";
// Paste your deployed Google Apps Script Web App URL here to enable automatic calendar/email sync.
const GOOGLE_APPS_SCRIPT_URL = "";
const DEFAULT_SERVICE_DURATION_MINUTES = 90;
const SERVICE_DURATIONS = {
  "Starter Locs": 90,
  "Retwist & Styling": 75,
  "Braiding & Protective Styling": 180,
  "Loc Repair & Reconstruction": 80,
  "Scalp Detox & Treatment": 50,
};

const bookingForm = document.querySelector("#booking-form");
const dateInput = document.querySelector("#date");
const timeInput = document.querySelector("#time");
const serviceInput = document.querySelector("#service");
const savedBookingContainer = document.querySelector("#saved-booking");
const successMessage = document.querySelector("#form-success");
const bookingActions = document.querySelector("#booking-actions");
const calendarReserveLink = document.querySelector("#calendar-reserve-link");
const whatsappReserveLink = document.querySelector("#whatsapp-reserve-link");
const emailReserveLink = document.querySelector("#email-reserve-link");
const bookingHelper = document.querySelector("#booking-helper");
const whatsappLinks = document.querySelectorAll(".whatsapp-dynamic");
const serviceBookLinks = document.querySelectorAll("[data-service-book]");
const navToggle = document.querySelector(".nav-toggle");
const nav = document.querySelector("#site-nav");

function initializeDateField() {
  if (!dateInput) {
    return;
  }

  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString()
    .split("T")[0];

  dateInput.min = localDate;
}

function initializeTimeField() {
  if (!timeInput) {
    return;
  }

  timeInput.min = "08:00";
  timeInput.max = "19:00";
}

function formatDisplayDate(dateValue) {
  const date = new Date(`${dateValue}T00:00:00`);

  return new Intl.DateTimeFormat("en-KE", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDisplayTime(timeValue) {
  const [hours, minutes] = timeValue.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes), 0, 0);

  return new Intl.DateTimeFormat("en-KE", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function getServiceDurationMinutes(service) {
  return SERVICE_DURATIONS[service] || DEFAULT_SERVICE_DURATION_MINUTES;
}

function createBookingStartDate(booking) {
  const [year, month, day] = booking.date.split("-").map(Number);
  const [hours, minutes] = booking.time.split(":").map(Number);

  return new Date(year, month - 1, day, hours, minutes, 0, 0);
}

function createBookingEndDate(booking) {
  const startDate = createBookingStartDate(booking);
  return new Date(startDate.getTime() + getServiceDurationMinutes(booking.service) * 60000);
}

function formatGoogleCalendarDate(date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function buildSalonNotificationText(booking) {
  return [
    `New website booking for ${SALON_NAME}`,
    `Client: ${booking.name}`,
    `Phone: ${booking.phone}`,
    `Service: ${booking.service}`,
    `Date: ${formatDisplayDate(booking.date)}`,
    `Time: ${formatDisplayTime(booking.time)}`,
    `Location: ${SALON_LOCATION}`,
  ].join("\n");
}

function buildGoogleCalendarLink(booking) {
  const startDate = createBookingStartDate(booking);
  const endDate = createBookingEndDate(booking);
  const calendarParams = new URLSearchParams({
    action: "TEMPLATE",
    text: `${booking.service} - ${booking.name}`,
    dates: `${formatGoogleCalendarDate(startDate)}/${formatGoogleCalendarDate(endDate)}`,
    details: `${buildSalonNotificationText(booking)}\nSalon email: ${SALON_EMAIL}\nSalon WhatsApp: ${SALON_PHONE_DISPLAY}`,
    location: SALON_LOCATION,
  });

  return `https://calendar.google.com/calendar/render?${calendarParams.toString()}`;
}

function buildSalonEmailLink(booking) {
  const subject = encodeURIComponent(`New Ratino booking: ${booking.service} for ${booking.name}`);
  const body = encodeURIComponent(buildSalonNotificationText(booking));

  return `mailto:${SALON_EMAIL}?subject=${subject}&body=${body}`;
}

function buildSalonWhatsAppLink(booking) {
  const message = encodeURIComponent(buildSalonNotificationText(booking));
  return `https://wa.me/${PHONE_NUMBER}?text=${message}`;
}

function hideBookingActions() {
  if (bookingActions) {
    bookingActions.hidden = true;
  }

  if (bookingHelper) {
    bookingHelper.textContent = "";
  }
}

function renderBookingActions(booking, syncResult) {
  if (calendarReserveLink) {
    calendarReserveLink.href = buildGoogleCalendarLink(booking);
  }

  if (whatsappReserveLink) {
    whatsappReserveLink.href = buildSalonWhatsAppLink(booking);
  }

  if (emailReserveLink) {
    emailReserveLink.href = buildSalonEmailLink(booking);
  }

  if (bookingActions) {
    bookingActions.hidden = false;
  }

  if (!bookingHelper) {
    return;
  }

  if (syncResult.enabled && syncResult.ok) {
    bookingHelper.textContent = "Calendar sync request sent. The salon can also review the same booking through the WhatsApp and email actions above.";
    return;
  }

  if (syncResult.enabled && !syncResult.ok) {
    bookingHelper.textContent = "The booking saved successfully, but automatic calendar sync could not be confirmed. Use the Google Calendar, WhatsApp, or email actions above.";
    return;
  }

  bookingHelper.textContent = "Automatic Google Calendar and salon email sync is ready once you deploy the included Apps Script and paste its web app URL into script.js.";
}

async function syncBookingToSalonCalendar(booking) {
  if (!GOOGLE_APPS_SCRIPT_URL) {
    return { enabled: false, ok: false };
  }

  const payload = {
    ...booking,
    source: "website",
    salonName: SALON_NAME,
    salonEmail: SALON_EMAIL,
    salonPhone: SALON_PHONE_DISPLAY,
    location: SALON_LOCATION,
    durationMinutes: getServiceDurationMinutes(booking.service),
  };

  try {
    await fetch(GOOGLE_APPS_SCRIPT_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    return { enabled: true, ok: true };
  } catch (error) {
    return { enabled: true, ok: false };
  }
}

function getStoredBookings() {
  try {
    const rawBookings = localStorage.getItem(STORAGE_KEY);
    const parsedBookings = rawBookings ? JSON.parse(rawBookings) : [];
    return Array.isArray(parsedBookings) ? parsedBookings : [];
  } catch (error) {
    return [];
  }
}

function saveBookings(bookings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

function renderSavedBookingMessage(message, emptyState = false) {
  if (!savedBookingContainer) {
    return;
  }

  const label = document.createElement("p");
  label.className = "booking__saved-label";
  label.textContent = "Latest saved booking";

  const body = document.createElement("p");
  body.className = emptyState ? "booking__saved-empty" : "booking__saved-body";
  body.textContent = message;

  savedBookingContainer.replaceChildren(label, body);
}

function renderLatestBooking() {
  if (!savedBookingContainer) {
    return;
  }

  const bookings = getStoredBookings();
  const latestBooking = bookings[0];

  if (!latestBooking) {
    renderSavedBookingMessage(
      "No appointment saved yet. Your next client-ready slot starts here.",
      true
    );
    return;
  }

  renderSavedBookingMessage(
    `${latestBooking.name} booked ${latestBooking.service} for ${formatDisplayDate(latestBooking.date)} at ${formatDisplayTime(latestBooking.time)}.`
  );
}

function setFieldError(fieldName, message) {
  const input = bookingForm?.querySelector(`[name="${fieldName}"]`);
  const errorField = document.querySelector(`[data-error-for="${fieldName}"]`);

  if (input) {
    input.classList.toggle("is-invalid", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  if (errorField) {
    errorField.textContent = message || "";
  }
}

function clearErrors() {
  ["name", "phone", "service", "date", "time"].forEach((fieldName) => {
    setFieldError(fieldName, "");
  });
}

function validateForm(values) {
  const errors = {};
  const phoneDigits = values.phone.replace(/\D/g, "");

  if (values.name.trim().length < 2) {
    errors.name = "Please enter your full name.";
  }

  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    errors.phone = "Please enter a valid phone number.";
  }

  if (!values.service) {
    errors.service = "Please choose a service.";
  }

  if (!values.date) {
    errors.date = "Please select your preferred date.";
  } else {
    const selectedDate = new Date(`${values.date}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedDate < today) {
      errors.date = "Please choose today or a future date.";
    }
  }

  if (!values.time) {
    errors.time = "Please select your preferred time.";
  } else if (values.time < "08:00" || values.time > "19:00") {
    errors.time = "Please choose a time between 8:00 AM and 7:00 PM.";
  }

  return errors;
}

function buildWhatsAppMessage() {
  const formData = bookingForm ? new FormData(bookingForm) : null;
  const latestBooking = getStoredBookings()[0];
  const name = formData?.get("name")?.toString().trim() || latestBooking?.name || "there";
  const phone = formData?.get("phone")?.toString().trim() || latestBooking?.phone || "";
  const service = formData?.get("service")?.toString().trim() || latestBooking?.service || "a salon appointment";
  const date = formData?.get("date")?.toString().trim() || latestBooking?.date || "";
  const time = formData?.get("time")?.toString().trim() || latestBooking?.time || "";

  let message = `Hi ${SALON_NAME}, I'd like to book ${service}.`;

  if (name && name !== "there") {
    message += ` My name is ${name}.`;
  }

  if (date) {
    message += ` Preferred date: ${formatDisplayDate(date)}.`;
  }

  if (time) {
    message += ` Preferred time: ${formatDisplayTime(time)}.`;
  }

  if (phone) {
    message += ` My contact is ${phone}.`;
  }

  return encodeURIComponent(message);
}

function updateWhatsAppLinks() {
  const message = buildWhatsAppMessage();

  whatsappLinks.forEach((link) => {
    link.href = `https://wa.me/${PHONE_NUMBER}?text=${message}`;
  });
}

function createBookingId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `booking-${Date.now()}`;
}

async function handleBookingSubmit(event) {
  event.preventDefault();

  if (!bookingForm) {
    return;
  }

  clearErrors();
  hideBookingActions();

  const formData = new FormData(bookingForm);
  const values = {
    name: formData.get("name")?.toString() || "",
    phone: formData.get("phone")?.toString() || "",
    service: formData.get("service")?.toString() || "",
    date: formData.get("date")?.toString() || "",
    time: formData.get("time")?.toString() || "",
  };

  const errors = validateForm(values);

  if (Object.keys(errors).length > 0) {
    Object.entries(errors).forEach(([fieldName, message]) => {
      setFieldError(fieldName, message);
    });

    const firstInvalidField = bookingForm.querySelector(".is-invalid");
    firstInvalidField?.focus();

    if (successMessage) {
      successMessage.classList.remove("is-visible");
      successMessage.textContent = "";
    }

    updateWhatsAppLinks();
    return;
  }

  const newBooking = {
    id: createBookingId(),
    ...values,
    createdAt: new Date().toISOString(),
  };

  const bookings = getStoredBookings();
  bookings.unshift(newBooking);
  saveBookings(bookings.slice(0, 20));
  renderLatestBooking();

  const syncResult = await syncBookingToSalonCalendar(newBooking);

  if (successMessage) {
    const firstName = values.name.trim().split(/\s+/)[0];
    const followUpText = syncResult.enabled && syncResult.ok
      ? "We've also sent it into the salon calendar flow."
      : "Use the actions below to open Google Calendar or notify the salon on WhatsApp or email.";
    successMessage.textContent = `Thanks ${firstName}, your ${values.service} request for ${formatDisplayDate(values.date)} at ${formatDisplayTime(values.time)} has been saved. ${followUpText}`;
    successMessage.classList.add("is-visible");
  }

  renderBookingActions(newBooking, syncResult);

  bookingForm.reset();
  initializeDateField();
  initializeTimeField();
  updateWhatsAppLinks();
}

function setupSmoothScroll() {
  const links = document.querySelectorAll('a[href^="#"]');

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      const targetId = link.getAttribute("href");

      if (!targetId || targetId === "#") {
        return;
      }

      const targetElement = document.querySelector(targetId);

      if (!targetElement) {
        return;
      }

      event.preventDefault();

      const headerOffset = document.querySelector(".topbar")?.offsetHeight || 0;
      const elementPosition = targetElement.getBoundingClientRect().top + window.scrollY;
      const scrollPosition = elementPosition - headerOffset + 8;

      window.scrollTo({
        top: scrollPosition,
        behavior: "smooth",
      });

      if (nav?.classList.contains("is-open")) {
        toggleMenu(false);
      }
    });
  });
}

function toggleMenu(forceState) {
  if (!nav || !navToggle) {
    return;
  }

  const shouldOpen = typeof forceState === "boolean" ? forceState : !nav.classList.contains("is-open");

  nav.classList.toggle("is-open", shouldOpen);
  navToggle.setAttribute("aria-expanded", String(shouldOpen));
  document.body.classList.toggle("menu-open", shouldOpen);
}

function setupMobileNav() {
  if (!navToggle) {
    return;
  }

  navToggle.addEventListener("click", () => {
    toggleMenu();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 900) {
      toggleMenu(false);
    }
  });
}

function setupRevealAnimations() {
  const revealItems = document.querySelectorAll("[data-reveal]");

  if (!("IntersectionObserver" in window)) {
    revealItems.forEach((item) => item.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, animationObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) {
          return;
        }

        entry.target.classList.add("is-visible");
        animationObserver.unobserve(entry.target);
      });
    },
    { threshold: 0.16 }
  );

  revealItems.forEach((item) => observer.observe(item));
}

function bindLiveWhatsAppUpdates() {
  if (!bookingForm) {
    updateWhatsAppLinks();
    return;
  }

  ["input", "change"].forEach((eventName) => {
    bookingForm.addEventListener(eventName, updateWhatsAppLinks);
  });
}

function setupInlineValidationReset() {
  if (!bookingForm) {
    return;
  }

  ["input", "change"].forEach((eventName) => {
    bookingForm.addEventListener(eventName, (event) => {
      const target = event.target;

      if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) {
        return;
      }

      if (target.name) {
        setFieldError(target.name, "");
      }

      if (successMessage && successMessage.classList.contains("is-visible")) {
        successMessage.classList.remove("is-visible");
        successMessage.textContent = "";
      }

      hideBookingActions();
    });
  });
}

function setupServiceBookingLinks() {
  if (!serviceBookLinks.length || !serviceInput) {
    return;
  }

  serviceBookLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const selectedService = link.getAttribute("data-service-book");

      if (!selectedService) {
        return;
      }

      serviceInput.value = selectedService;
      setFieldError("service", "");
      updateWhatsAppLinks();
    });
  });
}

initializeDateField();
initializeTimeField();
renderLatestBooking();
hideBookingActions();
updateWhatsAppLinks();
setupSmoothScroll();
setupMobileNav();
setupRevealAnimations();
bindLiveWhatsAppUpdates();
setupInlineValidationReset();
setupServiceBookingLinks();

bookingForm?.addEventListener("submit", handleBookingSubmit);

serviceInput?.addEventListener("change", updateWhatsAppLinks);
dateInput?.addEventListener("change", updateWhatsAppLinks);
timeInput?.addEventListener("change", updateWhatsAppLinks);
