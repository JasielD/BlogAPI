import mongoose from "mongoose";
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import samplePosts from "./data.js";

dotenv.config();
const app = express();
const PORT =3000

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI , {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});
const db = mongoose.connection;
db.on('error', console.error.bind(console, 'Connection error:'));
db.once('open', () => {
  console.log('Connected to MongoDB');
});

const blogPostSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, required: true },
  topic: { type: String, required: true },
  author: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  tags: [String]
});

const BlogPost = mongoose.model('BlogPost', blogPostSchema);


const initializeData = async () => {
  try {
    const count = await BlogPost.countDocuments();
    if (count === 0) {
      await BlogPost.insertMany(samplePosts);
      console.log('Sample data inserted');
    }
  } catch (error) {
    console.error('Error initializing data:', error);
  }
};

// Get all blog 
app.get('/api/posts', async (req, res) => {
  try {
    const posts = await BlogPost.find().sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get posts by topic
app.get('/api/posts/topic/:topic', async (req, res) => {
  try {
    const posts = await BlogPost.find({ 
      topic: { $regex: req.params.topic, $options: 'i' } 
    }).sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Search posts by title or content
app.get('/api/posts/search/:query', async (req, res) => {
  try {
    const searchQuery = req.params.query;
    const posts = await BlogPost.find({
      $or: [
        { title: { $regex: searchQuery, $options: 'i' } },
        { content: { $regex: searchQuery, $options: 'i' } },
        { tags: { $in: [new RegExp(searchQuery, 'i')] } }
      ]
    }).sort({ createdAt: -1 });
    res.json(posts);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get unique topics
app.get('/api/topics', async (req, res) => {
  try {
    const topics = await BlogPost.distinct('topic');
    res.json(topics);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get 1 post by ID
app.get('/api/posts/:id', async (req, res) => {
  try {
    const post = await BlogPost.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }
    res.json(post);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create new post
app.post('/api/posts', async (req, res) => {
  const post = new BlogPost({
    title: req.body.title,
    content: req.body.content,
    topic: req.body.topic,
    author: req.body.author,
    tags: req.body.tags || []
  });

  try {
    const newPost = await post.save();
    res.status(201).json(newPost);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
   initializeData();
});

export default app;