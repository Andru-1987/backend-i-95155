import fs from 'fs/promises'

export class BookingManager {
    constructor(databasePath, serviceManager) {
        this.databasePath = databasePath
        this.serviceManager = serviceManager
    }

    async #readFile() {
        try {
            const data = await fs.readFile(this.databasePath, 'utf8')
            return JSON.parse(data)
        } catch (error) {
            if (error.code === 'ENOENT') {
                await this.#saveToFile([])
                return []
            }
            throw new Error(`Error al leer el archivo: ${error.message}`)
        }
    }
    async #saveToFile(bookings) {
        await fs.writeFile(this.databasePath, JSON.stringify(bookings, null, 2), 'utf8')
    }

    async getBookingById(id) {
        const bookings = await this.#readFile()
        return bookings.find(booking => booking.id === id) || null
    }

    /**
     * Se encarga solo de la logica con la persistencia de datos, no de la logica de negocio
    */
    async createBooking(booking) {
        const bookings = await this.#readFile()
        const newId = bookings.length > 0 ? Math.max(...bookings.map(b => b.id)) + 1 : 1
        const newBooking = { id: newId, ...booking }
        bookings.push(newBooking)
        await this.#saveToFile(bookings)
        return newBooking
    }


    async addServiceToBooking(bookingId, serviceId) {
        const bookings = await this.#readFile()
        const booking = bookings.find(b => b.id === bookingId)

        if (!booking) throw new Error(`Booking with id ${bookingId} not found`)

        booking.services ??= []

    
        const existingService = booking.services?.find(service => service.service === serviceId)

        if (existingService) {
            existingService.quantity += 1
        } else {
            booking.services.push({ service: serviceId, quantity: 1 })
        }


        await this.#saveToFile(bookings)
        return booking
    }
}
