let currentPage = 1;
let isLoading = false;
let hasMore = true;

document.addEventListener('DOMContentLoaded', () => {
    if (!api.isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }

    loadUserInfo();
    loadFeed();
    loadSuggestions();
    setupCreatePost();
    setupSearch();
    setupInfiniteScroll();
    setupMobileMenu();
});

async function loadUserInfo() {
    try {
        const user = api.getUser();
        if (user) {
            document.getElementById('sidebarUsername').textContent = `@${user.username}`;
            document.getElementById('sidebarFullName').textContent = user.fullName;
            document.getElementById('sidebarAvatar').src = user.profilePicture;
            document.getElementById('navAvatar').src = user.profilePicture;
            document.getElementById('postAvatar').src = user.profilePicture;
        }

        const result = await api.getMe();
        api.saveUser(result.user);

        document.getElementById('sidebarUsername').textContent = `@${result.user.username}`;
        document.getElementById('sidebarFullName').textContent = result.user.fullName;
        document.getElementById('sidebarAvatar').src = result.user.profilePicture;
        document.getElementById('navAvatar').src = result.user.profilePicture;
        document.getElementById('postAvatar').src = result.user.profilePicture;
        document.getElementById('sidebarFollowers').textContent = result.user.followers.length;
        document.getElementById('sidebarFollowing').textContent = result.user.following.length;
    } catch (error) {
        console.error('Error loading user info:', error);
    }
}
// Profile Picture Upload from Sidebar
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        const avatarInput = document.getElementById('sidebarAvatarInput');
        if (avatarInput) {
            avatarInput.addEventListener('change', async (e) => {
                const file = e.target.files[0];
                if (!file) return;

                if (file.size > 2 * 1024 * 1024) {
                    showToast('Image size must be less than 2MB!', 'error');
                    return;
                }

                const reader = new FileReader();
                reader.onload = async (event) => {
                    try {
                        showToast('Uploading photo... ⏳', 'success');

                        const result = await api.updateProfile({
                            profilePicture: event.target.result
                        });

                        api.saveUser(result.user);

                        // Update all avatars on page
                        document.getElementById('sidebarAvatar').src = result.user.profilePicture;
                        document.getElementById('navAvatar').src = result.user.profilePicture;
                        document.getElementById('postAvatar').src = result.user.profilePicture;

                        showToast('Profile photo updated! 📸', 'success');
                    } catch (error) {
                        showToast(error.message, 'error');
                    }
                };
                reader.readAsDataURL(file);
            });
        }
    }, 500);
});
async function loadFeed() {
    if (isLoading || !hasMore) return;
    isLoading = true;

    const feedContainer = document.getElementById('feedPosts');
    if (currentPage === 1) {
        feedContainer.innerHTML = '<div class="loading-spinner"><i class="fas fa-spinner fa-spin"></i><p>Loading posts...</p></div>';
    }

    try {
        const result = await api.getFeed(currentPage);

        if (currentPage === 1) feedContainer.innerHTML = '';

        if (result.posts.length === 0 && currentPage === 1) {
            feedContainer.innerHTML = `
                <div class="empty-feed">
                    <i class="fas fa-newspaper"></i>
                    <h3>No posts yet</h3>
                    <p>Follow people or create your first post!</p>
                </div>
            `;
            hasMore = false;
            return;
        }

        result.posts.forEach(post => {
            feedContainer.appendChild(createPostCard(post));
        });

        hasMore = currentPage < result.pagination.pages;
        currentPage++;

    } catch (error) {
        if (currentPage === 1) {
            feedContainer.innerHTML = `
                <div class="empty-feed">
                    <i class="fas fa-newspaper"></i>
                    <h3>Welcome to SocialConnect!</h3>
                    <p>Create your first post or follow people to see their posts here.</p>
                </div>
            `;
        }
    } finally {
        isLoading = false;
    }
}

function createPostCard(post) {
    const user = api.getUser();
    const isLiked = post.likes.includes(user.id);
    const isOwner = post.user._id === user.id;

    const card = document.createElement('div');
    card.className = 'post-card';
    card.setAttribute('data-post-id', post._id);

    const timeAgo = getTimeAgo(new Date(post.createdAt));

    card.innerHTML = `
        <div class="post-header">
            <div class="post-user-info" onclick="viewProfile('${post.user.username}')">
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
                        <button onclick="deletePostHandler('${post._id}')">
                            <i class="fas fa-trash"></i> Delete Post
                        </button>
                    </div>
                </div>
            ` : ''}
        </div>

        ${post.content ? `<div class="post-content"><p>${formatContent(post.content)}</p></div>` : ''}
        ${post.image ? `<div class="post-image"><img src="${post.image}" alt="Post image" onclick="openImageModal('${post.image}')"></div>` : ''}

        <div class="post-stats">
            <span class="likes-count">${post.likes.length} ${post.likes.length === 1 ? 'like' : 'likes'}</span>
            <span class="comments-count">${post.comments.length} ${post.comments.length === 1 ? 'comment' : 'comments'}</span>
        </div>

        <div class="post-actions">
            <button class="action-btn ${isLiked ? 'liked' : ''}" onclick="likePostHandler('${post._id}', this)">
                <i class="fas fa-heart"></i>
                <span>${isLiked ? 'Liked' : 'Like'}</span>
            </button>
            <button class="action-btn" onclick="toggleCommentBox('${post._id}')">
                <i class="fas fa-comment"></i>
                <span>Comment</span>
            </button>
            <button class="action-btn" onclick="sharePost('${post._id}')">
                <i class="fas fa-share"></i>
                <span>Share</span>
            </button>
        </div>

        <div class="comment-section" id="comments-${post._id}" style="display:none;">
            <div class="comment-input-wrapper">
                <img src="${user.profilePicture}" alt="You" class="comment-avatar">
                <div class="comment-input-box">
                    <input type="text" placeholder="Write a comment..." id="commentInput-${post._id}" 
                           onkeypress="if(event.key === 'Enter') addCommentHandler('${post._id}')">
                    <button onclick="addCommentHandler('${post._id}')">
                        <i class="fas fa-paper-plane"></i>
                    </button>
                </div>
            </div>
            <div class="comments-list" id="commentsList-${post._id}">
                ${post.comments.map(c => createCommentHTML(c)).join('')}
            </div>
        </div>
    `;

    return card;
}

function createCommentHTML(comment) {
    const user = api.getUser();
    const isOwner = comment.user._id === user.id || comment.user === user.id;
    const timeAgo = getTimeAgo(new Date(comment.createdAt));

    return `
        <div class="comment-item" id="comment-${comment._id}">
            <img src="${comment.user.profilePicture || 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/smiling-man.jpg'}" 
                 alt="" class="comment-avatar"
                 onclick="viewProfile('${comment.user.username}')">
            <div class="comment-body">
                <div class="comment-header">
                    <strong onclick="viewProfile('${comment.user.username}')">${comment.user.fullName || 'User'}</strong>
                    <span class="comment-time">${timeAgo}</span>
                </div>
                <p>${comment.content}</p>
            </div>
            ${isOwner ? `
                <button class="comment-delete" onclick="deleteCommentHandler('${comment._id}', '${comment.post}')">
                    <i class="fas fa-times"></i>
                </button>
            ` : ''}
        </div>
    `;
}

function setupCreatePost() {
    const createPostForm = document.getElementById('createPostForm');
    const postContent = document.getElementById('postContent');
    const postImageInput = document.getElementById('postImageInput');
    const imagePreview = document.getElementById('imagePreview');
    const charCounter = document.getElementById('charCounter');

    postContent.addEventListener('input', () => {
        charCounter.textContent = `${postContent.value.length}/2000`;
        postContent.style.height = 'auto';
        postContent.style.height = postContent.scrollHeight + 'px';
    });

    postImageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (event) => {
                imagePreview.innerHTML = `
                    <div class="preview-container">
                        <img src="${event.target.result}" alt="Preview">
                        <button class="remove-preview" onclick="removeImagePreview()">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                `;
                imagePreview.dataset.image = event.target.result;
            };
            reader.readAsDataURL(file);
        }
    });

    createPostForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = createPostForm.querySelector('button[type="submit"]');
        const originalText = btn.innerHTML;

        try {
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Posting...';
            btn.disabled = true;

            const data = {
                content: postContent.value.trim(),
                image: imagePreview.dataset.image || ''
            };

            if (!data.content && !data.image) {
                showToast('Please write something or add an image!', 'error');
                return;
            }

            const result = await api.createPost(data);
            const feedPosts = document.getElementById('feedPosts');
            const emptyFeed = feedPosts.querySelector('.empty-feed');
            if (emptyFeed) emptyFeed.remove();

            feedPosts.insertBefore(createPostCard(result.post), feedPosts.firstChild);

            postContent.value = '';
            imagePreview.innerHTML = '';
            imagePreview.dataset.image = '';
            charCounter.textContent = '0/2000';
            postContent.style.height = 'auto';

            showToast('Post created successfully! 🎉', 'success');

        } catch (error) {
            showToast(error.message, 'error');
        } finally {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    });
}

async function likePostHandler(postId, btn) {
    try {
        const result = await api.likePost(postId);
        const card = document.querySelector(`[data-post-id="${postId}"]`);
        const likesCount = card.querySelector('.likes-count');

        if (result.isLiked) {
            btn.classList.add('liked');
            btn.querySelector('span').textContent = 'Liked';
        } else {
            btn.classList.remove('liked');
            btn.querySelector('span').textContent = 'Like';
        }

        likesCount.textContent = `${result.likesCount} ${result.likesCount === 1 ? 'like' : 'likes'}`;
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function toggleCommentBox(postId) {
    const section = document.getElementById(`comments-${postId}`);
    section.style.display = section.style.display === 'none' ? 'block' : 'none';
    if (section.style.display === 'block') {
        document.getElementById(`commentInput-${postId}`).focus();
    }
}

async function addCommentHandler(postId) {
    const input = document.getElementById(`commentInput-${postId}`);
    const content = input.value.trim();

    if (!content) return;

    try {
        const result = await api.addComment(postId, { content });
        const commentsList = document.getElementById(`commentsList-${postId}`);
        commentsList.insertAdjacentHTML('afterbegin', createCommentHTML(result.comment));
        input.value = '';

        const card = document.querySelector(`[data-post-id="${postId}"]`);
        const commentsCount = card.querySelector('.comments-count');
        const count = parseInt(commentsCount.textContent) + 1;
        commentsCount.textContent = `${count} ${count === 1 ? 'comment' : 'comments'}`;

    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function deleteCommentHandler(commentId, postId) {
    if (!confirm('Delete this comment?')) return;

    try {
        await api.deleteComment(commentId);
        document.getElementById(`comment-${commentId}`).remove();

        const card = document.querySelector(`[data-post-id="${postId}"]`);
        if (card) {
            const commentsCount = card.querySelector('.comments-count');
            const count = Math.max(0, parseInt(commentsCount.textContent) - 1);
            commentsCount.textContent = `${count} ${count === 1 ? 'comment' : 'comments'}`;
        }

        showToast('Comment deleted', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function deletePostHandler(postId) {
    if (!confirm('Are you sure you want to delete this post?')) return;

    try {
        await api.deletePost(postId);
        document.querySelector(`[data-post-id="${postId}"]`).remove();
        showToast('Post deleted successfully', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

async function loadSuggestions() {
    try {
        const result = await api.getSuggestions();
        const container = document.getElementById('suggestionsContainer');

        if (result.users.length === 0) {
            container.innerHTML = '<p class="no-suggestions">No suggestions available</p>';
            return;
        }

        container.innerHTML = result.users.map(user => `
            <div class="suggestion-card">
                <img src="${user.profilePicture}" alt="${user.username}" class="suggestion-avatar"
                     onclick="viewProfile('${user.username}')">
                <div class="suggestion-info" onclick="viewProfile('${user.username}')">
                    <h4>${user.fullName}</h4>
                    <span>@${user.username}</span>
                    <small>${user.followers.length} followers</small>
                </div>
                <button class="follow-btn" onclick="followHandler('${user._id}', this)">
                    Follow
                </button>
            </div>
        `).join('');
    } catch (error) {
        console.error('Error loading suggestions:', error);
    }
}

async function followHandler(userId, btn) {
    try {
        const result = await api.followUser(userId);

        if (result.isFollowing) {
            btn.textContent = 'Following';
            btn.classList.add('following');
        } else {
            btn.textContent = 'Follow';
            btn.classList.remove('following');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    let searchTimeout;

    searchInput.addEventListener('input', () => {
        clearTimeout(searchTimeout);
        const query = searchInput.value.trim();

        if (query.length < 2) {
            searchResults.style.display = 'none';
            searchResults.innerHTML = '';
            return;
        }

        searchTimeout = setTimeout(async () => {
            try {
                const result = await api.searchUsers(query);
                searchResults.style.display = 'block';

                if (result.users.length === 0) {
                    searchResults.innerHTML = '<div class="search-item no-result">No users found</div>';
                    return;
                }

                searchResults.innerHTML = result.users.map(user => `
                    <div class="search-item" onclick="viewProfile('${user.username}')">
                        <img src="${user.profilePicture}" alt="${user.username}">
                        <div>
                            <h4>${user.fullName}</h4>
                            <span>@${user.username}</span>
                        </div>
                    </div>
                `).join('');
            } catch (error) {
                console.error('Search error:', error);
            }
        }, 500);
    });

    document.addEventListener('click', (e) => {
        if (!searchInput.contains(e.target) && !searchResults.contains(e.target)) {
            searchResults.style.display = 'none';
        }
    });
}

function setupInfiniteScroll() {
    window.addEventListener('scroll', () => {
        if ((window.innerHeight + window.scrollY) >= document.body.offsetHeight - 500) {
            loadFeed();
        }
    });
}

function setupMobileMenu() {
    const hamburger = document.getElementById('hamburger');
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('overlay');

    if (hamburger) {
        hamburger.addEventListener('click', () => {
            sidebar.classList.toggle('active');
            overlay.classList.toggle('active');
        });
    }

    if (overlay) {
        overlay.addEventListener('click', () => {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
        });
    }
}

function togglePostMenu(btn) {
    const dropdown = btn.nextElementSibling;
    document.querySelectorAll('.post-menu-dropdown').forEach(d => {
        if (d !== dropdown) d.classList.remove('active');
    });
    dropdown.classList.toggle('active');
}

function removeImagePreview() {
    const imagePreview = document.getElementById('imagePreview');
    imagePreview.innerHTML = '';
    imagePreview.dataset.image = '';
    document.getElementById('postImageInput').value = '';
}

function viewProfile(username) {
    window.location.href = `profile.html?user=${username}`;
}

function sharePost(postId) {
    const url = `${window.location.origin}/feed.html?post=${postId}`;
    navigator.clipboard.writeText(url).then(() => {
        showToast('Link copied to clipboard! 📋', 'success');
    });
}

function openImageModal(src) {
    const modal = document.createElement('div');
    modal.className = 'image-modal';
    modal.innerHTML = `
        <div class="image-modal-overlay" onclick="this.parentElement.remove()">
            <img src="${src}" alt="Full image">
            <button class="close-modal" onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        </div>
    `;
    document.body.appendChild(modal);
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
// ==========================
// SETTINGS / EDIT PROFILE MODAL
// ==========================

function openSettingsModal() {
    const user = api.getUser();

    document.getElementById('settingsAvatar').src = user.profilePicture;
    document.getElementById('settingsFullName').value = user.fullName || '';
    document.getElementById('settingsBio').value = user.bio || '';
    document.getElementById('settingsLocation').value = user.location || '';
    document.getElementById('settingsWebsite').value = user.website || '';

    document.getElementById('settingsModal').classList.add('active');
    document.body.style.overflow = 'hidden';

    // Image preview handler
    const avatarInput = document.getElementById('settingsAvatarInput');
    avatarInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
            showToast('Image size must be less than 2MB!', 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            document.getElementById('settingsAvatar').src = event.target.result;
            document.getElementById('settingsAvatar').dataset.newImage = event.target.result;
        };
        reader.readAsDataURL(file);
    };
}

function closeSettingsModal() {
    document.getElementById('settingsModal').classList.remove('active');
    document.body.style.overflow = 'auto';
}

async function saveSettings() {
    try {
        const newImage = document.getElementById('settingsAvatar').dataset.newImage;

        const data = {
            fullName: document.getElementById('settingsFullName').value.trim(),
            bio: document.getElementById('settingsBio').value.trim(),
            location: document.getElementById('settingsLocation').value.trim(),
            website: document.getElementById('settingsWebsite').value.trim()
        };

        if (newImage) {
            data.profilePicture = newImage;
        }

        showToast('Saving changes... ⏳', 'success');

        const result = await api.updateProfile(data);
        api.saveUser(result.user);

        // Update all avatars & info on page
        document.getElementById('sidebarAvatar').src = result.user.profilePicture;
        document.getElementById('navAvatar').src = result.user.profilePicture;
        document.getElementById('postAvatar').src = result.user.profilePicture;
        document.getElementById('sidebarFullName').textContent = result.user.fullName;

        closeSettingsModal();
        showToast('Profile updated successfully! ✨', 'success');

    } catch (error) {
        showToast(error.message, 'error');
    }
}