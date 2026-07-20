const User = require('../models/User');
const Post = require('../models/Post');

// @desc    Get User Profile
// @route   GET /api/users/:username
const getUserProfile = async (req, res) => {
    try {
        const user = await User.findOne({ username: req.params.username })
            .populate('followers', 'username fullName profilePicture')
            .populate('following', 'username fullName profilePicture')
            .select('-password');

        if (!user) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        const posts = await Post.find({ user: user._id })
            .populate('user', 'username fullName profilePicture')
            .populate('comments')
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            user,
            posts
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Follow / Unfollow User
// @route   PUT /api/users/:id/follow
const followUser = async (req, res) => {
    try {
        const userToFollow = await User.findById(req.params.id);
        const currentUser = await User.findById(req.user.id);

        if (!userToFollow) {
            return res.status(404).json({
                success: false,
                message: 'User not found'
            });
        }

        if (req.params.id === req.user.id.toString()) {
            return res.status(400).json({
                success: false,
                message: 'You cannot follow yourself'
            });
        }

        const isFollowing = currentUser.following.includes(req.params.id);

        if (isFollowing) {
            // Unfollow
            await User.findByIdAndUpdate(req.user.id, {
                $pull: { following: req.params.id }
            });
            await User.findByIdAndUpdate(req.params.id, {
                $pull: { followers: req.user.id }
            });

            res.status(200).json({
                success: true,
                message: 'User unfollowed successfully',
                isFollowing: false
            });
        } else {
            // Follow
            await User.findByIdAndUpdate(req.user.id, {
                $push: { following: req.params.id }
            });
            await User.findByIdAndUpdate(req.params.id, {
                $push: { followers: req.user.id }
            });

            res.status(200).json({
                success: true,
                message: 'User followed successfully',
                isFollowing: true
            });
        }
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Update User Profile
// @route   PUT /api/users/update
const updateProfile = async (req, res) => {
    try {
        const { fullName, bio, website, location, profilePicture } = req.body;

        const updateData = { fullName, bio, website, location };
        if (profilePicture) updateData.profilePicture = profilePicture;

        const updatedUser = await User.findByIdAndUpdate(
            req.user.id,
            updateData,
            { new: true, runValidators: true }
        ).select('-password');

        res.status(200).json({
            success: true,
            message: 'Profile updated successfully',
            user: updatedUser
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Search Users
// @route   GET /api/users/search?q=query
const searchUsers = async (req, res) => {
    try {
        const query = req.query.q;

        const users = await User.find({
            $or: [
                { username: { $regex: query, $options: 'i' } },
                { fullName: { $regex: query, $options: 'i' } }
            ]
        }).select('username fullName profilePicture bio followers').limit(10);

        res.status(200).json({
            success: true,
            users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// @desc    Get Suggested Users
// @route   GET /api/users/suggestions
const getSuggestedUsers = async (req, res) => {
    try {
        const currentUser = await User.findById(req.user.id);

        const users = await User.find({
            _id: { 
                $ne: req.user.id,
                $nin: currentUser.following 
            }
        })
        .select('username fullName profilePicture bio followers')
        .limit(5);

        res.status(200).json({
            success: true,
            users
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

module.exports = { 
    getUserProfile, 
    followUser, 
    updateProfile, 
    searchUsers,
    getSuggestedUsers
};