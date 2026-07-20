document.addEventListener('DOMContentLoaded', () => {
    if (!api.isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const username = params.get('user');

    if (username) {
        loadProfile(username);
    } else {
        const user = api.getUser();
        loadProfile(user.username);
    }

    setupMobileNav();
});

async function loadProfile(username) {
    try {
        const result = await api.getProfile(username);
        const user = result.user;
        const posts = result.posts;
        const currentUser = api.getUser();
        const isOwnProfile = currentUser.id === user._id;
        const isFollowing = user.followers.some(f => f._id === currentUser.id);

        // Cover & Avatar
        document.getElementById('profileCover').style.backgroundImage = 
            user.coverPhoto ? `url(${user.coverPhoto})` : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
        document.getElementById('profileAvatar').src = user.profilePicture;
        document.getElementById('profileFullName').textContent = user.fullName;
        document.getElementById('profileUsername').textContent = `@${user.username}`;
        document.getElementById('profileBio').textContent = user.bio || 'No bio yet';
        document.getElementById('profilePostsCount').textContent = posts.length;
        document.getElementById('profileFollowersCount').textContent = user.followers.length;
        document.getElementById('profileFollowingCount').textContent = user.following.length;

        // Meta Info
        const metaContainer = document.getElementById('profileMeta');
        metaContainer.innerHTML = '';
        if (user.location) {
            metaContainer.innerHTML += `<span><i class="fas fa-map-marker-alt"></i> ${user.location}</span>`;
        }
        if (user.website) {
            metaContainer.innerHTML += `<span><i class="fas fa-link"></i> <a href="${user.website}" target="_blank">${user.website}</a></span>`;
        }
        metaContainer.innerHTML += `<span><i class="fas fa-calendar-alt"></i> Joined ${new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>`;

        // Action Buttons
        const actionsContainer = document.getElementById('profileActions');
        if (isOwnProfile) {
            actionsContainer.innerHTML = `
                <button class="edit-profile-btn" onclick="openEditModal()">
                    <i class="fas fa-edit"></i> Edit Profile
                </button>
            `;
        } else {
            actionsContainer.innerHTML = `
                <button class="follow-profile-btn ${isFollowing ? 'following' : ''}" 
                        onclick="followProfileHandler('${user._id}', this)">
                    ${isFollowing ? '<i class="fas fa-user-check"></i> Following' : '<i class="fas fa-user-plus"></i> Follow'}
                </button>
            `;
        }

        // Posts
        const postsContainer = document.getElementById('profilePosts');
        if (posts.length === 0) {
            postsContainer.innerHTML = `
                <div class="empty-profile-posts">
                    <i class="fas fa-camera"></i>
                    <h3>No posts yet</h3>
                    <p>${isOwnProfile ? 'Share your first post!' : 'This user hasn\'t posted yet.'}</p>
                </div>
            `;
        } else {
            postsContainer.innerHTML = '';
            posts.forEach(post => {
                postsContainer.appendChild(createProfilePostCard(post, currentUser));
            });
        }

        // Followers List
        const followersList = document.getElementById('followersList');
        followersList.innerHTML = user.followers.map(f => `
            <div class="follower-item" onclick="viewProfile('${f.username}')">
                <img src="${f.profilePicture}" alt="${f.username}">
                <div>
                    <h4>${f.fullName}</h4>
                    <span>@${f.username}</span>
                </div>
            </div>
        `).join('') || '<p class="no-followers">No followers yet</p>';

        // Following List
        const followingList = document.getElementById('followingList');
        followingList.innerHTML = user.following.map(f => `
            <div class="follower-item" onclick="viewProfile('${f.username}')">
                <img src="${f.profilePicture}" alt="${f.username}">
                <div>
                    <h4>${f.fullName}</h4>
                    <span>@${f.username}</span>
                </div>
            </div>
        `).join('') || '<p class="no-followers">Not following anyone</p>';

        // Edit Modal Data
        if (isOwnProfile) {
            document.getElementById('editFullName').value = user.fullName;
            document.getElementById('editBio').value = user.bio || '';
            document.getElementById('editLocation').value = user.location || '';
            document.getElementById('editWebsite').value = user.website || '';
        }

    } catch (error) {
        showToast(error.message, 'error');
    }
}

function createProfilePostCard(post, currentUser) {
    const isLiked = post.likes.includes(currentUser.id);
    const isOwner = post.user._id === currentUser.id;
    const timeAgo = getTimeAgo(new Date(post.createdAt));

    const card = document.createElement('div');
    card.className = 'post-card';
    card.setAttribute('data-post-id', post._id);

    card.innerHTML = `
        <div class="post-header">
            <div class="post-user-info">
                <img src="${post.user.profilePicture}" alt="${post.user.username}" class="post-user-avatar">
                <div class="post-user-details">
                    <h4>${post.user.fullName}</h4>
                    <span>@${post.user.username} · ${timeAgo}</span>
                </div>
            </div>
            ${isOwner ? `
                <div class="post-menu">
                    <button class="post-menu-btn" onclick="togglePostMenu(this)">
                        <i class="fas fa-ellipsis-h"></i>
                    </button>
                    <div class="post-menu-dropdown">
                        <button onclick="deleteProfilePost('${post._id}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            ` : ''}
        </div>
        ${post.content ? `<div class="post-content"><p>${formatContent(post.content)}</p></div>` : ''}
        ${post.image ? `<div class="post-image"><img src="${post.image}" alt="Post"></div>` : ''}
        <div class="post-stats">
            <span class="likes-count">${post.likes.length} likes</span>
            <span class="comments-count">${post.comments.length} comments</span>
        </div>
        <div class="post-actions">
            <button class="action-btn ${isLiked ? 'liked' : ''}" onclick="likeProfilePost('${post._id}', this)">
                <i class="fas fa-heart"></i> <span>${isLiked ? 'Liked' : 'Like'}</span>
            </button>
            <button class="action-btn" onclick="toggleCommentSection('${post._id}')">
                <i class="fas fa-comment"></i> <span>Comment</span>
            </button>
            <button class="action-btn" onclick="shareProfilePost('${post._id}')">
                <i class="fas fa-share"></i> <span>Share</span>
            </button>
        </div>
        <div class="comment-section" id="comments-${post._id}" style="display:none;">
            <div class="comment-input-wrapper">
                <img src="${currentUser.profilePicture}" alt="You" class="comment-avatar">
                <div class="comment-input-box">
                    <input type="text" placeholder="Write a comment..." id="commentInput-${post._id}"
                           onkeypress="if(event.key==='Enter')addProfileComment('${post._id}')">
                    <button onclick="addProfileComment('${post._id}')">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
            <div class="comments-list" id="commentsList-${post._id}"></div>
        </div>
    `;

    return card;
}

async function likeProfilePost(postId, btn) {
    try {
        const result = await api.likePost(postId);
        const card = document.querySelector(`[data-post-id="${postId}"]`);

        if (result.isLiked) {
            btn.classList.add('liked');
            btn.querySelector('span').textContent = 'Liked';
        } else {
            btn.classList.remove('liked');
            btn.querySelector('span').textContent = 'Like';
        }

        card.querySelector('.likes-count').textContent = `${result.likesCount} likes`;
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function toggleCommentSection(postId) {
    const section = document.getElementById(`comments-${postId}`);
    section.style.display = section.style.display === 'none' ? 'block' : 'none';
    if (section.style.display === 'block') {
        loadProfileComments(postId);
        document.getElementById(`commentInput-${postId}`).focus();
    }
}

async function loadProfileComments(postId) {
    try {
        const result = await api.getComments(postId);
        const list = document.getElementById(`commentsList-${postId}`);

        list.innerHTML = result.comments.map(c => {
            const time = getTimeAgo(new Date(c.createdAt));
            const user = api.getUser();
            const isOwner = c.user._id === user.id;

            return `
                <div class="comment-item" id="comment-${c._id}">
                    <img src="${c.user.profilePicture}" class="comment-avatar" onclick="viewProfile('${c.user.username}')">
                    <div class="comment-body">
                        <div class="comment-header">
                            <strong onclick="viewProfile('${c.user.username}')">${c.user.fullName}</strong>
                            <span class="comment-time">${time}</span>
                        </div>
                        <p>${c.content}</p>
                    </div>
                    ${isOwner ? `<button class="comment-delete" onclick="deleteProfileComment('${c._id}','${postId}')"><i class="fas fa-times"></i></button>` : ''}
                </div>
            `;
        }).join('');
    } catch (error) {
        console.error('Error loading comments:', error);
    }
}

async function addProfileComment(postId) {
    const input = document.getElementById(`commentInput-${postId}`);
    const content = input.value.trim();
    if (!content) return;

    try {
        const result = await api.addComment(postId, { content });
        input.value = '';
        loadProfileComments(postId);

        const card = document.querySelector(`[data-post-id="${postId}"]`);
        const count = card.querySelector('.comments-count');
        count.textContent = `${parseInt(count.textContent) + 1} comments`;
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function deleteProfileComment(commentId, postId) {
    if (!confirm('Delete this comment?')) return;
    try {
        await api.deleteComment(commentId);
        document.getElementById(`comment-${commentId}`).remove();

        const card = document.querySelector(`[data-post-id="${postId}"]`);
        const count = card.querySelector('.comments-count');
        count.textContent = `${Math.max(0, parseInt(count.textContent) - 1)} comments`;
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function deleteProfilePost(postId) {
    if (!confirm('Delete this post?')) return;
    try {
        await api.deletePost(postId);
        document.querySelector(`[data-post-id="${postId}"]`).remove();
        showToast('Post deleted', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function followProfileHandler(userId, btn) {
    try {
        const result = await api.followUser(userId);

        if (result.isFollowing) {
            btn.innerHTML = '<i class="fas fa-user-check"></i> Following';
            btn.classList.add('following');
        } else {
            btn.innerHTML = '<i class="fas fa-user-plus"></i> Follow';
            btn.classList.remove('following');
        }

        const params = new URLSearchParams(window.location.search);
        loadProfile(params.get('user'));
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function openEditModal() {
    document.getElementById('editModal').classList.add('active');
    document.body.style.overflow = 'hidden';

    const user = api.getUser();
    document.getElementById('previewAvatar').src = user.profilePicture;

    // Image upload handler
    const avatarInput = document.getElementById('editAvatarInput');
    avatarInput.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                showToast('Image size must be less than 2MB!', 'error');
                return;
            }
            const reader = new FileReader();
            reader.onload = (event) => {
                document.getElementById('previewAvatar').src = event.target.result;
                document.getElementById('previewAvatar').dataset.newImage = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    };
}

function closeEditModal() {
    document.getElementById('editModal').classList.remove('active');
    document.body.style.overflow = 'auto';
}

async function saveProfile() {
    try {
        const newImage = document.getElementById('previewAvatar').dataset.newImage;

        const data = {
            fullName: document.getElementById('editFullName').value.trim(),
            bio: document.getElementById('editBio').value.trim(),
            location: document.getElementById('editLocation').value.trim(),
            website: document.getElementById('editWebsite').value.trim()
        };

        if (newImage) {
            data.profilePicture = newImage;
        }

        const result = await api.updateProfile(data);
        api.saveUser(result.user);
        closeEditModal();

        const user = api.getUser();
        loadProfile(user.username);
        showToast('Profile updated', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function shareProfilePost(postId) {
    navigator.clipboard.writeText(`${window.location.origin}/feed.html?post=${postId}`);
    showToast('Link copied', 'success');
}

function switchTab(tab) {
    document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.profile-tab-content').forEach(c => c.classList.remove('active'));

    document.querySelector(`[onclick="switchTab('${tab}')"]`).classList.add('active');
    document.getElementById(`tab-${tab}`).classList.add('active');
}

function togglePostMenu(btn) {
    const dropdown = btn.nextElementSibling;
    document.querySelectorAll('.post-menu-dropdown').forEach(d => {
        if (d !== dropdown) d.classList.remove('active');
    });
    dropdown.classList.toggle('active');
}

function setupMobileNav() {
    const hamburger = document.getElementById('hamburger');
    const mobileNav = document.getElementById('mobileNav');

    if (hamburger) {
        hamburger.addEventListener('click', () => {
            mobileNav.classList.toggle('active');
        });
    }
}

function viewProfile(username) {
    window.location.href = `profile.html?user=${username}`;
}

function formatContent(content) {
    return content
        .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>')
        .replace(/#(\w+)/g, '<span class="hashtag">#$1</span>')
        .replace(/@(\w+)/g, '<span class="mention" onclick="viewProfile(\'$1\')">@$1</span>')
        .replace(/\n/g, '<br>');
}

function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    const intervals = [
        { label: 'y', seconds: 31536000 },
        { label: 'mo', seconds: 2592000 },
        { label: 'w', seconds: 604800 },
        { label: 'd', seconds: 86400 },
        { label: 'h', seconds: 3600 },
        { label: 'm', seconds: 60 }
    ];
    for (const interval of intervals) {
        const count = Math.floor(seconds / interval.seconds);
        if (count >= 1) return `${count}${interval.label} ago`;
    }
    return 'Just now';
}

function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}