const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');

// @desc    Create Post
// @route   POST /api/posts
const createPost = async (req, res) => {
    try {
        const { content, image, tags } = req.body;

        if (!content && !image) {
            return res.status(400).json({
                success: false,
                message: 'Post must have content or image'
            });
        }

        const post = await Post.create({
            user: req.user.id,
            content,
            image: image || '',
            tags: tags || []
        });

        await User.findByIdAndUpdate(req.user.id, {
            $push: { posts: post._id }
        });

        const populatedPost = await Post.findById(post._id)
            .populate('user', 'username fullName profilePicture');

        res.status(201).json({
            success: true,
            message: 'Post created successfully',
            post: populatedPost
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get All Posts (Feed)
// @route   GET /api/posts
const getFeedPosts = async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);
        const following = currentUser.following;
        following.push(req.user.id);

        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;

        const posts = await Post.find({ 
            user: { $in: following },
            isPublic: true
        })
        .populate('user', 'username fullName profilePicture')
        .populate({
            path: 'comments',
            populate: {
                path: 'user',
                select: 'username fullName profilePicture'
            }
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

        const total = await Post.countDocuments({ 
            user: { $in: following } 
        });

        res.status(200).json({
            success: true,
            posts,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get Single Post
// @route   GET /api/posts/:id
const getPost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id)
            .populate('user', 'username fullName profilePicture')
            .populate({
                path: 'comments',
                populate: {
                    path: 'user',
                    select: 'username fullName profilePicture'
                }
            });

        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }

        res.status(200).json({
            success: true,
            post
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Like / Unlike Post
// @route   PUT /api/posts/:id/like
const likePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }

        const isLiked = post.likes.includes(req.user.id);

        if (isLiked) {
            await Post.findByIdAndUpdate(req.params.id, {
                $pull: { likes: req.user.id }
            });
            res.status(200).json({
                success: true,
                message: 'Post unliked',
                isLiked: false,
                likesCount: post.likes.length - 1
            });
        } else {
            await Post.findByIdAndUpdate(req.params.id, {
                $push: { likes: req.user.id }
            });
            res.status(200).json({
                success: true,
                message: 'Post liked',
                isLiked: true,
                likesCount: post.likes.length + 1
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Delete Post
// @route   DELETE /api/posts/:id
const deletePost = async (req, res) => {
    try {
        const post = await Post.findById(req.params.id);

        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }

        if (post.user.toString() !== req.user.id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this post'
            });
        }

        await Comment.deleteMany({ post: req.params.id });
        await Post.findByIdAndDelete(req.params.id);
        await User.findByIdAndUpdate(req.user.id, {
            $pull: { posts: req.params.id }
        });

        res.status(200).json({
            success: true,
            message: 'Post deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get All Public Posts
// @route   GET /api/posts/explore
const explorePosts = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 12;
        const skip = (page - 1) * limit;

        const posts = await Post.find({ isPublic: true })
            .populate('user', 'username fullName profilePicture')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        res.status(200).json({
            success: true,
            posts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = { 
    createPost, 
    getFeedPosts, 
    getPost, 
    likePost, 
    deletePost,
    explorePosts
};