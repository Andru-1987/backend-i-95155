export class ValidationError extends Error { }

export class BookingValidator {
    static #STATUS = ["pending", "confirmed", "cancelled"]

    static id(value) {
        const id = Number(value)
        if (isNaN(id) || id <= 0) {
            throw new ValidationError("El id debe ser un número positivo")
        }
        return id
    }

    static booking(body = {}) {
        const { clientName, clientEmail, date, time, status = 'pending', services = [] } = body
        const errors = []

        if (typeof clientName !== 'string' || !clientName.trim())
            errors.push('clientName is required')

        if (typeof clientEmail !== 'string' || !/^\S+@\S+\.\S+$/.test(clientEmail))
            errors.push('clientEmail is invalid')

        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)))
            errors.push('date must be YYYY-MM-DD')

        if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time))
            errors.push('time must be HH:mm')

        if (!BookingValidator.#STATUS.includes(status))
            errors.push(`status must be one of: ${BookingValidator.#STATUS.join(', ')}`)

        if (!Array.isArray(services) || !services.every(s =>
            Number.isInteger(s?.service) && s.service > 0 &&
            Number.isInteger(s?.quantity) && s.quantity > 0))
            errors.push('services must be [{ service, quantity }] with positive integers')

        if (errors.length) throw new ValidationError(errors.join('; '))

        return { clientName: clientName.trim(), clientEmail: clientEmail.trim(), date, time, status, services }
    }
}