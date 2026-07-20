const express = require('express');
const router = express.Router();
const { 
    getUserProfile, 
    followUser, 
    updateProfile, 
    searchUsers,
    getSuggestedUsers
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

router.get('/search', protect, searchUsers);
router.get('/suggestions', protect, getSuggestedUsers);
router.get('/:username', protect, getUserProfile);
router.put('/update', protect, updateProfile);
router.put('/:id/follow', protect, followUser);

module.exports = router;