import express from "express"
import { MongoClient, ObjectId } from "mongodb"
import bcrypt from "bcrypt"
import jwt from "jsonwebtoken"
import multer from "multer"
import path from "path"
import fs from "fs"

const app = express()
app.use(express.json())

if (!fs.existsSync("uploads")) {
  fs.mkdirSync("uploads")
}

app.use("/uploads", express.static("uploads"))


const client = new MongoClient("mongodb://127.0.0.1:27017")

async function start() {
  await client.connect()
  console.log("MongoDB connected")

  const db = client.db("taskDB")

  const SECRET = "secret"


  const storage = multer.diskStorage({
    destination: "uploads/",
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname) // .jpg, .png
      cb(null, Date.now() + ext)
    }
  })

  const upload = multer({ storage })

  
  function auth(req, res, next) {
    const header = req.headers.authorization
    if (!header) return res.status(401).json({ message: "No token" })

    const token = header.split(" ")[1]

    try {
      const decoded = jwt.verify(token, SECRET)
      req.admin = decoded
      next()
    } catch {
      return res.status(401).json({ message: "Invalid token" })
    }
  }

  
  app.post("/register", async (req, res) => {
    try {
      const { email, password } = req.body

      const hash = await bcrypt.hash(password, 10)

      const result = await db.collection("admins").insertOne({
        email,
        password: hash
      })

      res.json({ message: "Registered", id: result.insertedId })
    } catch (err) {
      res.json({ error: err.message })
    }
  })

  app.post("/login", async (req, res) => {
    try {
      const { email, password } = req.body

      const admin = await db.collection("admins").findOne({ email })
      if (!admin) return res.json({ message: "Not found" })

      const ok = await bcrypt.compare(password, admin.password)
      if (!ok) return res.json({ message: "Wrong password" })

      const token = jwt.sign({ id: admin._id }, SECRET, {
        expiresIn: "1h"
      })

      res.json({ token })
    } catch (err) {
      res.json({ error: err.message })
    }
  })

  
 
  app.post("/users", auth, upload.single("photo"), async (req, res) => {
    try {
      const { name, email, username } = req.body

      const user = {
        name,
        email,
        username,
        photo: req.file
          ? `http://localhost:3000/uploads/${req.file.filename}`
          : null,
        createdAt: new Date()
      }

      const result = await db.collection("users").insertOne(user)

      res.json({ message: "User created", id: result.insertedId })
    } catch (err) {
      res.json({ error: err.message })
    }
  })

  app.get("/users", auth, async (req, res) => {
    const users = await db.collection("users").find().toArray()
    res.json(users)
  })

  app.get("/users/:id", auth, async (req, res) => {
    const user = await db.collection("users").findOne({
      _id: new ObjectId(req.params.id)
    })
    res.json(user)
  })


  app.put("/users/:id", auth, upload.single("photo"), async (req, res) => {
    try {
      const { name, email, username } = req.body

      const existing = await db.collection("users").findOne({
        _id: new ObjectId(req.params.id)
      })

      let updateData = { name, email, username }

      if (req.file) {
        
        if (existing?.photo) {
          const oldPath = existing.photo.replace(
            "http://localhost:3000/",
            ""
          )
          if (fs.existsSync(oldPath)) {
            fs.unlinkSync(oldPath)
          }
        }

        updateData.photo = `http://localhost:3000/uploads/${req.file.filename}`
      }

      await db.collection("users").updateOne(
        { _id: new ObjectId(req.params.id) },
        { $set: updateData }
      )

      res.json({ message: "User updated" })
    } catch (err) {
      res.json({ error: err.message })
    }
  })

 
  app.delete("/users/:id", auth, async (req, res) => {
    try {
      const user = await db.collection("users").findOne({
        _id: new ObjectId(req.params.id)
      })

      if (user?.photo) {
        const filePath = user.photo.replace(
          "http://localhost:3000/",
          ""
        )
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath)
        }
      }

      await db.collection("users").deleteOne({
        _id: new ObjectId(req.params.id)
      })

      res.json({ message: "User deleted" })
    } catch (err) {
      res.json({ error: err.message })
    }
  })



  app.listen(3000, () => console.log("Running on 3000"))
}

start()