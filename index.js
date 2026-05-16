const express = require('express')
const fs = require('fs')
const path = require('path')

const app = express()
app.use(express.json())

// ─────────────────────────────────────────
// FILE PATHS
// ─────────────────────────────────────────
const booksFile = path.join(__dirname, 'data', 'books.json')
const customersFile = path.join(__dirname, 'data', 'customers.json')
const ordersFile = path.join(__dirname, 'data', 'orders.json')

// ─────────────────────────────────────────
// HELPER FUNCTIONS
// ─────────────────────────────────────────
const readFile = (filePath) => JSON.parse(fs.readFileSync(filePath, 'utf-8'))
const writeFile = (filePath, data) => fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8')

// ─────────────────────────────────────────
// MIDDLEWARE - Logger
// ─────────────────────────────────────────
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`)
    next()
})

// ─────────────────────────────────────────
// HOME ROUTE
// ─────────────────────────────────────────
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Welcome to the Bookstore API',
        endpoints: {
            books: '/books',
            customers: '/customers',
            orders: '/orders'
        }
    })
})

// ═════════════════════════════════════════
// BOOKS
// ═════════════════════════════════════════

// GET all books
app.get('/books', (req, res) => {
    const books = readFile(booksFile)
    res.status(200).json({
        success: true,
        count: books.length,
        data: books
    })
})

// GET single book by id
app.get('/books/:id', (req, res) => {
    const books = readFile(booksFile)
    const book = books.find(b => b.id === parseInt(req.params.id))

    if (!book) {
        return res.status(404).json({ success: false, message: 'Book not found' })
    }

    res.status(200).json({ success: true, data: book })
})

// POST add a new book
app.post('/books', (req, res) => {
    const books = readFile(booksFile)
    const { title, author, price, category, stock, rating, description } = req.body

    if (!title || !author || !price || !category) {
        return res.status(400).json({ success: false, message: 'Title, author, price and category are required' })
    }

    const newBook = {
        id: books.length + 1,
        title,
        author,
        price,
        category,
        stock: stock || 0,
        rating: rating || 0,
        description: description || ''
    }

    books.push(newBook)
    writeFile(booksFile, books)

    res.status(201).json({ success: true, data: newBook })
})

// PUT update a book
app.put('/books/:id', (req, res) => {
    const books = readFile(booksFile)
    const index = books.findIndex(b => b.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Book not found' })
    }

    books[index] = { ...books[index], ...req.body }
    writeFile(booksFile, books)

    res.status(200).json({ success: true, data: books[index] })
})

// DELETE a book
app.delete('/books/:id', (req, res) => {
    const books = readFile(booksFile)
    const index = books.findIndex(b => b.id === parseInt(req.params.id))

    if (index === -1) {
        return res.status(404).json({ success: false, message: 'Book not found' })
    }

    const deleted = books.splice(index, 1)
    writeFile(booksFile, books)

    res.status(200).json({ success: true, message: 'Book deleted', data: deleted[0] })
})

// ═════════════════════════════════════════
// CUSTOMERS
// ═════════════════════════════════════════

// GET all customers
app.get('/customers', (req, res) => {
    const customers = readFile(customersFile)
    res.status(200).json({ success: true, count: customers.length, data: customers })
})

// POST register a new customer
app.post('/customers/register', (req, res) => {
    const customers = readFile(customersFile)
    const { name, email, password } = req.body

    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Name, email and password are required' })
    }

    const existing = customers.find(c => c.email === email)
    if (existing) {
        return res.status(400).json({ success: false, message: 'Customer with this email already exists' })
    }

    const newCustomer = {
        id: customers.length + 1,
        name,
        email,
        password,
        role: 'customer'
    }

    customers.push(newCustomer)
    writeFile(customersFile, customers)

    res.status(201).json({ success: true, message: 'Customer registered successfully', data: newCustomer })
})

// POST login
app.post('/customers/login', (req, res) => {
    const customers = readFile(customersFile)
    const { email, password } = req.body

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required' })
    }

    const customer = customers.find(c => c.email === email && c.password === password)

    if (!customer) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' })
    }

    res.status(200).json({ success: true, message: 'Login successful', data: customer })
})

// ═════════════════════════════════════════
// ORDERS
// ═════════════════════════════════════════

// GET all orders
app.get('/orders', (req, res) => {
    const orders = readFile(ordersFile)
    res.status(200).json({ success: true, count: orders.length, data: orders })
})

// POST place an order
app.post('/orders', (req, res) => {
    const orders = readFile(ordersFile)
    const books = readFile(booksFile)
    const { customerId, bookId, quantity } = req.body

    if (!customerId || !bookId || !quantity) {
        return res.status(400).json({ success: false, message: 'customerId, bookId and quantity are required' })
    }

    const book = books.find(b => b.id === parseInt(bookId))
    if (!book) {
        return res.status(404).json({ success: false, message: 'Book not found' })
    }

    if (book.stock < quantity) {
        return res.status(400).json({ success: false, message: 'Not enough stock available' })
    }

    book.stock -= quantity
    writeFile(booksFile, books)

    const newOrder = {
        id: orders.length + 1,
        customerId,
        bookId,
        bookTitle: book.title,
        quantity,
        totalPrice: book.price * quantity,
        status: 'pending',
        orderDate: new Date().toISOString()
    }

    orders.push(newOrder)
    writeFile(ordersFile, orders)

    res.status(201).json({ success: true, data: newOrder })
})

// GET single order
app.get('/orders/:id', (req, res) => {
    const orders = readFile(ordersFile)
    const order = orders.find(o => o.id === parseInt(req.params.id))

    if (!order) {
        return res.status(404).json({ success: false, message: 'Order not found' })
    }

    res.status(200).json({ success: true, data: order })
})

// ─────────────────────────────────────────
// 404 HANDLER
// ─────────────────────────────────────────
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' })
})

// ─────────────────────────────────────────
// START SERVER
// ─────────────────────────────────────────
const port = 3000
app.listen(port, () => {
    console.log(`Bookstore API running on http://localhost:${port}`)
})
