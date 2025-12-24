const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const router = express.Router();
const Product = require("../schemas/productSchema");
// const Product = new mongoose.model("Product", productSchema);
const User = require("../schemas/User");
const Review = require("../schemas/Review");



// router.post("/textmessage", async(req, res)=>{
//   const { title, description } = req.body;


//   try {
//     // ডাটাবেজে সেভ করার জন্য
//     const newData = new Product({ title, description });
//     await newData.save();
//     res.status(200).json({ message: "Data saved successfully!" });
//   } catch (err) {
//     res.status(500).json({ error: "Failed to save data" });
//   }

// });

router.post("/textmessage", async (req, res) => {
  const { title, description } = req.body;

  try {
    // ✅ যদি data আগে থেকে থাকে তাহলে update করবে, না থাকলে create করবে
    const updatedData = await Product.findOneAndUpdate(
      {}, // <-- এখানে শর্ত (যেহেতু শুধু একটা document রাখতে চাও, খালি রাখলে প্রথমটাকে নেবে)
      { title, description },
      { new: true, upsert: true } // ✅ upsert মানে না থাকলে তৈরি করবে, থাকলে update করবে
    );

    res.status(200).json({
      message: "Data updated successfully!",
      data: updatedData,
    });
  } catch (err) {
    console.error("Update error:", err);
    res.status(500).json({ error: "Failed to update data" });
  }
});


router.get("/textmessage", async (req, res) => {
  try {
    const allData = await Product.find({}, "title description"); 
    res.status(200).json(allData); // frontend এ পাঠানো
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch data" });
  }
});


router.put("/:id", async (req, res) => {
  try {
    const result = await Product.updateOne(
      { _id: req.params.id },
      { $set: { 
        stutas: "inactive" ,
        
      } } // যদি তোমার ফিল্ডের নাম 'stutas' হয়
    );

    // if (result.modifiedCount === 0) {
    //   return res.status(404).json({ message: "No product found with that ID" });
    // }

    res.status(200).json({
      message: "Product status updated successfully",
      // result: result
    });

  } catch (error) {
    res.status(500).json({
      message: "Failed to update product",
      error: error.message
    });
    
  }
});

router.delete("/:id", async(req, res)=>{
  try{
    const dresult = await Product.deleteOne({_id: req.params.id})
      res.status(200).json({
      message: "Product status updated successfully",
      result: dresult
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to update product",
      error: error.message
    });
    
  }
})




router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new User({ name, email, password: hashedPassword });
    await user.save();

    res.status(201).json({ message: "User registered successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(400).json({ message: "Invalid email or password" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ message: "Invalid email or password" });

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ message: "Login successful", token,
  user: {
      name: user.name
    }

     });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});




router.post("/review", async (req, res) => {
  const { name, about, userId, rating } = req.body;

  try {
    // Check if a review from this user already exists
    const existingReview = await Review.findOne({ userId });

    if (existingReview) {
      return res.status(400).json({
        message: "You have already submitted a review.",
      });
    }

    // If no review exists, create a new one
    const review = await Review.create({
      name,
      userId,
      about,
      rating,
    });

    res.status(200).json({
      message: "Review submitted successfully!",
      review,
    });
  } catch (err) {
    console.error("Error creating review:", err);
    res.status(500).json({ error: "Failed to submit review" });
  }
});



// ✅ Get all reviews (latest first)
router.get("/review", async (req, res) => {
  try {
    const reviews = await Review.find().sort({ createdAt: -1 }); // newest first
    res.status(200).json(reviews);
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Failed to fetch reviews" });
  }
});

router.delete("/review/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const deleted = await Review.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Review not found" });
    }
    res.json({ message: "Review deleted successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});





module.exports = router