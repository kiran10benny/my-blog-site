// Backend API URL
const API_URL = 'http://localhost:3000/api/posts';

// Fetch posts from backend
const getPosts = async () => {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (e) {
        console.error("Could not fetch posts:", e);
        return [];
    }
};

// Create a new post via backend API
const createPost = async (formData) => {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData, // Send FormData instead of JSON
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (e) {
        console.error("Could not create post:", e);
        throw e;
    }
};

// Delete a post via backend API
const deletePost = async (id) => {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return await response.json();
    } catch (e) {
        console.error("Could not delete post:", e);
        throw e;
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    // 1. We no longer initialize mock data from the frontend. The backend handles initial population.
    // Just ensure we can fetch data.
    const initialPosts = await getPosts();
    console.log("Loaded posts from backend:", initialPosts);

    // 2. Setup scroll animations (Intersection Observer)
    const observerOptions = {
        root: null,
        rootMargin: '0px',
        threshold: 0.1
    };

    const observer = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('in-view');
                observer.unobserve(entry.target); 
            }
        });
    }, observerOptions);

    const observeElements = () => {
        document.querySelectorAll('.animate-on-scroll:not(.in-view)').forEach(el => observer.observe(el));
    };
    observeElements();

    // 2.5 Homepage Logic (index.html)
    const heroFeaturedContainer = document.getElementById('heroFeaturedContainer');
    const latestThoughtsContainer = document.getElementById('latestThoughtsContainer');
    
    if (heroFeaturedContainer || latestThoughtsContainer) {
        const posts = await getPosts();
        
        if (heroFeaturedContainer) {
            if (posts.length > 0) {
                const featuredPost = posts[0]; // Newest post is first
                heroFeaturedContainer.innerHTML = `
                    <a href="post.html?slug=${featuredPost.slug}" class="hero-featured-link group">
                        <div class="hero-image-wrapper">
                            <div class="hero-badge">
                                <span class="block">Featured</span>
                                <span class="block">Post</span>
                            </div>
                            <div class="hero-image-placeholder" ${featuredPost.imageUrl ? `style="background-image: url('${featuredPost.imageUrl}'); background-size: cover; background-position: center;"` : 'style="background: #f1f5f9"'}></div>
                        </div>
                        
                        <div class="hero-card">
                            <div class="post-meta text-xs text-muted mb-4">
                                <time>${featuredPost.date}</time> &bull; <span>Featured</span>
                            </div>
                            <h2 class="post-title font-serif mb-4">${featuredPost.title}</h2>
                            <p class="post-excerpt text-sm line-clamp-3">${featuredPost.excerpt}</p>
                        </div>
                    </a>
                `;
            } else {
                heroFeaturedContainer.innerHTML = `
                    <div style="padding: 4rem; text-align: center; background: #fafaf9; border-radius: 8px;">
                        <p class="text-muted">No posts found. Go to Admin to create one.</p>
                    </div>
                `;
            }
        }

        if (latestThoughtsContainer) {
            // Take up to 3 posts starting from index 1 (skipping featured post at 0)
            const latestPosts = posts.slice(1, 4);
            if (latestPosts.length > 0) {
                latestThoughtsContainer.innerHTML = latestPosts.map((post, i) => `
                    <article class="post-card animate-on-scroll delay-${i}">
                        <a href="post.html?slug=${post.slug}" class="block-link group">
                            <div class="post-card-image" ${post.imageUrl ? `style="background-image: url('${post.imageUrl}'); background-size: cover; background-position: center;"` : 'style="background: #e2e8f0"'}>
                                <div class="image-hover-zoom" ${post.imageUrl ? `style="background-image: url('${post.imageUrl}'); background-size: cover; background-position: center;"` : 'style="background: #cbd5e1"'}></div>
                            </div>
                            <div class="post-card-content">
                                <time class="post-meta text-xs text-muted mb-4 block">${post.date}</time>
                                <h3 class="post-card-title font-serif mb-4">${post.title}</h3>
                                <p class="post-excerpt text-sm text-muted line-clamp-3">${post.excerpt}</p>
                            </div>
                        </a>
                    </article>
                `).join('');
            } else {
                latestThoughtsContainer.innerHTML = `
                    <div style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
                        <p class="text-muted">More thoughts coming soon...</p>
                    </div>
                `;
            }
        }
        
        const loadPickOfMonth = async () => {
            try {
                const res = await fetch(`${API_URL.replace('/posts', '/pick')}`);
                if (!res.ok) return;
                const pickData = await res.json();
                
                if (pickData && pickData.title) {
                    const authorSubtitle = document.getElementById('homePickAuthorSubtitle');
                    const desc = document.getElementById('homePickDesc');
                    const mockup = document.getElementById('homePickMockup');
                    const mockupTitle = document.getElementById('homePickMockupTitle');

                    if (authorSubtitle) authorSubtitle.textContent = `${pickData.title} / ${pickData.author}`;
                    if (desc) desc.textContent = pickData.description;

                    if (mockup) {
                        if (pickData.imageUrl) {
                            mockup.style.padding = '0';
                            mockup.style.overflow = 'hidden';
                            mockup.innerHTML = `
                                <img src="${pickData.imageUrl}" alt="${pickData.title}" style="width: 100%; height: 100%; object-fit: cover; display: block;">
                                <div style="position: absolute; inset: 0; background: linear-gradient(to right, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 5%, rgba(0,0,0,0) 95%, rgba(0,0,0,0.1) 100%); pointer-events: none;"></div>
                            `;
                        } else if (mockupTitle) {
                            mockup.style.padding = '1rem';
                            mockupTitle.innerHTML = pickData.title.split(' ').join('<br>').toUpperCase();
                        }
                    }
                }
            } catch (err) {
                console.error("Failed to load pick of the month", err);
            }
        };
        
        const testPickSub = document.getElementById('homePickAuthorSubtitle');
        if (testPickSub) loadPickOfMonth();

        const newsletterForm = document.getElementById('newsletterForm');
        const newsletterStatus = document.getElementById('newsletterStatus');
        if (newsletterForm) {
            newsletterForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const emailInput = document.getElementById('email');
                const submitBtn = newsletterForm.querySelector('button[type="submit"]');
                
                submitBtn.disabled = true;
                submitBtn.textContent = 'Subscribing...';
                newsletterStatus.classList.remove('hidden');
                newsletterStatus.style.color = '#666';
                newsletterStatus.textContent = 'Sending...';

                try {
                    const response = await fetch(`${API_URL.replace('/posts', '/subscribe')}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email: emailInput.value })
                    });
                    
                    const data = await response.json();
                    
                    if (response.ok) {
                        newsletterStatus.style.color = 'var(--brand-green)';
                        newsletterStatus.textContent = data.message || 'Successfully subscribed!';
                        newsletterForm.reset();
                        submitBtn.textContent = 'Subscribed';
                    } else {
                        newsletterStatus.style.color = '#dc2626';
                        newsletterStatus.textContent = data.error || 'Failed to subscribe.';
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Subscribe';
                    }
                } catch (error) {
                    console.error('Subscription error:', error);
                    newsletterStatus.style.color = '#dc2626';
                    newsletterStatus.textContent = 'A network error occurred.';
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Subscribe';
                }
            });
        }

        const contactForm = document.getElementById('contactForm');
        const contactStatus = document.getElementById('contactStatus');
        if (contactForm) {
            contactForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                const firstName = document.getElementById('firstName').value;
                const lastName = document.getElementById('lastName').value;
                const email = document.getElementById('contactEmail').value;
                const message = document.getElementById('message').value;
                const submitBtn = contactForm.querySelector('button[type="submit"]');

                submitBtn.disabled = true;
                submitBtn.textContent = 'Submitting...';
                contactStatus.classList.remove('hidden');
                contactStatus.style.color = '#666';
                contactStatus.textContent = 'Sending...';

                try {
                    const response = await fetch(`${API_URL.replace('/posts', '/contact')}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ firstName, lastName, email, message })
                    });
                    
                    const data = await response.json();
                    
                    if (response.ok) {
                        contactStatus.style.color = 'var(--brand-green)';
                        contactStatus.textContent = data.message || 'Message sent successfully!';
                        contactForm.reset();
                        submitBtn.textContent = 'Sent';
                    } else {
                        contactStatus.style.color = '#dc2626';
                        contactStatus.textContent = data.error || 'Failed to send message.';
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Submit';
                    }
                } catch (error) {
                    console.error('Contact form error:', error);
                    contactStatus.style.color = '#dc2626';
                    contactStatus.textContent = 'A network error occurred.';
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Submit';
                }
            });
        }
        
        observeElements();
    }

    // 3. Blog Listing Logic (blog.html)
    const blogContainer = document.getElementById('blogSystemContainer');
    if (blogContainer) {
        const posts = await getPosts();
        blogContainer.innerHTML = posts.map((post, i) => `
            <article class="post-card animate-on-scroll delay-${i % 3}">
                <a href="post.html?slug=${post.slug}" class="block-link group">
                    <div class="post-card-image" ${post.imageUrl ? `style="background-image: url('${post.imageUrl}'); background-size: cover; background-position: center;"` : 'style="background: #f1f5f9"'}>
                        <div class="image-hover-zoom" ${post.imageUrl ? `style="background-image: url('${post.imageUrl}'); background-size: cover; background-position: center;"` : 'style="background: #e2e8f0"'}></div>
                    </div>
                    <div class="post-card-content">
                        <time class="post-meta text-xs text-muted mb-4 block">${post.date}</time>
                        <h3 class="post-card-title font-serif mb-4">${post.title}</h3>
                        <p class="post-excerpt text-sm text-muted line-clamp-3">${post.excerpt}</p>
                    </div>
                </a>
            </article>
        `).join('');
        observeElements();
    }

    // 4. Single Post Logic (post.html)
    const postTitleEl = document.getElementById('postTitle');
    if (postTitleEl) {
        const params = new URLSearchParams(window.location.search);
        const slug = params.get('slug') || 'this-artist-will-blow-your-mind';
        const posts = await getPosts();
        const post = posts.find(p => p.slug === slug);

        if (post) {
            postTitleEl.textContent = post.title;
            document.getElementById('postDate').textContent = post.date;
            document.getElementById('postContent').innerHTML = post.content;
            if (post.imageUrl) {
                document.getElementById('postImageContainer').style.backgroundImage = `url('${post.imageUrl}')`;
                document.getElementById('postImageContainer').style.backgroundSize = 'cover';
                document.getElementById('postImageContainer').style.backgroundPosition = 'center';
            } else {
                 document.getElementById('postImageContainer').style.background = '#f1f5f9';
            }
        } else {
            postTitleEl.textContent = "Post Not Found";
            document.getElementById('postContent').innerHTML = "<p>Sorry, the post you are looking for does not exist.</p>";
        }
    }

    // 5. Admin Dashboard Logic (admin.html)
    const adminPanel = document.getElementById('adminPanel');
    if (adminPanel) {
        const renderAdminList = async () => {
            const posts = await getPosts();
            adminPanel.innerHTML = `
                <div class="admin-panel-header">
                    <h2 class="admin-panel-title font-serif">Posts Manager</h2>
                    <button id="btnNewPost" class="btn-primary">
                        <i data-lucide="plus" style="width:16px;height:16px"></i> New Post
                    </button>
                </div>
                <div class="table-container">
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Title</th>
                                <th>Date</th>
                                <th style="text-align: right">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${posts.map(post => `
                                <tr>
                                    <td style="font-weight: 500">${post.title}</td>
                                    <td style="color: #737373; font-size: 0.875rem">${post.date}</td>
                                    <td style="text-align: right">
                                        <div class="action-buttons">
                                            <button class="btn-icon delete" data-id="${post.id}" title="Delete"><i data-lucide="trash-2" style="width:16px;height:16px"></i></button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
            lucide.createIcons();

            document.getElementById('btnNewPost').addEventListener('click', renderAdminForm);
            
            document.querySelectorAll('.btn-icon.delete').forEach(btn => {
                btn.addEventListener('click', async (e) => {
                    const id = e.currentTarget.getAttribute('data-id');
                    if (confirm('Are you sure you want to delete this post?')) {
                        try {
                            btn.disabled = true; // prevent double clicks
                            await deletePost(id);
                            await renderAdminList();
                        } catch (err) {
                            alert('Failed to delete post.');
                            btn.disabled = false;
                        }
                    }
                });
            });
        };

        const renderAdminForm = () => {
            adminPanel.innerHTML = `
                <div class="admin-panel-header">
                    <h2 class="admin-panel-title font-serif">Create New Post</h2>
                </div>
                <form id="adminForm" class="admin-form" enctype="multipart/form-data">
                    <div class="form-group-admin">
                        <label>Title</label>
                        <input type="text" id="formTitle" class="input-admin" required placeholder="Post Title">
                    </div>
                    <div class="form-group-admin">
                        <label>Excerpt</label>
                        <input type="text" id="formExcerpt" class="input-admin" required placeholder="Short summary...">
                    </div>
                    <div class="form-group-admin">
                        <label>Cover Image</label>
                        <div class="file-dropzone" style="text-align: left; padding: 1rem;">
                            <input type="file" id="formImage" name="coverImage" accept="image/*" class="input-admin" style="border: none; padding: 0;">
                        </div>
                    </div>
                    <div class="form-group-admin">
                        <label>Content</label>
                        <!-- Quill Editor Container -->
                        <div id="editor-container" style="height: 300px; background: white; border-radius: 4px;"></div>
                    </div>
                    <div class="form-actions">
                        <button type="button" id="btnCancelForm" class="btn-cancel">Cancel</button>
                        <button type="submit" class="btn-primary">Save Post</button>
                    </div>
                </form>
            `;
            
            // Custom Image Handler for Quill
            const imageHandler = () => {
                const input = document.createElement('input');
                input.setAttribute('type', 'file');
                input.setAttribute('accept', 'image/*');
                input.click();

                input.onchange = async () => {
                    const file = input.files[0];
                    if (file) {
                        const formData = new FormData();
                        formData.append('image', file);

                        try {
                            const response = await fetch(`${API_URL.replace('/posts', '/upload-image')}`, {
                                method: 'POST',
                                body: formData
                            });

                            if (!response.ok) throw new Error('Upload failed');
                            const data = await response.json();
                            
                            const range = quill.getSelection(true);
                            quill.insertEmbed(range.index, 'image', data.url);
                            quill.setSelection(range.index + 1);
                        } catch (err) {
                            console.error('Error uploading image:', err);
                            alert('Failed to upload image to editor.');
                        }
                    }
                };
            };

            // Initialize Quill Editor
            var quill = new Quill('#editor-container', {
                theme: 'snow',
                placeholder: 'Write your post content here...',
                modules: {
                    toolbar: {
                        container: [
                            [{ 'header': [1, 2, 3, false] }],
                            ['bold', 'italic', 'underline', 'strike'],
                            ['blockquote'],
                            [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                            [{ 'align': [] }],
                            ['link', 'image'], // Added image button
                            ['clean']
                        ],
                        handlers: {
                            image: imageHandler // Register custom handler
                        }
                    }
                }
            });

            document.getElementById('btnCancelForm').addEventListener('click', renderAdminList);
            
            document.getElementById('adminForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const submitBtn = e.target.querySelector('button[type="submit"]');
                submitBtn.disabled = true;
                submitBtn.textContent = 'Saving...';

                // Get HTML content from Quill
                const quillHtml = quill.root.innerHTML;

                const formData = new FormData();
                formData.append('id', Date.now().toString());
                formData.append('slug', document.getElementById('formTitle').value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                formData.append('title', document.getElementById('formTitle').value);
                formData.append('excerpt', document.getElementById('formExcerpt').value);
                formData.append('content', quillHtml);
                formData.append('date', new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
                
                const imageFile = document.getElementById('formImage').files[0];
                if (imageFile) {
                    formData.append('coverImage', imageFile);
                }
                
                try {
                    await createPost(formData);
                    await renderAdminList();
                } catch (err) {
                    alert('Failed to save post.');
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Save Post';
                }
            });
        };

        const renderMessages = async () => {
            const tableContainer = document.getElementById('messagesTableContainer');
            try {
                const res = await fetch(`${API_URL.replace('/posts', '/contact')}`);
                const messages = await res.json();
                
                if (messages.length === 0) {
                    tableContainer.innerHTML = '<p style="padding: 2rem; color: #666;">No messages yet.</p>';
                    return;
                }

                tableContainer.innerHTML = `
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Message</th>
                                <th>Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${messages.map(m => `
                                <tr>
                                    <td style="font-weight: 500">${m.first_name} ${m.last_name}</td>
                                    <td><a href="mailto:${m.email}" style="color: #2563eb; text-decoration: underline;">${m.email}</a></td>
                                    <td style="max-width: 300px; white-space: pre-wrap; font-size: 0.875rem;">${m.message || '<em style="color:#a3a3a3">No message</em>'}</td>
                                    <td style="color: #737373; font-size: 0.875rem">${new Date(m.sent_at).toLocaleString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                `;
            } catch (err) {
                console.error("Error fetching messages", err);
                tableContainer.innerHTML = '<p style="padding: 2rem; color: #dc2626;">Failed to load messages.</p>';
            }
        };

        const renderSubscribers = async () => {
            const tableContainer = document.getElementById('subscribersTableContainer');
            try {
                const res = await fetch(`${API_URL.replace('/posts', '/subscribe')}`);
                const subscribers = await res.json();
                
                if (subscribers.length === 0) {
                    tableContainer.innerHTML = '<p style="padding: 2rem; color: #666;">No subscribers yet.</p>';
                    return;
                }

                tableContainer.innerHTML = `
                    <table class="admin-table">
                        <thead>
                            <tr>
                                <th>Email Address</th>
                                <th>Subscribed At</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${subscribers.map(s => `
                                <tr>
                                    <td style="font-weight: 500">${s.email}</td>
                                    <td style="color: #737373; font-size: 0.875rem">${new Date(s.subscribed_at).toLocaleString()}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                `;
            } catch (err) {
                console.error("Error fetching subscribers", err);
                tableContainer.innerHTML = '<p style="padding: 2rem; color: #dc2626;">Failed to load subscribers.</p>';
            }
        };

        const renderPickForm = async () => {
            const formContainer = document.getElementById('pickFormContainer');
            try {
                // Fetch existing pick
                const res = await fetch(`${API_URL.replace('/posts', '/pick')}`);
                const pickData = await res.json();
                
                formContainer.innerHTML = `
                    <form id="pickForm" class="admin-form" enctype="multipart/form-data">
                        <div class="form-group-admin">
                            <label>Book Title</label>
                            <input type="text" id="pickTitle" class="input-admin" required value="${pickData.title || ''}">
                        </div>
                        <div class="form-group-admin">
                            <label>Author / Subtitle</label>
                            <input type="text" id="pickAuthor" class="input-admin" required value="${pickData.author || ''}">
                        </div>
                        <div class="form-group-admin">
                            <label>Description</label>
                            <textarea id="pickDesc" class="input-admin textarea-resize" rows="4" required>${pickData.description || ''}</textarea>
                        </div>
                        <div class="form-group-admin">
                            <label>Book Cover Image (Leave empty to keep current image)</label>
                            <div class="file-dropzone" style="text-align: left; padding: 1rem;">
                                <input type="file" id="pickImage" accept="image/*" class="input-admin" style="border: none; padding: 0;">
                            </div>
                            ${pickData.imageUrl ? `<div style="margin-top:0.5rem"><img src="${pickData.imageUrl}" alt="Current Pick" style="max-height: 100px; border-radius: 4px;"></div>` : ''}
                        </div>
                        <div class="form-actions">
                            <button type="submit" class="btn-primary" id="btnSavePick">Save Pick of the Month</button>
                            <span id="pickStatus" style="display:none; margin-left:1rem; align-items:center;"></span>
                        </div>
                    </form>
                `;

                document.getElementById('pickForm').addEventListener('submit', async (e) => {
                    e.preventDefault();
                    const submitBtn = document.getElementById('btnSavePick');
                    const statusMsg = document.getElementById('pickStatus');
                    
                    submitBtn.disabled = true;
                    submitBtn.textContent = 'Saving...';
                    statusMsg.style.display = 'none';

                    const formData = new FormData();
                    formData.append('title', document.getElementById('pickTitle').value);
                    formData.append('author', document.getElementById('pickAuthor').value);
                    formData.append('description', document.getElementById('pickDesc').value);
                    
                    const imageFile = document.getElementById('pickImage').files[0];
                    if (imageFile) {
                        formData.append('bookImage', imageFile);
                    }

                    try {
                        const postRes = await fetch(`${API_URL.replace('/posts', '/pick')}`, {
                            method: 'POST',
                            body: formData
                        });

                        if (postRes.ok) {
                            statusMsg.style.color = 'var(--brand-green)';
                            statusMsg.textContent = 'Saved!';
                            statusMsg.style.display = 'inline-flex';
                            // Re-render to show updated image
                            setTimeout(renderPickForm, 1000);
                        } else {
                            throw new Error('Failed to save');
                        }
                    } catch (err) {
                        console.error("Error saving pick", err);
                        statusMsg.style.color = '#dc2626';
                        statusMsg.textContent = 'Error saving.';
                        statusMsg.style.display = 'inline-flex';
                        submitBtn.disabled = false;
                        submitBtn.textContent = 'Save Pick of the Month';
                    }
                });
            } catch (err) {
                console.error("Error loading pick form", err);
                formContainer.innerHTML = '<p style="padding: 2rem; color: #dc2626;">Failed to load Pick of the Month data.</p>';
            }
        };

        // Tab Switching Logic
        const tabs = document.querySelectorAll('.admin-tab');
        const panels = ['adminPanel', 'messagesPanel', 'subscribersPanel', 'pickPanel'];

        tabs.forEach(tab => {
            tab.addEventListener('click', (e) => {
                // Update Active Tab
                tabs.forEach(t => t.classList.remove('active'));
                e.currentTarget.classList.add('active');

                // Show Correct Panel
                const targetPanelId = e.currentTarget.getAttribute('data-target');
                panels.forEach(pid => {
                    document.getElementById(pid).style.display = pid === targetPanelId ? 'block' : 'none';
                });

                // Load Data for Tab
                if (targetPanelId === 'adminPanel') renderAdminList();
                if (targetPanelId === 'messagesPanel') renderMessages();
                if (targetPanelId === 'subscribersPanel') renderSubscribers();
                if (targetPanelId === 'pickPanel') renderPickForm();
            });
        });

        renderAdminList();
    }

    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
});
