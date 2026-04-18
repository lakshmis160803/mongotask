const express = require('express')
const app = express()

app.use(express.json()) 
let users = []


app.get('/', (req, res) => {
    res.send("API: /users (POST, GET), /users/:id (GET, PUT, DELETE)")
})


app.post('/users', (req, res) => {
    const { name, email, username } = req.body

    if (!name || !email || !username) {
        return res.status(400).json({ message: "All fields required" })
    }

    const newUser = {
        id: Date.now(), 
        name,
        email,
        username
    }

    users.push(newUser)

    res.status(201).json({
        message: "User created",
        user: newUser
    })
})


app.get('/users', (req, res) => {
    res.json(users)
})


app.get('/users/:id', (req, res) => {
    const id = Number(req.params.id)

    const user = users.find(u => u.id === id)

    if (!user) {
        return res.status(404).json({ message: "User not found" })
    }

    res.json(user)
})


app.put('/users/:id', (req, res) => {
    const id = Number(req.params.id)
    const { name, email, username } = req.body

    const user = users.find(u => u.id === id)

    if (!user) {
        return res.status(404).json({ message: "User not found" })
    }

    if (name) user.name = name
    if (email) user.email = email
    if (username) user.username = username

    res.json({
        message: "User updated",
        user
    })
})

app.delete('/users/:id', (req, res) => {
    const id = Number(req.params.id)

    const index = users.findIndex(u => u.id === id)

    if (index === -1) {
        return res.status(404).json({ message: "User not found" })
    }

    const deletedUser = users.splice(index, 1)

    res.json({
        message: "User deleted",
        user: deletedUser[0]
    })
})


app.listen(3000, () => {
    console.log("Server running on port 3000")
})