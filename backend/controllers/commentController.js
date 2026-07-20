const Comment = require('../models/Comment');
const Post = require('../models/Post');

// @desc    Add Comment
// @route   POST /api/comments/:postId
const addComment = async (req, res) => {
    try {
        const { content } = req.body;

        const post = await Post.findById(req.params.postId);
        if (!post) {
            return res.status(404).json({
                success: false,
                message: 'Post not found'
            });
        }

        const comment = await Comment.create({
            user: req.user.id,
            post: req.params.postId,
            content
        });

        await Post.findByIdAndUpdate(req.params.postId, {
            $push: { comments: comment._id }
        });

        const populatedComment = await Comment.findById(comment._id)
            .populate('user', 'username fullName profilePicture');

        res.status(201).json({
            success: true,
            message: 'Comment added successfully',
            comment: populatedComment
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Delete Comment
// @route   DELETE /api/comments/:id
const deleteComment = async (req, res) => {
    try {
        const comment = await Comment.findById(req.params.id);

        if (!comment) {
            return res.status(404).json({
                success: false,
                message: 'Comment not found'
            });
        }

        if (comment.user.toString() !== req.user.id.toString()) {
            return res.status(403).json({
                success: false,
                message: 'Not authorized to delete this comment'
            });
        }

        await Post.findByIdAndUpdate(comment.post, {
            $pull: { comments: comment._id }
        });

        await Comment.findByIdAndDelete(req.params.id);

        res.status(200).json({
            success: true,
            message: 'Comment deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get Comments of a Post
// @route   GET /api/comments/:postId
const getComments = async (req, res) => {
    try {
        const comments = await Comment.find({ post: req.params.postId })
            .populate('user', 'username fullName profilePicture')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            comments
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = { addComment, deleteComment, getComments };