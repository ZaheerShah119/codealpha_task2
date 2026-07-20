const express = require('express');
const router = express.Router();
const { 
    createPost, 
    getFeedPosts, 
    getPost, 
    likePost, 
    deletePost,
    explorePosts
} = require('../controllers/postController');
const { protect } = require('../middleware/authMiddleware');

router.get('/explore', protect, explorePosts);
router.get('/feed', protect, getFeedPosts);
router.post('/', protect, createPost);
router.get('/:id', protect, getPost);
router.put('/:id/like', protect, likePost);
router.delete('/:id', protect, deletePost);

module.exports = router;