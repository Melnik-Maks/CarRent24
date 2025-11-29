import "./scss/main.scss";

type Booking = {
  id: number;
  carId: string;
  carName: string;
  fullName: string;
  email: string;
  phone: string;
  startDate: string;
  endDate: string;
  totalPrice: number;
};

let bookings: Booking[] = [];
let bookingCounter = 1;

function parseDate(value: string): Date | null {
  if (!value) return null;
  const d = new Date(value + "T00:00:00");
  return isNaN(d.getTime()) ? null : d;
}

function datesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

function daysBetween(start: Date, end: Date): number {
  const ms = end.getTime() - start.getTime();
  const days = Math.ceil(ms / (1000 * 60 * 60 * 24));
  return days < 1 ? 0 : days;
}

const searchForm = document.querySelector<HTMLFormElement>("#searchForm");
const carCards = document.querySelectorAll<HTMLElement>(".car-card");

const carNameInput = document.querySelector<HTMLInputElement>("#carName");
const carIdInput = document.querySelector<HTMLInputElement>("#carId");
const basePriceInput = document.querySelector<HTMLInputElement>("#basePrice");
const totalPriceInput = document.querySelector<HTMLInputElement>("#totalPrice");
const startDateInput = document.querySelector<HTMLInputElement>("#startDate");
const endDateInput = document.querySelector<HTMLInputElement>("#endDate");

const bookButtons = document.querySelectorAll<HTMLButtonElement>(".book-btn");
const bookingForm = document.querySelector<HTMLFormElement>("#bookingForm");
const bookingList = document.querySelector<HTMLUListElement>("#bookingList");

searchForm?.addEventListener("submit", (e) => {
  e.preventDefault();

  const formData = new FormData(searchForm);
  const selectedCity = String(formData.get("city") || "");
  const selectedClass = String(formData.get("carClass") || "Будь-який");
  const selectedGear = String(formData.get("gear") || "Будь-яка");

  const fromStr = String(formData.get("fromDate") || "");
  const toStr = String(formData.get("toDate") || "");
  const fromDate = parseDate(fromStr);
  const toDate = parseDate(toStr);

  carCards.forEach((card) => {
    const carClass = card.getAttribute("data-class") || "";
    const gear = card.getAttribute("data-gear") || "";
    const carId = card.getAttribute("data-id") || "";
    const cardCity = card.getAttribute("data-city") || "";

    let visible = true;

    if (selectedCity && cardCity && cardCity !== selectedCity) {
      visible = false;
    }

    if (selectedClass !== "Будь-який" && carClass !== selectedClass) {
      visible = false;
    }

    if (selectedGear !== "Будь-яка" && gear !== selectedGear) {
      visible = false;
    }

    if (visible && fromDate && toDate && carId) {
      const hasOverlap = bookings.some((b) => {
        if (b.carId !== carId) return false;
        const bStart = parseDate(b.startDate);
        const bEnd = parseDate(b.endDate);
        if (!bStart || !bEnd) return false;
        return datesOverlap(fromDate, toDate, bStart, bEnd);
      });

      if (hasOverlap) {
        visible = false;
      }
    }

    card.style.display = visible ? "flex" : "none";
  });
});


bookButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const carName = btn.getAttribute("data-car") || "";
    const pricePerDay = Number(btn.getAttribute("data-price") || "0");
    const carId = btn.getAttribute("data-id") || "";

    if (carNameInput) carNameInput.value = carName;
    if (carIdInput) carIdInput.value = carId;
    if (basePriceInput) basePriceInput.value = pricePerDay ? String(pricePerDay) : "0";

    recalcTotal();

    const bookingSection = document.querySelector<HTMLElement>("#booking");
    bookingSection?.scrollIntoView({ behavior: "smooth" });
  });
});

function recalcTotal() {
  if (!basePriceInput || !totalPriceInput) return;

  const base = Number(basePriceInput.value || "0");
  const start = startDateInput ? parseDate(startDateInput.value || "") : null;
  const end = endDateInput ? parseDate(endDateInput.value || "") : null;

  if (!base || !start || !end) {
    totalPriceInput.value = base ? String(base) : "0";
    return;
  }

  const days = daysBetween(start, end);
  if (days <= 0) {
    totalPriceInput.value = String(base);
    return;
  }

  const total = base * days;
  totalPriceInput.value = String(total);
}

[startDateInput, endDateInput, basePriceInput].forEach((el) => {
  el?.addEventListener("change", recalcTotal);
  el?.addEventListener("input", recalcTotal);
});

function renderBookings() {
  if (!bookingList) return;

  bookingList.innerHTML = "";

  if (bookings.length === 0) {
    const empty = document.createElement("li");
    empty.className = "booking-list__empty";
    empty.textContent = "Немає активних бронювань";
    bookingList.appendChild(empty);
    return;
  }

  bookings.forEach((b) => {
    const item = document.createElement("li");
    item.className = "booking-list__item";
    item.dataset.bookingId = String(b.id);

    item.innerHTML = `
      <div class="booking-list__info">
        <div class="booking-list__title">${b.carName}</div>
        <div class="booking-list__line">${b.fullName} · ${b.email} · ${b.phone}</div>
        <div class="booking-list__line">${b.startDate} – ${b.endDate}</div>
        <div class="booking-list__price">${b.totalPrice} грн</div>
      </div>
      <div class="booking-list__actions">
        <button class="booking-list__edit" type="button">Змінити</button>
        <button class="booking-list__cancel" type="button">Скасувати</button>
      </div>
    `;

    bookingList.appendChild(item);
  });
}

bookingList?.addEventListener("click", (e) => {
  const target = e.target as HTMLElement;

  const li = target.closest<HTMLLIElement>(".booking-list__item");
  if (!li) return;
  const id = Number(li.dataset.bookingId || "0");
  const booking = bookings.find((b) => b.id === id);

  if (target.classList.contains("booking-list__cancel")) {
    bookings = bookings.filter((b) => b.id !== id);
    renderBookings();
    return;
  }

  if (target.classList.contains("booking-list__edit") && booking && bookingForm) {
    bookings = bookings.filter((b) => b.id !== id);
    renderBookings();

    if (carIdInput) carIdInput.value = booking.carId;
    if (carNameInput) carNameInput.value = booking.carName;

    const fullNameInput = bookingForm.querySelector<HTMLInputElement>("#fullName");
    const emailInput = bookingForm.querySelector<HTMLInputElement>("#email");
    const phoneInput = bookingForm.querySelector<HTMLInputElement>("#phone");

    if (fullNameInput) fullNameInput.value = booking.fullName;
    if (emailInput) emailInput.value = booking.email;
    if (phoneInput) phoneInput.value = booking.phone;

    if (startDateInput) startDateInput.value = booking.startDate;
    if (endDateInput) endDateInput.value = booking.endDate;

    // обчислюємо базову ціну з total / кількість днів
    if (basePriceInput) {
      const s = parseDate(booking.startDate);
      const eDate = parseDate(booking.endDate);
      const days = s && eDate ? daysBetween(s, eDate) : 0;
      const base = days > 0 ? Math.round(booking.totalPrice / days) : booking.totalPrice;
      basePriceInput.value = String(base);
    }

    recalcTotal();

    const bookingSection = document.querySelector<HTMLElement>("#booking");
    bookingSection?.scrollIntoView({ behavior: "smooth" });
  }
});

bookingForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!bookingForm || !totalPriceInput) return;

  const formData = new FormData(bookingForm);

  const carId = String(formData.get("carId") || "");
  const carName = String(formData.get("carName") || "Невідоме авто");
  const fullName = String(formData.get("fullName") || "");
  const email = String(formData.get("email") || "");
  const phone = String(formData.get("phone") || "");
  const startDateStr = String(formData.get("startDate") || "");
  const endDateStr = String(formData.get("endDate") || "");
  const totalPrice = Number(formData.get("totalPrice") || "0");

  if (!carId || !carName) {
    alert("Оберіть автомобіль перед бронюванням.");
    return;
  }

  const startDate = parseDate(startDateStr);
  const endDate = parseDate(endDateStr);
  if (!startDate || !endDate) {
    alert("Вкажіть коректні дати оренди.");
    return;
  }

  if (daysBetween(startDate, endDate) <= 0) {
    alert("Дата завершення має бути пізніше за дату початку.");
    return;
  }

  const hasOverlap = bookings.some((b) => {
    if (b.carId !== carId) return false;
    const bStart = parseDate(b.startDate);
    const bEnd = parseDate(b.endDate);
    if (!bStart || !bEnd) return false;
    return datesOverlap(startDate, endDate, bStart, bEnd);
  });

  if (hasOverlap) {
    alert("На ці дати це авто вже заброньоване. Оберіть інші дати або інший автомобіль.");
    return;
  }

  if (!totalPrice) {
    alert("Вартість бронювання ще не розрахована.");
    return;
  }

  const newBooking: Booking = {
    id: bookingCounter++,
    carId,
    carName,
    fullName,
    email,
    phone,
    startDate: startDateStr,
    endDate: endDateStr,
    totalPrice,
  };

  bookings.push(newBooking);
  renderBookings();

  bookingForm.reset();
  if (carNameInput) carNameInput.value = "";
  if (carIdInput) carIdInput.value = "";
  if (basePriceInput) basePriceInput.value = "";
  if (totalPriceInput) totalPriceInput.value = "";
});
