const API_BASE = 'http://localhost:5000/api';

const api = {
    getToken() {
        return localStorage.getItem('token');
    },

    getHeaders() {
        const token = this.getToken();
        return {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` })
        };
    },

    async request(endpoint, method = 'GET', data = null) {
        try {
            const config = {
                method,
                headers: this.getHeaders()
            };

            if (data) {
                config.body = JSON.stringify(data);
            }

            const response = await fetch(`${API_BASE}${endpoint}`, config);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Something went wrong');
            }

            return result;
        } catch (error) {
            throw error;
        }
    },

    // Auth
    register(data) { return this.request('/auth/register', 'POST', data); },
    login(data) { return this.request('/auth/login', 'POST', data); },
    getMe() { return this.request('/auth/me'); },

    // Users
    getProfile(username) { return this.request(`/users/${username}`); },
    followUser(id) { return this.request(`/users/${id}/follow`, 'PUT'); },
    updateProfile(data) { return this.request('/users/update', 'PUT', data); },
    searchUsers(query) { return this.request(`/users/search?q=${query}`); },
    getSuggestions() { return this.request('/users/suggestions'); },

    // Posts
    createPost(data) { return this.request('/posts', 'POST', data); },
    getFeed(page = 1) { return this.request(`/posts/feed?page=${page}`); },
    getPost(id) { return this.request(`/posts/${id}`); },
    likePost(id) { return this.request(`/posts/${id}/like`, 'PUT'); },
    deletePost(id) { return this.request(`/posts/${id}`, 'DELETE'); },
    explorePosts(page = 1) { return this.request(`/posts/explore?page=${page}`); },

    // Comments
    addComment(postId, data) { return this.request(`/comments/${postId}`, 'POST', data); },
    getComments(postId) { return this.request(`/comments/${postId}`); },
    deleteComment(id) { return this.request(`/comments/${id}`, 'DELETE'); },

    // Helpers
    isLoggedIn() { return !!this.getToken(); },
    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    },
    saveUser(user) { localStorage.setItem('user', JSON.stringify(user)); },
    getUser() { return JSON.parse(localStorage.getItem('user')); }
};