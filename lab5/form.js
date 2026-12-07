class ContactFormData {
    constructor(fields) {
        this.name = fields.name;
        this.email = fields.email;
        this.topic = fields.topic;
        this.message = fields.message;
        this.consent = fields.consent;
        this.createdAt = new Date().toISOString();
    }

    get topicLabel() {
        const map = {
            buy: "Хочу купить монету",
            sell: "Хочу продать монету",
            question: "Задать вопрос",
        };
        return map[this.topic] || this.topic;
    }

    print() {
        console.log("____ Данные формы обратной связи ____");
        console.log(`Имя:       ${this.name}`);
        console.log(`Email:     ${this.email}`);
        console.log(`Тема:      ${this.topicLabel}`);
        console.log(`Сообщение: ${this.message || "(не заполнено)"}`);
        console.log(`Согласие:  ${this.consent ? "да" : "нет"}`);
        console.log(`Создано:   ${new Date(this.createdAt).toLocaleString("ru-RU")}`);
    }
}

const CONTACT_API_URL = "http://localhost:8000/contact";

function validateField(field) {
    const value = field.type === "checkbox" ? field.checked : field.value.trim();

    if (field.name === "name") {
        if (!value) return { valid: false, message: "Введите ваше имя." };
        if (value.length < 2) return { valid: false, message: "Имя должно содержать не менее 2 символов." };
        if (value.length > 60) return { valid: false, message: "Имя не должно быть длиннее 60 символов." };
        if (!/^[\p{L}][\p{L}\s.'’\-]*$/u.test(value)) {
            return { valid: false, message: "Используйте буквы, пробелы, дефис или апостроф." };
        }
        return { valid: true, message: "Имя заполнено корректно." };
    }

    if (field.name === "email") {
        if (!value) return { valid: false, message: "Укажите адрес электронной почты." };
        if (!field.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
            return { valid: false, message: "Введите корректный адрес, например name@example.com." };
        }
        return { valid: true, message: "Адрес электронной почты выглядит корректно." };
    }

    if (field.name === "message") {
        if (!value) return { valid: true, message: "Поле можно оставить пустым." };
        if (value.length < 5) return { valid: false, message: "Сообщение должно содержать не менее 5 символов." };
        if (value.length > 1000) return { valid: false, message: "Сообщение не должно быть длиннее 1000 символов." };
        return { valid: true, message: "Сообщение заполнено." };
    }

    if (field.name === "consent") {
        return value
            ? { valid: true, message: "Согласие получено." }
            : { valid: false, message: "Для отправки необходимо подтвердить согласие." };
    }

    return { valid: true, message: "" };
}

function showFieldResult(field, result) {
    const hint = document.getElementById(`${field.name}-hint`);
    field.setAttribute("aria-invalid", String(!result.valid));
    field.classList.toggle("contact-form__input--invalid", !result.valid);
    field.classList.toggle("contact-form__input--valid", result.valid && Boolean(
        field.type === "checkbox" ? field.checked : field.value.trim()
    ));

    if (hint) {
        hint.textContent = result.message;
        hint.classList.toggle("contact-form__hint--error", !result.valid);
        hint.classList.toggle("contact-form__hint--success", result.valid && Boolean(
            field.type === "checkbox" ? field.checked : field.value.trim()
        ));
    }
}

function setFormStatus(message, type) {
    const status = document.getElementById("form-status");
    status.textContent = message;
    status.className = `contact-form__status contact-form__status--${type}`;
    status.hidden = false;
}

function resetFieldFeedback(form) {
    ["name", "email", "message", "consent"].forEach((name) => {
        const field = form.elements.namedItem(name);
        const hint = document.getElementById(`${name}-hint`);
        field.removeAttribute("aria-invalid");
        field.classList.remove("contact-form__input--invalid", "contact-form__input--valid");
        if (hint) {
            hint.classList.remove("contact-form__hint--error", "contact-form__hint--success");
            hint.textContent = name === "message" ? "Необязательное поле. До 1000 символов." : "";
        }
    });
}

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("contact-form");
    if (!form) return;

    const fields = [
        form.elements.namedItem("name"),
        form.elements.namedItem("email"),
        form.elements.namedItem("message"),
        form.elements.namedItem("consent"),
    ];

    fields.forEach((field) => {
        const eventName = field.type === "checkbox" ? "change" : "input";
        field.addEventListener(eventName, () => showFieldResult(field, validateField(field)));
        field.addEventListener("blur", () => showFieldResult(field, validateField(field)));
    });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const results = fields.map((field) => {
            const result = validateField(field);
            showFieldResult(field, result);
            return { field, ...result };
        });
        const invalidResult = results.find((result) => !result.valid);

        if (invalidResult) {
            setFormStatus("Форма не отправлена. Исправьте отмеченные поля.", "error");
            invalidResult.field.focus();
            return;
        }

        const formData = new FormData(form);
        const data = new ContactFormData({
            name: String(formData.get("name") || "").trim(),
            email: String(formData.get("email") || "").trim(),
            topic: String(formData.get("topic") || ""),
            message: String(formData.get("message") || "").trim(),
            consent: formData.get("consent") === "on",
        });

        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        setFormStatus("Отправляем данные формы на сервер...", "info");

        try {
            const response = await fetch(CONTACT_API_URL, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            });

            if (!response.ok) {
                throw new Error(`Сервер вернул статус ${response.status}`);
            }

            const result = await response.json();
            console.log("Ответ mock-сервера:", result);
            data.print();
            setFormStatus("Заявка успешно отправлена. Спасибо за обращение!", "success");
            form.reset();
            resetFieldFeedback(form);
        } catch (error) {
            console.error("Ошибка отправки формы:", error);
            setFormStatus(
                "Не удалось отправить форму. Проверьте, что mock-json-server запущен на порту 8000, и повторите попытку.",
                "error"
            );
        } finally {
            submitButton.disabled = false;
        }
    });
});
